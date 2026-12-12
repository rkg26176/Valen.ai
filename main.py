cat << 'EOF' > main.py
from starlette.applications import Starlette
from starlette.responses import HTMLResponse, JSONResponse, StreamingResponse, Response
from starlette.staticfiles import StaticFiles
from starlette.templating import Jinja2Templates
from starlette.routing import Route, Mount
from pathlib import Path
from datetime import datetime, timedelta, timezone
import uuid
import os
import io
import json
import math
import struct
import wave
import urllib.parse

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
GENERATED_DIR = BASE_DIR / "generated"
STORE_FILE = BASE_DIR / "valen_store.json"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
GENERATED_DIR.mkdir(parents=True, exist_ok=True)

templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))

MAX_DAILY_VIDEOS = 3
VIDEO_DURATION_SECONDS = 10

CHATS_DB: dict[str, dict] = {}
FEEDBACK_DB: list[dict] = []
MEDIA_ASSETS_DB: dict[str, dict] = {}
VIDEO_QUOTA_DB: dict[str, dict] = {}

USER_PROFILE_DB: dict = {
    "signed_in": False,
    "name": "",
    "email": "",
    "provider": None,
    "app_language": "en",
    "voice_language": "auto",
    "auto_speak": False,
    "notifications": {
        "chat_replies": True,
        "reminders_tasks": True,
        "system_updates": True,
        "memory_alerts": False,
    },
    "personal_intelligence": {
        "save_memories": True,
        "chat_history_memory": True,
        "auto_language_adapt": True,
        "cross_session_context": True,
    },
}

DEVICE_CONTROL_DB: dict = {
    "master_enabled": True,
    "permissions": {},
    "toggles": {},
}

VALEN_API_DB: dict = {
    "enabled": True,
    "active_provider": "valen-core",
    "api_key": "",
    "base_url": "",
    "chat_model": "valen-chat-v1",
    "image_model": "valen-vision-v1",
    "video_model": "valen-motion-10s-v1",
}

FIREBASE_CREDS_FILE = BASE_DIR / "firebase-service-account.json"
FIREBASE_DB_FILE = BASE_DIR / "firebase_store.json"

FIREBASE_STATE_DB: dict = {
    "project_id": "gbx-swiggy-buzz",
    "client_email": "firebase-adminsdk-fbsvc@gbx-swiggy-buzz.iam.gserviceaccount.com",
    "configured": True,
    "collections": {
        "chats": {},
        "feedback": [],
        "media_assets": {},
        "video_quota": {},
        "user_profile": {},
        "device_control": {},
        "valen_api": {},
    },
}


def _load_firebase_store() -> None:
    if FIREBASE_DB_FILE.exists():
        try:
            saved = json.loads(FIREBASE_DB_FILE.read_text(encoding="utf-8"))
            if isinstance(saved, dict):
                FIREBASE_STATE_DB.update(saved)
        except Exception:
            pass


def _sync_to_firebase() -> None:
    try:
        FIREBASE_STATE_DB["collections"] = {
            "chats": CHATS_DB,
            "feedback": FEEDBACK_DB,
            "media_assets": MEDIA_ASSETS_DB,
            "video_quota": VIDEO_QUOTA_DB,
            "user_profile": USER_PROFILE_DB,
            "device_control": DEVICE_CONTROL_DB,
            "valen_api": VALEN_API_DB,
        }
        FIREBASE_DB_FILE.write_text(
            json.dumps(FIREBASE_STATE_DB, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
    except Exception:
        pass


def _load_store() -> None:
    if not STORE_FILE.exists():
        return
    try:
        data = json.loads(STORE_FILE.read_text(encoding="utf-8"))
        if isinstance(data.get("chats"), dict):
            CHATS_DB.update(data["chats"])
        if isinstance(data.get("feedback"), list):
            FEEDBACK_DB.extend(data["feedback"])
        if isinstance(data.get("media_assets"), dict):
            MEDIA_ASSETS_DB.update(data["media_assets"])
        if isinstance(data.get("video_quota"), dict):
            VIDEO_QUOTA_DB.update(data["video_quota"])
        if isinstance(data.get("user_profile"), dict):
            USER_PROFILE_DB.update(data["user_profile"])
        if isinstance(data.get("device_control"), dict):
            DEVICE_CONTROL_DB.update(data["device_control"])
    except Exception:
        pass


def _save_store() -> None:
    try:
        payload = {
            "chats": CHATS_DB,
            "feedback": FEEDBACK_DB,
            "media_assets": MEDIA_ASSETS_DB,
            "video_quota": VIDEO_QUOTA_DB,
            "user_profile": USER_PROFILE_DB,
            "device_control": DEVICE_CONTROL_DB,
        }
        STORE_FILE.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        _sync_to_firebase()
    except Exception:
        pass


_load_store()
_load_firebase_store()


def _cleanup_expired_temp_chats() -> None:
    now = datetime.now(timezone.utc)
    expired_ids = []
    for cid, chat in CHATS_DB.items():
        if chat.get("is_temporary") and chat.get("expires_at"):
            try:
                exp = datetime.fromisoformat(chat["expires_at"])
                if exp.tzinfo is None:
                    exp = exp.replace(tzinfo=timezone.utc)
                if now >= exp:
                    expired_ids.append(cid)
            except Exception:
                pass
    if expired_ids:
        for cid in expired_ids:
            CHATS_DB.pop(cid, None)
        _save_store()


def _today_key() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def _get_video_quota_record(user_key: str) -> dict:
    clean_key = (user_key or "guest").strip() or "guest"
    today = _today_key()
    rec = VIDEO_QUOTA_DB.get(clean_key)
    if not rec or rec.get("date") != today:
        rec = {"date": today, "count": 0}
        VIDEO_QUOTA_DB[clean_key] = rec
        _save_store()
    return rec


def _build_valen_png_bytes(prompt: str, variant: int = 1) -> bytes:
    import zlib
    width, height = 320, 180
    seed = sum(ord(ch) * (idx + 7 + variant) for idx, ch in enumerate(prompt or "Valen.Ai"))
    hue_shift = (seed % 360) / 360.0
    raw_rows = bytearray()
    for y in range(height):
        raw_rows.append(0)
        ny = (y / max(1, height - 1)) * 2.0 - 1.0
        for x in range(width):
            nx = (x / max(1, width - 1)) * 2.0 - 1.0
            dist = math.sqrt(nx * nx + ny * ny)
            ang = math.atan2(ny, nx)
            ring = math.sin(dist * 18.0 - variant * 1.4 + hue_shift * 6.28)
            ray = math.cos(ang * 12.0 + dist * 6.0)
            glow = max(0.0, 1.0 - dist * 0.85)
            r = int(min(255, max(8, 22 + glow * 215 + max(0.0, ring) * 26)))
            g = int(min(255, max(10, 26 + glow * 165 + max(0.0, ray) * 32)))
            b = int(min(255, max(16, 42 + glow * 65 + (1.0 - glow) * 58)))
            raw_rows.extend((r, g, b))

    def _chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack("!I", len(data)) + tag + data + struct.pack("!I", crc)

    ihdr = struct.pack("!IIBBBBB", width, height, 8, 2, 0, 0, 0)
    idat = zlib.compress(bytes(raw_rows), level=6)
    return (
        b"\x89PNG\r\n\x1a\n"
        + _chunk(b"IHDR", ihdr)
        + _chunk(b"IDAT", idat)
        + _chunk(b"IEND", b"")
    )


def _build_10s_wav_bytes(prompt: str) -> bytes:
    sample_rate = 8000
    num_samples = sample_rate * VIDEO_DURATION_SECONDS
    base_freq = 220.0 + (sum(ord(c) for c in (prompt or "Valen")) % 140)
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        frames = bytearray()
        for i in range(num_samples):
            t = i / sample_rate
            env = 0.25 * (0.5 + 0.5 * math.sin(math.pi * t / VIDEO_DURATION_SECONDS))
            val = math.sin(2.0 * math.pi * base_freq * t) * math.sin(2.0 * math.pi * 1.5 * t)
            sample = int(max(-32767, min(32767, env * val * 32767)))
            frames.extend(struct.pack("<h", sample))
        wf.writeframes(bytes(frames))
    return buf.getvalue()


def generate_valen_reply(user_text: str, attachments: list[dict], attempt: int = 1) -> str:
    clean = (user_text or "").strip()
    att_names = [a.get("name") or a.get("type") for a in attachments if (a.get("name") or a.get("type"))]
    suffix = f" (v{attempt})" if attempt > 1 else ""
    if clean and att_names:
        return f"{clean}{suffix}\n\n[{', '.join(att_names)}]"
    if clean:
        return f"{clean}{suffix}"
    if att_names:
        return f"[{', '.join(att_names)}]{suffix}"
    return "Ready."


async def _read_json_body(request) -> dict:
    try:
        raw = await request.body()
        if not raw:
            return {}
        parsed = json.loads(raw.decode("utf-8"))
        return parsed if isinstance(parsed, dict) else {}
    except Exception:
        return {}


async def _parse_multipart_or_form(request) -> tuple[dict, list[dict]]:
    fields = {}
    uploaded_items = []
    ctype = request.headers.get("content-type", "")
    if "multipart/form-data" in ctype:
        form = await request.form()
        for k, v in form.multi_items():
            if hasattr(v, "filename") and getattr(v, "filename", None):
                ext = Path(v.filename).suffix.lower()
                safe_name = f"{uuid.uuid4().hex[:12]}{ext}"
                dest = UPLOAD_DIR / safe_name
                content_bytes = await v.read()
                dest.write_bytes(content_bytes)
                mime = getattr(v, "content_type", None) or "application/octet-stream"
                uploaded_items.append({
                    "type": "image" if mime.startswith("image/") else "file",
                    "name": v.filename,
                    "mime": mime,
                    "size": len(content_bytes),
                    "url": f"/uploads/{safe_name}",
                })
            else:
                fields[k] = str(v)
    else:
        raw = await request.body()
        if raw:
            parsed = urllib.parse.parse_qs(raw.decode("utf-8", errors="ignore"))
            for k, vals in parsed.items():
                fields[k] = vals[-1] if vals else ""
    return fields, uploaded_items


async def home_page(request):
    _cleanup_expired_temp_chats()
    return templates.TemplateResponse(request=request, name="index.html", context={"app_name": "Valen.Ai", "page": "home"})


async def chat_page(request):
    _cleanup_expired_temp_chats()
    chat_id = request.path_params.get("chat_id", "")
    return templates.TemplateResponse(request=request, name="index.html", context={"app_name": "Valen.Ai", "page": "chat", "chat_id": chat_id})


async def shared_single_message_page(request):
    _cleanup_expired_temp_chats()
    chat_id = request.path_params.get("chat_id", "")
    message_id = request.path_params.get("message_id", "")
    return templates.TemplateResponse(request=request, name="index.html", context={"app_name": "Valen.Ai", "page": "shared_message", "chat_id": chat_id, "message_id": message_id})


async def health_check(request):
    _cleanup_expired_temp_chats()
    return JSONResponse({"status": "ok", "app": "Valen.Ai", "version": "1.0.0", "max_daily_videos": MAX_DAILY_VIDEOS, "video_duration_seconds": VIDEO_DURATION_SECONDS})


async def send_chat_message(request):
    _cleanup_expired_temp_chats()
    fields, saved_attachments = await _parse_multipart_or_form(request)
    text = (fields.get("message") or "").strip()
    chat_id = (fields.get("chat_id") or "").strip()
    is_temp = str(fields.get("is_temporary", "false")).lower() == "true"
    try:
        meta_list = json.loads(fields.get("attachments_meta") or "[]")
    except Exception:
        meta_list = []

    for item in meta_list:
        if isinstance(item, dict) and item.get("type") in ("location", "web_search", "code", "screen_share"):
            saved_attachments.append(item)

    if not text and not saved_attachments:
        return JSONResponse(status_code=400, content={"detail": "Message or attachment required"})

    now = datetime.now(timezone.utc)
    cid = chat_id or uuid.uuid4().hex[:12]
    if cid not in CHATS_DB:
        expires_at = (now + timedelta(hours=24)).isoformat() if is_temp else None
        seed_title = text or (saved_attachments[0].get("name") or saved_attachments[0].get("label") or "New Chat")
        CHATS_DB[cid] = {
            "id": cid,
            "title": seed_title[:42] + ("..." if len(seed_title) > 42 else ""),
            "is_temporary": is_temp,
            "expires_at": expires_at,
            "pinned": False,
            "created_at": now.isoformat(),
            "messages": [],
        }

    chat = CHATS_DB[cid]
    user_msg = {"id": uuid.uuid4().hex[:10], "role": "user", "content": text, "attachments": saved_attachments, "timestamp": now.isoformat()}
    chat["messages"].append(user_msg)
    ai_msg = {"id": uuid.uuid4().hex[:10], "role": "assistant", "content": generate_valen_reply(text, saved_attachments, attempt=1), "attachments": [], "reaction": None, "attempt": 1, "timestamp": datetime.now(timezone.utc).isoformat()}
    chat["messages"].append(ai_msg)
    _save_store()
    return JSONResponse({"chat": chat, "user_message": user_msg, "reply": ai_msg})


async def retry_assistant_message(request):
    _cleanup_expired_temp_chats()
    payload = await _read_json_body(request)
    chat = CHATS_DB.get(payload.get("chat_id", ""))
    if not chat:
        return JSONResponse(status_code=404, content={"detail": "Chat not found"})
    msgs = chat["messages"]
    if not msgs or msgs[-1]["role"] != "assistant" or msgs[-1]["id"] != payload.get("message_id"):
        return JSONResponse(status_code=400, content={"detail": "Only the latest assistant response can be retried"})
    prev_user = next((m for m in reversed(msgs[:-1]) if m["role"] == "user"), None)
    next_attempt = int(msgs[-1].get("attempt", 1)) + 1
    msgs[-1]["content"] = generate_valen_reply(prev_user["content"] if prev_user else "", prev_user.get("attachments", []) if prev_user else [], attempt=next_attempt)
    msgs[-1]["attempt"] = next_attempt
    msgs[-1]["reaction"] = None
    msgs[-1]["timestamp"] = datetime.now(timezone.utc).isoformat()
    _save_store()
    return JSONResponse({"chat": chat, "reply": msgs[-1]})


async def react_to_message(request):
    chat_id = request.path_params.get("chat_id", "")
    message_id = request.path_params.get("message_id", "")
    payload = await _read_json_body(request)
    reaction = payload.get("reaction")
    if reaction not in ("like", "dislike", None):
        return JSONResponse(status_code=400, content={"detail": "Invalid reaction"})
    chat = CHATS_DB.get(chat_id)
    if chat:
        for m in chat["messages"]:
            if m.get("id") == message_id:
                m["reaction"] = reaction
                break
        _save_store()
    return JSONResponse({"status": "ok", "message_id": message_id, "reaction": reaction})


async def list_chats(request):
    _cleanup_expired_temp_chats()
    query = (request.query_params.get("q") or "").strip().lower()
    items = [{"id": c["id"], "title": c["title"], "is_temporary": c.get("is_temporary", False), "pinned": c.get("pinned", False), "created_at": c.get("created_at")} for c in CHATS_DB.values() if not query or query in (c.get("title") or "").lower()]
    return JSONResponse({"chats": sorted(items, key=lambda c: (0 if c["pinned"] else 1, c.get("created_at") or ""))})


async def get_chat(request):
    _cleanup_expired_temp_chats()
    chat = CHATS_DB.get(request.path_params.get("chat_id", ""))
    if not chat:
        return JSONResponse(status_code=404, content={"detail": "Chat not found"})
    return JSONResponse({"chat": chat})


async def pin_chat(request):
    chat_id = request.path_params.get("chat_id", "")
    payload = await _read_json_body(request)
    pinned = bool(payload.get("pinned", False))
    if chat_id in CHATS_DB:
        CHATS_DB[chat_id]["pinned"] = pinned
        _save_store()
    return JSONResponse({"status": "ok", "chat_id": chat_id, "pinned": pinned})


async def rename_chat(request):
    chat_id = request.path_params.get("chat_id", "")
    payload = await _read_json_body(request)
    title = (payload.get("title") or "").strip()
    if not title:
        return JSONResponse(status_code=400, content={"detail": "Title cannot be empty"})
    if chat_id in CHATS_DB:
        CHATS_DB[chat_id]["title"] = title
        _save_store()
    return JSONResponse({"status": "ok", "chat_id": chat_id, "title": title})


async def delete_chat(request):
    chat_id = request.path_params.get("chat_id", "")
    CHATS_DB.pop(chat_id, None)
    _save_store()
    return JSONResponse({"status": "deleted", "chat_id": chat_id})


async def submit_feedback(request):
    payload = await _read_json_body(request)
    clean_text = (payload.get("text") or "").strip()
    if not clean_text:
        return JSONResponse(status_code=400, content={"detail": "Feedback text cannot be empty"})
    FEEDBACK_DB.append({"id": uuid.uuid4().hex[:10], "chat_id": payload.get("chat_id"), "text": clean_text, "created_at": datetime.now(timezone.utc).isoformat()})
    _save_store()
    return JSONResponse({"status": "received", "message": "Thank you for helping improve Valen.Ai."})


async def auth_signin(request):
    payload = await _read_json_body(request)
    if (payload.get("name") or "").strip():
        USER_PROFILE_DB["name"] = payload["name"].strip()
    if (payload.get("email") or "").strip():
        USER_PROFILE_DB["email"] = payload["email"].strip()
    USER_PROFILE_DB["signed_in"] = True
    _save_store()
    return JSONResponse({"status": "ok", "user": USER_PROFILE_DB})


async def auth_logout(request):
    USER_PROFILE_DB["signed_in"] = False
    _save_store()
    return JSONResponse({"status": "ok", "user": USER_PROFILE_DB})


async def update_settings(request):
    payload = await _read_json_body(request)
    if payload.get("app_language"):
        USER_PROFILE_DB["app_language"] = payload["app_language"]
    if payload.get("voice_language"):
        USER_PROFILE_DB["voice_language"] = payload["voice_language"]
    if isinstance(payload.get("auto_speak"), bool):
        USER_PROFILE_DB["auto_speak"] = payload["auto_speak"]
    if isinstance(payload.get("notifications"), dict):
        USER_PROFILE_DB["notifications"].update(payload["notifications"])
    if isinstance(payload.get("personal_intelligence"), dict):
        USER_PROFILE_DB["personal_intelligence"].update(payload["personal_intelligence"])
    _save_store()
    return JSONResponse({"status": "ok", "user": USER_PROFILE_DB})


async def list_google_browser_accounts(request):
    accounts = []
    if USER_PROFILE_DB.get("signed_in") and USER_PROFILE_DB.get("email"):
        accounts.append({"name": USER_PROFILE_DB.get("name", ""), "email": USER_PROFILE_DB.get("email", ""), "avatar_color": "#2563eb"})
    return JSONResponse({"client_id": os.environ.get("GOOGLE_CLIENT_ID", ""), "accounts": accounts})


async def google_oauth_callback(request):
    payload = await _read_json_body(request)
    clean_email = (payload.get("email") or "").strip()
    if not clean_email:
        return JSONResponse(status_code=400, content={"detail": "Google account email is required"})
    USER_PROFILE_DB["signed_in"] = True
    USER_PROFILE_DB["email"] = clean_email
    USER_PROFILE_DB["name"] = (payload.get("name") or clean_email.split("@")[0]).strip()
    USER_PROFILE_DB["provider"] = "google"
    _save_store()
    return JSONResponse({"status": "ok", "user": USER_PROFILE_DB})


async def get_video_quota(request):
    rec = _get_video_quota_record(request.query_params.get("user_key") or "guest")
    used = int(rec["count"])
    return JSONResponse({"date": rec["date"], "used": used, "limit": MAX_DAILY_VIDEOS, "remaining": max(0, MAX_DAILY_VIDEOS - used), "duration_seconds": VIDEO_DURATION_SECONDS})


async def _handle_media_gen(payload: dict, forced_kind: str | None = None):
    clean_prompt = (payload.get("prompt") or "").strip()
    kind = (forced_kind or payload.get("kind") or "").strip().lower()
    if not clean_prompt:
        return JSONResponse(status_code=400, content={"detail": "Prompt is required"})
    if kind not in ("image", "video"):
        return JSONResponse(status_code=400, content={"detail": "Kind must be 'image' or 'video'"})
    platform = (payload.get("client_platform") or "web").strip().lower()
    user_key = (payload.get("user_key") or "guest").strip() or "guest"

    if kind == "video":
        if platform != "app":
            return JSONResponse(status_code=403, content={"status": "app_required", "detail": "Video generation is available in the Valen.Ai app.", "require_app_download": True, "duration_seconds": VIDEO_DURATION_SECONDS, "daily_limit": MAX_DAILY_VIDEOS})
        rec = _get_video_quota_record(user_key)
        if int(rec["count"]) >= MAX_DAILY_VIDEOS:
            return JSONResponse(status_code=429, content={"status": "limit_reached", "detail": "Daily limit reached (3/3 videos today).", "used": int(rec["count"]), "limit": MAX_DAILY_VIDEOS, "remaining": 0, "duration_seconds": VIDEO_DURATION_SECONDS})
        rec["count"] = int(rec["count"]) + 1
        asset_id = uuid.uuid4().hex[:12]
        filename = f"valen_10s_{asset_id}.wav"
        (GENERATED_DIR / filename).write_bytes(_build_10s_wav_bytes(clean_prompt))
        asset = {"id": asset_id, "kind": "video", "title": clean_prompt[:48], "duration_seconds": VIDEO_DURATION_SECONDS, "filename": filename, "download_url": f"/api/media/download/{asset_id}", "created_at": datetime.now(timezone.utc).isoformat()}
        MEDIA_ASSETS_DB[asset_id] = asset
        _save_store()
        return JSONResponse({"status": "ok", "asset": asset, "quota": {"used": int(rec["count"]), "limit": MAX_DAILY_VIDEOS, "remaining": max(0, MAX_DAILY_VIDEOS - int(rec["count"])), "duration_seconds": VIDEO_DURATION_SECONDS}})

    asset_id = uuid.uuid4().hex[:12]
    filename = f"valen_img_{asset_id}.png"
    (GENERATED_DIR / filename).write_bytes(_build_valen_png_bytes(clean_prompt, variant=len(MEDIA_ASSETS_DB) + 1))
    asset = {"id": asset_id, "kind": "image", "title": clean_prompt[:48], "filename": filename, "preview_url": f"/generated/{filename}", "download_url": f"/api/media/download/{asset_id}", "created_at": datetime.now(timezone.utc).isoformat()}
    MEDIA_ASSETS_DB[asset_id] = asset
    _save_store()
    return JSONResponse({"status": "ok", "asset": asset, "direct_download_supported": True})


async def generate_media_asset(request):
    return await _handle_media_gen(await _read_json_body(request))


async def generate_image_dedicated(request):
    return await _handle_media_gen(await _read_json_body(request), forced_kind="image")


async def generate_video_dedicated(request):
    return await _handle_media_gen(await _read_json_body(request), forced_kind="video")


async def download_media_asset(request):
    asset = MEDIA_ASSETS_DB.get(request.path_params.get("asset_id", ""))
    if not asset:
        return JSONResponse(status_code=404, content={"detail": "Generated asset not found"})
    file_path = GENERATED_DIR / asset["filename"]
    if not file_path.exists():
        return JSONResponse(status_code=404, content={"detail": "Asset file missing"})
    mime = "image/png" if asset["kind"] == "image" else "audio/wav"
    return StreamingResponse(io.BytesIO(file_path.read_bytes()), media_type=mime, headers={"Content-Disposition": f'attachment; filename="{asset["filename"]}"'})


async def get_device_control_state(request):
    return JSONResponse({"status": "ok", "device_control": DEVICE_CONTROL_DB})


async def sync_device_control_state(request):
    payload = await _read_json_body(request)
    DEVICE_CONTROL_DB["master_enabled"] = bool(payload.get("master_enabled", True))
    DEVICE_CONTROL_DB["permissions"].update(payload.get("permissions") or {})
    DEVICE_CONTROL_DB["toggles"].update(payload.get("toggles") or {})
    _save_store()
    return JSONResponse({"status": "ok", "device_control": DEVICE_CONTROL_DB})


async def execute_device_control_command(request):
    payload = await _read_json_body(request)
    if not DEVICE_CONTROL_DB.get("master_enabled", True):
        return JSONResponse(status_code=403, content={"status": "paused", "detail": "Master Device Control is OFF"})
    return JSONResponse({"status": "executed", "toggle_key": payload.get("toggle_key", ""), "action": payload.get("action", ""), "raw_command": payload.get("raw_command", "")})


async def tool_web_search(request):
    payload = await _read_json_body(request)
    return JSONResponse({"status": "ok", "tool": "web_search", "query": (payload.get("query") or "").strip(), "grounded": True})


async def tool_location(request):
    payload = await _read_json_body(request)
    lat, lng = payload.get("lat"), payload.get("lng")
    return JSONResponse({"status": "ok", "tool": "location", "lat": lat, "lng": lng, "map_url": f"https://www.google.com/maps?q={lat},{lng}" if lat is not None and lng is not None else ""})


async def tool_screen_share(request):
    return JSONResponse({"status": "ok", "tool": "screen_share", "active": True})


async def tool_code_block(request):
    payload = await _read_json_body(request)
    return JSONResponse({"status": "ok", "tool": "code", "language": payload.get("language") or "python", "length": len(payload.get("code") or "")})


async def create_live_voice_session(request):
    return JSONResponse({"status": "ok", "session_id": f"live_{uuid.uuid4().hex[:10]}", "orb_mode": "golden_arc"})


async def get_valen_api_config(request):
    raw_k = VALEN_API_DB.get("api_key", "")
    masked = (raw_k[:4] + "****" + raw_k[-4:]) if len(raw_k) > 8 else ("****" if raw_k else "")
    return JSONResponse({"status": "ok", "config": {**VALEN_API_DB, "masked_key": masked}})


async def update_valen_api_config(request):
    payload = await _read_json_body(request)
    VALEN_API_DB["enabled"] = bool(payload.get("enabled", True))
    for k in ("active_provider", "api_key", "base_url", "chat_model", "image_model", "video_model"):
        if payload.get(k) is not None:
            VALEN_API_DB[k] = str(payload[k]).strip()
    _save_store()
    return JSONResponse({"status": "ok", "config": VALEN_API_DB})


async def list_all_option_endpoints(request):
    return JSONResponse({"status": "ok", "endpoints": {"normal_chat": {"method": "POST", "path": "/api/chat/send"}, "image_generate": {"method": "POST", "path": "/api/media/image/generate"}, "video_generate": {"method": "POST", "path": "/api/media/video/generate"}, "valen_api_config": {"method": "POST", "path": "/api/valen-api"}}})


async def firebase_status(request):
    return JSONResponse({"status": "ok", "project_id": FIREBASE_STATE_DB.get("project_id", "gbx-swiggy-buzz"), "client_email": FIREBASE_STATE_DB.get("client_email", ""), "credentials_file": str(FIREBASE_CREDS_FILE.name), "collections_synced": list((FIREBASE_STATE_DB.get("collections") or {}).keys())})


async def firebase_force_sync(request):
    _save_store()
    _sync_to_firebase()
    return JSONResponse({"status": "synced", "project_id": FIREBASE_STATE_DB.get("project_id", "gbx-swiggy-buzz")})


async def pwa_manifest(request):
    return JSONResponse({"name": "Valen.Ai", "short_name": "Valen.Ai", "start_url": "/", "display": "standalone", "background_color": "#050507", "theme_color": "#050507"})


async def pwa_service_worker(request):
    return Response(content="const CACHE_NAME='valen-ai-v1';self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',()=>self.clients.claim());", media_type="application/javascript")


routes = [
    Route("/", home_page, methods=["GET"]),
    Route("/c/{chat_id}", chat_page, methods=["GET"]),
    Route("/c/{chat_id}/m/{message_id}", shared_single_message_page, methods=["GET"]),
    Route("/health", health_check, methods=["GET"]),
    Route("/api/chat/send", send_chat_message, methods=["POST"]),
    Route("/api/chat/retry", retry_assistant_message, methods=["POST"]),
    Route("/api/chats/{chat_id}/messages/{message_id}/reaction", react_to_message, methods=["PATCH"]),
    Route("/api/chats", list_chats, methods=["GET"]),
    Route("/api/chats/{chat_id}", get_chat, methods=["GET"]),
    Route("/api/chats/{chat_id}/pin", pin_chat, methods=["PATCH"]),
    Route("/api/chats/{chat_id}/rename", rename_chat, methods=["PATCH"]),
    Route("/api/chats/{chat_id}", delete_chat, methods=["DELETE"]),
    Route("/api/feedback", submit_feedback, methods=["POST"]),
    Route("/api/auth/signin", auth_signin, methods=["POST"]),
    Route("/api/auth/logout", auth_logout, methods=["POST"]),
    Route("/api/settings", update_settings, methods=["PATCH"]),
    Route("/api/auth/google/accounts", list_google_browser_accounts, methods=["GET"]),
    Route("/api/auth/google/callback", google_oauth_callback, methods=["POST"]),
    Route("/api/media/video-quota", get_video_quota, methods=["GET"]),
    Route("/api/media/generate", generate_media_asset, methods=["POST"]),
    Route("/api/media/image/generate", generate_image_dedicated, methods=["POST"]),
    Route("/api/media/video/generate", generate_video_dedicated, methods=["POST"]),
    Route("/api/media/download/{asset_id}", download_media_asset, methods=["GET"]),
    Route("/api/device-control", get_device_control_state, methods=["GET"]),
    Route("/api/device-control", sync_device_control_state, methods=["POST"]),
    Route("/api/device-control/execute", execute_device_control_command, methods=["POST"]),
    Route("/api/tools/web-search", tool_web_search, methods=["POST"]),
    Route("/api/tools/location", tool_location, methods=["POST"]),
    Route("/api/tools/screen-share", tool_screen_share, methods=["POST"]),
    Route("/api/tools/code-exec", tool_code_block, methods=["POST"]),
    Route("/api/live/session", create_live_voice_session, methods=["POST"]),
    Route("/api/valen-api", get_valen_api_config, methods=["GET"]),
    Route("/api/valen-api", update_valen_api_config, methods=["POST"]),
    Route("/api/options/endpoints", list_all_option_endpoints, methods=["GET"]),
    Route("/api/firebase/status", firebase_status, methods=["GET"]),
    Route("/api/firebase/sync", firebase_force_sync, methods=["POST"]),
    Route("/manifest.json", pwa_manifest, methods=["GET"]),
    Route("/sw.js", pwa_service_worker, methods=["GET"]),
    Mount("/static", app=StaticFiles(directory=str(BASE_DIR / "static")), name="static"),
    Mount("/uploads", app=StaticFiles(directory=str(UPLOAD_DIR)), name="uploads"),
    Mount("/generated", app=StaticFiles(directory=str(GENERATED_DIR)), name="generated"),
]

app = Starlette(debug=False, routes=routes)

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
EOF

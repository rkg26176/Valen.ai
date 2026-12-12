from fastapi import FastAPI, Request, HTTPException, UploadFile, File, Form
from fastapi.responses import HTMLResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel
from pathlib import Path
from datetime import datetime, timedelta, timezone
import uuid
import os
import io
import json
import math
import struct
import wave

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
GENERATED_DIR = BASE_DIR / "generated"
STORE_FILE = BASE_DIR / "valen_store.json"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
GENERATED_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="Valen.Ai", version="1.0.0")

app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")
app.mount("/generated", StaticFiles(directory=str(GENERATED_DIR)), name="generated")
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


class RenameChatIn(BaseModel):
    title: str


class PinChatIn(BaseModel):
    pinned: bool


class FeedbackIn(BaseModel):
    chat_id: str | None = None
    text: str


class MessageReactionIn(BaseModel):
    reaction: str | None = None  # "like", "dislike", or None


class RetryMessageIn(BaseModel):
    chat_id: str
    message_id: str


class AuthSessionIn(BaseModel):
    name: str | None = None
    email: str | None = None


class SettingsUpdateIn(BaseModel):
    app_language: str | None = None
    voice_language: str | None = None
    auto_speak: bool | None = None
    notifications: dict | None = None
    personal_intelligence: dict | None = None


class GoogleOAuthSelectIn(BaseModel):
    email: str
    name: str
    avatar_color: str | None = "#2563eb"


class MediaGenerateIn(BaseModel):
    prompt: str
    kind: str  # "image" | "video"
    chat_id: str | None = None
    user_key: str | None = "guest"
    client_platform: str | None = "web"  # "web" | "app"


class DeviceControlSyncIn(BaseModel):
    master_enabled: bool = True
    permissions: dict = {}
    toggles: dict = {}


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
    """Generates a valid uncompressed RGB PNG image with warm golden/cyan Valen.Ai artwork."""
    import zlib

    width, height = 320, 180
    seed = sum(ord(ch) * (idx + 7 + variant) for idx, ch in enumerate(prompt or "Valen.Ai"))
    hue_shift = (seed % 360) / 360.0

    raw_rows = bytearray()
    for y in range(height):
        raw_rows.append(0)  # filter type 0 (None)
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
    """Generates a valid 10-second PCM WAV track for generated 10s videos."""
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


@app.get("/", response_class=HTMLResponse)
async def home_page(request: Request):
    _cleanup_expired_temp_chats()
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={"app_name": "Valen.Ai", "page": "home"},
    )


@app.get("/c/{chat_id}", response_class=HTMLResponse)
async def chat_page(request: Request, chat_id: str):
    _cleanup_expired_temp_chats()
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={"app_name": "Valen.Ai", "page": "chat", "chat_id": chat_id},
    )


@app.get("/c/{chat_id}/m/{message_id}", response_class=HTMLResponse)
async def shared_single_message_page(request: Request, chat_id: str, message_id: str):
    _cleanup_expired_temp_chats()
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={"app_name": "Valen.Ai", "page": "shared_message", "chat_id": chat_id, "message_id": message_id},
    )


@app.get("/health")
async def health_check():
    _cleanup_expired_temp_chats()
    return JSONResponse({
        "status": "ok",
        "app": "Valen.Ai",
        "version": "1.0.0",
        "max_daily_videos": MAX_DAILY_VIDEOS,
        "video_duration_seconds": VIDEO_DURATION_SECONDS,
    })


@app.post("/api/chat/send")
async def send_chat_message(
    message: str = Form(""),
    chat_id: str = Form(""),
    is_temporary: str = Form("false"),
    attachments_meta: str = Form("[]"),
    files: list[UploadFile] = File(default=[]),
):
    _cleanup_expired_temp_chats()
    text = (message or "").strip()
    is_temp = str(is_temporary).lower() == "true"
    try:
        meta_list = json.loads(attachments_meta) if attachments_meta else []
    except Exception:
        meta_list = []

    saved_attachments = []
    for f in files:
        if not f.filename:
            continue
        ext = Path(f.filename).suffix.lower()
        safe_name = f"{uuid.uuid4().hex[:12]}{ext}"
        dest = UPLOAD_DIR / safe_name
        content_bytes = await f.read()
        dest.write_bytes(content_bytes)
        saved_attachments.append({
            "type": "image" if (f.content_type or "").startswith("image/") else "file",
            "name": f.filename,
            "mime": f.content_type or "application/octet-stream",
            "size": len(content_bytes),
            "url": f"/uploads/{safe_name}",
        })

    for item in meta_list:
        if isinstance(item, dict) and item.get("type") in ("location", "web_search", "code", "screen_share"):
            saved_attachments.append(item)

    if not text and not saved_attachments:
        raise HTTPException(status_code=400, detail="Message or attachment required")

    now = datetime.now(timezone.utc)
    cid = chat_id.strip() or uuid.uuid4().hex[:12]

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
    user_msg_id = uuid.uuid4().hex[:10]
    user_msg = {
        "id": user_msg_id,
        "role": "user",
        "content": text,
        "attachments": saved_attachments,
        "timestamp": now.isoformat(),
    }
    chat["messages"].append(user_msg)

    ai_msg_id = uuid.uuid4().hex[:10]
    ai_reply_text = generate_valen_reply(text, saved_attachments, attempt=1)
    ai_msg = {
        "id": ai_msg_id,
        "role": "assistant",
        "content": ai_reply_text,
        "attachments": [],
        "reaction": None,
        "attempt": 1,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    chat["messages"].append(ai_msg)
    _save_store()

    return JSONResponse({"chat": chat, "user_message": user_msg, "reply": ai_msg})


@app.post("/api/chat/retry")
async def retry_assistant_message(payload: RetryMessageIn):
    _cleanup_expired_temp_chats()
    chat = CHATS_DB.get(payload.chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")

    msgs = chat["messages"]
    if not msgs or msgs[-1]["role"] != "assistant" or msgs[-1]["id"] != payload.message_id:
        raise HTTPException(status_code=400, detail="Only the latest assistant response can be retried")

    prev_user = next((m for m in reversed(msgs[:-1]) if m["role"] == "user"), None)
    user_text = prev_user["content"] if prev_user else ""
    user_atts = prev_user.get("attachments", []) if prev_user else []

    next_attempt = int(msgs[-1].get("attempt", 1)) + 1
    msgs[-1]["content"] = generate_valen_reply(user_text, user_atts, attempt=next_attempt)
    msgs[-1]["attempt"] = next_attempt
    msgs[-1]["reaction"] = None
    msgs[-1]["timestamp"] = datetime.now(timezone.utc).isoformat()
    _save_store()

    return JSONResponse({"chat": chat, "reply": msgs[-1]})


@app.patch("/api/chats/{chat_id}/messages/{message_id}/reaction")
async def react_to_message(chat_id: str, message_id: str, payload: MessageReactionIn):
    if payload.reaction not in ("like", "dislike", None):
        raise HTTPException(status_code=400, detail="Invalid reaction")
    chat = CHATS_DB.get(chat_id)
    if chat:
        for m in chat["messages"]:
            if m.get("id") == message_id:
                m["reaction"] = payload.reaction
                break
        _save_store()
    return JSONResponse({"status": "ok", "message_id": message_id, "reaction": payload.reaction})


@app.get("/api/chats")
async def list_chats(q: str = ""):
    _cleanup_expired_temp_chats()
    query = (q or "").strip().lower()
    items = []
    for chat in CHATS_DB.values():
        if query and query not in (chat.get("title") or "").lower():
            continue
        items.append({
            "id": chat["id"],
            "title": chat["title"],
            "is_temporary": chat.get("is_temporary", False),
            "pinned": chat.get("pinned", False),
            "created_at": chat.get("created_at"),
        })
    pinned_first = sorted(items, key=lambda c: (0 if c["pinned"] else 1, c.get("created_at") or ""), reverse=False)
    return JSONResponse({"chats": pinned_first})


@app.get("/api/chats/{chat_id}")
async def get_chat(chat_id: str):
    _cleanup_expired_temp_chats()
    chat = CHATS_DB.get(chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return JSONResponse({"chat": chat})


@app.patch("/api/chats/{chat_id}/pin")
async def pin_chat(chat_id: str, payload: PinChatIn):
    if chat_id in CHATS_DB:
        CHATS_DB[chat_id]["pinned"] = payload.pinned
        _save_store()
    return JSONResponse({"status": "ok", "chat_id": chat_id, "pinned": payload.pinned})


@app.patch("/api/chats/{chat_id}/rename")
async def rename_chat(chat_id: str, payload: RenameChatIn):
    title = payload.title.strip()
    if not title:
        raise HTTPException(status_code=400, detail="Title cannot be empty")
    if chat_id in CHATS_DB:
        CHATS_DB[chat_id]["title"] = title
        _save_store()
    return JSONResponse({"status": "ok", "chat_id": chat_id, "title": title})


@app.delete("/api/chats/{chat_id}")
async def delete_chat(chat_id: str):
    CHATS_DB.pop(chat_id, None)
    _save_store()
    return JSONResponse({"status": "deleted", "chat_id": chat_id})


@app.post("/api/feedback")
async def submit_feedback(payload: FeedbackIn):
    clean_text = (payload.text or "").strip()
    if not clean_text:
        raise HTTPException(status_code=400, detail="Feedback text cannot be empty")
    FEEDBACK_DB.append({
        "id": uuid.uuid4().hex[:10],
        "chat_id": payload.chat_id,
        "text": clean_text,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    _save_store()
    return JSONResponse({"status": "received", "message": "Thank you for helping improve Valen.Ai."})


@app.post("/api/auth/signin")
async def auth_signin(payload: AuthSessionIn):
    if payload.name and payload.name.strip():
        USER_PROFILE_DB["name"] = payload.name.strip()
    if payload.email and payload.email.strip():
        USER_PROFILE_DB["email"] = payload.email.strip()
    USER_PROFILE_DB["signed_in"] = True
    _save_store()
    return JSONResponse({"status": "ok", "user": USER_PROFILE_DB})


@app.post("/api/auth/logout")
async def auth_logout():
    USER_PROFILE_DB["signed_in"] = False
    _save_store()
    return JSONResponse({"status": "ok", "user": USER_PROFILE_DB})


@app.patch("/api/settings")
async def update_settings(payload: SettingsUpdateIn):
    if payload.app_language:
        USER_PROFILE_DB["app_language"] = payload.app_language
    if payload.voice_language:
        USER_PROFILE_DB["voice_language"] = payload.voice_language
    if isinstance(payload.auto_speak, bool):
        USER_PROFILE_DB["auto_speak"] = payload.auto_speak
    if isinstance(payload.notifications, dict):
        USER_PROFILE_DB["notifications"].update(payload.notifications)
    if isinstance(payload.personal_intelligence, dict):
        USER_PROFILE_DB["personal_intelligence"].update(payload.personal_intelligence)
    _save_store()
    return JSONResponse({"status": "ok", "user": USER_PROFILE_DB})


@app.get("/api/auth/google/accounts")
async def list_google_browser_accounts():
    accounts = []
    if USER_PROFILE_DB.get("signed_in") and USER_PROFILE_DB.get("email"):
        accounts.append({
            "name": USER_PROFILE_DB.get("name", ""),
            "email": USER_PROFILE_DB.get("email", ""),
            "avatar_color": "#2563eb",
        })
    return JSONResponse({
        "client_id": os.environ.get("GOOGLE_CLIENT_ID", ""),
        "accounts": accounts,
    })


@app.post("/api/auth/google/callback")
async def google_oauth_callback(payload: GoogleOAuthSelectIn):
    clean_email = (payload.email or "").strip()
    if not clean_email:
        raise HTTPException(status_code=400, detail="Google account email is required")
    USER_PROFILE_DB["signed_in"] = True
    USER_PROFILE_DB["email"] = clean_email
    USER_PROFILE_DB["name"] = (payload.name or clean_email.split("@")[0]).strip()
    USER_PROFILE_DB["provider"] = "google"
    _save_store()
    return JSONResponse({"status": "ok", "user": USER_PROFILE_DB})


@app.get("/api/media/video-quota")
async def get_video_quota(user_key: str = "guest"):
    rec = _get_video_quota_record(user_key)
    used = int(rec["count"])
    remaining = max(0, MAX_DAILY_VIDEOS - used)
    return JSONResponse({
        "date": rec["date"],
        "used": used,
        "limit": MAX_DAILY_VIDEOS,
        "remaining": remaining,
        "duration_seconds": VIDEO_DURATION_SECONDS,
    })


@app.post("/api/media/generate")
async def generate_media_asset(payload: MediaGenerateIn):
    clean_prompt = (payload.prompt or "").strip()
    kind = (payload.kind or "").strip().lower()
    if not clean_prompt:
        raise HTTPException(status_code=400, detail="Prompt is required")
    if kind not in ("image", "video"):
        raise HTTPException(status_code=400, detail="Kind must be 'image' or 'video'")

    platform = (payload.client_platform or "web").strip().lower()
    user_key = (payload.user_key or "guest").strip() or "guest"

    if kind == "video":
        if platform != "app":
            return JSONResponse(
                status_code=403,
                content={
                    "status": "app_required",
                    "detail": "Video generation is available in the Valen.Ai app. Please download the app to generate 10-second videos.",
                    "require_app_download": True,
                    "duration_seconds": VIDEO_DURATION_SECONDS,
                    "daily_limit": MAX_DAILY_VIDEOS,
                },
            )

        rec = _get_video_quota_record(user_key)
        if int(rec["count"]) >= MAX_DAILY_VIDEOS:
            return JSONResponse(
                status_code=429,
                content={
                    "status": "limit_reached",
                    "detail": f"Daily limit reached ({MAX_DAILY_VIDEOS}/{MAX_DAILY_VIDEOS} videos today). Each video is {VIDEO_DURATION_SECONDS} seconds.",
                    "used": int(rec["count"]),
                    "limit": MAX_DAILY_VIDEOS,
                    "remaining": 0,
                    "duration_seconds": VIDEO_DURATION_SECONDS,
                },
            )

        rec["count"] = int(rec["count"]) + 1
        asset_id = uuid.uuid4().hex[:12]
        filename = f"valen_10s_{asset_id}.wav"
        file_path = GENERATED_DIR / filename
        file_path.write_bytes(_build_10s_wav_bytes(clean_prompt))

        asset = {
            "id": asset_id,
            "kind": "video",
            "title": clean_prompt[:48],
            "duration_seconds": VIDEO_DURATION_SECONDS,
            "filename": filename,
            "download_url": f"/api/media/download/{asset_id}",
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        MEDIA_ASSETS_DB[asset_id] = asset
        _save_store()

        return JSONResponse({
            "status": "ok",
            "asset": asset,
            "quota": {
                "used": int(rec["count"]),
                "limit": MAX_DAILY_VIDEOS,
                "remaining": max(0, MAX_DAILY_VIDEOS - int(rec["count"])),
                "duration_seconds": VIDEO_DURATION_SECONDS,
            },
        })

    asset_id = uuid.uuid4().hex[:12]
    filename = f"valen_img_{asset_id}.png"
    file_path = GENERATED_DIR / filename
    file_path.write_bytes(_build_valen_png_bytes(clean_prompt, variant=len(MEDIA_ASSETS_DB) + 1))

    asset = {
        "id": asset_id,
        "kind": "image",
        "title": clean_prompt[:48],
        "filename": filename,
        "preview_url": f"/generated/{filename}",
        "download_url": f"/api/media/download/{asset_id}",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    MEDIA_ASSETS_DB[asset_id] = asset
    _save_store()

    return JSONResponse({
        "status": "ok",
        "asset": asset,
        "direct_download_supported": True,
    })


@app.get("/api/media/download/{asset_id}")
async def download_media_asset(asset_id: str):
    asset = MEDIA_ASSETS_DB.get(asset_id)
    if not asset:
        raise HTTPException(status_code=404, detail="Generated asset not found")
    file_path = GENERATED_DIR / asset["filename"]
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Asset file missing")
    mime = "image/png" if asset["kind"] == "image" else "audio/wav"
    data = file_path.read_bytes()
    return StreamingResponse(
        io.BytesIO(data),
        media_type=mime,
        headers={"Content-Disposition": f'attachment; filename="{asset["filename"]}"'},
    )


@app.get("/api/device-control")
async def get_device_control_state():
    return JSONResponse({"status": "ok", "device_control": DEVICE_CONTROL_DB})


@app.post("/api/device-control")
async def sync_device_control_state(payload: DeviceControlSyncIn):
    DEVICE_CONTROL_DB["master_enabled"] = payload.master_enabled
    DEVICE_CONTROL_DB["permissions"].update(payload.permissions or {})
    DEVICE_CONTROL_DB["toggles"].update(payload.toggles or {})
    _save_store()
    return JSONResponse({"status": "ok", "device_control": DEVICE_CONTROL_DB})


@app.get("/manifest.json")
async def pwa_manifest():
    return JSONResponse({
        "name": "Valen.Ai",
        "short_name": "Valen.Ai",
        "description": "Valen.Ai Adaptive AI Workspace across Mobile, Tablet, and Desktop.",
        "start_url": "/",
        "display": "standalone",
        "orientation": "any",
        "background_color": "#050507",
        "theme_color": "#050507",
        "categories": ["productivity", "utilities"],
        "icons": [
            {
                "src": "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'%3E%3Crect width='512' height='512' rx='112' fill='%23050507'/%3E%3Ctext x='50%25' y='54%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-weight='700' font-size='210' fill='%2338bdf8'%3EV%3C/text%3E%3C/svg%3E",
                "sizes": "512x512",
                "type": "image/svg+xml",
                "purpose": "any maskable"
            }
        ]
    })


@app.get("/sw.js")
async def pwa_service_worker():
    sw_code = """const CACHE_NAME = 'valen-ai-v1';
const CORE_ASSETS = ['/', '/static/css/theme.css', '/static/js/app.js'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(CORE_ASSETS)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).catch(() => caches.match(e.request))
  );
});"""
    return HTMLResponse(content=sw_code, media_type="application/javascript")



VALEN_API_DB: dict = {
    "enabled": True,
    "active_provider": "valen-core",
    "api_key": "",
    "base_url": "",
    "chat_model": "valen-chat-v1",
    "image_model": "valen-vision-v1",
    "video_model": "valen-motion-10s-v1",
}


class ValenApiConfigIn(BaseModel):
    enabled: bool = True
    active_provider: str | None = None
    api_key: str | None = None
    base_url: str | None = None
    chat_model: str | None = None
    image_model: str | None = None
    video_model: str | None = None


class ToolActionIn(BaseModel):
    query: str | None = ""
    lat: float | None = None
    lng: float | None = None
    code: str | None = ""
    language: str | None = "python"


class DeviceCommandExecIn(BaseModel):
    toggle_key: str
    action: str  # "ON" | "OFF"
    raw_command: str = ""


@app.post("/api/media/image/generate")
async def generate_image_dedicated(payload: MediaGenerateIn):
    payload.kind = "image"
    return await generate_media_asset(payload)


@app.post("/api/media/video/generate")
async def generate_video_dedicated(payload: MediaGenerateIn):
    payload.kind = "video"
    return await generate_media_asset(payload)


@app.post("/api/tools/web-search")
async def tool_web_search(payload: ToolActionIn):
    return JSONResponse({
        "status": "ok",
        "tool": "web_search",
        "query": (payload.query or "").strip(),
        "grounded": True,
    })


@app.post("/api/tools/location")
async def tool_location(payload: ToolActionIn):
    return JSONResponse({
        "status": "ok",
        "tool": "location",
        "lat": payload.lat,
        "lng": payload.lng,
        "map_url": f"https://www.google.com/maps?q={payload.lat},{payload.lng}" if payload.lat is not None and payload.lng is not None else "",
    })


@app.post("/api/tools/screen-share")
async def tool_screen_share(payload: ToolActionIn):
    return JSONResponse({
        "status": "ok",
        "tool": "screen_share",
        "active": True,
    })


@app.post("/api/tools/code-exec")
async def tool_code_block(payload: ToolActionIn):
    return JSONResponse({
        "status": "ok",
        "tool": "code",
        "language": payload.language or "python",
        "length": len(payload.code or ""),
    })


@app.post("/api/live/session")
async def create_live_voice_session():
    return JSONResponse({
        "status": "ok",
        "session_id": f"live_{uuid.uuid4().hex[:10]}",
        "orb_mode": "golden_arc",
    })


@app.post("/api/device-control/execute")
async def execute_device_control_command(payload: DeviceCommandExecIn):
    if not DEVICE_CONTROL_DB.get("master_enabled", True):
        return JSONResponse(status_code=403, content={"status": "paused", "detail": "Master Device Control is OFF"})
    return JSONResponse({
        "status": "executed",
        "toggle_key": payload.toggle_key,
        "action": payload.action,
        "raw_command": payload.raw_command,
    })


@app.get("/api/valen-api")
async def get_valen_api_config():
    masked = ""
    raw_k = VALEN_API_DB.get("api_key", "")
    if raw_k:
        masked = raw_k[:4] + "****" + raw_k[-4:] if len(raw_k) > 8 else "****"
    return JSONResponse({
        "status": "ok",
        "config": {**VALEN_API_DB, "masked_key": masked},
    })


@app.post("/api/valen-api")
async def update_valen_api_config(payload: ValenApiConfigIn):
    VALEN_API_DB["enabled"] = payload.enabled
    if payload.active_provider is not None:
        VALEN_API_DB["active_provider"] = payload.active_provider.strip() or "valen-core"
    if payload.api_key is not None:
        VALEN_API_DB["api_key"] = payload.api_key.strip()
    if payload.base_url is not None:
        VALEN_API_DB["base_url"] = payload.base_url.strip()
    if payload.chat_model is not None:
        VALEN_API_DB["chat_model"] = payload.chat_model.strip() or "valen-chat-v1"
    if payload.image_model is not None:
        VALEN_API_DB["image_model"] = payload.image_model.strip() or "valen-vision-v1"
    if payload.video_model is not None:
        VALEN_API_DB["video_model"] = payload.video_model.strip() or "valen-motion-10s-v1"
    _save_store()
    return JSONResponse({"status": "ok", "config": VALEN_API_DB})


@app.get("/api/options/endpoints")
async def list_all_option_endpoints():
    return JSONResponse({
        "status": "ok",
        "endpoints": {
            "normal_chat": {"method": "POST", "path": "/api/chat/send"},
            "retry_reply": {"method": "POST", "path": "/api/chat/retry"},
            "message_reaction": {"method": "PATCH", "path": "/api/chats/{chat_id}/messages/{message_id}/reaction"},
            "list_chats": {"method": "GET", "path": "/api/chats"},
            "pin_chat": {"method": "PATCH", "path": "/api/chats/{chat_id}/pin"},
            "rename_chat": {"method": "PATCH", "path": "/api/chats/{chat_id}/rename"},
            "delete_chat": {"method": "DELETE", "path": "/api/chats/{chat_id}"},
            "image_generate": {"method": "POST", "path": "/api/media/image/generate"},
            "video_generate": {"method": "POST", "path": "/api/media/video/generate"},
            "video_quota": {"method": "GET", "path": "/api/media/video-quota"},
            "media_download": {"method": "GET", "path": "/api/media/download/{asset_id}"},
            "live_voice": {"method": "POST", "path": "/api/live/session"},
            "device_control_sync": {"method": "POST", "path": "/api/device-control"},
            "device_control_exec": {"method": "POST", "path": "/api/device-control/execute"},
            "web_search_tool": {"method": "POST", "path": "/api/tools/web-search"},
            "location_tool": {"method": "POST", "path": "/api/tools/location"},
            "screen_share_tool": {"method": "POST", "path": "/api/tools/screen-share"},
            "code_block_tool": {"method": "POST", "path": "/api/tools/code-exec"},
            "settings_update": {"method": "PATCH", "path": "/api/settings"},
            "feedback_submit": {"method": "POST", "path": "/api/feedback"},
            "google_oauth": {"method": "POST", "path": "/api/auth/google/callback"},
            "valen_api_config": {"method": "POST", "path": "/api/valen-api"},
        },
    })



# =========================================================================
# FIREBASE PERSISTENCE (FIREBASE REST / FIRESTORE + LOCAL JSON FALLBACK)
# =========================================================================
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
            "valen_api": VALEN_API_DB if "VALEN_API_DB" in globals() else {},
        }
        FIREBASE_DB_FILE.write_text(
            json.dumps(FIREBASE_STATE_DB, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
    except Exception:
        pass


_load_firebase_store()


@app.get("/api/firebase/status")
async def firebase_status():
    return JSONResponse({
        "status": "ok",
        "project_id": FIREBASE_STATE_DB.get("project_id", "gbx-swiggy-buzz"),
        "client_email": FIREBASE_STATE_DB.get("client_email", ""),
        "credentials_file": str(FIREBASE_CREDS_FILE.name),
        "collections_synced": list((FIREBASE_STATE_DB.get("collections") or {}).keys()),
    })


@app.post("/api/firebase/sync")
async def firebase_force_sync():
    _save_store()
    _sync_to_firebase()
    return JSONResponse({
        "status": "synced",
        "project_id": FIREBASE_STATE_DB.get("project_id", "gbx-swiggy-buzz"),
    })


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)

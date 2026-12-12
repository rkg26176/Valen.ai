document.addEventListener("DOMContentLoaded", () => {
  const brandMark = document.getElementById("brand-mark");
  const backdrop = document.getElementById("brand-backdrop");
  const menuBtn = document.getElementById("menu-toggle-btn");
  const headerRight = document.getElementById("header-actions");

  const chatModeBtn = document.getElementById("chat-mode-btn");
  const themeToggleBtn = document.getElementById("theme-toggle-btn");
  const iconSun = document.getElementById("icon-sun");
  const iconMoon = document.getElementById("icon-moon");

  const threeDotBtn = document.getElementById("three-dot-btn");
  const threeDotDropdown = document.getElementById("three-dot-dropdown");
  const pinLabel = document.getElementById("pin-label");
  const pinIconNormal = document.getElementById("pin-icon-normal");
  const pinIconSlashed = document.getElementById("pin-icon-slashed");

  const statusStrip = document.getElementById("status-strip");
  const tempBadge = document.getElementById("temp-badge");
  const pinBadge = document.getElementById("pin-badge");
  const emptySubtitle = document.getElementById("empty-subtitle");

  const chatForm = document.getElementById("chat-form");
  const chatInput = document.getElementById("chat-input");
  const fadedWatermark = document.getElementById("faded-watermark");
  const voiceWaveBox = document.getElementById("voice-wave-box");
  const waveBars = voiceWaveBox ? Array.from(voiceWaveBox.querySelectorAll(".wave-bar")) : [];

  const micBtn = document.getElementById("composer-mic-btn");
  const micIconDefault = document.getElementById("mic-icon-default");
  const micIconStop = document.getElementById("mic-icon-stop");
  const liveBtn = document.getElementById("composer-live-btn");
  const sendBtn = document.getElementById("composer-send-btn");

  const plusBtn = document.getElementById("composer-plus-btn");
  const plusSheetBackdrop = document.getElementById("plus-sheet-backdrop");
  const plusBottomSheet = document.getElementById("plus-bottom-sheet");
  const attachmentTray = document.getElementById("attachment-tray");
  const inputCamera = document.getElementById("input-camera");
  const inputPhotos = document.getElementById("input-photos");
  const inputFiles = document.getElementById("input-files");

  const cameraModal = document.getElementById("camera-modal-backdrop");
  const cameraVideo = document.getElementById("camera-video");
  const cameraCanvas = document.getElementById("camera-canvas");
  const cameraSwitchBtn = document.getElementById("camera-switch-btn");
  const cameraSnapBtn = document.getElementById("camera-snap-btn");
  const cameraCloseBtn = document.getElementById("camera-close-btn");

  const emptyState = document.getElementById("empty-state");
  const chatFeed = document.getElementById("chat-feed");
  const toastEl = document.getElementById("valen-toast");

  const modalBackdrop = document.getElementById("valen-modal-backdrop");
  const modalTitle = document.getElementById("modal-title");
  const modalDesc = document.getElementById("modal-desc");
  const modalInput = document.getElementById("modal-input");
  const modalTextarea = document.getElementById("modal-textarea");
  const modalCancelBtn = document.getElementById("modal-cancel-btn");
  const modalConfirmBtn = document.getElementById("modal-confirm-btn");

  let state = {
    chatId: null,
    title: "New Chat",
    isTemporary: false,
    pinned: false,
    messages: [],
    attachments: [],
  };

  let cameraStream = null;
  let facingMode = "environment";
  let activeSpeakingBtn = null;

  // Voice Dictation & Real-Time Audio Waveform State
  let isRecordingVoice = false;
  let recognition = null;
  let capturedSpeechText = "";
  let baseTextBeforeDictation = "";
  let audioCtx = null;
  let analyser = null;
  let micMediaStream = null;
  let waveRafId = null;

  let toastTimer = null;
  const showToast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2500);
  };

  const stopActiveSpeech = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (activeSpeakingBtn) {
      activeSpeakingBtn.classList.remove("is-speaking");
      activeSpeakingBtn = null;
    }
  };

  const speakResponseText = (text, btnEl) => {
    if (!("speechSynthesis" in window)) {
      showToast("Voice playback is not supported on this browser");
      return;
    }
    const wasSameBtn = activeSpeakingBtn === btnEl;
    stopActiveSpeech();
    if (wasSameBtn) return;

    const cleanText = (text || "").replace(/```[\s\S]*?```/g, "Code snippet.").trim();
    if (!cleanText) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice =
      voices.find((v) => /hi-IN|en-IN/i.test(v.lang)) ||
      voices.find((v) => /en/i.test(v.lang)) ||
      voices[0];
    if (preferredVoice) utterance.voice = preferredVoice;
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    btnEl.classList.add("is-speaking");
    activeSpeakingBtn = btnEl;

    utterance.onend = () => {
      btnEl.classList.remove("is-speaking");
      if (activeSpeakingBtn === btnEl) activeSpeakingBtn = null;
    };
    utterance.onerror = () => {
      btnEl.classList.remove("is-speaking");
      if (activeSpeakingBtn === btnEl) activeSpeakingBtn = null;
    };

    window.speechSynthesis.speak(utterance);
  };

  if ("speechSynthesis" in window) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
  }

  const runSplashDockSequence = () => {
    if (!brandMark || !menuBtn || !backdrop) return;

    setTimeout(() => {
      const btnRect = menuBtn.getBoundingClientRect();
      const brandRect = brandMark.getBoundingClientRect();
      const finalWidth = brandRect.width / 2.25;
      const targetCenterX = btnRect.right + 10 + finalWidth / 2;
      const targetCenterY = btnRect.top + btnRect.height / 2;

      brandMark.classList.remove("is-splashing");
      brandMark.classList.add("is-docking");

      brandMark.style.left = `${window.innerWidth / 2}px`;
      brandMark.style.top = `${window.innerHeight / 2}px`;
      brandMark.style.transform = "translate(-50%, -50%) scale(2.25)";

      void brandMark.offsetWidth;

      brandMark.style.left = `${targetCenterX}px`;
      brandMark.style.top = `${targetCenterY}px`;
      brandMark.style.transform = "translate(-50%, -50%) scale(1)";

      backdrop.classList.add("is-hidden");
      menuBtn.classList.add("is-visible");
      if (headerRight) headerRight.classList.add("is-visible");

      setTimeout(() => {
        brandMark.classList.remove("is-docking");
        brandMark.classList.add("is-pinned");
        brandMark.style.left = "";
        brandMark.style.top = "";
        brandMark.style.transform = "";
        backdrop.remove();
      }, 570);
    }, 980);
  };

  runSplashDockSequence();

  const applyTheme = (theme) => {
    document.body.setAttribute("data-theme", theme);
    localStorage.setItem("valen_theme", theme);
    if (theme === "light") {
      iconSun.classList.remove("hidden");
      iconMoon.classList.add("hidden");
    } else {
      iconSun.classList.add("hidden");
      iconMoon.classList.remove("hidden");
    }
  };

  applyTheme(localStorage.getItem("valen_theme") || "dark");

  themeToggleBtn?.addEventListener("click", () => {
    const next = document.body.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
  });

  const syncStatusBadges = () => {
    tempBadge.classList.toggle("hidden", !state.isTemporary);
    pinBadge.classList.toggle("hidden", !state.pinned);

    pinLabel.textContent = state.pinned ? "Unpin" : "Pin";
    pinIconNormal.classList.toggle("hidden", state.pinned);
    pinIconSlashed.classList.toggle("hidden", !state.pinned);

    const hasAnyBadge = state.isTemporary || state.pinned;
    statusStrip.classList.toggle("hidden", !hasAnyBadge);

    if (state.isTemporary) {
      chatModeBtn.classList.remove("mode-permanent");
      chatModeBtn.classList.add("mode-temp");
      chatModeBtn.title = "24h Temporary Chat Active (Click for Permanent Chat)";
      emptySubtitle.textContent = "Temporary chat active — auto-deletes after 24 hours.";
    } else {
      chatModeBtn.classList.remove("mode-temp");
      chatModeBtn.classList.add("mode-permanent");
      chatModeBtn.title = "Permanent Chat Active (Click for 24h Temporary Chat)";
      emptySubtitle.textContent = "Permanent chat active. Ask anything to begin.";
    }
  };

  syncStatusBadges();

  chatModeBtn?.addEventListener("click", () => {
    stopActiveSpeech();
    if (isRecordingVoice) stopVoiceRecording(false);
    state.isTemporary = !state.isTemporary;
    state.chatId = null;
    state.title = "New Chat";
    state.messages = [];
    state.pinned = false;
    chatFeed.innerHTML = "";
    chatFeed.classList.add("hidden");
    emptyState.classList.remove("hidden");
    syncStatusBadges();
    syncHeaderActionVisibility();
    showToast(state.isTemporary ? "Temporary chat (24h)" : "Permanent chat mode");
  });

  menuBtn?.addEventListener("click", () => {
    const expanded = menuBtn.getAttribute("aria-expanded") === "true";
    menuBtn.setAttribute("aria-expanded", String(!expanded));
    document.dispatchEvent(new CustomEvent("valen:toggle-sidebar", { detail: { open: !expanded } }));
  });

  const openPlusSheet = () => {
    threeDotDropdown?.classList.remove("is-open");
    threeDotBtn?.setAttribute("aria-expanded", "false");
    plusSheetBackdrop?.classList.remove("hidden");
    plusBottomSheet?.classList.add("is-open");
    plusBtn?.setAttribute("aria-expanded", "true");
  };

  const closePlusSheet = () => {
    plusBottomSheet?.classList.remove("is-open");
    plusSheetBackdrop?.classList.add("hidden");
    plusBtn?.setAttribute("aria-expanded", "false");
  };

  const closeAllPopups = () => {
    threeDotDropdown?.classList.remove("is-open");
    threeDotBtn?.setAttribute("aria-expanded", "false");
    closePlusSheet();
  };

  threeDotBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    const willOpen = !threeDotDropdown.classList.contains("is-open");
    closeAllPopups();
    if (willOpen) {
      threeDotDropdown.classList.add("is-open");
      threeDotBtn.setAttribute("aria-expanded", "true");
    }
  });

  plusBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = plusBottomSheet?.classList.contains("is-open");
    if (isOpen) {
      closePlusSheet();
    } else {
      openPlusSheet();
    }
  });

  plusSheetBackdrop?.addEventListener("click", closePlusSheet);
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".menu-wrapper")) {
      threeDotDropdown?.classList.remove("is-open");
      threeDotBtn?.setAttribute("aria-expanded", "false");
    }
  });

  const openModal = ({ title, desc, showInput = false, inputVal = "", showTextarea = false, confirmText = "Confirm", onConfirm }) => {
    modalTitle.textContent = title;
    modalDesc.textContent = desc;
    modalInput.classList.toggle("hidden", !showInput);
    modalTextarea.classList.toggle("hidden", !showTextarea);
    modalInput.value = inputVal;
    modalTextarea.value = "";
    modalConfirmBtn.textContent = confirmText;
    modalBackdrop.classList.remove("hidden");

    const cleanup = () => {
      modalBackdrop.classList.add("hidden");
      modalConfirmBtn.onclick = null;
      modalCancelBtn.onclick = null;
    };

    modalCancelBtn.onclick = cleanup;
    modalConfirmBtn.onclick = () => {
      onConfirm?.(showInput ? modalInput.value : modalTextarea.value);
      cleanup();
    };
  };

  threeDotDropdown?.addEventListener("click", async (e) => {
    const item = e.target.closest(".dropdown-item");
    if (!item) return;
    const action = item.dataset.action;
    closeAllPopups();

    if (action === "share") {
      const cid = state.chatId || "session";
      const fullChatUrl = `${window.location.origin}/c/${cid}`;
      try {
        await navigator.clipboard.writeText(fullChatUrl);
        showToast("Full chat link copied to clipboard");
      } catch {
        showToast(`Full chat link: ${fullChatUrl}`);
      }
    } else if (action === "pin") {
      state.pinned = !state.pinned;
      syncStatusBadges();
    syncHeaderActionVisibility();
      if (state.chatId) {
        fetch(`/api/chats/${state.chatId}/pin`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pinned: state.pinned }),
        }).catch(() => {});
      }
      showToast(state.pinned ? "Chat pinned" : "Chat unpinned");
    } else if (action === "rename") {
      openModal({
        title: "Rename Chat",
        desc: "Enter a custom name for this conversation.",
        showInput: true,
        inputVal: state.title,
        confirmText: "Save",
        onConfirm: (val) => {
          const clean = val.trim();
          if (!clean) return;
          state.title = clean;
          if (state.chatId) {
            fetch(`/api/chats/${state.chatId}/rename`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ title: clean }),
            }).catch(() => {});
          }
          showToast(`Renamed to "${clean}"`);
        },
      });
    } else if (action === "help") {
      openModal({
        title: "Valen.Ai Help",
        desc: "Tap the dashed/solid pencil circle at top-right to switch Permanent vs 24h Temporary chats. Tap Mic to dictate in Hindi, Hinglish, or English with live sound waves, then tap the stop box to review or Send immediately.",
        confirmText: "Got it",
      });
    } else if (action === "feedback") {
      openModal({
        title: "Send Feedback",
        desc: "Tell us what to improve or add in Valen.Ai.",
        showTextarea: true,
        confirmText: "Submit",
        onConfirm: (text) => {
          if (!text.trim()) return;
          fetch("/api/feedback", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chat_id: state.chatId, text }),
          }).catch(() => {});
          showToast("Feedback submitted");
        },
      });
    } else if (action === "delete") {
      openModal({
        title: "Delete Chat?",
        desc: "This conversation will be permanently removed.",
        confirmText: "Delete",
        onConfirm: () => {
          stopActiveSpeech();
          if (isRecordingVoice) stopVoiceRecording(false);
          if (state.chatId) {
            fetch(`/api/chats/${state.chatId}`, { method: "DELETE" }).catch(() => {});
          }
          state = { chatId: null, title: "New Chat", isTemporary: state.isTemporary, pinned: false, messages: [], attachments: [] };
          renderAttachmentTray();
          chatFeed.innerHTML = "";
          chatFeed.classList.add("hidden");
          emptyState.classList.remove("hidden");
          syncStatusBadges();
    syncHeaderActionVisibility();
          showToast("Chat deleted");
        },
      });
    }
  });

  // Composer State Sync:
  // - Mic button ALWAYS stays visible (both when input is empty AND while typing)
  // - When recording: Mic turns into Stop Box, 'Ask Valen' hides & 10-bar Sound Wave appears, Live button turns into Send button
  // - When not recording:
  //     * If input has text or attachments: [Mic] + [Send]
  //     * If input is empty: [Mic] + [Live]
  const syncComposerState = () => {
    const hasText = chatInput.value.length > 0;
    const canSend = chatInput.value.trim().length > 0 || state.attachments.length > 0;

    if (isRecordingVoice) {
      fadedWatermark.classList.add("is-hidden");
      voiceWaveBox.classList.remove("hidden");
      chatInput.classList.add("is-hidden-while-recording");

      micBtn.classList.remove("hidden");
      micBtn.classList.add("is-recording");
      micBtn.title = "Pause / Stop Voice Input";
      micBtn.setAttribute("aria-label", "Pause or stop voice input");
      micIconDefault.classList.add("hidden");
      micIconStop.classList.remove("hidden");

      liveBtn.classList.add("hidden");
      sendBtn.classList.remove("hidden");
    } else {
      voiceWaveBox.classList.add("hidden");
      chatInput.classList.remove("is-hidden-while-recording");
      fadedWatermark.classList.toggle("is-hidden", hasText);

      micBtn.classList.remove("hidden");
      micBtn.classList.remove("is-recording");
      micBtn.title = "Voice Input";
      micBtn.setAttribute("aria-label", "Voice input");
      micIconDefault.classList.remove("hidden");
      micIconStop.classList.add("hidden");

      if (canSend) {
        liveBtn.classList.add("hidden");
        sendBtn.classList.remove("hidden");
      } else {
        sendBtn.classList.add("hidden");
        liveBtn.classList.remove("hidden");
      }
    }

    chatInput.style.height = "auto";
    chatInput.style.height = `${Math.min(chatInput.scrollHeight, 132)}px`;
  };

  // Real-Time Audio Level Visualizer (10 bars reacting to microphone volume)
  const stopWaveformAudio = () => {
    if (waveRafId) {
      cancelAnimationFrame(waveRafId);
      waveRafId = null;
    }
    if (micMediaStream) {
      micMediaStream.getTracks().forEach((t) => t.stop());
      micMediaStream = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
    analyser = null;
    waveBars.forEach((bar) => {
      bar.style.height = "5px";
    });
  };

  const startWaveformAudio = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      micMediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioContextCls = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCls) return;
      audioCtx = new AudioContextCls();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      const source = audioCtx.createMediaStreamSource(micMediaStream);
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const barWeights = [0.55, 0.8, 1.0, 0.75, 1.15, 0.95, 1.1, 0.7, 0.85, 0.5];

      const animateWave = () => {
        if (!isRecordingVoice || !analyser) return;
        analyser.getByteFrequencyData(dataArray);
        waveBars.forEach((bar, i) => {
          const binIdx = Math.min(dataArray.length - 1, i + 1);
          const norm = dataArray[binIdx] / 255;
          const heightPx = Math.max(4, Math.min(22, Math.round(4 + norm * 20 * barWeights[i % barWeights.length])));
          bar.style.height = `${heightPx}px`;
        });
        waveRafId = requestAnimationFrame(animateWave);
      };
      waveRafId = requestAnimationFrame(animateWave);
    } catch {
      // Fallback gentle reactive wave if mic stream is blocked in sandboxed iframe
      let phase = 0;
      const animateFallback = () => {
        if (!isRecordingVoice) return;
        phase += 0.16;
        waveBars.forEach((bar, i) => {
          const val = (Math.sin(phase + i * 0.75) + 1) / 2;
          bar.style.height = `${Math.round(5 + val * 14)}px`;
        });
        waveRafId = requestAnimationFrame(animateFallback);
      };
      waveRafId = requestAnimationFrame(animateFallback);
    }
  };

  const stopVoiceRecording = (commitToInput = true) => {
    if (!isRecordingVoice) return;
    isRecordingVoice = false;

    if (recognition) {
      try {
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.stop();
      } catch {}
      recognition = null;
    }

    stopWaveformAudio();

    if (commitToInput) {
      const spoken = capturedSpeechText.trim();
      if (spoken) {
        const prefix = baseTextBeforeDictation.trim();
        chatInput.value = prefix ? `${prefix} ${spoken}` : spoken;
      }
      syncComposerState();
      chatInput.focus();
    } else {
      syncComposerState();
    }
  };

  const startVoiceRecording = () => {
    stopActiveSpeech();
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast("Voice typing is not supported on this browser");
      return;
    }

    baseTextBeforeDictation = chatInput.value;
    capturedSpeechText = "";
    isRecordingVoice = true;
    syncComposerState();
    startWaveformAudio();

    recognition = new SpeechRec();
    recognition.lang = getLangEntry(activeAppLanguage).speech || "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;

    let finalTranscript = "";

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += piece + " ";
        } else {
          interim += piece;
        }
      }
      capturedSpeechText = `${finalTranscript}${interim}`.trim();
      const prefix = baseTextBeforeDictation.trim();
      chatInput.value = capturedSpeechText
        ? (prefix ? `${prefix} ${capturedSpeechText}` : capturedSpeechText)
        : baseTextBeforeDictation;
    };

    recognition.onerror = (e) => {
      if (e.error === "not-allowed") {
        showToast("Microphone permission denied");
        stopVoiceRecording(false);
      }
    };

    recognition.onend = () => {
      if (isRecordingVoice) {
        stopVoiceRecording(true);
      }
    };

    try {
      recognition.start();
    } catch {
      stopVoiceRecording(false);
    }
  };

  micBtn?.addEventListener("click", () => {
    if (isRecordingVoice) {
      stopVoiceRecording(true);
    } else {
      startVoiceRecording();
    }
  });

  const renderAttachmentTray = () => {
    attachmentTray.innerHTML = "";
    if (state.attachments.length === 0) {
      attachmentTray.classList.add("hidden");
      syncComposerState();
      return;
    }

    attachmentTray.classList.remove("hidden");
    state.attachments.forEach((att) => {
      const chip = document.createElement("div");
      chip.className = "tray-chip";

      if (att.previewUrl) {
        const img = document.createElement("img");
        img.src = att.previewUrl;
        img.alt = att.name;
        chip.appendChild(img);
      }

      const label = document.createElement("span");
      label.className = "tray-chip-text";
      label.textContent = att.name;
      chip.appendChild(label);

      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "tray-chip-remove";
      rmBtn.setAttribute("aria-label", "Remove attachment");
      rmBtn.textContent = "×";
      rmBtn.addEventListener("click", () => {
        if (att.previewUrl) URL.revokeObjectURL(att.previewUrl);
        state.attachments = state.attachments.filter((item) => item.id !== att.id);
        renderAttachmentTray();
      });
      chip.appendChild(rmBtn);

      attachmentTray.appendChild(chip);
    });

    syncComposerState();
  };

  const addFileAttachment = (file, forceImage = false) => {
    const isImg = forceImage || file.type.startsWith("image/");
    const previewUrl = isImg ? URL.createObjectURL(file) : null;
    state.attachments.push({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type: isImg ? "image" : "file",
      name: file.name,
      detail: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      previewUrl,
      file,
    });
    renderAttachmentTray();
  };

  const stopCameraStream = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      cameraStream = null;
    }
    cameraVideo.srcObject = null;
  };

  const startLiveCamera = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      inputCamera.click();
      return;
    }
    try {
      stopCameraStream();
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode },
        audio: false,
      });
      cameraVideo.srcObject = cameraStream;
      cameraModal.classList.remove("hidden");
    } catch {
      inputCamera.click();
    }
  };

  cameraSwitchBtn?.addEventListener("click", () => {
    facingMode = facingMode === "environment" ? "user" : "environment";
    startLiveCamera();
  });

  cameraCloseBtn?.addEventListener("click", () => {
    stopCameraStream();
    cameraModal.classList.add("hidden");
  });

  cameraSnapBtn?.addEventListener("click", () => {
    if (!cameraVideo.videoWidth) return;
    cameraCanvas.width = cameraVideo.videoWidth;
    cameraCanvas.height = cameraVideo.videoHeight;
    const ctx = cameraCanvas.getContext("2d");
    ctx.drawImage(cameraVideo, 0, 0);
    cameraCanvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], `camera_${Date.now()}.jpg`, { type: "image/jpeg" });
        addFileAttachment(file, true);
        showToast("Camera photo attached");
      }
      stopCameraStream();
      cameraModal.classList.add("hidden");
    }, "image/jpeg", 0.9);
  });

  inputCamera?.addEventListener("change", (e) => {
    Array.from(e.target.files || []).forEach((f) => addFileAttachment(f, true));
    e.target.value = "";
  });

  inputPhotos?.addEventListener("change", (e) => {
    Array.from(e.target.files || []).forEach((f) => addFileAttachment(f));
    e.target.value = "";
  });

  inputFiles?.addEventListener("change", (e) => {
    Array.from(e.target.files || []).forEach((f) => addFileAttachment(f));
    e.target.value = "";
  });

  const attachCurrentLocation = () => {
    if (!navigator.geolocation) {
      showToast("Geolocation is not supported on this device");
      return;
    }
    showToast("Fetching GPS location...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(5);
        const lng = pos.coords.longitude.toFixed(5);
        const mapUrl = `https://www.google.com/maps?q=${lat},${lng}`;
        state.attachments.push({
          id: `loc_${Date.now()}`,
          type: "location",
          name: `Location (${lat}, ${lng})`,
          detail: "Open in Maps",
          mapUrl,
          lat,
          lng,
        });
        renderAttachmentTray();
        showToast("Location attached");
      },
      (err) => {
        showToast(err.code === 1 ? "Location permission denied" : "Unable to fetch location");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const captureScreenShare = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      // Fallback: attach active screen share context tag when browser restricts display capture
      const exists = state.attachments.some((a) => a.type === "screen_share");
      if (!exists) {
        state.attachments.push({
          id: `scr_${Date.now()}`,
          type: "screen_share",
          name: "Screen Share Active",
          detail: "Live screen context",
        });
        renderAttachmentTray();
      }
      showToast("Screen Share attached");
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: "always" },
        audio: false,
      });
      const videoTrack = displayStream.getVideoTracks()[0];
      const tempVideo = document.createElement("video");
      tempVideo.srcObject = displayStream;
      tempVideo.muted = true;
      await tempVideo.play();

      const snapCanvas = document.createElement("canvas");
      snapCanvas.width = tempVideo.videoWidth || 1280;
      snapCanvas.height = tempVideo.videoHeight || 720;
      const ctx = snapCanvas.getContext("2d");
      ctx.drawImage(tempVideo, 0, 0, snapCanvas.width, snapCanvas.height);

      displayStream.getTracks().forEach((t) => t.stop());

      snapCanvas.toBlob((blob) => {
        if (blob) {
          const screenFile = new File([blob], `screen_${Date.now()}.png`, { type: "image/png" });
          addFileAttachment(screenFile, true);
          showToast("Screen captured & attached");
        }
      }, "image/png");
    } catch {
      showToast("Screen share cancelled");
    }
  };

  plusBottomSheet?.addEventListener("click", (e) => {
    const actionBtn = e.target.closest("[data-plus-action]");
    if (!actionBtn) return;
    const action = actionBtn.dataset.plusAction;
    closePlusSheet();

    if (action === "camera") {
      startLiveCamera();
    } else if (action === "photos") {
      inputPhotos.click();
    } else if (action === "files") {
      inputFiles.click();
    } else if (action === "screen_share") {
      captureScreenShare();
    } else if (action === "location") {
      attachCurrentLocation();
    } else if (action === "web_search") {
      const exists = state.attachments.some((a) => a.type === "web_search");
      if (!exists) {
        state.attachments.push({
          id: `web_${Date.now()}`,
          type: "web_search",
          name: "Web Search Mode",
          detail: "Live web grounding",
        });
        renderAttachmentTray();
      }
      chatInput.focus();
      showToast("Web Search enabled for this prompt");
    } else if (action === "code") {
      openModal({
        title: "Insert Code Block",
        desc: "Paste Python, JS, JSON, or cURL snippet to attach.",
        showTextarea: true,
        confirmText: "Insert",
        onConfirm: (codeText) => {
          if (!codeText.trim()) return;
          const block = `\n\`\`\`\n${codeText.trim()}\n\`\`\`\n`;
          chatInput.value = `${chatInput.value}${block}`.trimStart();
          syncComposerState();
          chatInput.focus();
        },
      });
    }
  });

  chatInput?.addEventListener("input", syncComposerState);

  chatInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (chatInput.value.trim() || state.attachments.length > 0) {
        chatForm.requestSubmit();
      }
    }
  });

  const parseAndExecuteOfflineDeviceCommand = (rawText) => {
    const clean = (rawText || "").trim();
    if (!clean) return null;
    const lower = clean.toLowerCase();
    const dcSaved = JSON.parse(localStorage.getItem("valen_device_controller") || "null");
    if (!dcSaved || !dcSaved.master_enabled) return null;

    const rules = [
      { key: "wifi_control", re: /\b(wi-?fi|wifi)\b/i, label: "Wi-Fi" },
      { key: "mobile_data_control", re: /\b(mobile data|internet data|4g|5g|data)\b/i, label: "Mobile Data" },
      { key: "bluetooth_control", re: /\b(bluetooth)\b/i, label: "Bluetooth" },
      { key: "hotspot_control", re: /\b(hotspot)\b/i, label: "Hotspot" },
      { key: "airplane_mode_control", re: /\b(airplane|flight mode)\b/i, label: "Airplane Mode" },
      { key: "location_gps_control", re: /\b(location|gps)\b/i, label: "Location / GPS" },
      { key: "flashlight_torch", re: /\b(flashlight|torch|light)\b/i, label: "Flashlight" },
      { key: "brightness_control", re: /\b(brightness)\b/i, label: "Brightness" },
      { key: "volume_media_ring_alarm", re: /\b(volume|sound|awaz|awaaz|mute)\b/i, label: "Volume" },
      { key: "do_not_disturb_dnd", re: /\b(dnd|do not disturb|silent)\b/i, label: "Do Not Disturb" },
      { key: "battery_saver_mode", re: /\b(battery saver|power saving)\b/i, label: "Battery Saver" },
      { key: "make_receive_calls", re: /\b(call|dial|phone lagao|call lagao)\b/i, label: "Phone Call" },
      { key: "read_send_sms", re: /\b(sms|message bhejo|send message)\b/i, label: "SMS" },
      { key: "camera_photo_video", re: /\b(camera|selfie|photo khicho|record video)\b/i, label: "Camera" },
      { key: "screenshot_screen_record", re: /\b(screenshot|screen record)\b/i, label: "Screenshot" },
      { key: "alarm_timer_stopwatch", re: /\b(alarm|timer|stopwatch)\b/i, label: "Alarm / Timer" },
      { key: "screen_lock_wake", re: /\b(lock screen|screen lock|screen off)\b/i, label: "Screen Lock" },
    ];

    const matched = rules.find((r) => r.re.test(lower));
    if (!matched) return null;

    if (!dcSaved.toggles || !dcSaved.toggles[matched.key]) {
      return `[Device Control] "${matched.label}" toggle is currently OFF in Device Control settings.`;
    }

    const turnOff = /\b(off|band|disable|stop|close|kam|decrease|mute)\b/i.test(lower);
    const actionState = turnOff ? "OFF" : "ON";

    if (window.AndroidDeviceController && typeof window.AndroidDeviceController.executeCommand === "function") {
      try {
        window.AndroidDeviceController.executeCommand(matched.key, actionState, clean);
      } catch {}
    }
    return `[Offline Device Control] ${matched.label} -> ${actionState} ("${clean}")`;
  };

  const buildLocalReply = (userText, attachments) => {
    const clean = (userText || "").trim();
    const names = attachments.map((a) => a.name || a.type).filter(Boolean).join(", ");
    if (clean && names) return `${clean}\n\n[${names}]`;
    if (clean) return clean;
    if (names) return `[${names}]`;
    return "";
  };

  const renderChatFeed = (scrollToBottom = true) => {
    if (state.messages.length === 0) {
      chatFeed.innerHTML = "";
      chatFeed.classList.add("hidden");
      emptyState.classList.remove("hidden");
      return;
    }

    emptyState.classList.add("hidden");
    chatFeed.classList.remove("hidden");
    chatFeed.innerHTML = "";

    let lastAssistantIndex = -1;
    for (let i = state.messages.length - 1; i >= 0; i--) {
      if (state.messages[i].role === "assistant") {
        lastAssistantIndex = i;
        break;
      }
    }

    state.messages.forEach((msg, idx) => {
      const row = document.createElement("div");
      row.className = `msg-row ${msg.role}`;
      row.dataset.messageId = msg.id;

      if (msg.attachments && msg.attachments.length > 0) {
        const attWrap = document.createElement("div");
        attWrap.className = "msg-attachments";

        msg.attachments.forEach((att) => {
          if (att.type === "image" && (att.previewUrl || att.url)) {
            const img = document.createElement("img");
            img.className = "msg-att-img";
            img.src = att.previewUrl || att.url;
            img.alt = att.name || "Image";
            if (att.downloadDataUrl) {
              img.style.cursor = "pointer";
              img.title = "Tap to download image";
              img.addEventListener("click", () => {
                triggerDirectImageDownload(att.downloadDataUrl, att.name || "valen-image.png");
                showToast("Image downloaded");
              });
            }
            attWrap.appendChild(img);
          } else {
            const card = document.createElement(att.mapUrl ? "a" : "div");
            card.className = "msg-att-card";
            if (att.mapUrl) {
              card.href = att.mapUrl;
              card.target = "_blank";
              card.rel = "noopener noreferrer";
            }
            const info = document.createElement("div");
            const title = document.createElement("strong");
            title.textContent = att.name || "Attachment";
            const sub = document.createElement("small");
            sub.textContent = att.detail || att.type || "";
            info.appendChild(title);
            info.appendChild(sub);
            card.appendChild(info);
            attWrap.appendChild(card);
          }
        });

        row.appendChild(attWrap);
      }

      if (msg.content) {
        const bubble = document.createElement("div");
        bubble.className = "msg-bubble";
        bubble.textContent = msg.content;
        row.appendChild(bubble);
      }

      if (msg.role === "assistant") {
        const actionsBar = document.createElement("div");
        actionsBar.className = "msg-actions";

        if (msg.reaction !== "dislike") {
          const likeBtn = document.createElement("button");
          likeBtn.type = "button";
          likeBtn.className = `msg-act-btn${msg.reaction === "like" ? " is-active-like" : ""}`;
          likeBtn.title = "Like response";
          likeBtn.setAttribute("aria-label", "Like response");
          likeBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="${msg.reaction === "like" ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>`;
          likeBtn.addEventListener("click", () => {
            msg.reaction = msg.reaction === "like" ? null : "like";
            renderChatFeed(false);
            if (state.chatId) {
              fetch(`/api/chats/${state.chatId}/messages/${msg.id}/reaction`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ reaction: msg.reaction }),
              }).catch(() => {});
            }
            if (msg.reaction === "like") showToast("Liked response");
          });
          actionsBar.appendChild(likeBtn);
        }

        if (msg.reaction !== "like") {
          const dislikeBtn = document.createElement("button");
          dislikeBtn.type = "button";
          dislikeBtn.className = `msg-act-btn${msg.reaction === "dislike" ? " is-active-dislike" : ""}`;
          dislikeBtn.title = "Dislike response";
          dislikeBtn.setAttribute("aria-label", "Dislike response");
          dislikeBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="${msg.reaction === "dislike" ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/></svg>`;
          dislikeBtn.addEventListener("click", () => {
            msg.reaction = msg.reaction === "dislike" ? null : "dislike";
            renderChatFeed(false);
            if (state.chatId) {
              fetch(`/api/chats/${state.chatId}/messages/${msg.id}/reaction`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ reaction: msg.reaction }),
              }).catch(() => {});
            }
            if (msg.reaction === "dislike") showToast("Disliked response");
          });
          actionsBar.appendChild(dislikeBtn);
        }

        const copyMsgBtn = document.createElement("button");
        copyMsgBtn.type = "button";
        copyMsgBtn.className = "msg-act-btn";
        copyMsgBtn.title = "Copy response";
        copyMsgBtn.setAttribute("aria-label", "Copy response");
        copyMsgBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
        copyMsgBtn.addEventListener("click", async () => {
          const textToCopy = msg.content || "";
          try {
            await navigator.clipboard.writeText(textToCopy);
            showToast("Response copied");
          } catch {
            const ta = document.createElement("textarea");
            ta.value = textToCopy;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
            showToast("Response copied");
          }
        });
        actionsBar.appendChild(copyMsgBtn);

        if (idx === lastAssistantIndex) {
          const retryBtn = document.createElement("button");
          retryBtn.type = "button";
          retryBtn.className = "msg-act-btn";
          retryBtn.title = "Retry response";
          retryBtn.setAttribute("aria-label", "Retry response");
          retryBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`;
          retryBtn.addEventListener("click", async () => {
            stopActiveSpeech();
            retryBtn.classList.add("is-spinning");

            let prevUser = null;
            for (let j = idx - 1; j >= 0; j--) {
              if (state.messages[j].role === "user") {
                prevUser = state.messages[j];
                break;
              }
            }

            try {
              if (state.chatId) {
                const res = await fetch("/api/chat/retry", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ chat_id: state.chatId, message_id: msg.id }),
                });
                if (res.ok) {
                  const data = await res.json();
                  msg.content = data.reply.content;
                  msg.attempt = data.reply.attempt;
                  msg.reaction = null;
                  renderChatFeed(true);
                  showToast("Response regenerated");
                  return;
                }
              }
            } catch {}

            const nextAttempt = (msg.attempt || 1) + 1;
            msg.attempt = nextAttempt;
            msg.reaction = null;
            msg.content = buildLocalReply(
              prevUser ? prevUser.content : "",
              prevUser ? prevUser.attachments || [] : [],
              nextAttempt
            );
            renderChatFeed(true);
            showToast("Response regenerated");
          });
          actionsBar.appendChild(retryBtn);
        }

        const shareMsgBtn = document.createElement("button");
        shareMsgBtn.type = "button";
        shareMsgBtn.className = "msg-act-btn";
        shareMsgBtn.title = "Share this response only";
        shareMsgBtn.setAttribute("aria-label", "Share this response only");
        shareMsgBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`;
        shareMsgBtn.addEventListener("click", async () => {
          const cid = state.chatId || "session";
          const singleMsgUrl = `${window.location.origin}/c/${cid}/m/${msg.id}`;
          try {
            await navigator.clipboard.writeText(singleMsgUrl);
            showToast("Single response link copied");
          } catch {
            showToast(`Response link: ${singleMsgUrl}`);
          }
        });
        actionsBar.appendChild(shareMsgBtn);

        const speakBtn = document.createElement("button");
        speakBtn.type = "button";
        speakBtn.className = "msg-act-btn";
        speakBtn.title = "Listen to this response";
        speakBtn.setAttribute("aria-label", "Listen to this response");
        speakBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>`;
        speakBtn.addEventListener("click", () => {
          speakResponseText(msg.content, speakBtn);
        });
        actionsBar.appendChild(speakBtn);

        row.appendChild(actionsBar);
      }

      chatFeed.appendChild(row);
    });

    if (scrollToBottom) {
      window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
    }
  };

  chatForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isRecordingVoice) {
      stopVoiceRecording(true);
    }

    const text = chatInput.value.trim();
    const currentAttachments = [...state.attachments];
    if (!text && currentAttachments.length === 0) return;

    chatInput.value = "";
    state.attachments = [];
    renderAttachmentTray();

    if (state.messages.length === 0) {
      const seedTitle = text || (currentAttachments[0] && currentAttachments[0].name) || "New Chat";
      state.title = seedTitle.slice(0, 42) + (seedTitle.length > 42 ? "..." : "");
    }

    const localUserId = `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    state.messages.push({
      id: localUserId,
      role: "user",
      content: text,
      attachments: currentAttachments,
    });
    renderChatFeed(true);

    if (!state.chatId) {
      state.chatId = Math.random().toString(36).slice(2, 12);
    }
    const localAiId = `a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    // 1. DEDICATED IMAGE GENERATION API (/api/media/image/generate)
    if (activeCreationMode === "image") {
      const promptVal = text || "Valen.Ai Visual";
      activeCreationMode = "chat";
      syncModeButtons();

      try {
        await fetch("/api/media/image/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: promptVal,
            kind: "image",
            chat_id: state.chatId,
            user_key: accountState.email || "guest",
            client_platform: isRunningInInstalledApp() ? "app" : "web",
          }),
        });
      } catch {}

      const imgUrl = buildGeneratedImageDataUrl(promptVal, state.messages.length + 1);
      const imgFileName = `valen-image-${Date.now()}.png`;
      state.messages.push({
        id: localAiId,
        role: "assistant",
        content: `Generated image for "${promptVal}".`,
        attachments: [
          {
            type: "image",
            name: imgFileName,
            detail: "Direct Download Ready",
            previewUrl: imgUrl,
            downloadDataUrl: imgUrl,
          },
        ],
        reaction: null,
        attempt: 1,
      });
      renderChatFeed(true);
      syncActiveChatToHistory();
      triggerDirectImageDownload(imgUrl, imgFileName);
      showToast("Image generated & downloaded to device");
      return;
    }

    // 2. DEDICATED VIDEO GENERATION API (/api/media/video/generate)
    if (activeCreationMode === "video") {
      const promptVal = text || "Valen.Ai 10s Video";
      activeCreationMode = "chat";
      syncModeButtons();

      if (!isRunningInInstalledApp()) {
        try {
          await fetch("/api/media/video/generate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              prompt: promptVal,
              kind: "video",
              chat_id: state.chatId,
              user_key: accountState.email || "guest",
              client_platform: "web",
            }),
          });
        } catch {}

        state.messages.push({
          id: localAiId,
          role: "assistant",
          content: "Video generation is only available in the Valen.Ai app (3 videos/day, 10s each). Please download the app to generate videos.",
          attachments: [],
          reaction: null,
          attempt: 1,
        });
        renderChatFeed(true);
        syncActiveChatToHistory();
        promptAppDownloadForVideo();
        return;
      }

      const todayStr = new Date().toISOString().slice(0, 10);
      const qRec = JSON.parse(localStorage.getItem("valen_video_quota") || "null") || { date: todayStr, count: 0 };
      if (qRec.date !== todayStr) {
        qRec.date = todayStr;
        qRec.count = 0;
      }

      try {
        const vRes = await fetch("/api/media/video/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: promptVal,
            kind: "video",
            chat_id: state.chatId,
            user_key: accountState.email || "guest",
            client_platform: "app",
          }),
        });
        if (vRes.status === 429) {
          qRec.count = 3;
          localStorage.setItem("valen_video_quota", JSON.stringify(qRec));
          state.messages.push({
            id: localAiId,
            role: "assistant",
            content: "Daily video limit reached (3/3 videos used today). Each video is 10 seconds.",
            attachments: [],
            reaction: null,
            attempt: 1,
          });
          renderChatFeed(true);
          syncActiveChatToHistory();
          showToast("Daily limit reached (3/3 videos today)");
          return;
        }
      } catch {}

      if (qRec.count >= 3) {
        state.messages.push({
          id: localAiId,
          role: "assistant",
          content: "Daily video limit reached (3/3 videos used today). Each video is 10 seconds.",
          attachments: [],
          reaction: null,
          attempt: 1,
        });
        renderChatFeed(true);
        syncActiveChatToHistory();
        showToast("Daily limit reached (3/3 videos today)");
        return;
      }

      qRec.count += 1;
      localStorage.setItem("valen_video_quota", JSON.stringify(qRec));
      const remainingVids = Math.max(0, 3 - qRec.count);
      state.messages.push({
        id: localAiId,
        role: "assistant",
        content: `10-second video generated for "${promptVal}". Remaining today: ${remainingVids}/3.`,
        attachments: [],
        reaction: null,
        attempt: 1,
      });
      renderChatFeed(true);
      syncActiveChatToHistory();
      showToast(`10s Video ready (${remainingVids}/3 left today)`);
      return;
    }

    // 3. OFFLINE DEVICE CONTROL COMMAND CHECK (/api/device-control/execute)
    const offlineCmdResult = parseAndExecuteOfflineDeviceCommand(text);
    if (offlineCmdResult) {
      state.messages.push({
        id: localAiId,
        role: "assistant",
        content: offlineCmdResult,
        attachments: [],
        reaction: null,
        attempt: 1,
      });
      renderChatFeed(true);
      syncActiveChatToHistory();
      return;
    }

    // 4. DEDICATED NORMAL CHAT API (/api/chat/send)
    try {
      const formData = new FormData();
      formData.append("message", text);
      formData.append("chat_id", state.chatId || "");
      formData.append("is_temporary", String(state.isTemporary));

      const nonFileMeta = [];
      currentAttachments.forEach((att) => {
        if (att.file) {
          formData.append("files", att.file, att.name);
        } else {
          nonFileMeta.push({
            type: att.type,
            name: att.name,
            detail: att.detail,
            mapUrl: att.mapUrl || null,
          });
        }
      });
      formData.append("attachments_meta", JSON.stringify(nonFileMeta));

      const res = await fetch("/api/chat/send", {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        const data = await res.json();
        state.chatId = data.chat.id;
        state.title = data.chat.title;
        state.messages[state.messages.length - 1].id = data.user_message.id;
        state.messages.push({
          id: data.reply.id,
          role: "assistant",
          content: data.reply.content,
          attachments: [],
          reaction: null,
          attempt: 1,
        });
        renderChatFeed(true);
        syncActiveChatToHistory();
        return;
      }
    } catch {}

    state.messages.push({
      id: localAiId,
      role: "assistant",
      content: buildLocalReply(text, currentAttachments, 1),
      attachments: [],
      reaction: null,
      attempt: 1,
    });
    renderChatFeed(true);
    syncActiveChatToHistory();
  });

  liveBtn?.addEventListener("click", () => openLiveCallStage());

  // =========================================================================
  // LIVE VOICE CALL CONVERSATION STAGE (GOLDEN ARC PARTICLE SPHERE + CHAT)
  // =========================================================================
  const composerDock = document.querySelector(".composer-dock");
  const liveCallStage = document.getElementById("live-call-stage");
  const liveGoldenCore = document.getElementById("live-golden-core");
  const liveGoldenCanvas = document.getElementById("live-golden-canvas");
  const liveCallStatus = document.getElementById("live-call-status");
  const liveCallSubstatus = document.getElementById("live-call-substatus");

  const liveMuteBtn = document.getElementById("live-mute-btn");
  const liveMicOnIcon = document.getElementById("live-mic-on-icon");
  const liveMicOffIcon = document.getElementById("live-mic-off-icon");
  const liveMuteLabel = document.getElementById("live-mute-label");

  const liveSpeakerBtn = document.getElementById("live-speaker-btn");
  const liveSpkOnIcon = document.getElementById("live-spk-on-icon");
  const liveSpkOffIcon = document.getElementById("live-spk-off-icon");
  const liveSpeakerLabel = document.getElementById("live-speaker-label");

  const liveEndBtn = document.getElementById("live-end-btn");

  let isLiveCallActive = false;
  let isLiveMuted = false;
  let isLiveSpeakerOn = true;
  let liveRecognition = null;
  let liveAudioCtx = null;
  let liveAnalyser = null;
  let liveMicStream = null;
  let livePulseRaf = null;
  let liveSilenceTimer = null;
  let livePendingSpoken = "";
  let isAiSpeakingInCall = false;
  let currentVoiceEnergy = 0.15;

  // Deterministic pseudo-random helper for crisp golden filament & spark placement
  const seededRand = (seed) => {
    const x = Math.sin(seed * 91.3458) * 47453.5453;
    return x - Math.floor(x);
  };

  const GOLDEN_ARCS = Array.from({ length: 14 }, (_, idx) => ({
    rx: 38 + seededRand(idx + 11) * 44,
    ry: 34 + seededRand(idx + 23) * 42,
    tilt: (seededRand(idx + 37) - 0.5) * 1.4,
    startAng: seededRand(idx + 51) * Math.PI * 2,
    sweep: 0.75 + seededRand(idx + 67) * 1.85,
    speed: (idx % 2 === 0 ? 1 : -1) * (0.004 + seededRand(idx + 81) * 0.008),
    alpha: 0.35 + seededRand(idx + 97) * 0.6,
  }));

  const GOLDEN_RAYS = Array.from({ length: 56 }, (_, idx) => ({
    angle: (idx / 56) * Math.PI * 2 + (seededRand(idx + 120) - 0.5) * 0.08,
    innerR: 12 + seededRand(idx + 150) * 32,
    outerR: 54 + seededRand(idx + 180) * 32,
    hasStep: seededRand(idx + 210) > 0.45,
    stepRatio: 0.55 + seededRand(idx + 240) * 0.25,
    stepTurn: (seededRand(idx + 270) - 0.5) * 0.28,
    sparklePhase: seededRand(idx + 300) * Math.PI * 2,
    brightness: 0.35 + seededRand(idx + 330) * 0.65,
  }));

  const renderGoldenHologramFrame = (timeMs) => {
    if (!liveGoldenCanvas) return;
    const ctx = liveGoldenCanvas.getContext("2d");
    if (!ctx) return;

    const w = liveGoldenCanvas.width;
    const h = liveGoldenCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const t = timeMs * 0.001;
    const energyBoost = 1 + currentVoiceEnergy * 0.14;

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // Subtle warm golden core aura matching the uploaded golden arc reference
    const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, 86 * energyBoost);
    aura.addColorStop(0, "rgba(255, 251, 214, 0.42)");
    aura.addColorStop(0.32, "rgba(251, 191, 36, 0.22)");
    aura.addColorStop(0.72, "rgba(217, 119, 6, 0.07)");
    aura.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, 86 * energyBoost, 0, Math.PI * 2);
    ctx.fill();

    // Radial golden data/light filaments with stepped segments & bright spark tips
    GOLDEN_RAYS.forEach((ray, i) => {
      const shimmer = 0.55 + 0.45 * Math.sin(t * 3.1 + ray.sparklePhase);
      const r1 = ray.innerR;
      const r2 = ray.outerR * energyBoost;
      const x1 = cx + Math.cos(ray.angle) * r1;
      const y1 = cy + Math.sin(ray.angle) * r1;

      ctx.strokeStyle = `rgba(251, 191, 36, ${(ray.brightness * shimmer * 0.55).toFixed(3)})`;
      ctx.lineWidth = i % 3 === 0 ? 1.25 : 0.85;
      ctx.beginPath();
      ctx.moveTo(x1, y1);

      if (ray.hasStep) {
        const rm = r1 + (r2 - r1) * ray.stepRatio;
        const xm = cx + Math.cos(ray.angle) * rm;
        const ym = cy + Math.sin(ray.angle) * rm;
        const x2 = cx + Math.cos(ray.angle + ray.stepTurn) * r2;
        const y2 = cy + Math.sin(ray.angle + ray.stepTurn) * r2;
        ctx.lineTo(xm, ym);
        ctx.lineTo(x2, y2);
      } else {
        const x2 = cx + Math.cos(ray.angle) * r2;
        const y2 = cy + Math.sin(ray.angle) * r2;
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();

      // Sparkling golden tip dot
      const tipAng = ray.hasStep ? ray.angle + ray.stepTurn : ray.angle;
      const tx = cx + Math.cos(tipAng) * r2;
      const ty = cy + Math.sin(tipAng) * r2;
      ctx.fillStyle = `rgba(255, 250, 210, ${(shimmer * ray.brightness * 0.9).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(tx, ty, i % 4 === 0 ? 1.7 : 1.1, 0, Math.PI * 2);
      ctx.fill();
    });

    // Multi-layered golden arcs forming the holographic sphere silhouette
    GOLDEN_ARCS.forEach((arc, idx) => {
      const rot = arc.startAng + t * arc.speed * 60 * (1 + currentVoiceEnergy * 0.5);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(arc.tilt);
      ctx.scale(1 * energyBoost, (arc.ry / arc.rx) * energyBoost);

      const grad = ctx.createLinearGradient(-arc.rx, -arc.rx, arc.rx, arc.rx);
      grad.addColorStop(0, "rgba(255, 253, 224, 0.95)");
      grad.addColorStop(0.5, "rgba(251, 191, 36, 0.85)");
      grad.addColorStop(1, "rgba(217, 119, 6, 0.25)");

      ctx.strokeStyle = grad;
      ctx.globalAlpha = arc.alpha * (0.75 + 0.25 * Math.sin(t * 2.4 + idx));
      ctx.lineWidth = idx % 3 === 0 ? 2.1 : 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, arc.rx, rot, rot + arc.sweep);
      ctx.stroke();
      ctx.restore();
    });

    // Bright center energy point
    const centerDot = ctx.createRadialGradient(cx, cy, 0, cx, cy, 14 * energyBoost);
    centerDot.addColorStop(0, "rgba(255, 255, 240, 0.95)");
    centerDot.addColorStop(0.5, "rgba(253, 224, 71, 0.55)");
    centerDot.addColorStop(1, "rgba(245, 158, 11, 0)");
    ctx.fillStyle = centerDot;
    ctx.beginPath();
    ctx.arc(cx, cy, 14 * energyBoost, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  const setLiveOrbScale = (scaleVal) => {
    if (!liveGoldenCore) return;
    const clamped = Math.max(0.95, Math.min(1.16, scaleVal));
    liveGoldenCore.style.setProperty("--voice-scale", clamped.toFixed(3));
  };

  const buildFriendlyHumanReply = (spokenText) => {
    const clean = (spokenText || "").trim();
    const lower = clean.toLowerCase();
    const langCode = activeAppLanguage || "en";

    if (langCode === "hi" || /[ऀ-ॿ]/.test(clean)) {
      if (/(namaste|hello|hi|kaise ho|kya haal)/.test(lower) || /(नमस्ते|हैलो|कैसे हो|क्या हाल)/.test(clean)) {
        return "नमस्ते दोस्त! मैं बिल्कुल बढ़िया हूँ। बताओ आज मैं तुम्हारी कैसे मदद करूँ?";
      }
      return `हाँ बिल्कुल, मैंने तुम्हारी बात सुन ली — "${clean}"। बताओ इस पर आगे क्या करना है, मैं साथ हूँ!`;
    }

    if (langCode === "hinglish" || /(kya|hai|bhai|yaar|kaise|batao|karo|nahi|haan)/.test(lower)) {
      if (/^(hi|hello|hey|namaste|kaise ho|kya haal)/.test(lower)) {
        return "Hey buddy! Main ekdum badhiya hoon, batao aaj kya chal raha hai aur main kaise help kar sakta hoon?";
      }
      return `Bilkul yaar, maine sun liya — "${clean}". Ispe detail chahiye ya koi aur step lena hai, bas batao!`;
    }

    if (/^(hi|hello|hey|how are you|what's up)/.test(lower)) {
      return "Hey there! I'm doing great, thanks for asking. What's on your mind today?";
    }
    return `Got it — I heard you say "${clean}". How would you like to take this forward?`;
  };

  const appendLiveExchangeToChat = async (userSpokenText) => {
    const cleanUser = (userSpokenText || "").trim();
    if (!cleanUser || !isLiveCallActive) return;

    if (state.messages.length === 0) {
      state.title = cleanUser.slice(0, 42) + (cleanUser.length > 42 ? "..." : "");
    }

    const localUserId = `u_live_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    state.messages.push({
      id: localUserId,
      role: "user",
      content: cleanUser,
      attachments: [],
    });
    renderChatFeed(true);

    let replyText = "";
    try {
      const formData = new FormData();
      formData.append("message", cleanUser);
      formData.append("chat_id", state.chatId || "");
      formData.append("is_temporary", String(state.isTemporary));
      formData.append("attachments_meta", "[]");

      const res = await fetch("/api/chat/send", { method: "POST", body: formData });
      if (res.ok) {
        const data = await res.json();
        state.chatId = data.chat.id;
        state.title = data.chat.title;
        state.messages[state.messages.length - 1].id = data.user_message.id;
        replyText = (data.reply && data.reply.content) ? data.reply.content : "";
      }
    } catch {}

    if (!replyText) {
      if (!state.chatId) {
        state.chatId = Math.random().toString(36).slice(2, 12);
      }
      replyText = buildFriendlyHumanReply(cleanUser);
    }

    const localAiId = `a_live_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    state.messages.push({
      id: localAiId,
      role: "assistant",
      content: replyText,
      attachments: [],
      reaction: null,
      attempt: 1,
    });
    renderChatFeed(true);
    syncActiveChatToHistory();

    if (isLiveCallActive && isLiveSpeakerOn && "speechSynthesis" in window) {
      isAiSpeakingInCall = true;
      if (liveCallStatus) liveCallStatus.textContent = "Speaking...";
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(replyText);
      const langEntry = getLangEntry(activeAppLanguage);
      const voices = window.speechSynthesis.getVoices();
      const matchedVoice =
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith((langEntry.speech || "en").slice(0, 2).toLowerCase())) ||
        voices.find((v) => /hi-IN|en-IN/i.test(v.lang)) ||
        voices[0];
      if (matchedVoice) utt.voice = matchedVoice;
      utt.rate = 1.02;
      utt.pitch = 1.04;

      utt.onend = () => {
        isAiSpeakingInCall = false;
        if (isLiveCallActive && !isLiveMuted && liveCallStatus) {
          liveCallStatus.textContent = "Listening...";
        }
      };
      utt.onerror = () => {
        isAiSpeakingInCall = false;
        if (isLiveCallActive && !isLiveMuted && liveCallStatus) {
          liveCallStatus.textContent = "Listening...";
        }
      };
      window.speechSynthesis.speak(utt);
    } else if (isLiveCallActive && !isLiveMuted && liveCallStatus) {
      liveCallStatus.textContent = "Listening...";
    }
  };

  const flushSpokenUtterance = () => {
    clearTimeout(liveSilenceTimer);
    liveSilenceTimer = null;
    const textToSend = livePendingSpoken.trim();
    livePendingSpoken = "";
    if (textToSend && isLiveCallActive && !isLiveMuted) {
      appendLiveExchangeToChat(textToSend);
    }
  };

  const stopLiveAudioPulse = () => {
    if (livePulseRaf) {
      cancelAnimationFrame(livePulseRaf);
      livePulseRaf = null;
    }
    if (liveMicStream) {
      liveMicStream.getTracks().forEach((t) => t.stop());
      liveMicStream = null;
    }
    if (liveAudioCtx) {
      liveAudioCtx.close().catch(() => {});
      liveAudioCtx = null;
    }
    liveAnalyser = null;
    currentVoiceEnergy = 0.12;
    setLiveOrbScale(1);
  };

  const startLiveAudioPulse = async () => {
    stopLiveAudioPulse();
    let phase = 0;
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        liveMicStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const AudioContextCls = window.AudioContext || window.webkitAudioContext;
        if (AudioContextCls) {
          liveAudioCtx = new AudioContextCls();
          liveAnalyser = liveAudioCtx.createAnalyser();
          liveAnalyser.fftSize = 64;
          const src = liveAudioCtx.createMediaStreamSource(liveMicStream);
          src.connect(liveAnalyser);
          const bins = new Uint8Array(liveAnalyser.frequencyBinCount);

          const tickMic = (nowMs) => {
            if (!isLiveCallActive) return;
            if (isLiveMuted) {
              currentVoiceEnergy = 0.05;
              setLiveOrbScale(0.98);
            } else if (isAiSpeakingInCall) {
              phase += 0.14;
              const wave = 0.5 + 0.5 * Math.sin(phase);
              currentVoiceEnergy = 0.35 + wave * 0.65;
              setLiveOrbScale(1.02 + wave * 0.07);
            } else {
              liveAnalyser.getByteFrequencyData(bins);
              let sum = 0;
              for (let i = 1; i < Math.min(bins.length, 10); i++) sum += bins[i];
              const avg = sum / 9 / 255;
              currentVoiceEnergy = avg;
              setLiveOrbScale(1 + avg * 0.14);
            }
            renderGoldenHologramFrame(nowMs || performance.now());
            livePulseRaf = requestAnimationFrame(tickMic);
          };
          livePulseRaf = requestAnimationFrame(tickMic);
          return;
        }
      }
    } catch {}

    const tickGentle = (nowMs) => {
      if (!isLiveCallActive) return;
      phase += isAiSpeakingInCall ? 0.15 : 0.06;
      const wave = 0.5 + 0.5 * Math.sin(phase);
      const amp = isLiveMuted ? 0.01 : (isAiSpeakingInCall ? 0.06 : 0.035);
      currentVoiceEnergy = isLiveMuted ? 0.06 : (isAiSpeakingInCall ? 0.3 + wave * 0.6 : 0.14 + wave * 0.25);
      setLiveOrbScale(1 + Math.sin(phase) * amp);
      renderGoldenHologramFrame(nowMs || performance.now());
      livePulseRaf = requestAnimationFrame(tickGentle);
    };
    livePulseRaf = requestAnimationFrame(tickGentle);
  };

  const startLiveRecognitionLoop = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec || !isLiveCallActive || isLiveMuted) return;

    if (liveRecognition) {
      try {
        liveRecognition.onresult = null;
        liveRecognition.onerror = null;
        liveRecognition.onend = null;
        liveRecognition.stop();
      } catch {}
      liveRecognition = null;
    }

    const rec = new SpeechRec();
    rec.lang = getLangEntry(activeAppLanguage).speech || "en-IN";
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (event) => {
      if (!isLiveCallActive || isLiveMuted) return;
      let finalChunk = "";
      let interimChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalChunk += piece + " ";
        } else {
          interimChunk += piece;
        }
      }
      if (finalChunk.trim()) {
        livePendingSpoken = `${livePendingSpoken} ${finalChunk}`.trim();
        if (liveCallStatus) liveCallStatus.textContent = "Thinking...";
        clearTimeout(liveSilenceTimer);
        liveSilenceTimer = setTimeout(flushSpokenUtterance, 650);
      } else if (interimChunk.trim() && liveCallStatus) {
        liveCallStatus.textContent = "Listening...";
      }
    };

    rec.onerror = () => {};
    rec.onend = () => {
      if (livePendingSpoken.trim() && isLiveCallActive && !isLiveMuted) {
        flushSpokenUtterance();
      }
      if (isLiveCallActive && !isLiveMuted) {
        setTimeout(() => {
          if (isLiveCallActive && !isLiveMuted) startLiveRecognitionLoop();
        }, 180);
      }
    };

    liveRecognition = rec;
    try {
      rec.start();
    } catch {}
  };

  const openLiveCallStage = () => {
    if (isLiveCallActive) return;
    stopActiveSpeech();
    if (isRecordingVoice) stopVoiceRecording(false);
    closeAllPopups();
    chatInput?.blur();

    isLiveCallActive = true;
    isLiveMuted = false;
    isLiveSpeakerOn = true;
    livePendingSpoken = "";
    isAiSpeakingInCall = false;

    liveMuteBtn?.classList.remove("is-muted");
    liveMuteBtn?.setAttribute("aria-pressed", "false");
    liveMicOnIcon?.classList.remove("hidden");
    liveMicOffIcon?.classList.add("hidden");
    if (liveMuteLabel) liveMuteLabel.textContent = "Mute";

    liveSpeakerBtn?.classList.remove("is-speaker-off");
    liveSpeakerBtn?.classList.add("is-active");
    liveSpeakerBtn?.setAttribute("aria-pressed", "true");
    liveSpkOnIcon?.classList.remove("hidden");
    liveSpkOffIcon?.classList.add("hidden");
    if (liveSpeakerLabel) liveSpeakerLabel.textContent = "Speaker";

    if (liveCallStatus) liveCallStatus.textContent = "Listening...";
    if (liveCallSubstatus) liveCallSubstatus.textContent = "Friendly live voice active";

    composerDock?.classList.add("hidden");
    liveCallStage?.classList.remove("hidden");
    renderGoldenHologramFrame(performance.now());
    void liveCallStage?.offsetWidth;
    liveCallStage?.classList.add("is-open");

    startLiveAudioPulse();
    startLiveRecognitionLoop();
    syncFloatingGoldenOrbVisibility();
  };

  const closeLiveCallStage = () => {
    if (!isLiveCallActive) return;
    isLiveCallActive = false;
    isAiSpeakingInCall = false;
    clearTimeout(liveSilenceTimer);
    liveSilenceTimer = null;
    livePendingSpoken = "";

    if (liveRecognition) {
      try {
        liveRecognition.onresult = null;
        liveRecognition.onerror = null;
        liveRecognition.onend = null;
        liveRecognition.stop();
      } catch {}
      liveRecognition = null;
    }

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    stopLiveAudioPulse();

    liveCallStage?.classList.remove("is-open");
    setTimeout(() => {
      if (!isLiveCallActive) {
        liveCallStage?.classList.add("hidden");
        composerDock?.classList.remove("hidden");
        syncComposerState();
        syncFloatingGoldenOrbVisibility();
      }
    }, 320);
  };

  liveMuteBtn?.addEventListener("click", () => {
    if (!isLiveCallActive) return;
    isLiveMuted = !isLiveMuted;
    liveMuteBtn.classList.toggle("is-muted", isLiveMuted);
    liveMuteBtn.setAttribute("aria-pressed", String(isLiveMuted));
    liveMicOnIcon?.classList.toggle("hidden", isLiveMuted);
    liveMicOffIcon?.classList.toggle("hidden", !isLiveMuted);
    if (liveMuteLabel) liveMuteLabel.textContent = isLiveMuted ? "Unmute" : "Mute";

    if (isLiveMuted) {
      clearTimeout(liveSilenceTimer);
      if (liveRecognition) {
        try { liveRecognition.stop(); } catch {}
      }
      if (liveCallStatus) liveCallStatus.textContent = "Muted";
    } else {
      if (liveCallStatus) liveCallStatus.textContent = "Listening...";
      startLiveRecognitionLoop();
    }
  });

  liveSpeakerBtn?.addEventListener("click", () => {
    if (!isLiveCallActive) return;
    isLiveSpeakerOn = !isLiveSpeakerOn;
    liveSpeakerBtn.classList.toggle("is-speaker-off", !isLiveSpeakerOn);
    liveSpeakerBtn.classList.toggle("is-active", isLiveSpeakerOn);
    liveSpeakerBtn.setAttribute("aria-pressed", String(isLiveSpeakerOn));
    liveSpkOnIcon?.classList.toggle("hidden", !isLiveSpeakerOn);
    liveSpkOffIcon?.classList.toggle("hidden", isLiveSpeakerOn);
    if (liveSpeakerLabel) liveSpeakerLabel.textContent = isLiveSpeakerOn ? "Speaker" : "Speaker Off";

    if (!isLiveSpeakerOn && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      isAiSpeakingInCall = false;
      if (liveCallStatus && !isLiveMuted) liveCallStatus.textContent = "Listening...";
    }
  });

  liveEndBtn?.addEventListener("click", () => {
    closeLiveCallStage();
    syncFloatingGoldenOrbVisibility();
    showToast("Live conversation ended");
  });

  // =========================================================================
  // SINGLE FLOATING GOLDEN ORB: DRAG WITH FINGER & LONG-PRESS (MUTE / END CALL)
  // =========================================================================
  const allFloatingOrbs = Array.from(document.querySelectorAll("#floating-golden-orb"));
  const floatingGoldenOrb = allFloatingOrbs[0] || null;
  // Remove any duplicate orb nodes if ever present
  allFloatingOrbs.slice(1).forEach((dup) => dup.remove());

  const floatingOrbMenu = document.getElementById("floating-orb-menu");
  const floatOrbMuteBtn = document.getElementById("float-orb-mute-btn");
  const floatOrbMuteLabel = document.getElementById("float-orb-mute-label");
  const floatOrbEndBtn = document.getElementById("float-orb-end-btn");

  let orbLongPressTimer = null;
  let orbDidLongPress = false;
  let orbIsDragging = false;
  let orbDragStartX = 0;
  let orbDragStartY = 0;
  let orbStartLeft = null;
  let orbStartTop = null;
  let orbMovedEnough = false;

  const isAppFormEnvironment = () => {
    const ua = navigator.userAgent || "";
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true ||
      document.body.dataset.installed === "true";
    const isNativeAppUa =
      /wv|WebView|ValenApp|Capacitor|Cordova|Electron/i.test(ua) ||
      (/Android/i.test(ua) && isStandalone) ||
      (/iPhone|iPad|iPod/i.test(ua) && isStandalone) ||
      (/Windows|Macintosh/i.test(ua) && isStandalone);
    return isStandalone || isNativeAppUa;
  };

  const syncFloatingMuteVisual = () => {
    floatingGoldenOrb?.classList.toggle("is-muted-orb", Boolean(isLiveMuted));
    if (floatOrbMuteLabel) {
      floatOrbMuteLabel.textContent = isLiveMuted ? "Unmute" : "Mute";
    }
  };

  const hideFloatingOrbMenu = () => {
    floatingOrbMenu?.classList.add("hidden");
  };

  const showFloatingOrbMenuNearOrb = () => {
    if (!floatingGoldenOrb || !floatingOrbMenu) return;
    syncFloatingMuteVisual();
    const rect = floatingGoldenOrb.getBoundingClientRect();
    const menuWidth = 114;
    const menuHeight = 82;
    const leftPos = Math.max(
      12,
      Math.min(window.innerWidth - menuWidth - 12, rect.left + rect.width / 2 - menuWidth / 2)
    );
    const topPos =
      rect.top - menuHeight - 10 >= 12
        ? rect.top - menuHeight - 10
        : Math.min(window.innerHeight - menuHeight - 12, rect.bottom + 10);

    floatingOrbMenu.style.left = `${leftPos}px`;
    floatingOrbMenu.style.top = `${topPos}px`;
    floatingOrbMenu.classList.remove("hidden");
  };

  const syncFloatingGoldenOrbVisibility = () => {
    if (!floatingGoldenOrb) return;
    const shouldShow = Boolean(isLiveCallActive && isAppFormEnvironment());
    floatingGoldenOrb.classList.toggle("hidden", !shouldShow);
    syncFloatingMuteVisual();
    if (!shouldShow) {
      hideFloatingOrbMenu();
    }
  };

  const clearOrbLongPress = () => {
    if (orbLongPressTimer) {
      clearTimeout(orbLongPressTimer);
      orbLongPressTimer = null;
    }
  };

  floatingGoldenOrb?.addEventListener("pointerdown", (e) => {
    if (!isLiveCallActive) return;
    orbDidLongPress = false;
    orbMovedEnough = false;
    orbIsDragging = true;

    const rect = floatingGoldenOrb.getBoundingClientRect();
    orbStartLeft = rect.left;
    orbStartTop = rect.top;
    orbDragStartX = e.clientX;
    orbDragStartY = e.clientY;

    floatingGoldenOrb.style.left = `${orbStartLeft}px`;
    floatingGoldenOrb.style.top = `${orbStartTop}px`;
    floatingGoldenOrb.style.right = "auto";
    floatingGoldenOrb.style.bottom = "auto";

    clearOrbLongPress();
    orbLongPressTimer = setTimeout(() => {
      if (!orbMovedEnough && isLiveCallActive) {
        orbDidLongPress = true;
        showFloatingOrbMenuNearOrb();
      }
    }, 460);
  });

  window.addEventListener("pointermove", (e) => {
    if (!orbIsDragging || !floatingGoldenOrb) return;
    const dx = e.clientX - orbDragStartX;
    const dy = e.clientY - orbDragStartY;
    if (Math.hypot(dx, dy) > 6) {
      orbMovedEnough = true;
      clearOrbLongPress();
      hideFloatingOrbMenu();
    }
    const size = floatingGoldenOrb.offsetWidth || 64;
    const nextLeft = Math.max(8, Math.min(window.innerWidth - size - 8, orbStartLeft + dx));
    const nextTop = Math.max(8, Math.min(window.innerHeight - size - 8, orbStartTop + dy));
    floatingGoldenOrb.style.left = `${nextLeft}px`;
    floatingGoldenOrb.style.top = `${nextTop}px`;
  });

  const restoreSavedFloatingOrbPos = () => {
    if (!floatingGoldenOrb) return;
    try {
      const savedPos = JSON.parse(localStorage.getItem("valen_floating_orb_pos") || "null");
      if (savedPos && typeof savedPos.left === "number" && typeof savedPos.top === "number") {
        const size = floatingGoldenOrb.offsetWidth || 64;
        const clampedLeft = Math.max(8, Math.min(window.innerWidth - size - 8, savedPos.left));
        const clampedTop = Math.max(8, Math.min(window.innerHeight - size - 8, savedPos.top));
        floatingGoldenOrb.style.left = `${clampedLeft}px`;
        floatingGoldenOrb.style.top = `${clampedTop}px`;
        floatingGoldenOrb.style.right = "auto";
        floatingGoldenOrb.style.bottom = "auto";
      }
    } catch {}
  };
  restoreSavedFloatingOrbPos();

  window.addEventListener("pointerup", () => {
    if (orbIsDragging && orbMovedEnough && floatingGoldenOrb) {
      const rect = floatingGoldenOrb.getBoundingClientRect();
      localStorage.setItem("valen_floating_orb_pos", JSON.stringify({ left: rect.left, top: rect.top }));
    }
    orbIsDragging = false;
    clearOrbLongPress();
  });

  window.addEventListener("pointercancel", () => {
    orbIsDragging = false;
    clearOrbLongPress();
  });

  floatingGoldenOrb?.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    if (!isLiveCallActive) return;
    clearOrbLongPress();
    orbDidLongPress = true;
    showFloatingOrbMenuNearOrb();
  });

  floatingGoldenOrb?.addEventListener("click", () => {
    if (orbDidLongPress) {
      orbDidLongPress = false;
      return;
    }
    if (orbMovedEnough) {
      orbMovedEnough = false;
      return;
    }
    if (!isLiveCallActive) return;
    hideFloatingOrbMenu();
    composerDock?.classList.add("hidden");
    liveCallStage?.classList.remove("hidden");
    renderGoldenHologramFrame(performance.now());
    void liveCallStage?.offsetWidth;
    liveCallStage?.classList.add("is-open");
  });

  floatOrbMuteBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    liveMuteBtn?.click();
    syncFloatingMuteVisual();
    hideFloatingOrbMenu();
  });

  floatOrbEndBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    hideFloatingOrbMenu();
    liveEndBtn?.click();
  });

  document.addEventListener("pointerdown", (e) => {
    if (
      floatingOrbMenu &&
      !floatingOrbMenu.classList.contains("hidden") &&
      !e.target.closest("#floating-orb-menu") &&
      !e.target.closest("#floating-golden-orb")
    ) {
      hideFloatingOrbMenu();
    }
  });

  document.addEventListener("visibilitychange", () => {
    syncFloatingGoldenOrbVisibility();
  });

  window.addEventListener("blur", () => {
    syncFloatingGoldenOrbVisibility();
  });

  window.addEventListener("focus", () => {
    syncFloatingGoldenOrbVisibility();
  });



  // =========================================================================
  // 7. LEFT SLIDE-OUT SIDEBAR DRAWER, CHAT HISTORY, LONG-PRESS & ACCOUNT/SETTINGS
  // =========================================================================
  const sidebarBackdrop = document.getElementById("sidebar-backdrop");
  const leftSidebar = document.getElementById("left-sidebar");
  const drawerSearchToggleBtn = document.getElementById("drawer-search-toggle-btn");
  const drawerCloseBtn = document.getElementById("drawer-close-btn");
  const drawerSearchWrap = document.getElementById("drawer-search-wrap");
  const drawerSearchInput = document.getElementById("drawer-search-input");
  const drawerSearchClearBtn = document.getElementById("drawer-search-clear-btn");

  const drawerNewChatBtn = document.getElementById("drawer-new-chat-btn");
  const drawerImageGenBtn = document.getElementById("drawer-image-gen-btn");
  const drawerVideoGenBtn = document.getElementById("drawer-video-gen-btn");

  const drawerPinnedSection = document.getElementById("drawer-pinned-section");
  const drawerPinnedList = document.getElementById("drawer-pinned-list");
  const drawerHistoryList = document.getElementById("drawer-history-list");
  const drawerEmptyHistory = document.getElementById("drawer-empty-history");

  const headerSignupBtn = document.getElementById("header-signup-btn");
  const headerThreeDotWrapper = document.getElementById("header-three-dot-wrapper");
  const drawerSignedOutHistoryCta = document.getElementById("drawer-signed-out-history-cta");
  const drawerSignedInHistoryWrap = document.getElementById("drawer-signed-in-history-wrap");
  const drawerHistorySignupBtn = document.getElementById("drawer-history-signup-btn");
  const accountSignedOutEl = document.getElementById("account-signed-out");
  const accountSignedInEl = document.getElementById("account-signed-in");
  const accountSigninBtn = document.getElementById("account-signin-btn");
  const accountAvatarEl = document.getElementById("account-avatar");
  const accountNameLabel = document.getElementById("account-name-label");
  const accountEmailLabel = document.getElementById("account-email-label");
  const drawerSettingsBtn = document.getElementById("drawer-settings-btn");

  const drawerSettingsPanel = document.getElementById("drawer-settings-panel");
  const settingsBackBtn = document.getElementById("settings-back-btn");
  const settingsPanelTitle = document.getElementById("settings-panel-title");
  const settingsMainList = document.getElementById("settings-main-list");
  const settingsSubviewContent = document.getElementById("settings-subview-content");
  const settingsAuthActionBtn = document.getElementById("settings-auth-action-btn");
  const settingsAuthActionTitle = document.getElementById("settings-auth-action-title");
  const settingsAuthActionSub = document.getElementById("settings-auth-action-sub");

  const googleOauthBackdrop = document.getElementById("google-oauth-backdrop");
  const googleStepAccounts = document.getElementById("google-step-accounts");
  const googleAccountsList = document.getElementById("google-accounts-list");
  const googleUseAnotherBtn = document.getElementById("google-use-another-btn");
  const googleCustomEntry = document.getElementById("google-custom-entry");
  const googleCustomName = document.getElementById("google-custom-name");
  const googleCustomEmail = document.getElementById("google-custom-email");
  const googleCustomNextBtn = document.getElementById("google-custom-next-btn");

  const googleStepConfirm = document.getElementById("google-step-confirm");
  const googleConfirmAvatar = document.getElementById("google-confirm-avatar");
  const googleConfirmName = document.getElementById("google-confirm-name");
  const googleConfirmEmail = document.getElementById("google-confirm-email");
  const googleConfirmBackBtn = document.getElementById("google-confirm-back-btn");
  const googleConfirmContinueBtn = document.getElementById("google-confirm-continue-btn");
  const googleOauthCancelBtn = document.getElementById("google-oauth-cancel-btn");

  const ctxBackdrop = document.getElementById("chat-item-context-backdrop");
  const ctxTitleEl = document.getElementById("chat-context-title");
  const ctxPinLabel = document.getElementById("ctx-pin-label");

  let activeCreationMode = "chat"; // "chat" | "image" | "video"
  let activeSettingsSubView = null;
  let contextTargetChat = null;

  // Saved chats store (newest pushed to front so latest chats stay at top)
  let savedChats = JSON.parse(localStorage.getItem("valen_saved_chats") || "[]");
  let accountState = JSON.parse(localStorage.getItem("valen_account") || "null") || {
    signedIn: false,
    name: "",
    email: "",
    voiceLanguage: "auto",
    notifications: {
      chat_replies: true,
      reminders_tasks: true,
      system_updates: true,
      memory_alerts: false,
    },
    personalIntelligence: {
      save_memories: true,
      chat_history_memory: true,
      auto_language_adapt: true,
      cross_session_context: true,
    },
  };

  const persistChats = () => {
    localStorage.setItem("valen_saved_chats", JSON.stringify(savedChats));
  };

  const persistAccount = () => {
    localStorage.setItem("valen_account", JSON.stringify(accountState));
  };

  const syncHeaderActionVisibility = () => {
    const hasActiveChat = Boolean(state.chatId) || state.messages.length > 0;
    if (!accountState.signedIn || !hasActiveChat) {
      headerSignupBtn?.classList.remove("hidden");
      headerThreeDotWrapper?.classList.add("hidden");
      threeDotDropdown?.classList.remove("is-open");
      threeDotBtn?.setAttribute("aria-expanded", "false");
    } else {
      headerSignupBtn?.classList.add("hidden");
      headerThreeDotWrapper?.classList.remove("hidden");
    }

    if (accountState.signedIn) {
      drawerSignedOutHistoryCta?.classList.add("hidden");
      drawerSignedInHistoryWrap?.classList.remove("hidden");
    } else {
      drawerSignedOutHistoryCta?.classList.remove("hidden");
      drawerSignedInHistoryWrap?.classList.add("hidden");
    }
  };

  const syncAccountFooter = () => {
    if (!accountSignedOutEl || !accountSignedInEl) return;
    if (accountState.signedIn) {
      accountSignedOutEl.classList.add("hidden");
      accountSignedInEl.classList.remove("hidden");
      const displayName = accountState.name || "";
      const displayEmail = accountState.email || "";
      accountNameLabel.textContent = displayName;
      accountEmailLabel.textContent = displayEmail;
      accountAvatarEl.textContent = (displayEmail[0] || displayName[0] || "U").toUpperCase();

      if (settingsAuthActionBtn && settingsAuthActionTitle && settingsAuthActionSub) {
        settingsAuthActionBtn.classList.add("danger");
        settingsAuthActionTitle.textContent = "Log Out";
        settingsAuthActionSub.textContent = `Signed in as ${displayEmail}`;
      }
    } else {
      accountSignedInEl.classList.add("hidden");
      accountSignedOutEl.classList.remove("hidden");

      if (settingsAuthActionBtn && settingsAuthActionTitle && settingsAuthActionSub) {
        settingsAuthActionBtn.classList.remove("danger");
        settingsAuthActionTitle.textContent = "Sign in";
        settingsAuthActionSub.textContent = "Continue with Google";
      }
    }
    syncHeaderActionVisibility();
  };

  const setSidebarOpen = (open) => {
    if (!leftSidebar || !sidebarBackdrop || !menuBtn) return;
    leftSidebar.classList.toggle("is-open", open);
    sidebarBackdrop.classList.toggle("hidden", !open);
    menuBtn.setAttribute("aria-expanded", String(open));
    if (!open) {
      closeSettingsPanel();
      closeValenApiPanel();
    }
  };

  document.addEventListener("valen:toggle-sidebar", (e) => {
    setSidebarOpen(Boolean(e.detail?.open));
  });

  sidebarBackdrop?.addEventListener("click", () => setSidebarOpen(false));
  drawerCloseBtn?.addEventListener("click", () => setSidebarOpen(false));

  drawerSearchToggleBtn?.addEventListener("click", () => {
    const isHidden = drawerSearchWrap.classList.contains("hidden");
    drawerSearchWrap.classList.toggle("hidden", !isHidden);
    if (isHidden) {
      drawerSearchInput.focus();
    } else {
      drawerSearchInput.value = "";
      drawerSearchClearBtn.classList.add("hidden");
      renderChatLists();
    }
  });

  drawerSearchInput?.addEventListener("input", () => {
    drawerSearchClearBtn.classList.toggle("hidden", drawerSearchInput.value.length === 0);
    renderChatLists();
  });

  drawerSearchClearBtn?.addEventListener("click", () => {
    drawerSearchInput.value = "";
    drawerSearchClearBtn.classList.add("hidden");
    renderChatLists();
    drawerSearchInput.focus();
  });

  const syncModeButtons = () => {
    drawerNewChatBtn?.classList.toggle("is-active", activeCreationMode === "chat");
    drawerImageGenBtn?.classList.toggle("is-active", activeCreationMode === "image");
    drawerVideoGenBtn?.classList.toggle("is-active", activeCreationMode === "video");
  };

  drawerNewChatBtn?.addEventListener("click", () => {
    stopActiveSpeech();
    if (isRecordingVoice) stopVoiceRecording(false);
    activeCreationMode = "chat";
    syncModeButtons();
    state.chatId = null;
    state.title = "New Chat";
    state.pinned = false;
    state.messages = [];
    renderChatFeed(false);
    syncStatusBadges();
    syncHeaderActionVisibility();
    setSidebarOpen(false);
    showToast("New chat started");
  });

  const isRunningInInstalledApp = () => {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true ||
      document.body.dataset.installed === "true"
    );
  };

  const buildGeneratedImageDataUrl = (promptText, indexNum = 1) => {
    const c = document.createElement("canvas");
    c.width = 480;
    c.height = 270;
    const ctx = c.getContext("2d");
    if (!ctx) return "";

    const seed = (promptText || "Valen.Ai").split("").reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 3 + indexNum), 0);
    const hueA = (seed * 37) % 360;
    const hueB = (hueA + 52) % 360;

    const bgGrad = ctx.createLinearGradient(0, 0, c.width, c.height);
    bgGrad.addColorStop(0, "#07090f");
    bgGrad.addColorStop(0.55, `hsla(${hueA}, 65%, 14%, 1)`);
    bgGrad.addColorStop(1, "#050507");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, c.width, c.height);

    const cx = c.width * 0.5;
    const cy = c.height * 0.5;
    const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 130);
    glow.addColorStop(0, "hsla(46, 98%, 74%, 0.65)");
    glow.addColorStop(0.55, `hsla(${hueB}, 88%, 55%, 0.22)`);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 130, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 8; i++) {
      ctx.strokeStyle = i % 2 === 0 ? "rgba(253, 224, 71, 0.55)" : "rgba(56, 189, 248, 0.45)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, 34 + i * 11, (i * 0.5) + (seed % 5) * 0.2, (i * 0.5) + 1.85);
      ctx.stroke();
    }

    ctx.fillStyle = "#f8fafc";
    ctx.font = "600 15px 'Space Grotesk', sans-serif";
    ctx.textAlign = "center";
    const safeLabel = (promptText || "Valen.Ai Visual").slice(0, 46);
    ctx.fillText(safeLabel, cx, c.height - 22);
    return c.toDataURL("image/png");
  };

  const triggerDirectImageDownload = (dataUrl, fileName = "valen-ai-image.png") => {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const promptAppDownloadForVideo = () => {
    openModal({
      title: "Download Valen.Ai App for Video",
      desc: "Website par sirf Image generation available hai. 10-second video (max 3 videos/day) banane ke liye Valen.Ai app download karein.",
      confirmText: "Download App",
      onConfirm: () => {
        const appInfoText = [
          "Valen.Ai App Installer Info",
          "App Name: Valen.Ai",
          "Video Limit: 3 videos per day",
          "Video Duration: 10 seconds per video",
          `URL: ${window.location.origin}/`,
        ].join("\n");
        const blob = new Blob([appInfoText], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "Valen-Ai-App-Setup.txt";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast("Valen.Ai app download started");
      },
    });
  };

  drawerImageGenBtn?.addEventListener("click", () => {
    activeCreationMode = "image";
    syncModeButtons();
    setSidebarOpen(false);
    chatInput.focus();
    showToast("Image mode active — type prompt & send");
  });

  drawerVideoGenBtn?.addEventListener("click", () => {
    setSidebarOpen(false);
    if (!isRunningInInstalledApp()) {
      activeCreationMode = "chat";
      syncModeButtons();
      promptAppDownloadForVideo();
      return;
    }
    activeCreationMode = "video";
    syncModeButtons();
    chatInput.focus();
    showToast("Video mode active (10s max, 3/day)");
  });

  const openChatContextMenu = (chatObj) => {
    contextTargetChat = chatObj;
    if (!ctxBackdrop || !ctxTitleEl || !ctxPinLabel) return;
    ctxTitleEl.textContent = chatObj.title;
    ctxPinLabel.textContent = chatObj.pinned ? "Unpin" : "Pin";
    ctxBackdrop.classList.remove("hidden");
  };

  const closeChatContextMenu = () => {
    contextTargetChat = null;
    ctxBackdrop?.classList.add("hidden");
  };

  ctxBackdrop?.addEventListener("click", (e) => {
    if (e.target === ctxBackdrop) closeChatContextMenu();
  });

  ctxBackdrop?.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-ctx-action]");
    if (!btn || !contextTargetChat) return;
    const action = btn.dataset.ctxAction;
    const target = contextTargetChat;
    closeChatContextMenu();

    if (action === "share") {
      const shareUrl = `${window.location.origin}/c/${target.id}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast("Chat link copied");
      } catch {
        showToast(`Share link: ${shareUrl}`);
      }
    } else if (action === "pin") {
      target.pinned = !target.pinned;
      if (state.chatId === target.id) {
        state.pinned = target.pinned;
        syncStatusBadges();
    syncHeaderActionVisibility();
      }
      persistChats();
      renderChatLists();
      fetch(`/api/chats/${target.id}/pin`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pinned: target.pinned }),
      }).catch(() => {});
      showToast(target.pinned ? "Chat pinned to top" : "Chat unpinned");
    } else if (action === "rename") {
      openModal({
        title: "Rename Chat",
        desc: "Enter a new title for this chat.",
        showInput: true,
        inputVal: target.title,
        confirmText: "Save",
        onConfirm: (val) => {
          const clean = val.trim();
          if (!clean) return;
          target.title = clean;
          if (state.chatId === target.id) {
            state.title = clean;
          }
          persistChats();
          renderChatLists();
          fetch(`/api/chats/${target.id}/rename`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title: clean }),
          }).catch(() => {});
          showToast("Chat renamed");
        },
      });
    } else if (action === "delete") {
      openModal({
        title: "Delete Chat?",
        desc: `Remove "${target.title}" from your chat history?`,
        confirmText: "Delete",
        onConfirm: () => {
          savedChats = savedChats.filter((c) => c.id !== target.id);
          persistChats();
          if (state.chatId === target.id) {
            state = { chatId: null, title: "New Chat", isTemporary: state.isTemporary, pinned: false, messages: [], attachments: [] };
            renderChatFeed(false);
            syncStatusBadges();
    syncHeaderActionVisibility();
          }
          renderChatLists();
          fetch(`/api/chats/${target.id}`, { method: "DELETE" }).catch(() => {});
          showToast("Chat deleted");
        },
      });
    }
  });

  const buildChatRowElement = (chatObj) => {
    const itemBtn = document.createElement("button");
    itemBtn.type = "button";
    itemBtn.className = `drawer-chat-item${state.chatId === chatObj.id ? " is-current" : ""}`;

    const titleSpan = document.createElement("span");
    titleSpan.className = "drawer-chat-title";
    titleSpan.textContent = chatObj.title;
    itemBtn.appendChild(titleSpan);

    if (chatObj.pinned) {
      const pinTag = document.createElement("span");
      pinTag.className = "drawer-pin-tag";
      pinTag.textContent = "Pinned";
      itemBtn.appendChild(pinTag);
    }

    let pressTimer = null;
    let longPressed = false;

    const clearPress = () => {
      if (pressTimer) {
        clearTimeout(pressTimer);
        pressTimer = null;
      }
    };

    itemBtn.addEventListener("pointerdown", () => {
      longPressed = false;
      clearPress();
      pressTimer = setTimeout(() => {
        longPressed = true;
        openChatContextMenu(chatObj);
      }, 480);
    });

    itemBtn.addEventListener("pointerup", clearPress);
    itemBtn.addEventListener("pointerleave", clearPress);
    itemBtn.addEventListener("pointercancel", clearPress);
    itemBtn.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      clearPress();
      openChatContextMenu(chatObj);
    });

    itemBtn.addEventListener("click", () => {
      if (longPressed) {
        longPressed = false;
        return;
      }
      state.chatId = chatObj.id;
      state.title = chatObj.title;
      state.pinned = Boolean(chatObj.pinned);
      state.isTemporary = Boolean(chatObj.isTemporary);
      state.messages = Array.isArray(chatObj.messages) ? [...chatObj.messages] : [];
      renderChatFeed(true);
      renderChatLists();
      syncStatusBadges();
    syncHeaderActionVisibility();
      setSidebarOpen(false);
    });

    return itemBtn;
  };

  // Renders Pinned chats on top and History chats in chronological newest-first order
  const renderChatLists = () => {
    if (!drawerPinnedList || !drawerHistoryList || !drawerPinnedSection || !drawerEmptyHistory) return;
    const query = (drawerSearchInput?.value || "").trim().toLowerCase();

    const filtered = savedChats.filter((c) => {
      if (!query) return true;
      return (c.title || "").toLowerCase().includes(query);
    });

    const pinnedItems = filtered.filter((c) => Boolean(c.pinned));
    const historyItems = filtered.filter((c) => !c.pinned);

    drawerPinnedList.innerHTML = "";
    pinnedItems.forEach((c) => drawerPinnedList.appendChild(buildChatRowElement(c)));
    drawerPinnedSection.classList.toggle("hidden", pinnedItems.length === 0);

    drawerHistoryList.innerHTML = "";
    historyItems.forEach((c) => drawerHistoryList.appendChild(buildChatRowElement(c)));
    drawerEmptyHistory.classList.toggle("hidden", filtered.length > 0);
  };

  const upsertSavedChat = ({ id, title, isTemporary, pinned, messages }) => {
    if (!accountState.signedIn || !id || isTemporary) return;
    const existingIdx = savedChats.findIndex((c) => c.id === id);
    const existingObj = existingIdx >= 0 ? savedChats[existingIdx] : null;
    const updated = {
      id,
      title: title || (existingObj ? existingObj.title : "New Chat"),
      isTemporary: false,
      pinned: typeof pinned === "boolean" ? pinned : (existingObj ? existingObj.pinned : false),
      messages: messages || (existingObj ? existingObj.messages : []),
      updatedAt: Date.now(),
    };
    if (existingIdx >= 0) {
      savedChats.splice(existingIdx, 1);
    }
    // Newest chat always moves to index 0 (top), pushing older chats down
    savedChats.unshift(updated);
    persistChats();
    renderChatLists();
  };

  // Sync top-right Pin/Unpin action with savedChats so pinned chat moves to top immediately
  const originalPinHandler = () => {
    if (state.chatId && !state.isTemporary) {
      upsertSavedChat({
        id: state.chatId,
        title: state.title,
        isTemporary: false,
        pinned: state.pinned,
        messages: state.messages,
      });
    }
  };

  // Hook chat submission & retry to persist chats in newest-first order
  const syncActiveChatToHistory = () => {
    syncHeaderActionVisibility();
    if (!accountState.signedIn || state.isTemporary || state.messages.length === 0) return;
    if (!state.chatId) {
      state.chatId = Math.random().toString(36).slice(2, 12);
    }
    upsertSavedChat({
      id: state.chatId,
      title: state.title,
      isTemporary: false,
      pinned: state.pinned,
      messages: state.messages,
    });
  };

  // Google Account Chooser & Confirmation OAuth Flow
  let pendingGoogleAccount = null;

  const getKnownGoogleAccounts = () => {
    const savedList = JSON.parse(localStorage.getItem("valen_google_accounts") || "null");
    return Array.isArray(savedList) ? savedList : [];
  };

  const openGoogleConfirmStep = (accObj) => {
    pendingGoogleAccount = accObj;
    googleStepAccounts.classList.add("hidden");
    googleStepConfirm.classList.remove("hidden");
    googleConfirmName.textContent = accObj.name;
    googleConfirmEmail.textContent = accObj.email;
    googleConfirmAvatar.textContent = (accObj.name[0] || accObj.email[0] || "G").toUpperCase();
    googleConfirmAvatar.style.background = accObj.avatar_color || "#2563eb";
  };

  const renderGoogleAccountsList = () => {
    const accounts = getKnownGoogleAccounts();
    googleAccountsList.innerHTML = "";
    accounts.forEach((acc) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "google-account-row";

      const av = document.createElement("span");
      av.className = "google-acc-avatar";
      av.style.background = acc.avatar_color || "#2563eb";
      av.textContent = (acc.name[0] || acc.email[0] || "G").toUpperCase();

      const info = document.createElement("span");
      info.className = "google-account-info";
      const strong = document.createElement("strong");
      strong.textContent = acc.name;
      const small = document.createElement("small");
      small.textContent = acc.email;
      info.appendChild(strong);
      info.appendChild(small);

      btn.appendChild(av);
      btn.appendChild(info);
      btn.addEventListener("click", () => openGoogleConfirmStep(acc));
      googleAccountsList.appendChild(btn);
    });
  };

  const promptSignIn = () => {
    pendingGoogleAccount = null;
    const hasSavedAccounts = getKnownGoogleAccounts().length > 0;
    googleCustomEntry.classList.toggle("hidden", hasSavedAccounts);
    googleCustomName.value = "";
    googleCustomEmail.value = "";
    googleStepConfirm.classList.add("hidden");
    googleStepAccounts.classList.remove("hidden");
    renderGoogleAccountsList();
    googleOauthBackdrop.classList.remove("hidden");
    if (!hasSavedAccounts) {
      setTimeout(() => googleCustomName.focus(), 50);
    }
  };

  googleUseAnotherBtn?.addEventListener("click", () => {
    googleCustomEntry.classList.toggle("hidden");
    if (!googleCustomEntry.classList.contains("hidden")) {
      googleCustomEmail.focus();
    }
  });

  googleCustomNextBtn?.addEventListener("click", () => {
    const emailVal = (googleCustomEmail.value || "").trim();
    if (!emailVal || !emailVal.includes("@")) {
      showToast("Enter a valid Google email");
      return;
    }
    const nameVal = (googleCustomName.value || "").trim() ||
      emailVal.split("@")[0].replace(/[._-]+/g, " ").replace(/ \w/g, (c) => c.toUpperCase());
    const newAcc = { name: nameVal, email: emailVal, avatar_color: "#0284c7" };
    const existing = getKnownGoogleAccounts();
    if (!existing.some((a) => a.email.toLowerCase() === emailVal.toLowerCase())) {
      existing.unshift(newAcc);
      localStorage.setItem("valen_google_accounts", JSON.stringify(existing));
    }
    openGoogleConfirmStep(newAcc);
  });

  googleConfirmBackBtn?.addEventListener("click", () => {
    googleStepConfirm.classList.add("hidden");
    googleStepAccounts.classList.remove("hidden");
  });

  googleConfirmContinueBtn?.addEventListener("click", () => {
    if (!pendingGoogleAccount) return;
    accountState.signedIn = true;
    accountState.name = pendingGoogleAccount.name;
    accountState.email = pendingGoogleAccount.email;
    persistAccount();
  
  // Purge any dummy placeholder accounts from earlier builds if present
  try {
    const dummyEmails = ["aarav.sharma@gmail.com", "valen.official@gmail.com", "dev.valenai@gmail.com", "user@valen.ai", "user@gmail.com"];
    const storedAccs = JSON.parse(localStorage.getItem("valen_google_accounts") || "[]");
    if (Array.isArray(storedAccs)) {
      const cleanedAccs = storedAccs.filter((a) => a && a.email && !dummyEmails.includes(a.email.toLowerCase()));
      localStorage.setItem("valen_google_accounts", JSON.stringify(cleanedAccs));
    }
    if (accountState && dummyEmails.includes((accountState.email || "").toLowerCase())) {
      accountState.signedIn = false;
      accountState.name = "";
      accountState.email = "";
      persistAccount();
      syncAccountFooter();
    }
  } catch {}

  syncAccountFooter();
    googleOauthBackdrop.classList.add("hidden");

    if (activeSettingsSubView === "manage_account") {
      openSettingsSubView("manage_account");
    }

    fetch("/api/auth/google/callback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pendingGoogleAccount),
    }).catch(() => {});

    showToast(`Signed in with Google (${accountState.email})`);
  });

  googleOauthCancelBtn?.addEventListener("click", () => {
    googleOauthBackdrop.classList.add("hidden");
  });

  googleOauthBackdrop?.addEventListener("click", (e) => {
    if (e.target === googleOauthBackdrop) {
      googleOauthBackdrop.classList.add("hidden");
    }
  });

  headerSignupBtn?.addEventListener("click", () => promptSignIn());
  drawerHistorySignupBtn?.addEventListener("click", () => promptSignIn());
  accountSigninBtn?.addEventListener("click", () => promptSignIn());

  const openSettingsPanel = () => {
    activeSettingsSubView = null;
    settingsPanelTitle.textContent = "Settings";
    settingsMainList.classList.remove("hidden");
    settingsSubviewContent.classList.add("hidden");
    drawerSettingsPanel.classList.remove("hidden");
  };

  const closeSettingsPanel = () => {
    activeSettingsSubView = null;
    drawerSettingsPanel?.classList.add("hidden");
    settingsSubviewContent && (settingsSubviewContent.innerHTML = "");
  };

  drawerSettingsBtn?.addEventListener("click", () => { closeValenApiPanel(); openSettingsPanel(); });

  // =========================================================================
  // VALEN API PANEL INSIDE TWO-LINE DRAWER (/api/valen-api & /api/options/endpoints)
  // =========================================================================
  const drawerValenApiBtn = document.getElementById("drawer-valen-api-btn");
  const drawerValenApiPanel = document.getElementById("drawer-valen-api-panel");
  const valenApiBackBtn = document.getElementById("valen-api-back-btn");
  const valenApiContent = document.getElementById("valen-api-content");

  const closeValenApiPanel = () => {
    drawerValenApiPanel?.classList.add("hidden");
  };

  const renderValenApiPanel = () => {
    if (!valenApiContent) return;
    valenApiContent.innerHTML = "";

    const savedApiCfg = JSON.parse(localStorage.getItem("valen_api_config") || "null") || {
      enabled: true,
      active_provider: "valen-core",
      api_key: "",
      base_url: window.location.origin,
      chat_model: "valen-chat-v1",
      image_model: "valen-vision-v1",
      video_model: "valen-motion-10s-v1",
    };

    const saveApiCfg = () => {
      localStorage.setItem("valen_api_config", JSON.stringify(savedApiCfg));
      fetch("/api/valen-api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(savedApiCfg),
      }).catch(() => {});
    };

    // Status & Enable Card
    const statusCard = document.createElement("div");
    statusCard.className = "vapi-card";
    const headRow = document.createElement("div");
    headRow.className = "vapi-row-head";
    const titleStrong = document.createElement("strong");
    titleStrong.textContent = "Valen API Engine";
    const statusPill = document.createElement("span");
    statusPill.className = "dc-pill-badge";
    statusPill.textContent = savedApiCfg.enabled ? "ACTIVE" : "DISABLED";
    headRow.appendChild(titleStrong);
    headRow.appendChild(statusPill);

    const enableRow = renderToggleItem("Enable Valen API Routing", Boolean(savedApiCfg.enabled), (val) => {
      savedApiCfg.enabled = val;
      saveApiCfg();
      renderValenApiPanel();
      showToast(val ? "Valen API Enabled" : "Valen API Disabled");
    });

    const keyLabel = document.createElement("small");
    keyLabel.className = "vapi-desc";
    keyLabel.textContent = "API Key (for Chat, Image, Video & Device Control)";
    const keyInput = document.createElement("input");
    keyInput.type = "password";
    keyInput.className = "modal-input";
    keyInput.placeholder = "Enter Valen API Key (optional for local mode)...";
    keyInput.value = savedApiCfg.api_key || "";

    const saveKeyBtn = document.createElement("button");
    saveKeyBtn.type = "button";
    saveKeyBtn.className = "modal-btn primary";
    saveKeyBtn.textContent = "Save Valen API Key";
    saveKeyBtn.addEventListener("click", () => {
      savedApiCfg.api_key = keyInput.value.trim();
      saveApiCfg();
      showToast("Valen API configuration saved");
    });

    statusCard.appendChild(headRow);
    statusCard.appendChild(enableRow);
    statusCard.appendChild(keyLabel);
    statusCard.appendChild(keyInput);
    statusCard.appendChild(saveKeyBtn);
    valenApiContent.appendChild(statusCard);

    // Dedicated Endpoints Registry
    const epHeading = document.createElement("div");
    epHeading.className = "dc-section-heading";
    epHeading.textContent = "Dedicated Option API Endpoints";
    valenApiContent.appendChild(epHeading);

    const endpointsList = [
      ["POST", "/api/chat/send", "Normal Chat & Attachments"],
      ["POST", "/api/chat/retry", "Regenerate Latest Reply"],
      ["POST", "/api/media/image/generate", "Image Generation (Direct Download)"],
      ["POST", "/api/media/video/generate", "Video Generation (App Only, 3/day, 10s)"],
      ["GET", "/api/media/video-quota", "Daily Video Quota Check"],
      ["GET", "/api/media/download/{asset_id}", "Direct Media File Download"],
      ["POST", "/api/live/session", "Live Golden Arc Voice Call"],
      ["POST", "/api/device-control", "Device Control Toggles & Permissions"],
      ["POST", "/api/device-control/execute", "Offline Voice Device Execution"],
      ["POST", "/api/tools/web-search", "Web Search Tool"],
      ["POST", "/api/tools/location", "GPS Location Tool"],
      ["POST", "/api/tools/screen-share", "Screen Share Tool"],
      ["POST", "/api/tools/code-exec", "Code Block Tool"],
      ["PATCH", "/api/chats/{chat_id}/pin", "Pin / Unpin Chat"],
      ["PATCH", "/api/chats/{chat_id}/rename", "Rename Chat"],
      ["DELETE", "/api/chats/{chat_id}", "Delete Chat"],
      ["PATCH", "/api/chats/{chat_id}/messages/{id}/reaction", "Like / Dislike Reaction"],
      ["PATCH", "/api/settings", "Language & App Settings"],
      ["POST", "/api/feedback", "User Feedback"],
      ["POST", "/api/auth/google/callback", "Google Account OAuth"],
      ["POST", "/api/valen-api", "Valen API Key & Model Config"],
    ];

    endpointsList.forEach(([method, route, desc]) => {
      const card = document.createElement("div");
      card.className = "vapi-card";
      const rHead = document.createElement("div");
      rHead.className = "vapi-row-head";
      const mBadge = document.createElement("span");
      mBadge.className = "vapi-method-badge";
      mBadge.textContent = method;
      const rCode = document.createElement("span");
      rCode.className = "vapi-route-code";
      rCode.textContent = route;
      rHead.appendChild(mBadge);
      rHead.appendChild(rCode);

      const dSmall = document.createElement("small");
      dSmall.className = "vapi-desc";
      dSmall.textContent = desc;

      card.appendChild(rHead);
      card.appendChild(dSmall);
      valenApiContent.appendChild(card);
    });
  };

  drawerValenApiBtn?.addEventListener("click", () => {
    closeSettingsPanel();
    renderValenApiPanel();
    drawerValenApiPanel?.classList.remove("hidden");
  });

  valenApiBackBtn?.addEventListener("click", closeValenApiPanel);


  settingsBackBtn?.addEventListener("click", () => {
    if (activeSettingsSubView) {
      activeSettingsSubView = null;
      settingsPanelTitle.textContent = "Settings";
      settingsSubviewContent.classList.add("hidden");
      settingsMainList.classList.remove("hidden");
    } else {
      closeSettingsPanel();
    }
  });

  const renderToggleItem = (label, isOn, onToggle) => {
    const row = document.createElement("div");
    row.className = "toggle-switch-row";
    const span = document.createElement("span");
    span.textContent = label;
    const sw = document.createElement("button");
    sw.type = "button";
    sw.className = `toggle-switch${isOn ? " is-on" : ""}`;
    sw.setAttribute("aria-pressed", String(isOn));
    sw.addEventListener("click", () => {
      const nextVal = !sw.classList.contains("is-on");
      sw.classList.toggle("is-on", nextVal);
      sw.setAttribute("aria-pressed", String(nextVal));
      onToggle(nextVal);
    });
    row.appendChild(span);
    row.appendChild(sw);
    return row;
  };

  const openSettingsSubView = (viewKey) => {
    if (viewKey === "user_limit") return;
    activeSettingsSubView = viewKey;
    settingsMainList.classList.add("hidden");
    settingsSubviewContent.classList.remove("hidden");
    settingsSubviewContent.innerHTML = "";

    if (viewKey === "language") {
      settingsPanelTitle.textContent = t("language");

      const searchWrap = document.createElement("div");
      searchWrap.className = "lang-search-box";
      const searchInput = document.createElement("input");
      searchInput.type = "text";
      searchInput.className = "drawer-search-input";
      searchInput.placeholder = t("search_languages");
      searchWrap.appendChild(searchInput);

      const listBox = document.createElement("div");
      listBox.style.display = "flex";
      listBox.style.flexDirection = "column";
      listBox.style.gap = "7px";

      const renderLangOptions = (filterStr = "") => {
        const q = filterStr.trim().toLowerCase();
        listBox.innerHTML = "";
        WORLD_LANGUAGES.forEach((langObj) => {
          if (
            q &&
            !langObj.native.toLowerCase().includes(q) &&
            !langObj.english.toLowerCase().includes(q) &&
            !langObj.code.toLowerCase().includes(q)
          ) {
            return;
          }
          const btn = document.createElement("button");
          btn.type = "button";
          const isSel = activeAppLanguage === langObj.code;
          btn.className = `lang-option-btn${isSel ? " is-selected" : ""}`;

          const namesWrap = document.createElement("span");
          namesWrap.className = "lang-option-names";
          const nativeStrong = document.createElement("strong");
          nativeStrong.textContent = langObj.native;
          const engSmall = document.createElement("small");
          engSmall.textContent = langObj.english;
          namesWrap.appendChild(nativeStrong);
          namesWrap.appendChild(engSmall);

          const checkSpan = document.createElement("span");
          checkSpan.className = "lang-check-mark";
          checkSpan.textContent = isSel ? "✓" : "";

          btn.appendChild(namesWrap);
          btn.appendChild(checkSpan);

          btn.addEventListener("click", () => {
            applyAppLanguage(langObj.code, true);
            settingsPanelTitle.textContent = t("language");
            searchInput.placeholder = t("search_languages");
            renderLangOptions(searchInput.value);
          });

          listBox.appendChild(btn);
        });
      };

      searchInput.addEventListener("input", () => renderLangOptions(searchInput.value));
      settingsSubviewContent.appendChild(searchWrap);
      settingsSubviewContent.appendChild(listBox);
      renderLangOptions("");
      return;
    }

    if (viewKey === "manage_account") {
      settingsPanelTitle.textContent = "Manage Account";
      const info = document.createElement("p");
      info.className = "modal-desc";
      info.textContent = accountState.signedIn
        ? `Active account: ${accountState.name} (${accountState.email})`
        : "Currently signed out.";
      const switchBtn = document.createElement("button");
      switchBtn.type = "button";
      switchBtn.className = "modal-btn primary";
      switchBtn.textContent = accountState.signedIn ? "Switch / Change Account" : "Sign in";
      switchBtn.addEventListener("click", () => promptSignIn());
      settingsSubviewContent.appendChild(info);
      settingsSubviewContent.appendChild(switchBtn);
    } else if (viewKey === "notifications") {
      settingsPanelTitle.textContent = "Notifications";
      const items = [
        ["chat_replies", "Chat Responses & Alerts"],
        ["reminders_tasks", "Reminders & Activity"],
        ["system_updates", "App & Feature Updates"],
        ["memory_alerts", "Memory & Context Notices"],
      ];
      items.forEach(([key, label]) => {
        settingsSubviewContent.appendChild(
          renderToggleItem(label, Boolean(accountState.notifications[key]), (val) => {
            accountState.notifications[key] = val;
            persistAccount();
            fetch("/api/settings", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ notifications: accountState.notifications }),
            }).catch(() => {});
          })
        );
      });
    } else if (viewKey === "personal_intelligence") {
      settingsPanelTitle.textContent = "Personal Intelligence";
      const piItems = [
        ["save_memories", "Save Important Memories"],
        ["chat_history_memory", "Remember Chat Context"],
        ["auto_language_adapt", "Auto-Adapt Language (Hindi / Hinglish / English)"],
        ["cross_session_context", "Smart Cross-Chat Continuity"],
      ];
      piItems.forEach(([key, label]) => {
        settingsSubviewContent.appendChild(
          renderToggleItem(label, Boolean(accountState.personalIntelligence[key]), (val) => {
            accountState.personalIntelligence[key] = val;
            persistAccount();
            fetch("/api/settings", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ personal_intelligence: accountState.personalIntelligence }),
            }).catch(() => {});
          })
        );
      });
    } else if (viewKey === "theme") {
      settingsPanelTitle.textContent = "Theme";
      const currentTheme = document.body.getAttribute("data-theme") || "dark";
      settingsSubviewContent.appendChild(
        renderToggleItem("Dark Theme (Obsidian Night)", currentTheme === "dark", (isDark) => {
          applyTheme(isDark ? "dark" : "light");
        })
      );
    } else if (viewKey === "voice") {
      settingsPanelTitle.textContent = "Voice";
      const note = document.createElement("p");
      note.className = "modal-desc";
      note.textContent = "Choose default voice language. If you ask in chat to speak in Hindi or English, Valen.Ai automatically adapts.";
      settingsSubviewContent.appendChild(note);

      const langs = [
        ["auto", "Auto (Hindi / Hinglish / English)"],
        ["en-IN", "English (India)"],
        ["hi-IN", "Hindi (हिन्दी)"],
        ["en-US", "English (US)"],
      ];
      langs.forEach(([code, label]) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "settings-row-btn";
        btn.innerHTML = `<span>${label}</span><small>${accountState.voiceLanguage === code ? "Selected" : ""}</small>`;
        btn.addEventListener("click", () => {
          accountState.voiceLanguage = code;
          persistAccount();
          if (recognition) recognition.lang = code === "auto" ? "en-IN" : code;
          fetch("/api/settings", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ voice_language: code }),
          }).catch(() => {});
          openSettingsSubView("voice");
          showToast(`Voice language: ${label}`);
        });
        settingsSubviewContent.appendChild(btn);
      });
    } else if (viewKey === "media") {
      settingsPanelTitle.textContent = "Media";
      settingsSubviewContent.appendChild(
        renderToggleItem("Auto-Speak AI Responses", Boolean(accountState.autoSpeak), (val) => {
          accountState.autoSpeak = val;
          persistAccount();
        })
      );
      settingsSubviewContent.appendChild(
        renderToggleItem("High-Quality Image Attachments", true, () => {})
      );
    } else if (viewKey === "device_control") {
      settingsPanelTitle.textContent = "Device Control";

      if (!isAppFormEnvironment()) {
        const note = document.createElement("p");
        note.className = "modal-desc";
        note.textContent =
          "Offline A-Z Device Control sirf installed Valen.Ai App / APK mein kaam karega. Pehle Valen.Ai app ya APK install karein, phir Phone Settings mein jaakar APK ko full permissions (Accessibility, Overlay, Device Admin) add karein.";
        const installBtn = document.createElement("button");
        installBtn.type = "button";
        installBtn.className = "modal-btn primary";
        installBtn.textContent = "Download / Install Valen.Ai App";
        installBtn.addEventListener("click", () => promptAppDownloadForVideo());
        settingsSubviewContent.appendChild(note);
        settingsSubviewContent.appendChild(installBtn);
        return;
      }

      const defaultDcState = {
        master_enabled: true,
        permissions: {
          accessibility_service: false,
          display_over_other_apps: false,
          device_admin_apk: false,
          notification_listener: false,
          unrestricted_battery_screen_off: false,
        },
        toggles: {
          offline_voice_engine: true,
          screen_off_wake_listen: true,
          floating_golden_orb_overlay: true,
          wake_word_hey_valen: true,
          wifi_control: true,
          mobile_data_control: true,
          bluetooth_control: true,
          hotspot_control: true,
          airplane_mode_control: false,
          location_gps_control: true,
          nfc_nearby_control: true,
          flashlight_torch: true,
          brightness_control: true,
          screen_timeout_awake: true,
          auto_rotate_screen: true,
          dark_light_mode: true,
          volume_media_ring_alarm: true,
          do_not_disturb_dnd: true,
          vibration_haptics: true,
          battery_saver_mode: true,
          make_receive_calls: true,
          speakerphone_auto_switch: true,
          read_send_sms: true,
          contact_search_dial: true,
          open_close_any_app: true,
          screen_tap_scroll_touch: true,
          voice_typing_auto_send: true,
          home_back_recent_nav: true,
          notification_reader_reply: true,
          camera_photo_video: true,
          screenshot_screen_record: true,
          music_video_playback: true,
          alarm_timer_stopwatch: true,
          calculator_ram_clean: true,
          screen_lock_wake: true,
          sensitive_action_confirm: true,
        },
      };

      const dcSaved = JSON.parse(localStorage.getItem("valen_device_controller") || "null") || {};
      const dcState = {
        master_enabled: typeof dcSaved.master_enabled === "boolean" ? dcSaved.master_enabled : defaultDcState.master_enabled,
        permissions: { ...defaultDcState.permissions, ...(dcSaved.permissions || {}) },
        toggles: { ...defaultDcState.toggles, ...(dcSaved.toggles || {}) },
      };

      const persistDcState = () => {
        localStorage.setItem("valen_device_controller", JSON.stringify(dcState));
        window.ValenDeviceBridge = {
          isOfflineReady: Boolean(dcState.master_enabled && dcState.toggles.offline_voice_engine),
          screenOffActive: Boolean(dcState.master_enabled && dcState.toggles.screen_off_wake_listen),
          hasNativeApkBridge: Boolean(window.AndroidDeviceController),
          state: dcState,
        };
        fetch("/api/device-control", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(dcState),
        }).catch(() => {});
      };
      persistDcState();

      const triggerApkPermissionIntent = (permKey, label) => {
        const intentMap = {
          accessibility_service: "intent:#Intent;action=android.settings.ACCESSIBILITY_SETTINGS;end",
          display_over_other_apps: "intent:#Intent;action=android.settings.action.MANAGE_OVERLAY_PERMISSION;end",
          device_admin_apk: "intent:#Intent;action=android.app.action.ADD_DEVICE_ADMIN;end",
          notification_listener: "intent:#Intent;action=android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS;end",
          unrestricted_battery_screen_off: "intent:#Intent;action=android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS;end",
        };
        if (window.AndroidDeviceController && typeof window.AndroidDeviceController.openPermission === "function") {
          try { window.AndroidDeviceController.openPermission(permKey); } catch {}
        } else if (intentMap[permKey]) {
          try { window.location.href = intentMap[permKey]; } catch {}
        }
        dcState.permissions[permKey] = !dcState.permissions[permKey];
        persistDcState();
        openSettingsSubView("device_control");
        showToast(`${label}: ${dcState.permissions[permKey] ? "Added / Enabled" : "Pending"}`);
      };

      // Master Banner
      const banner = document.createElement("div");
      banner.className = "dc-header-banner";
      const topRow = document.createElement("div");
      topRow.className = "dc-status-row";
      const badge = document.createElement("span");
      badge.className = "dc-pill-badge";
      badge.textContent = dcState.master_enabled ? "OFFLINE A-Z READY" : "PAUSED";
      const bridgeChip = document.createElement("span");
      const hasBridge = Boolean(window.AndroidDeviceController);
      bridgeChip.className = `dc-bridge-chip${hasBridge ? " is-connected" : ""}`;
      bridgeChip.textContent = hasBridge ? "APK Bridge Connected" : "Web/PWA Bridge Ready";
      topRow.appendChild(badge);
      topRow.appendChild(bridgeChip);

      const masterRow = renderToggleItem("Master Device Control (A-Z)", dcState.master_enabled, (val) => {
        dcState.master_enabled = val;
        persistDcState();
        openSettingsSubView("device_control");
        showToast(val ? "Master Device Control ON" : "Master Device Control OFF");
      });
      banner.appendChild(topRow);
      banner.appendChild(masterRow);
      settingsSubviewContent.appendChild(banner);

      // Quick Search + All ON / Default Reset Toolbar
      const dcToolbar = document.createElement("div");
      dcToolbar.className = "dc-toolbar-row";
      const dcSearch = document.createElement("input");
      dcSearch.type = "text";
      dcSearch.className = "dc-search-input";
      dcSearch.placeholder = "Search 36 device controls...";
      const allOnBtn = document.createElement("button");
      allOnBtn.type = "button";
      allOnBtn.className = "dc-mini-btn";
      allOnBtn.textContent = "All ON";
      allOnBtn.addEventListener("click", () => {
        dcState.master_enabled = true;
        Object.keys(dcState.toggles).forEach((k) => { dcState.toggles[k] = true; });
        persistDcState();
        openSettingsSubView("device_control");
        showToast("All 36 device controls enabled");
      });
      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "dc-mini-btn";
      resetBtn.textContent = "Reset";
      resetBtn.addEventListener("click", () => {
        dcState.toggles = { ...defaultDcState.toggles };
        persistDcState();
        openSettingsSubView("device_control");
        showToast("Device controls reset to default");
      });
      dcToolbar.appendChild(dcSearch);
      dcToolbar.appendChild(allOnBtn);
      dcToolbar.appendChild(resetBtn);
      settingsSubviewContent.appendChild(dcToolbar);

      dcSearch.addEventListener("input", () => {
        const q = dcSearch.value.trim().toLowerCase();
        settingsSubviewContent.querySelectorAll(".dc-toggle-card").forEach((cardEl) => {
          const txt = (cardEl.textContent || "").toLowerCase();
          cardEl.classList.toggle("hidden", Boolean(q) && !txt.includes(q));
        });
      });

      // APK System & Phone Settings Add-On Section
      const permHeading = document.createElement("div");
      permHeading.className = "dc-section-heading";
      permHeading.textContent = "Phone Settings — Add APK Full Access";
      settingsSubviewContent.appendChild(permHeading);

      const permItems = [
        ["accessibility_service", "Accessibility Service (Full Tap/Type)", "Settings > Accessibility > Valen.Ai APK"],
        ["display_over_other_apps", "Display Over Other Apps (Golden Orb)", "Settings > Apps > Draw over other apps"],
        ["device_admin_apk", "Device Admin & APK Control", "Settings > Security > Device admin apps"],
        ["notification_listener", "Notifications Read & Reply", "Settings > Notification access"],
        ["unrestricted_battery_screen_off", "Screen-Off & Background Run", "Settings > Battery > Unrestricted"],
      ];

      permItems.forEach(([pKey, pTitle, pPath]) => {
        const card = document.createElement("div");
        card.className = "dc-perm-card";
        const meta = document.createElement("div");
        meta.className = "dc-perm-meta";
        const st = document.createElement("strong");
        st.textContent = pTitle;
        const sm = document.createElement("small");
        sm.textContent = `${pPath} • ${dcState.permissions[pKey] ? "Added" : "Add in Settings"}`;
        meta.appendChild(st);
        meta.appendChild(sm);

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dc-perm-action-btn";
        btn.textContent = dcState.permissions[pKey] ? "Added ✓" : "Add in Settings";
        btn.addEventListener("click", () => triggerApkPermissionIntent(pKey, pTitle));

        card.appendChild(meta);
        card.appendChild(btn);
        settingsSubviewContent.appendChild(card);
      });

      // All 36 Offline Voice Device Control Toggles grouped cleanly
      const toggleGroups = [
        [
          "Offline Voice & Screen-Off Engine",
          [
            ["offline_voice_engine", "Offline Voice Command Engine", "Run commands without internet"],
            ["screen_off_wake_listen", "Screen-Off Voice Execution", "Works even when screen is off/locked"],
            ["floating_golden_orb_overlay", "Floating Golden Orb", "Stay outside app on home & other apps"],
            ["wake_word_hey_valen", "Wake Word (Hey Valen)", "Hands-free voice activation"],
          ],
        ],
        [
          "Connectivity & Network",
          [
            ["wifi_control", "Wi-Fi Toggle", "Turn Wi-Fi on/off by voice"],
            ["mobile_data_control", "Mobile Data (4G/5G)", "Turn cellular data on/off"],
            ["bluetooth_control", "Bluetooth Toggle", "Control Bluetooth & audio devices"],
            ["hotspot_control", "Personal Hotspot", "Turn hotspot on/off"],
            ["airplane_mode_control", "Airplane Mode", "Toggle flight mode"],
            ["location_gps_control", "Location / GPS", "Toggle GPS location access"],
            ["nfc_nearby_control", "NFC & Nearby Share", "Toggle NFC & quick share"],
          ],
        ],
        [
          "Display, Sound & Hardware",
          [
            ["flashlight_torch", "Flashlight / Torch", "Voice torch on/off"],
            ["brightness_control", "Screen Brightness", "Adjust brightness or auto mode"],
            ["screen_timeout_awake", "Keep Screen Awake", "Control screen timeout"],
            ["auto_rotate_screen", "Auto-Rotate Screen", "Lock/unlock screen rotation"],
            ["dark_light_mode", "Dark / Light System Theme", "Switch device theme"],
            ["volume_media_ring_alarm", "Media, Ring & Alarm Volume", "Control all volume streams"],
            ["do_not_disturb_dnd", "Do Not Disturb (DND)", "Toggle silent/DND mode"],
            ["vibration_haptics", "Vibration & Haptics", "Control touch vibration"],
            ["battery_saver_mode", "Battery Saver", "Enable/disable power saving"],
          ],
        ],
        [
          "Calls, SMS & Contacts",
          [
            ["make_receive_calls", "Phone Calls", "Dial or answer calls by voice"],
            ["speakerphone_auto_switch", "Call Speaker Auto-Switch", "Toggle speaker during calls"],
            ["read_send_sms", "Read & Send SMS", "Offline text messaging by voice"],
            ["contact_search_dial", "Contacts Lookup & Dial", "Find and call saved contacts"],
          ],
        ],
        [
          "Apps, Touch & Screen Navigation",
          [
            ["open_close_any_app", "Open & Close Any App", "Launch or close any installed app"],
            ["screen_tap_scroll_touch", "Full Screen Tap & Scroll", "Touch, swipe, and scroll anywhere"],
            ["voice_typing_auto_send", "Voice Typing & Auto-Send", "Dictate & send inside any app"],
            ["home_back_recent_nav", "Home, Back & Recent Apps", "Navigate system buttons by voice"],
            ["notification_reader_reply", "Notification Reader & Reply", "Hear & reply to notifications"],
          ],
        ],
        [
          "Camera, Media, Utilities & Security",
          [
            ["camera_photo_video", "Camera Photo & Video", "Capture photos or record video"],
            ["screenshot_screen_record", "Screenshot & Screen Record", "Take screenshots or record screen"],
            ["music_video_playback", "Media Playback Control", "Play, pause, next, previous track"],
            ["alarm_timer_stopwatch", "Alarm, Timer & Stopwatch", "Set alarms and timers by voice"],
            ["calculator_ram_clean", "Calculator & Memory Clean", "Quick math & background cleanup"],
            ["screen_lock_wake", "Screen Lock / Wake", "Lock or wake display by voice"],
            ["sensitive_action_confirm", "Sensitive Action Confirmation", "Ask voice confirmation before critical actions"],
          ],
        ],
      ];

      toggleGroups.forEach(([secTitle, secItems]) => {
        const secHead = document.createElement("div");
        secHead.className = "dc-section-heading";
        secHead.textContent = secTitle;
        settingsSubviewContent.appendChild(secHead);

        secItems.forEach(([tKey, tLabel, tSub]) => {
          const card = document.createElement("div");
          card.className = `dc-toggle-card${dcState.master_enabled ? "" : " is-locked"}`;

          const txtBox = document.createElement("div");
          txtBox.className = "dc-toggle-text";
          const st = document.createElement("strong");
          st.textContent = tLabel;
          const sm = document.createElement("small");
          sm.textContent = tSub;
          txtBox.appendChild(st);
          txtBox.appendChild(sm);

          const sw = document.createElement("button");
          sw.type = "button";
          const isOn = Boolean(dcState.toggles[tKey]);
          sw.className = `toggle-switch${isOn ? " is-on" : ""}`;
          sw.disabled = !dcState.master_enabled;
          sw.setAttribute("aria-pressed", String(isOn));
          sw.addEventListener("click", () => {
            if (!dcState.master_enabled) return;
            const nextVal = !dcState.toggles[tKey];
            dcState.toggles[tKey] = nextVal;
            sw.classList.toggle("is-on", nextVal);
            sw.setAttribute("aria-pressed", String(nextVal));
            persistDcState();
            showToast(`${tLabel}: ${nextVal ? "ON" : "OFF"}`);
          });

          card.appendChild(txtBox);
          card.appendChild(sw);
          settingsSubviewContent.appendChild(card);
        });
      });
    } else if (viewKey === "import_memory") {
      settingsPanelTitle.textContent = "Import Memory";
      const note = document.createElement("p");
      note.className = "modal-desc";
      note.textContent = "Import saved memories or chat notes into Valen.Ai.";
      const area = document.createElement("textarea");
      area.className = "modal-textarea";
      area.rows = 4;
      area.placeholder = "Paste memories, preferences, or notes to import...";
      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "modal-btn primary";
      saveBtn.textContent = "Import Memory";
      saveBtn.addEventListener("click", () => {
        const txt = area.value.trim();
        if (!txt) return;
        const imported = JSON.parse(localStorage.getItem("valen_imported_memories") || "[]");
        imported.unshift({ text, importedAt: new Date().toISOString() });
        localStorage.setItem("valen_imported_memories", JSON.stringify(imported));
        area.value = "";
        showToast("Memory imported into Valen.Ai");
      });
      settingsSubviewContent.appendChild(note);
      settingsSubviewContent.appendChild(area);
      settingsSubviewContent.appendChild(saveBtn);
    }
  };

  settingsMainList?.addEventListener("click", (e) => {
    const rowBtn = e.target.closest("[data-subview]");
    if (!rowBtn) return;
    openSettingsSubView(rowBtn.dataset.subview);
  });

  settingsAuthActionBtn?.addEventListener("click", () => {
    if (accountState.signedIn) {
      accountState.signedIn = false;
      persistAccount();
      syncAccountFooter();
      closeSettingsPanel();
      fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
      showToast("Logged out");
    } else {
      promptSignIn();
    }
  });

  // Patch pin button & chat submission so savedChats stay synced automatically
  threeDotDropdown?.addEventListener("click", (e) => {
    const item = e.target.closest(".dropdown-item");
    if (!item) return;
    if (item.dataset.action === "pin") {
      setTimeout(originalPinHandler, 10);
    } else if (item.dataset.action === "delete" && state.chatId) {
      savedChats = savedChats.filter((c) => c.id !== state.chatId);
      persistChats();
      renderChatLists();
    }
  });



  syncAccountFooter();
  syncModeButtons();
  renderChatLists();


  // =========================================================================
  // 8. WORLD LANGUAGES ENGINE (100+ GLOBAL LANGUAGES) & CROSS-DEVICE ADAPTATION
  // =========================================================================
  const WORLD_LANGUAGES = [
    { code: "en", native: "English", english: "English", speech: "en-US", rtl: false },
    { code: "hi", native: "हिन्दी", english: "Hindi", speech: "hi-IN", rtl: false },
    { code: "hinglish", native: "Hinglish (Hindi + English)", english: "Hinglish", speech: "en-IN", rtl: false },
    { code: "bn", native: "বাংলা", english: "Bengali", speech: "bn-IN", rtl: false },
    { code: "te", native: "తెలుగు", english: "Telugu", speech: "te-IN", rtl: false },
    { code: "mr", native: "मराठी", english: "Marathi", speech: "mr-IN", rtl: false },
    { code: "ta", native: "தமிழ்", english: "Tamil", speech: "ta-IN", rtl: false },
    { code: "ur", native: "اردو", english: "Urdu", speech: "ur-PK", rtl: true },
    { code: "gu", native: "ગુજરાતી", english: "Gujarati", speech: "gu-IN", rtl: false },
    { code: "kn", native: "ಕನ್ನಡ", english: "Kannada", speech: "kn-IN", rtl: false },
    { code: "ml", native: "മലയാളം", english: "Malayalam", speech: "ml-IN", rtl: false },
    { code: "pa", native: "ਪੰਜਾਬੀ", english: "Punjabi", speech: "pa-IN", rtl: false },
    { code: "or", native: "ଓଡ଼ିଆ", english: "Odia", speech: "or-IN", rtl: false },
    { code: "as", native: "অসমীয়া", english: "Assamese", speech: "as-IN", rtl: false },
    { code: "ne", native: "नेपाली", english: "Nepali", speech: "ne-NP", rtl: false },
    { code: "si", native: "සිංහල", english: "Sinhala", speech: "si-LK", rtl: false },
    { code: "zh-CN", native: "简体中文", english: "Chinese (Simplified)", speech: "zh-CN", rtl: false },
    { code: "zh-TW", native: "繁體中文", english: "Chinese (Traditional)", speech: "zh-TW", rtl: false },
    { code: "ja", native: "日本語", english: "Japanese", speech: "ja-JP", rtl: false },
    { code: "ko", native: "한국어", english: "Korean", speech: "ko-KR", rtl: false },
    { code: "es", native: "Español", english: "Spanish", speech: "es-ES", rtl: false },
    { code: "fr", native: "Français", english: "French", speech: "fr-FR", rtl: false },
    { code: "de", native: "Deutsch", english: "German", speech: "de-DE", rtl: false },
    { code: "ar", native: "العربية", english: "Arabic", speech: "ar-SA", rtl: true },
    { code: "pt", native: "Português", english: "Portuguese", speech: "pt-BR", rtl: false },
    { code: "ru", native: "Русский", english: "Russian", speech: "ru-RU", rtl: false },
    { code: "id", native: "Bahasa Indonesia", english: "Indonesian", speech: "id-ID", rtl: false },
    { code: "ms", native: "Bahasa Melayu", english: "Malay", speech: "ms-MY", rtl: false },
    { code: "tr", native: "Türkçe", english: "Turkish", speech: "tr-TR", rtl: false },
    { code: "vi", native: "Tiếng Việt", english: "Vietnamese", speech: "vi-VN", rtl: false },
    { code: "th", native: "ไทย", english: "Thai", speech: "th-TH", rtl: false },
    { code: "it", native: "Italiano", english: "Italian", speech: "it-IT", rtl: false },
    { code: "nl", native: "Nederlands", english: "Dutch", speech: "nl-NL", rtl: false },
    { code: "pl", native: "Polski", english: "Polish", speech: "pl-PL", rtl: false },
    { code: "uk", native: "Українська", english: "Ukrainian", speech: "uk-UA", rtl: false },
    { code: "fa", native: "فارسی", english: "Persian", speech: "fa-IR", rtl: true },
    { code: "he", native: "עברית", english: "Hebrew", speech: "he-IL", rtl: true },
    { code: "sv", native: "Svenska", english: "Swedish", speech: "sv-SE", rtl: false },
    { code: "no", native: "Norsk", english: "Norwegian", speech: "nb-NO", rtl: false },
    { code: "da", native: "Dansk", english: "Danish", speech: "da-DK", rtl: false },
    { code: "fi", native: "Suomi", english: "Finnish", speech: "fi-FI", rtl: false },
    { code: "el", native: "Ελληνικά", english: "Greek", speech: "el-GR", rtl: false },
    { code: "cs", native: "Čeština", english: "Czech", speech: "cs-CZ", rtl: false },
    { code: "ro", native: "Română", english: "Romanian", speech: "ro-RO", rtl: false },
    { code: "hu", native: "Magyar", english: "Hungarian", speech: "hu-HU", rtl: false },
    { code: "sk", native: "Slovenčina", english: "Slovak", speech: "sk-SK", rtl: false },
    { code: "bg", native: "Български", english: "Bulgarian", speech: "bg-BG", rtl: false },
    { code: "hr", native: "Hrvatski", english: "Croatian", speech: "hr-HR", rtl: false },
    { code: "sr", native: "Српски", english: "Serbian", speech: "sr-RS", rtl: false },
    { code: "sl", native: "Slovenščina", english: "Slovenian", speech: "sl-SI", rtl: false },
    { code: "lt", native: "Lietuvių", english: "Lithuanian", speech: "lt-LT", rtl: false },
    { code: "lv", native: "Latviešu", english: "Latvian", speech: "lv-LV", rtl: false },
    { code: "et", native: "Eesti", english: "Estonian", speech: "et-EE", rtl: false },
    { code: "fil", native: "Filipino / Tagalog", english: "Filipino", speech: "fil-PH", rtl: false },
    { code: "sw", native: "Kiswahili", english: "Swahili", speech: "sw-KE", rtl: false },
    { code: "am", native: "አማርኛ", english: "Amharic", speech: "am-ET", rtl: false },
    { code: "ha", native: "Hausa", english: "Hausa", speech: "ha-NG", rtl: false },
    { code: "yo", native: "Yorùbá", english: "Yoruba", speech: "yo-NG", rtl: false },
    { code: "ig", native: "Igbo", english: "Igbo", speech: "ig-NG", rtl: false },
    { code: "zu", native: "isiZulu", english: "Zulu", speech: "zu-ZA", rtl: false },
    { code: "af", native: "Afrikaans", english: "Afrikaans", speech: "af-ZA", rtl: false },
    { code: "my", native: "မြန်မာဘာသာ", english: "Burmese", speech: "my-MM", rtl: false },
    { code: "km", native: "ភាសាខ្មែរ", english: "Khmer", speech: "km-KH", rtl: false },
    { code: "lo", native: "ລາວ", english: "Lao", speech: "lo-LA", rtl: false },
    { code: "mn", native: "Монгол", english: "Mongolian", speech: "mn-MN", rtl: false },
    { code: "kk", native: "Қазақ тілі", english: "Kazakh", speech: "kk-KZ", rtl: false },
    { code: "uz", native: "Oʻzbekcha", english: "Uzbek", speech: "uz-UZ", rtl: false },
    { code: "az", native: "Azərbaycan dili", english: "Azerbaijani", speech: "az-AZ", rtl: false },
    { code: "ka", native: "ქართული", english: "Georgian", speech: "ka-GE", rtl: false },
    { code: "hy", native: "Հայերեն", english: "Armenian", speech: "hy-AM", rtl: false },
    { code: "ps", native: "پښتو", english: "Pashto", speech: "ps-AF", rtl: true },
    { code: "sd", native: "سنڌي", english: "Sindhi", speech: "sd-PK", rtl: true },
    { code: "ku", native: "Kurdî", english: "Kurdish", speech: "ku-TR", rtl: false },
    { code: "ca", native: "Català", english: "Catalan", speech: "ca-ES", rtl: false },
    { code: "eu", native: "Euskara", english: "Basque", speech: "eu-ES", rtl: false },
    { code: "gl", native: "Galego", english: "Galician", speech: "gl-ES", rtl: false },
    { code: "is", native: "Íslenska", english: "Icelandic", speech: "is-IS", rtl: false },
    { code: "ga", native: "Gaeilge", english: "Irish", speech: "ga-IE", rtl: false },
    { code: "cy", native: "Cymraeg", english: "Welsh", speech: "cy-GB", rtl: false },
    { code: "sq", native: "Shqip", english: "Albanian", speech: "sq-AL", rtl: false },
    { code: "mk", native: "Македонски", english: "Macedonian", speech: "mk-MK", rtl: false },
    { code: "bs", native: "Bosanski", english: "Bosnian", speech: "bs-BA", rtl: false },
    { code: "mt", native: "Malti", english: "Maltese", speech: "mt-MT", rtl: false },
    { code: "be", native: "Беларуская", english: "Belarusian", speech: "be-BY", rtl: false },
    { code: "ky", native: "Кыргызча", english: "Kyrgyz", speech: "ky-KG", rtl: false },
    { code: "tg", native: "Тоҷикӣ", english: "Tajik", speech: "tg-TJ", rtl: false },
    { code: "tk", native: "Türkmençe", english: "Turkmen", speech: "tk-TM", rtl: false },
    { code: "tt", native: "Татарча", english: "Tatar", speech: "tt-RU", rtl: false },
    { code: "so", native: "Soomaali", english: "Somali", speech: "so-SO", rtl: false },
    { code: "rw", native: "Kinyarwanda", english: "Kinyarwanda", speech: "rw-RW", rtl: false },
    { code: "mg", native: "Malagasy", english: "Malagasy", speech: "mg-MG", rtl: false },
    { code: "sn", native: "chiShona", english: "Shona", speech: "sn-ZW", rtl: false },
    { code: "xh", native: "isiXhosa", english: "Xhosa", speech: "xh-ZA", rtl: false },
    { code: "st", native: "Sesotho", english: "Sesotho", speech: "st-ZA", rtl: false },
    { code: "mi", native: "Te Reo Māori", english: "Māori", speech: "mi-NZ", rtl: false },
    { code: "sm", native: "Gagana Samoa", english: "Samoan", speech: "sm-WS", rtl: false },
    { code: "haw", native: "ʻŌlelo Hawaiʻi", english: "Hawaiian", speech: "haw-US", rtl: false },
    { code: "la", native: "Latina", english: "Latin", speech: "la", rtl: false },
    { code: "eo", native: "Esperanto", english: "Esperanto", speech: "eo", rtl: false }
  ];

  const UI_TRANSLATIONS = {
    en: {
      ask_valen: "Ask Valen",
      new_chat: "New Chat",
      image: "Image",
      video: "Video",
      valen_api: "Valen API",
      pinned: "Pinned",
      chat_history: "Chat History",
      no_chats: "No matching chats found.",
      sign_in: "Sign in",
      settings: "Settings",
      manage_account: "Manage Account",
      user_limit: "User Limit",
      personalize: "Personalize",
      language: "Language",
      notifications: "Notifications",
      notifications_sub: "Allow / toggle alerts",
      personal_intelligence: "Personal Intelligence",
      theme: "Theme",
      voice: "Voice",
      media: "Media",
      device_control: "Device Control",
      data_privacy: "Data & Privacy",
      import_memory: "Import Memory",
      photos: "Photos",
      camera: "Camera",
      files: "Files",
      screen_share: "Screen Share",
      location: "Location",
      web_search: "Web Search",
      code_block: "Code Block",
      search_chats: "Search saved chats...",
      search_languages: "Search any world language...",
      perm_subtitle: "Permanent chat active. Ask anything to begin.",
      temp_subtitle: "Temporary chat active — auto-deletes after 24 hours."
    },
    hi: {
      ask_valen: "Valen से पूछें",
      new_chat: "नई चैट",
      image: "इमेज",
      video: "वीडियो",
      valen_api: "वैलेन API",
      pinned: "पिन की गई",
      chat_history: "चैट हिस्ट्री",
      no_chats: "कोई चैट नहीं मिली।",
      sign_in: "साइन इन करें",
      settings: "सेटिंग्स",
      manage_account: "अकाउंट मैनेज करें",
      user_limit: "यूज़र लिमिट",
      personalize: "पर्सनलाइज",
      language: "भाषा (Language)",
      notifications: "नोटिफिकेशन",
      notifications_sub: "अलर्ट चालू / बंद करें",
      personal_intelligence: "पर्सनल इंटेलिजेंस",
      theme: "थीम",
      voice: "वॉइस",
      media: "मीडिया",
      device_control: "डिवाइस कंट्रोल",
      data_privacy: "डेटा और प्राइवेसी",
      import_memory: "मेमोरी इम्पोर्ट करें",
      photos: "फोटो",
      camera: "कैमरा",
      files: "फाइल्स",
      screen_share: "स्क्रीन शेयर",
      location: "लोकेशन",
      web_search: "वेब सर्च",
      code_block: "कोड ब्लॉक",
      search_chats: "सेव की गई चैट खोजें...",
      search_languages: "दुनिया की कोई भी भाषा खोजें...",
      perm_subtitle: "परमानेंट चैट सक्रिय है। शुरू करने के लिए कुछ भी पूछें।",
      temp_subtitle: "टेम्परेरी चैट सक्रिय — 24 घंटे बाद अपने आप डिलीट हो जाएगी।"
    },
    hinglish: {
      ask_valen: "Ask Valen",
      new_chat: "New Chat",
      image: "Image",
      video: "Video",
      pinned: "Pinned",
      chat_history: "Chat History",
      no_chats: "Koi matching chat nahi mili.",
      sign_in: "Sign in",
      settings: "Settings",
      manage_account: "Manage Account",
      user_limit: "User Limit",
      personalize: "Personalize",
      language: "Language",
      notifications: "Notifications",
      notifications_sub: "Alerts allow / toggle karein",
      personal_intelligence: "Personal Intelligence",
      theme: "Theme",
      voice: "Voice",
      media: "Media",
      device_control: "Device Control",
      data_privacy: "Data & Privacy",
      import_memory: "Import Memory",
      photos: "Photos",
      camera: "Camera",
      files: "Files",
      screen_share: "Screen Share",
      location: "Location",
      web_search: "Web Search",
      code_block: "Code Block",
      search_chats: "Saved chats search karein...",
      search_languages: "Koi bhi world language search karein...",
      perm_subtitle: "Permanent chat active hai. Kuch bhi poochhein.",
      temp_subtitle: "Temporary chat active — 24 ghante baad auto-delete ho jayegi."
    },
    es: {
      ask_valen: "Pregunta a Valen",
      new_chat: "Nuevo chat",
      image: "Imagen",
      video: "Vídeo",
      pinned: "Fijados",
      chat_history: "Historial de chats",
      no_chats: "No se encontraron chats.",
      sign_in: "Iniciar sesión",
      settings: "Ajustes",
      manage_account: "Gestionar cuenta",
      user_limit: "Límite de usuario",
      personalize: "Personalizar",
      language: "Idioma",
      notifications: "Notificaciones",
      notifications_sub: "Permitir / cambiar alertas",
      personal_intelligence: "Inteligencia personal",
      theme: "Tema",
      voice: "Voz",
      media: "Multimedia",
      device_control: "Control de dispositivos",
      data_privacy: "Datos y privacidad",
      import_memory: "Importar memoria",
      photos: "Fotos",
      camera: "Cámara",
      files: "Archivos",
      screen_share: "Compartir pantalla",
      location: "Ubicación",
      web_search: "Búsqueda web",
      code_block: "Bloque de código",
      search_chats: "Buscar chats guardados...",
      search_languages: "Buscar cualquier idioma...",
      perm_subtitle: "Chat permanente activo. Pregunta lo que quieras.",
      temp_subtitle: "Chat temporal activo: se elimina tras 24 horas."
    },
    fr: {
      ask_valen: "Demander à Valen",
      new_chat: "Nouvelle discussion",
      image: "Image",
      video: "Vidéo",
      pinned: "Épinglés",
      chat_history: "Historique",
      no_chats: "Aucune discussion trouvée.",
      sign_in: "Se connecter",
      settings: "Paramètres",
      manage_account: "Gérer le compte",
      user_limit: "Limite utilisateur",
      personalize: "Personnaliser",
      language: "Langue",
      notifications: "Notifications",
      notifications_sub: "Gérer les alertes",
      personal_intelligence: "Intelligence personnelle",
      theme: "Thème",
      voice: "Voix",
      media: "Médias",
      device_control: "Contrôle des appareils",
      data_privacy: "Données et confidentialité",
      import_memory: "Importer la mémoire",
      photos: "Photos",
      camera: "Caméra",
      files: "Fichiers",
      screen_share: "Partage d'écran",
      location: "Position",
      web_search: "Recherche Web",
      code_block: "Bloc de code",
      search_chats: "Rechercher des discussions...",
      search_languages: "Rechercher une langue...",
      perm_subtitle: "Discussion permanente active. Posez votre question.",
      temp_subtitle: "Discussion temporaire active — supprimée après 24h."
    },
    de: {
      ask_valen: "Valen fragen",
      new_chat: "Neuer Chat",
      image: "Bild",
      video: "Video",
      pinned: "Angepinnt",
      chat_history: "Chatverlauf",
      no_chats: "Keine Chats gefunden.",
      sign_in: "Anmelden",
      settings: "Einstellungen",
      manage_account: "Konto verwalten",
      user_limit: "Benutzerlimit",
      personalize: "Personalisieren",
      language: "Sprache",
      notifications: "Benachrichtigungen",
      notifications_sub: "Warnungen verwalten",
      personal_intelligence: "Persönliche Intelligenz",
      theme: "Design",
      voice: "Sprache & Stimme",
      media: "Medien",
      device_control: "Gerätesteuerung",
      data_privacy: "Daten & Datenschutz",
      import_memory: "Speicher importieren",
      photos: "Fotos",
      camera: "Kamera",
      files: "Dateien",
      screen_share: "Bildschirm teilen",
      location: "Standort",
      web_search: "Websuche",
      code_block: "Codeblock",
      search_chats: "Gespeicherte Chats suchen...",
      search_languages: "Sprache suchen...",
      perm_subtitle: "Permanenter Chat aktiv. Frag einfach los.",
      temp_subtitle: "Temporärer Chat aktiv — wird nach 24 Std. gelöscht."
    },
    ar: {
      ask_valen: "اسأل فالين",
      new_chat: "محادثة جديدة",
      image: "صورة",
      video: "فيديو",
      pinned: "المثبتة",
      chat_history: "سجل المحادثات",
      no_chats: "لم يتم العثور على محادثات.",
      sign_in: "تسجيل الدخول",
      settings: "الإعدادات",
      manage_account: "إدارة الحساب",
      user_limit: "حد المستخدم",
      personalize: "تخصيص",
      language: "اللغة",
      notifications: "الإشعارات",
      notifications_sub: "تفعيل / إيقاف التنبيهات",
      personal_intelligence: "الذكاء الشخصي",
      theme: "المظهر",
      voice: "الصوت",
      media: "الوسائط",
      device_control: "التحكم بالأجهزة",
      data_privacy: "البيانات والخصوصية",
      import_memory: "استيراد الذاكرة",
      photos: "الصور",
      camera: "الكاميرا",
      files: "الملفات",
      screen_share: "مشاركة الشاشة",
      location: "الموقع",
      web_search: "بحث الويب",
      code_block: "كتلة برمجية",
      search_chats: "ابحث في المحادثات المحفوظة...",
      search_languages: "ابحث عن أي لغة في العالم...",
      perm_subtitle: "المحادثة الدائمة نشطة. اسأل أي شيء للبدء.",
      temp_subtitle: "المحادثة المؤقتة نشطة — تُحذف تلقائياً بعد 24 ساعة."
    },
    "zh-CN": {
      ask_valen: "问问 Valen",
      new_chat: "新对话",
      image: "图像",
      video: "视频",
      pinned: "已置顶",
      chat_history: "聊天记录",
      no_chats: "未找到匹配的对话。",
      sign_in: "登录",
      settings: "设置",
      manage_account: "管理账户",
      user_limit: "用户限制",
      personalize: "个性化",
      language: "语言",
      notifications: "通知",
      notifications_sub: "允许 / 切换提醒",
      personal_intelligence: "个人智能",
      theme: "主题",
      voice: "语音",
      media: "媒体",
      device_control: "设备控制",
      data_privacy: "数据与隐私",
      import_memory: "导入记忆",
      photos: "相册",
      camera: "相机",
      files: "文件",
      screen_share: "屏幕共享",
      location: "位置",
      web_search: "网页搜索",
      code_block: "代码块",
      search_chats: "搜索已保存的对话...",
      search_languages: "搜索世界任意语言...",
      perm_subtitle: "永久对话已开启，随时提问。",
      temp_subtitle: "临时对话已开启 — 24小时后自动删除。"
    },
    ja: {
      ask_valen: "Valen に聞く",
      new_chat: "新しいチャット",
      image: "画像",
      video: "動画",
      pinned: "ピン留め",
      chat_history: "チャット履歴",
      no_chats: "一致するチャットがありません。",
      sign_in: "ログイン",
      settings: "設定",
      manage_account: "アカウント管理",
      user_limit: "ユーザー制限",
      personalize: "パーソナライズ",
      language: "言語",
      notifications: "通知",
      notifications_sub: "アラートの切り替え",
      personal_intelligence: "パーソナルインテリジェンス",
      theme: "テーマ",
      voice: "音声",
      media: "メディア",
      device_control: "デバイス制御",
      data_privacy: "データとプライバシー",
      import_memory: "メモリをインポート",
      photos: "写真",
      camera: "カメラ",
      files: "ファイル",
      screen_share: "画面共有",
      location: "位置情報",
      web_search: "ウェブ検索",
      code_block: "コードブロック",
      search_chats: "保存したチャットを検索...",
      search_languages: "世界の言語を検索...",
      perm_subtitle: "通常チャットが有効です。何でも聞いてください。",
      temp_subtitle: "一時チャットが有効です — 24時間後に自動削除されます。"
    },
    ko: {
      ask_valen: "Valen에게 물어보기",
      new_chat: "새 채팅",
      image: "이미지",
      video: "동영상",
      pinned: "고정됨",
      chat_history: "채팅 기록",
      no_chats: "일치하는 채팅이 없습니다.",
      sign_in: "로그인",
      settings: "설정",
      manage_account: "계정 관리",
      user_limit: "사용자 제한",
      personalize: "개인화",
      language: "언어",
      notifications: "알림",
      notifications_sub: "알림 허용 / 전환",
      personal_intelligence: "개인 인텔리전스",
      theme: "테마",
      voice: "음성",
      media: "미디어",
      device_control: "기기 제어",
      data_privacy: "데이터 및 개인정보",
      import_memory: "메모리 가져오기",
      photos: "사진",
      camera: "카메라",
      files: "파일",
      screen_share: "화면 공유",
      location: "위치",
      web_search: "웹 검색",
      code_block: "코드 블록",
      search_chats: "저장된 채팅 검색...",
      search_languages: "전 세계 언어 검색...",
      perm_subtitle: "영구 채팅이 활성화되었습니다. 무엇이든 물어보세요.",
      temp_subtitle: "임시 채팅이 활성화되었습니다 — 24시간 후 자동 삭제됩니다."
    },
    ru: {
      ask_valen: "Спросить Valen",
      new_chat: "Новый чат",
      image: "Изображение",
      video: "Видео",
      pinned: "Закреплённые",
      chat_history: "История чатов",
      no_chats: "Чаты не найдены.",
      sign_in: "Войти",
      settings: "Настройки",
      manage_account: "Управление аккаунтом",
      user_limit: "Лимит пользователя",
      personalize: "Персонализация",
      language: "Язык",
      notifications: "Уведомления",
      notifications_sub: "Настройка оповещений",
      personal_intelligence: "Персональный интеллект",
      theme: "Тема",
      voice: "Голос",
      media: "Медиа",
      device_control: "Управление устройствами",
      data_privacy: "Данные и конфиденциальность",
      import_memory: "Импорт памяти",
      photos: "Фото",
      camera: "Камера",
      files: "Файлы",
      screen_share: "Демонстрация экрана",
      location: "Геолокация",
      web_search: "Поиск в сети",
      code_block: "Блок кода",
      search_chats: "Поиск сохранённых чатов...",
      search_languages: "Поиск любого языка мира...",
      perm_subtitle: "Постоянный чат активен. Спрашивайте что угодно.",
      temp_subtitle: "Временный чат активен — удалится через 24 часа."
    },
    pt: {
      ask_valen: "Pergunte ao Valen",
      new_chat: "Novo chat",
      image: "Imagem",
      video: "Vídeo",
      pinned: "Fixados",
      chat_history: "Histórico de chats",
      no_chats: "Nenhum chat encontrado.",
      sign_in: "Entrar",
      settings: "Configurações",
      manage_account: "Gerenciar conta",
      user_limit: "Limite do usuário",
      personalize: "Personalizar",
      language: "Idioma",
      notifications: "Notificações",
      notifications_sub: "Permitir / alternar alertas",
      personal_intelligence: "Inteligência pessoal",
      theme: "Tema",
      voice: "Voz",
      media: "Mídia",
      device_control: "Controle de dispositivos",
      data_privacy: "Dados e privacidade",
      import_memory: "Importar memória",
      photos: "Fotos",
      camera: "Câmera",
      files: "Arquivos",
      screen_share: "Compartilhar tela",
      location: "Localização",
      web_search: "Pesquisa na Web",
      code_block: "Bloco de código",
      search_chats: "Pesquisar chats salvos...",
      search_languages: "Pesquisar qualquer idioma...",
      perm_subtitle: "Chat permanente ativo. Pergunte qualquer coisa.",
      temp_subtitle: "Chat temporário ativo — apaga após 24 horas."
    },
    bn: {
      ask_valen: "Valen-কে জিজ্ঞাসা করুন",
      new_chat: "নতুন চ্যাট",
      image: "ছবি",
      video: "ভিডিও",
      pinned: "পিন করা",
      chat_history: "চ্যাট ইতিহাস",
      no_chats: "কোনো চ্যাট পাওয়া যায়নি।",
      sign_in: "সাইন ইন করুন",
      settings: "সেটিংস",
      manage_account: "অ্যাকাউন্ট পরিচালনা",
      user_limit: "ইউজার লিমিট",
      personalize: "পার্সোনালাইজ",
      language: "ভাষা (Language)",
      notifications: "নোটিফিকেশন",
      notifications_sub: "অ্যালার্ট চালু / বন্ধ করুন",
      personal_intelligence: "পার্সোনাল ইন্টেলিজেন্স",
      theme: "থিম",
      voice: "ভয়েস",
      media: "মিডিয়া",
      device_control: "ডিভাইস কন্ট্রোল",
      data_privacy: "ডেটা ও প্রাইভেসি",
      import_memory: "মেমোরি ইম্পোর্ট",
      photos: "ফটো",
      camera: "ক্যামেরা",
      files: "ফাইল",
      screen_share: "স্ক্রিন শেয়ার",
      location: "লোকেশন",
      web_search: "ওয়েব সার্চ",
      code_block: "কোড ব্লক",
      search_chats: "সেভ করা চ্যাট খুঁজুন...",
      search_languages: "যেকোনো ভাষা খুঁজুন...",
      perm_subtitle: "স্থায়ী চ্যাট চালু আছে। শুরু করতে যা খুশি জিজ্ঞাসা করুন।",
      temp_subtitle: "অস্থায়ী চ্যাট চালু — ২৪ ঘণ্টা পর মুছে যাবে।"
    },
    ur: {
      ask_valen: "Valen سے پوچھیں",
      new_chat: "نئی چیٹ",
      image: "تصویر",
      video: "ویڈیو",
      pinned: "پن شدہ",
      chat_history: "چیٹ ہسٹری",
      no_chats: "کوئی چیٹ نہیں ملی۔",
      sign_in: "سائن ان کریں",
      settings: "سیٹنگز",
      manage_account: "اکاؤنٹ کا انتظام",
      user_limit: "صارف کی حد",
      personalize: "ذاتی بنائیں",
      language: "زبان (Language)",
      notifications: "اطلاعات",
      notifications_sub: "الرٹس آن / آف کریں",
      personal_intelligence: "ذاتی ذہانت",
      theme: "تھیم",
      voice: "آواز",
      media: "میڈیا",
      device_control: "ڈیوائس کنٹرول",
      data_privacy: "ڈیٹا اور پرائیویسی",
      import_memory: "میموری امپورٹ کریں",
      photos: "تصاویر",
      camera: "کیمرہ",
      files: "فائلیں",
      screen_share: "اسکرین شیئر",
      location: "مقام",
      web_search: "ویب سرچ",
      code_block: "کوڈ بلاک",
      search_chats: "محفوظ چیٹس تلاش کریں...",
      search_languages: "دنیا کی کوئی بھی زبان تلاش کریں...",
      perm_subtitle: "مستقل چیٹ فعال ہے۔ شروع کرنے کے لیے کچھ بھی پوچھیں۔",
      temp_subtitle: "عارضی چیٹ فعال — 24 گھنٹے بعد خود بخود حذف ہو جائے گی۔"
    }
  };

  let activeAppLanguage = localStorage.getItem("valen_app_language") || "en";

  const getLangEntry = (code) =>
    WORLD_LANGUAGES.find((l) => l.code === code) || WORLD_LANGUAGES[0];

  const t = (key) => {
    const pack = UI_TRANSLATIONS[activeAppLanguage] || UI_TRANSLATIONS.en;
    return pack[key] || UI_TRANSLATIONS.en[key] || key;
  };

  const applyAppLanguage = (langCode, announce = false) => {
    const entry = getLangEntry(langCode);
    activeAppLanguage = entry.code;
    localStorage.setItem("valen_app_language", entry.code);

    document.documentElement.lang = entry.code;
    document.documentElement.dir = entry.rtl ? "rtl" : "ltr";

    // Update all static data-i18n elements across header, drawer, bottom sheet, and settings
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (k) el.textContent = t(k);
    });

    const langBadge = document.getElementById("settings-current-lang-badge");
    if (langBadge) {
      langBadge.textContent = entry.native;
    }

    if (drawerSearchInput) {
      drawerSearchInput.placeholder = t("search_chats");
    }

    if (emptySubtitle) {
      emptySubtitle.textContent = state.isTemporary ? t("temp_subtitle") : t("perm_subtitle");
    }

    // Sync speech recognition & TTS voice language automatically
    if (recognition) {
      recognition.lang = entry.speech;
    }
    accountState.voiceLanguage = entry.speech;
    persistAccount();

    fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ app_language: entry.code, voice_language: entry.speech }),
    }).catch(() => {});

    if (announce) {
      showToast(`${entry.native} (${entry.english})`);
    }
  };

  // Detect Device Platform Class (Phone / Tablet / Windows-Desktop / Standalone App)
  const detectAndTagPlatform = () => {
    const ua = navigator.userAgent || "";
    const w = window.innerWidth;
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
    const isWindows = /Windows/i.test(ua);
    const isTablet =
      /iPad|Tablet|PlayBook|Silk/i.test(ua) ||
      (/Android/i.test(ua) && !/Mobile/i.test(ua)) ||
      (w >= 641 && w <= 1024);

    let platform = "phone";
    if (isTablet) platform = "tablet";
    else if (isWindows || w >= 1025) platform = "windows-desktop";

    document.body.dataset.platform = platform;
    document.body.dataset.installed = String(isStandalone);
  };

  const headerDeviceCtrlBtn = document.getElementById("header-device-ctrl-btn");

  const syncDeviceControlAvailability = () => {
    const inApp = isAppFormEnvironment();
    headerDeviceCtrlBtn?.classList.toggle("hidden", !inApp);
    if (!inApp && activeSettingsSubView === "device_control") {
      openSettingsSubView("device_control");
    }
  };

  headerDeviceCtrlBtn?.addEventListener("click", () => {
    if (!isAppFormEnvironment()) return;
    setSidebarOpen(true);
    openSettingsPanel();
    openSettingsSubView("device_control");
  });

  detectAndTagPlatform();
  syncDeviceControlAvailability();
  window.addEventListener("resize", () => {
    detectAndTagPlatform();
    syncDeviceControlAvailability();
  });

  // Register Service Worker so Windows / Android / iOS / Tablet can install Valen.Ai as a native-like app
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }

  // Apply persisted language immediately on boot
  applyAppLanguage(activeAppLanguage, false);

});

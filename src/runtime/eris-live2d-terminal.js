/**
 * Eris Live2D (.moc3) + Live Portfolio Chat controller for GTVK Memory World.
 * Lazy-loads PixiJS + Live2D Cubism 4 Core on first terminal open so the main
 * 2D pixel-art world boots instantaneously.
 */

const DEFAULT_API_BASE = 'https://85-211-252-197.sslip.io';
const CUBISM_CORE_CDN = 'https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js';
const PIXI_CDN = 'https://cdn.jsdelivr.net/npm/pixi.js@6.5.10/dist/browser/pixi.min.js';
const PIXI_LIVE2D_CDN = 'https://cdn.jsdelivr.net/npm/pixi-live2d-display@0.4.0/dist/cubism4.min.js';

function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === 'true') return resolve();
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.addEventListener('load', () => {
      s.dataset.loaded = 'true';
      resolve();
    }, { once: true });
    s.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
    document.head.append(s);
  });
}

export function createErisLiveTerminal({
  backdrop = null,
  terminal,
  terminalLog,
  terminalInput,
  toggleVoice,
  live2dCanvas,
  live2dStatus,
  emotionBadge,
  fallbackReply,
  apiBase = DEFAULT_API_BASE,
}) {
  const base = (window.ERIS_WEB_API_BASE || apiBase || DEFAULT_API_BASE).replace(/\/+$/, '');
  const modelUrl = `${base}/live2d/eris_witch/eris_witch.model3.json`;
  const chatUrl = `${base}/api/chat`;
  const flushMemoryUrl = `${base}/api/memory/flush`;
  const ttsUrl = `${base}/api/tts`;
  const warmupUrl = `${base}/api/tts/warmup`;
  let warmedUp = false;
  let hasUnsavedTurns = false;

  let pixiApp = null;
  let live2dModel = null;
  let live2dLoading = false;
  let live2dReady = false;
  let sending = false;
  let voiceEnabled = true;
  let audioCtx = null;
  let analyser = null;
  let freqData = null;
  let currentAudio = null;
  let mouthOpenTarget = 0;
  let mouthOpenCur = 0;
  let sessionId = localStorage.getItem('eris_web_session_id') || sessionStorage.getItem('eris_web_session_id') || '';

  function stopAudio() {
    if (currentAudio) {
      try {
        currentAudio.pause();
        if (currentAudio._blobUrl) URL.revokeObjectURL(currentAudio._blobUrl);
      } catch {
        // Ignore
      }
      currentAudio = null;
    }
    mouthOpenTarget = 0;
  }

  async function speakVietnamese(text) {
    if (!voiceEnabled || !text) return;
    stopAudio();
    try {
      const resp = await fetch(ttsUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.slice(0, 240) }),
      });
      if (!resp.ok) return;
      const blob = await resp.blob();
      const blobUrl = URL.createObjectURL(blob);
      const audio = new Audio(blobUrl);
      audio._blobUrl = blobUrl;
      audio.crossOrigin = 'anonymous';
      currentAudio = audio;

      // Wire Web Audio AnalyserNode for real-time 60fps Live2D mouth lip-sync!
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) {
          if (!audioCtx) audioCtx = new Ctx();
          if (audioCtx.state === 'suspended') await audioCtx.resume();
          const src = audioCtx.createMediaElementSource(audio);
          analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          freqData = new Uint8Array(analyser.frequencyBinCount);
          src.connect(analyser);
          analyser.connect(audioCtx.destination);
        }
      } catch {
        analyser = null;
      }

      audio.addEventListener('ended', () => {
        mouthOpenTarget = 0;
        if (currentAudio === audio) stopAudio();
      }, { once: true });

      await audio.play().catch(() => {});
    } catch {
      // Silent fallback to text-only if TTS fails
    }
  }

  if (toggleVoice) {
    toggleVoice.addEventListener('click', () => {
      voiceEnabled = !voiceEnabled;
      toggleVoice.textContent = voiceEnabled ? '🔊' : '🔇';
      if (!voiceEnabled) stopAudio();
    });
  }

  function setStatus(text, isError = false) {
    if (!live2dStatus) return;
    live2dStatus.textContent = text;
    live2dStatus.hidden = !text;
    live2dStatus.dataset.error = isError ? 'true' : 'false';
  }

  function setEmotionBadge(emotion) {
    if (!emotionBadge) return;
    emotionBadge.textContent = `ERIS // ${(emotion || 'calm').toUpperCase()}`;
  }

  function applyExpression(emotion) {
    setEmotionBadge(emotion);
    if (!live2dModel) return;
    try {
      live2dModel.expression(emotion || 'calm');
    } catch {
      try {
        live2dModel.expression('calm');
      } catch {
        // Ignore if expression file is not registered
      }
    }
  }

  const sendBtn = terminal.querySelector('button[type="submit"]');
  let scrollAfterLayoutTimer = null;

  function isLogNearBottom(threshold = 80) {
    return (terminalLog.scrollHeight - terminalLog.scrollTop - terminalLog.clientHeight) <= threshold;
  }

  function scrollLogToBottom({ afterTransition = false } = {}) {
    terminalLog.scrollTop = terminalLog.scrollHeight;
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => {
        terminalLog.scrollTop = terminalLog.scrollHeight;
      });
    }
    if (afterTransition) {
      clearTimeout(scrollAfterLayoutTimer);
      scrollAfterLayoutTimer = setTimeout(() => {
        terminalLog.scrollTop = terminalLog.scrollHeight;
      }, 210);
    }
  }

  function appendLine(speaker, text, kind = '') {
    const p = document.createElement('p');
    if (kind) p.dataset.kind = kind;
    const strong = document.createElement('strong');
    strong.textContent = speaker;
    p.append(strong, document.createTextNode(text));
    terminalLog.append(p);
    scrollLogToBottom();
    return p;
  }

  async function ensureLive2D() {
    if (live2dReady || live2dLoading || !live2dCanvas) return;
    live2dLoading = true;
    setStatus('Đang triệu hồi Eris Live2D...');

    try {
      await loadScriptOnce(CUBISM_CORE_CDN);
      await loadScriptOnce(PIXI_CDN);
      await loadScriptOnce(PIXI_LIVE2D_CDN);

      const PIXI = window.PIXI;
      if (!PIXI || !PIXI.live2d || !PIXI.live2d.Live2DModel) {
        throw new Error('Live2D runtime chưa sẵn sàng');
      }

      const stageEl = live2dCanvas.parentElement;
      const w = Math.max(220, stageEl?.clientWidth || 250);
      const h = Math.max(280, stageEl?.clientHeight || 330);

      pixiApp = new PIXI.Application({
        view: live2dCanvas,
        width: w,
        height: h,
        transparent: true,
        backgroundAlpha: 0,
        antialias: true,
        autoDensity: true,
        resolution: Math.min(window.devicePixelRatio || 1, isTouchDevice ? 1.5 : 2),
      });

      const model = await PIXI.live2d.Live2DModel.from(modelUrl, {
        autoInteract: false,
      });

      // Fit upper-body witch silhouette cleanly for both desktop portrait & mobile wide-short stage
      const isMobileStage = w > h;
      const scale = isMobileStage
        ? Math.min((w * 0.92) / model.width, (h * 1.95) / model.height)
        : Math.min((w * 1.72) / model.width, (h * 1.62) / model.height);
      model.scale.set(scale);
      model.anchor.set(0.5, isMobileStage ? 0.06 : 0.12);
      model.position.set(w * 0.5, isMobileStage ? h * 0.02 : h * 0.05);
      pixiApp.stage.addChild(model);

      live2dModel = model;
      live2dReady = true;
      setStatus('');
      applyExpression('calm');

      // Direct eye-contact gaze using normalized Cubism focus (-1..1).
      // (0, 0) looks straight at the viewer instead of computing pixel offsets
      // against the full-body model center (which made her stare upward).
      let targetNx = 0;
      let targetNy = 0;
      let curNx = 0;
      let curNy = 0;

      terminal.addEventListener('pointermove', (ev) => {
        if (!live2dModel || terminal.hidden || isTouchDevice) return;
        const rect = terminal.getBoundingClientRect();
        const nx = Math.max(-1, Math.min(1, ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1));
        const ny = Math.max(-1, Math.min(1, ((ev.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1));
        // Subtle gaze follow around direct eye contact; invert Y for Cubism (+Y is up).
        targetNx = nx * 0.3;
        targetNy = -ny * 0.2;
      });

      terminal.addEventListener('pointerleave', () => {
        targetNx = 0;
        targetNy = 0;
      });

      pixiApp.ticker.add(() => {
        if (!live2dModel || terminal.hidden) return;
        curNx += (targetNx - curNx) * 0.08;
        curNy += (targetNy - curNy) * 0.08;
        try {
          const fc = live2dModel.internalModel?.focusController;
          if (fc && typeof fc.focus === 'function') {
            fc.focus(curNx, curNy);
          }
        } catch {
          // Safe ignore
        }

        // Real-time Live2D mouth lip-sync from Web Audio AnalyserNode
        if (currentAudio && !currentAudio.paused && analyser && freqData) {
          analyser.getByteTimeDomainData(freqData);
          let sum = 0;
          for (let i = 0; i < freqData.length; i += 1) {
            const v = (freqData[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / freqData.length);
          mouthOpenTarget = Math.min(0.95, Math.max(0, (rms - 0.015) * 5.2));
        } else {
          mouthOpenTarget = 0;
        }
        mouthOpenCur += (mouthOpenTarget - mouthOpenCur) * 0.35;
        try {
          const core = live2dModel.internalModel?.coreModel;
          if (core && typeof core.setParameterValueById === 'function') {
            core.setParameterValueById('ParamMouthOpenY', mouthOpenCur);
          }
        } catch {
          // Ignore if parameter unavailable
        }
      });

      // Clicking Eris triggers a cute live expression/motion
      live2dCanvas.addEventListener('click', () => {
        if (!live2dModel) return;
        const reactions = ['curious', 'teehee', 'blush_affection', 'warm'];
        const pick = reactions[Math.floor(Math.random() * reactions.length)];
        applyExpression(pick);
        try {
          live2dModel.motion('ErisGesture');
        } catch {
          // Optional motion group
        }
      });
    } catch (err) {
      setStatus('Live2D tạm ngoại tuyến (vẫn chat bình thường).', true);
      // eslint-disable-next-line no-console
      console.warn('[Eris Live2D]', err);
    } finally {
      live2dLoading = false;
    }
  }

  async function requestChat(text) {
    let lastErr;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const resp = await fetch(chatUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            session_id: sessionId || undefined,
          }),
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || !data.say) {
          const err = new Error(data.detail || `HTTP ${resp.status}`);
          err.retryable = resp.status === 429 || resp.status >= 500;
          throw err;
        }
        return data;
      } catch (err) {
        lastErr = err;
        const shouldRetry = attempt === 0 && (err.retryable !== false);
        if (!shouldRetry) break;
        await new Promise((r) => setTimeout(r, 900));
      }
    }
    throw lastErr;
  }

  async function sendMessage(text) {
    if (sending) return;
    sending = true;
    terminal.setAttribute('aria-busy', 'true');
    if (sendBtn) sendBtn.disabled = true;
    appendLine('You', text, 'user');
    applyExpression('curious');
    const thinkingEl = appendLine('Eris', 'đang nghĩ…', 'thinking');

    try {
      const data = await requestChat(text);
      if (data.session_id) {
        sessionId = data.session_id;
        localStorage.setItem('eris_web_session_id', sessionId);
      }
      hasUnsavedTurns = true;
      thinkingEl.remove();
      appendLine('Eris', data.say, 'eris');
      applyExpression(data.emotion || 'calm');
      speakVietnamese(data.say);
    } catch (err) {
      thinkingEl.remove();
      const localText = typeof fallbackReply === 'function'
        ? fallbackReply(text)
        : 'Tín hiệu về máy chủ hơi chập chờn, bạn thử lại sau vài giây nhé.';
      appendLine('Eris (offline)', localText, 'eris');
      applyExpression('lazy_deadpan');
      // eslint-disable-next-line no-console
      console.warn('[Eris Web API]', err);
    } finally {
      sending = false;
      terminal.removeAttribute('aria-busy');
      if (sendBtn) sendBtn.disabled = false;
      if (!isTouchDevice) terminalInput.focus();
    }
  }

  const isTouchDevice = typeof window !== 'undefined'
    && (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window);

  let lastViewportHeight = -1;
  let lastViewportTop = -1;

  function syncMobileViewport() {
    if (typeof window === 'undefined' || !backdrop) return;
    const vv = window.visualViewport;
    const height = vv ? Math.round(vv.height) : window.innerHeight;
    const offsetTop = vv ? Math.max(0, Math.round(vv.offsetTop)) : 0;
    const keyboardOpen = Boolean(vv && window.innerHeight - vv.height > 120);
    const prevKeyboardOpen = terminal.classList.contains('is-keyboard-open');
    const changed = height !== lastViewportHeight || offsetTop !== lastViewportTop || prevKeyboardOpen !== keyboardOpen;
    if (!changed) return;

    const wasNearBottom = isLogNearBottom();
    if (height !== lastViewportHeight) {
      lastViewportHeight = height;
      backdrop.style.setProperty('--eris-vh', `${height}px`);
    }
    if (offsetTop !== lastViewportTop) {
      lastViewportTop = offsetTop;
      backdrop.style.setProperty('--eris-vtop', `${offsetTop}px`);
    }
    terminal.classList.toggle('is-keyboard-open', keyboardOpen);
    if (keyboardOpen || wasNearBottom || prevKeyboardOpen !== keyboardOpen) {
      scrollLogToBottom({ afterTransition: prevKeyboardOpen !== keyboardOpen });
    }
  }

  if (typeof window !== 'undefined') {
    const onViewportChange = () => {
      if (!terminal.hidden) syncMobileViewport();
    };
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', onViewportChange);
      window.visualViewport.addEventListener('scroll', onViewportChange);
    }
    window.addEventListener('resize', onViewportChange);
  }

  terminalInput.addEventListener('focus', () => {
    setTimeout(() => {
      syncMobileViewport();
      scrollLogToBottom({ afterTransition: true });
    }, 120);
  });

  terminalInput.addEventListener('blur', () => {
    setTimeout(syncMobileViewport, 80);
  });

  function open() {
    if (backdrop) backdrop.hidden = false;
    terminal.hidden = false;
    document.body.classList.add('modal-open');
    syncMobileViewport();
    ensureLive2D();
    if (!warmedUp) {
      warmedUp = true;
      fetch(warmupUrl, { method: 'POST' }).catch(() => {});
    }
    if (!isTouchDevice) {
      terminalInput.focus();
    }
  }

  function flushVisitorMemory() {
    if (!hasUnsavedTurns || !sessionId) return;
    hasUnsavedTurns = false;
    const payload = JSON.stringify({ session_id: sessionId });
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(flushMemoryUrl, new Blob([payload], { type: 'text/plain;charset=UTF-8' }));
        return;
      }
    } catch {
      // Fall through to keepalive fetch
    }
    fetch(flushMemoryUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', flushVisitorMemory);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushVisitorMemory();
    });
  }

  function close() {
    clearTimeout(scrollAfterLayoutTimer);
    lastViewportHeight = -1;
    lastViewportTop = -1;
    flushVisitorMemory();
    stopAudio();
    terminal.classList.remove('is-keyboard-open');
    terminal.hidden = true;
    if (backdrop) {
      backdrop.hidden = true;
      backdrop.style.removeProperty('--eris-vtop');
    }
    document.body.classList.remove('modal-open');
  }

  if (backdrop) {
    backdrop.addEventListener('pointerdown', (event) => {
      if (event.target === backdrop) close();
    });
  }

  let lastInputHeight = 0;

  function autoResizeInput() {
    if (!terminalInput || terminalInput.tagName !== 'TEXTAREA') return;
    if (!terminalInput.value) {
      if (lastInputHeight !== 0) {
        lastInputHeight = 0;
        terminalInput.style.height = '';
      }
      return;
    }
    const prevHeight = lastInputHeight || terminalInput.clientHeight;
    terminalInput.style.height = 'auto';
    const nextHeight = Math.min(terminalInput.scrollHeight, 120);
    terminalInput.style.height = `${nextHeight}px`;
    if (nextHeight !== prevHeight) {
      lastInputHeight = nextHeight;
      if (isLogNearBottom()) scrollLogToBottom();
    }
  }

  terminalInput.addEventListener('input', autoResizeInput);

  terminalInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !isTouchDevice && !event.isComposing) {
      event.preventDefault();
      terminal.requestSubmit();
    }
  });

  terminal.addEventListener('submit', (event) => {
    event.preventDefault();
    if (sending) return;
    const value = terminalInput.value.trim();
    if (!value) return;
    terminalInput.value = '';
    autoResizeInput();
    sendMessage(value);
  });

  terminal.querySelectorAll('[data-prompt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prompt = btn.getAttribute('data-prompt') || '';
      if (prompt) sendMessage(prompt);
    });
  });

  return { open, close, applyExpression, sendMessage };
}

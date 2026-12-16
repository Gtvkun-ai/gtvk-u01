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
  const ttsUrl = `${base}/api/tts`;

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
  let sessionId = sessionStorage.getItem('eris_web_session_id') || '';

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

  function appendLine(speaker, text, kind = '') {
    const p = document.createElement('p');
    if (kind) p.dataset.kind = kind;
    const strong = document.createElement('strong');
    strong.textContent = speaker;
    p.append(strong, document.createTextNode(text));
    terminalLog.append(p);
    terminalLog.scrollTop = terminalLog.scrollHeight;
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
        resolution: Math.min(window.devicePixelRatio || 1, 2),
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

      // Soft, clamped cursor gaze tracking (prevents twitchy/hyper-sensitive head snapping)
      let targetX = w * 0.5;
      let targetY = h * 0.42;
      let curX = targetX;
      let curY = targetY;

      terminal.addEventListener('pointermove', (ev) => {
        if (!live2dModel || terminal.hidden) return;
        const rect = terminal.getBoundingClientRect();
        const nx = Math.max(-1, Math.min(1, ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1));
        const ny = Math.max(-1, Math.min(1, ((ev.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1));
        // Gentle ±28% gaze range so Eris looks subtly instead of snapping
        targetX = w * (0.5 + nx * 0.28);
        targetY = h * (0.42 + ny * 0.22);
      });

      terminal.addEventListener('pointerleave', () => {
        targetX = w * 0.5;
        targetY = h * 0.42;
      });

      pixiApp.ticker.add(() => {
        if (!live2dModel || terminal.hidden) return;
        curX += (targetX - curX) * 0.08;
        curY += (targetY - curY) * 0.08;
        try {
          live2dModel.focus(curX, curY);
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

  async function sendMessage(text) {
    if (sending) return;
    sending = true;
    terminalInput.disabled = true;
    appendLine('You', text, 'user');
    applyExpression('curious');
    const thinkingEl = appendLine('Eris', 'đang nghĩ…', 'thinking');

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
        throw new Error(data.detail || `HTTP ${resp.status}`);
      }
      if (data.session_id) {
        sessionId = data.session_id;
        sessionStorage.setItem('eris_web_session_id', sessionId);
      }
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
      terminalInput.disabled = false;
      terminalInput.focus();
    }
  }

  function open() {
    if (backdrop) backdrop.hidden = false;
    terminal.hidden = false;
    ensureLive2D();
    terminalInput.focus();
  }

  function close() {
    stopAudio();
    terminal.hidden = true;
    if (backdrop) backdrop.hidden = true;
  }

  if (backdrop) {
    backdrop.addEventListener('pointerdown', (event) => {
      if (event.target === backdrop) close();
    });
  }

  terminal.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = terminalInput.value.trim();
    if (!value) return;
    terminalInput.value = '';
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

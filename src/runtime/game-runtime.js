import {
  applyInteraction,
  createInitialState,
  currentWorld,
  movePlayer,
  nearestInteractable,
} from '../game-core.js';
import { computeViewport, drawLetterbox } from './view.js';
import { advanceMemoryTransition, createMemoryTransition, drawMemoryTransition } from './memory-transition.js';

// Runtime chỉ điều phối state -> update -> render. Logic riêng của từng world nằm ngoài file này.
export function createGameRuntime({
  canvas,
  assets,
  renderers,
  initialWorld,
  getInputState = () => ({}),
  isPaused = () => false,
  onHudUpdate = () => {},
  onInteractionEvent = () => {},
  onMemoryInspect = () => false,
}) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  let state = createInitialState(initialWorld);
  let lastTime = performance.now();
  let frameTimer = 0;
  let animationFrame = 0;
  let frameRequest = null;
  let transition = null;

  function syncCanvasResolution() {
    if (typeof window === 'undefined' || !canvas.getBoundingClientRect) return;
    if (window.innerWidth > 900) {
      if (canvas.width !== 960 || canvas.height !== 540) {
        canvas.width = 960;
        canvas.height = 540;
        ctx.imageSmoothingEnabled = false;
      }
      return;
    }
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 100 || rect.height < 100) return;
    const aspect = rect.height / rect.width;
    const targetW = 540;
    const targetH = Math.max(480, Math.min(1200, Math.round(targetW * aspect)));
    if (Math.abs(canvas.width - targetW) > 4 || Math.abs(canvas.height - targetH) > 4) {
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.imageSmoothingEnabled = false;
    }
  }

  function tick(now) {
    syncCanvasResolution();
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const input = getInputState();
    const moving = Object.values(input).some(Boolean);

    if (transition) {
      // Trong lúc chuyển cảnh, khóa di chuyển nhưng vẫn cho animation chạy theo thời gian.
      const advanced = advanceMemoryTransition(transition, dt);
      transition = advanced.transition;
      if (advanced.commit) {
        state = advanced.commit.state;
        for (const event of advanced.commit.events) onInteractionEvent(event, state);
        frameTimer = 0;
        animationFrame = 0;
      }
    } else if (!isPaused()) {
      if (moving) {
        state = movePlayer(state, input, dt);
        frameTimer += dt;
        if (frameTimer >= 0.13) {
          frameTimer -= 0.13;
          animationFrame = (animationFrame + 1) % 6;
        }
      } else {
        state = { ...state, elapsed: state.elapsed + Math.max(0, dt) };
        frameTimer = 0;
        animationFrame = 0;
      }
    }

    draw(moving && !transition);
    frameRequest = requestAnimationFrame(tick);
  }

  function draw(moving = false) {
    const world = currentWorld(state);
    const view = computeViewport(canvas, world, state);
    const renderWorld = renderers[world.id];

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(view.x, view.y);
    ctx.scale(view.scale, view.scale);

    if (renderWorld) {
      renderWorld({ ctx, world, state, assets, moving, animationFrame });
    }

    ctx.restore();
    drawLetterbox(ctx, canvas, view);
    // Overlay nằm trong hệ tọa độ màn hình, không lệch theo camera.
    drawMemoryTransition(ctx, canvas, transition);
    onHudUpdate(state, world, Boolean(transition));
  }

  function interact({ bypassPreview = false } = {}) {
    if (transition || isPaused()) return { state, events: [] }; // Không spam E khi đang fade hoặc mở panel.
    // Ở White Space, E trước tiên xem ký ức. CTA trong panel mới thực sự vào world.
    // Chỉ xét đối tượng hiện ở khoảng tương tác, không mở trang dự án ở xa.
    const nearby = currentWorld(state).id === 'museum' ? nearestInteractable(state) : null;
    if (!bypassPreview && nearby?.memoryId && onMemoryInspect(nearby)) {
      return { state, events: [{ type: 'memory-inspect', id: nearby.id }] };
    }
    const result = applyInteraction(state);
    const nextTransition = createMemoryTransition(result, state);
    if (nextTransition) {
      transition = nextTransition;
      onHudUpdate(state, currentWorld(state), true);
      return { state, events: [] };
    }
    state = result.state;
    for (const event of result.events) onInteractionEvent(event, state);
    onHudUpdate(state, currentWorld(state), false);
    return result;
  }

  return {
    start() {
      if (frameRequest === null) {
        lastTime = performance.now();
        frameRequest = requestAnimationFrame(tick);
      }
    },
    stop() {
      if (frameRequest !== null) cancelAnimationFrame(frameRequest);
      frameRequest = null;
    },
    enterWorld(worldId) {
      if (!worldId) return;
      transition = null;
      state = createInitialState(worldId);
      frameTimer = 0;
      animationFrame = 0;
      draw(false);
    },
    draw,
    interact,
    getState() {
      return state;
    },
    isTransitioning() { return transition !== null; },
  };
}

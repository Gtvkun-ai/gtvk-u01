// CHUYỂN CẢNH KÝ ỨC — thuần dữ liệu, không phụ thuộc DOM.
// Giữ world cũ cho đến đỉnh của màn trắng, sau đó mới commit world mới.
// Nhờ vậy người chơi không thấy cảnh đích "nhảy" giữa hai frame.
export const TRANSITION_DURATION = 1.12;
export const TRANSITION_SWAP_TIME = 0.46;

function clamp01(n) { return Math.max(0, Math.min(1, n)); }
function smoothstep(n) { const t = clamp01(n); return t * t * (3 - 2 * t); }

export function createMemoryTransition(result, state) {
  const hasWorldChange = result.events.some((event) => event.type === 'world-change');
  if (!hasWorldChange || result.state.worldId === state.worldId) return null;
  return {
    elapsed: 0,
    switched: false,
    fromWorld: state.worldId,
    toWorld: result.state.worldId,
    nextState: result.state,
    events: result.events,
  };
}

// Hàm pure: dễ test cắt khung, qua điểm swap, kết thúc và trả event đúng một lần.
export function advanceMemoryTransition(transition, dt) {
  if (!transition) return { transition: null, commit: null };
  const elapsed = Math.min(TRANSITION_DURATION, transition.elapsed + Math.max(0, dt));
  const shouldCommit = !transition.switched && elapsed >= TRANSITION_SWAP_TIME;
  const commit = shouldCommit ? { state: transition.nextState, events: transition.events } : null;
  if (elapsed >= TRANSITION_DURATION) return { transition: null, commit };
  return {
    transition: { ...transition, elapsed, switched: transition.switched || shouldCommit },
    commit,
  };
}

export function memoryTransitionOpacity(transition) {
  if (!transition) return 0;
  if (transition.elapsed <= TRANSITION_SWAP_TIME) return smoothstep(transition.elapsed / TRANSITION_SWAP_TIME);
  return 1 - smoothstep((transition.elapsed - TRANSITION_SWAP_TIME) / (TRANSITION_DURATION - TRANSITION_SWAP_TIME));
}

export function drawMemoryTransition(ctx, canvas, transition) {
  if (!transition) return;
  const veil = memoryTransitionOpacity(transition);
  if (veil <= 0) return;
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  ctx.save();
  // Trắng che đi một ký ức, rồi hé lộ một thế giới có màu sắc khác.
  ctx.fillStyle = `rgba(250,250,249,${Math.min(1, veil * 1.02)})`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = Math.max(0, (veil - .4) / .6) * .48;
  ctx.fillStyle = '#8f94a9';
  // Cùng motif "khung ảnh khuyết" xuất hiện ở giữa màn trong tích tắc.
  const lift = Math.round((1 - veil) * 6);
  const x = Math.round(centerX), y = Math.round(centerY + lift);
  ctx.fillRect(x - 19, y - 17, 33, 2);
  ctx.fillRect(x - 19, y - 15, 2, 32);
  ctx.fillRect(x - 17, y + 15, 29, 2);
  ctx.fillRect(x + 14, y - 17, 2, 12);
  ctx.fillRect(x + 14, y + 5, 2, 10);
  ctx.fillRect(x - 3, y - 1, 6, 4);
  ctx.restore();
}

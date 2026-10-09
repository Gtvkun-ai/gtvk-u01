// DẤU CHÂN DẪN ĐƯỜNG TRONG WHITE SPACE
//
// v0.3: không còn chỉ là "một tuyến chết" từ spawn tới cửa.
// Hệ thống chấp nhận hướng chéo, đoán ngắn một đoạn phía trước,
// và giữ quán tính chọn mục tiêu để dấu chân không đổi hướng quá gắt.

const FOOTSTEP_GAP = 23; // Khoảng cách giữa hai bàn chân liên tiếp.
const FIRST_STEP = 34;
const END_GAP = 70;
const STEP_SIDE_OFFSET = 7;
const MAX_VISIBLE = 7;
const MARK_PASSED_RADIUS = 20;
const FADE_SECONDS = 0.45;

const LOOK_AHEAD = 140; // Độ dài vùng dự đoán phía trước.
const TRAIL_KEEP = 34; // Giữ lại một ít ở ngay sau tiến độ hiện tại.
const FULL_OPACITY_RADIUS = 92;
const REVEAL_RADIUS = 172;
const ROUTE_LINE_SOFT_LIMIT = 120;
const TARGET_DISTANCE_LIMIT = 960;
const TARGET_HYSTERESIS = 0.16; // Quán tính: không nhảy target khi chỉ lách nhẹ.

export const FACING_VECTORS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up_left: { x: -Math.SQRT1_2, y: -Math.SQRT1_2 },
  up_right: { x: Math.SQRT1_2, y: -Math.SQRT1_2 },
  down_left: { x: -Math.SQRT1_2, y: Math.SQRT1_2 },
  down_right: { x: Math.SQRT1_2, y: Math.SQRT1_2 },
};

function dot(a, b) {
  return a.x * b.x + a.y * b.y;
}

function crossMagnitude(a, b) {
  return Math.abs(a.x * b.y - a.y * b.x);
}

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

function magnitude(vector) {
  return Math.hypot(vector.x, vector.y);
}

function normalize(vector) {
  const length = magnitude(vector);
  if (!length) return { x: 0, y: 0 };
  return { x: vector.x / length, y: vector.y / length };
}

function movementVectorFromState(state) {
  return normalize(FACING_VECTORS[state.player.facing] ?? FACING_VECTORS.up);
}

function routeScalar(world, route, point) {
  return dot({ x: point.x - world.spawn.x, y: point.y - world.spawn.y }, route.direction);
}

// Một trục dấu chân cho mỗi điểm nội dung (cửa, bảng tin...).
// Route vẫn được sinh từ data world, nhưng vùng hiển thị sẽ được chọn động.
export function buildMemoryFootprintRoutes(world) {
  if (!world.spawn) return [];
  const targets = [...(world.exits ?? []), ...(world.props ?? [])];
  return targets.flatMap((target) => {
    const delta = { x: target.x - world.spawn.x, y: target.y - world.spawn.y };
    const length = Math.hypot(delta.x, delta.y);
    if (length < FIRST_STEP + END_GAP) return [];

    const direction = { x: delta.x / length, y: delta.y / length };
    const perpendicular = { x: -direction.y, y: direction.x };
    const steps = [];
    for (let distance = FIRST_STEP, index = 0; distance <= length - END_GAP; distance += FOOTSTEP_GAP, index += 1) {
      const side = index % 2 === 0 ? -1 : 1;
      // Lệch 1–2 pixel cố định theo index: bước chân không thẳng tắp như debug ray.
      const drift = ((index * 13 + 5) % 5) - 2;
      const advance = ((index * 7 + 2) % 3) - 1;
      steps.push({
        id: `${target.id}:${index}`,
        routeId: target.id,
        targetId: target.id,
        scalar: distance,
        x: world.spawn.x + direction.x * (distance + advance) + perpendicular.x * (side * STEP_SIDE_OFFSET + drift),
        y: world.spawn.y + direction.y * (distance + advance) + perpendicular.y * (side * STEP_SIDE_OFFSET + drift),
        direction,
      });
    }
    return [{ id: target.id, target, direction, length, steps }];
  });
}

function chooseRoute(world, state, routes, movement, preferredRouteId = null) {
  let selected = null;
  let highestScore = -Infinity;
  const playerOffset = { x: state.player.x - world.spawn.x, y: state.player.y - world.spawn.y };

  for (const route of routes) {
    const toTarget = { x: route.target.x - state.player.x, y: route.target.y - state.player.y };
    const targetDistance = magnitude(toTarget);
    if (!targetDistance || targetDistance > TARGET_DISTANCE_LIMIT) continue;

    const targetDirection = normalize(toTarget);
    const directionScore = dot(movement, targetDirection); // Hướng người chơi có đang "nhìn về" target không?
    if (directionScore < 0.08) continue; // Quay hẳn lưng thì không cần gợi dấu.

    const lineOffset = crossMagnitude(playerOffset, route.direction);
    const lineScore = 1 - clamp01(lineOffset / ROUTE_LINE_SOFT_LIMIT);
    const distanceScore = 1 - clamp01(targetDistance / TARGET_DISTANCE_LIMIT);
    const progress = dot(playerOffset, route.direction);
    const progressScore = 1 - clamp01(Math.abs(progress - route.length * 0.35) / Math.max(route.length * 0.65, 1));
    const inertia = route.id === preferredRouteId ? TARGET_HYSTERESIS : 0;

    const score = directionScore * 0.62 + distanceScore * 0.18 + lineScore * 0.10 + progressScore * 0.10 + inertia;
    if (score > highestScore) {
      highestScore = score;
      selected = route;
    }
  }
  return selected;
}

// Gọi khi Hyou di chuyển trong White Space.
// Lưu route đang được người chơi "nghiêng về" để lần khựng/đi chéo sau đó không đổi mục tiêu quá gắt.
export function updateMemoryFootprintGuidance(world, state, moveVector) {
  const worldState = state.worlds?.[world.id];
  if (!worldState) return;
  const routes = buildMemoryFootprintRoutes(world);
  const previousGuidance = worldState.guidance ?? {};
  const movement = normalize(
    (moveVector && magnitude(moveVector) > 0)
      ? moveVector
      : (previousGuidance.movement ?? movementVectorFromState(state)),
  );
  const preferredRouteId = previousGuidance.routeId ?? null;
  const selected = chooseRoute(world, state, routes, movement, preferredRouteId);
  worldState.guidance = {
    routeId: selected?.id ?? preferredRouteId ?? null,
    movement,
    updatedAt: state.elapsed,
  };
}

// Gọi sau khi Hyou di chuyển; chỉ ghi nhận những dấu chân đã thực sự bước qua.
export function markPassedMemoryFootprints(world, state) {
  const passed = state.worlds?.[world.id]?.passedFootprints;
  if (!passed) return;
  const limit2 = MARK_PASSED_RADIUS * MARK_PASSED_RADIUS;

  for (const route of buildMemoryFootprintRoutes(world)) {
    for (const step of route.steps) {
      if (Object.hasOwn(passed, step.id)) continue;
      const dx = state.player.x - step.x;
      const dy = state.player.y - step.y;
      if (dx * dx + dy * dy <= limit2) passed[step.id] = state.elapsed;
    }
  }
}

function visibleWindowForRoute(world, state, route, movement) {
  const progress = routeScalar(world, route, state.player);
  // Dự đoán một đoạn ngắn phía trước. Đi chéo vẫn được vì route chọn theo movement.
  const speedBias = Math.max(0, dot(movement, route.direction));
  const predictedLead = 24 + speedBias * 34;
  const windowStart = Math.max(FIRST_STEP, progress - TRAIL_KEEP);
  const windowEnd = Math.min(route.length - END_GAP, progress + predictedLead + LOOK_AHEAD);
  return { progress, windowStart, windowEnd };
}

// Chỉ trả về một vài dấu ở gần và phía trước, kèm alpha để renderer vẽ thuần Canvas.
export function getVisibleMemoryFootprints(world, state) {
  const routes = buildMemoryFootprintRoutes(world);
  const worldState = state.worlds?.[world.id] ?? {};
  const preferredRouteId = worldState.guidance?.routeId ?? null;
  const movement = normalize(worldState.guidance?.movement ?? movementVectorFromState(state));
  const route = chooseRoute(world, state, routes, movement, preferredRouteId);
  if (!route) return [];

  const passed = worldState.passedFootprints ?? {};
  const { progress, windowStart, windowEnd } = visibleWindowForRoute(world, state, route, movement);
  const visible = [];

  for (const step of route.steps) {
    const dx = step.x - state.player.x;
    const dy = step.y - state.player.y;
    const distance = Math.hypot(dx, dy);
    const alreadyPassed = Object.hasOwn(passed, step.id);
    const aheadEnough = step.scalar >= windowStart && step.scalar <= windowEnd;

    if (!alreadyPassed && !aheadEnough) continue;
    if (!alreadyPassed && step.scalar < progress - 2) continue;
    if (!alreadyPassed && distance > REVEAL_RADIUS) continue;

    const remaining = alreadyPassed ? clamp01(1 - (state.elapsed - passed[step.id]) / FADE_SECONDS) : 1;
    if (remaining <= 0) continue;

    const distanceAlpha = clamp01((REVEAL_RADIUS - distance) / (REVEAL_RADIUS - FULL_OPACITY_RADIUS));
    const progressAlpha = alreadyPassed
      ? 1
      : clamp01((windowEnd - step.scalar) / Math.max(windowEnd - windowStart, 1)) * 0.5 + 0.5;
    const opacity = 0.24 * distanceAlpha * progressAlpha * remaining;
    if (opacity <= 0) continue;
    visible.push({ ...step, opacity, distance, renderDirection: movement });
  }

  return visible.sort((a, b) => a.distance - b.distance).slice(0, MAX_VISIBLE);
}

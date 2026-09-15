const PLAYER_SPEED = 148;

export const WORLD_DEFS = {
  museum: {
    id: 'museum',
    label: 'White Museum',
    width: 640,
    height: 360,
    bounds: { left: 32, top: 32, right: 608, bottom: 328 },
    spawn: { x: 320, y: 290, facing: 'up' },
    exits: [
      {
        id: 'ashes-door',
        label: 'ASHES',
        x: 356,
        y: 238,
        radius: 36,
        targetWorld: 'ashes',
        targetSpawn: { x: 84, y: 330, facing: 'down' },
      },
      {
        id: 'eris-door',
        label: 'ERIS',
        x: 482,
        y: 238,
        radius: 36,
        targetWorld: 'eris',
        targetSpawn: { x: 92, y: 278, facing: 'right' },
      },
    ],
    props: [
      {
        id: 'archive-table',
        label: 'Archive table',
        x: 178,
        y: 234,
        radius: 34,
        eventType: 'notice',
        message: 'Update board: Ashes mini slice and Eris child world are being assembled.',
      },
    ],
  },
  ashes: {
    id: 'ashes',
    label: 'Ashes Mini Field',
    width: 456,
    height: 474,
    bounds: { left: 28, top: 54, right: 428, bottom: 430 },
    spawn: { x: 84, y: 330, facing: 'down' },
    exits: [
      {
        id: 'museum-return',
        label: 'RETURN',
        x: 64,
        y: 342,
        radius: 38,
        targetWorld: 'museum',
        targetSpawn: { x: 356, y: 284, facing: 'down' },
      },
    ],
    items: [
      {
        id: 'frost-shard',
        label: 'Frost shard',
        x: 210,
        y: 292,
        radius: 24,
      },
    ],
    props: [
      {
        id: 'ashes-update-table',
        label: 'Update table',
        x: 330,
        y: 226,
        radius: 34,
        eventType: 'notice',
        message: 'Ashes update: slime pass, item pickup, and museum return door are live in the web slice.',
      },
    ],
    slimes: [
      { id: 'slime-a', x: 292, y: 308, patrolRadius: 22, phase: 0 },
      { id: 'slime-b', x: 368, y: 264, patrolRadius: 16, phase: 1.7 },
    ],
  },
  eris: {
    id: 'eris',
    label: 'Eris Child World',
    width: 640,
    height: 360,
    bounds: { left: 32, top: 32, right: 608, bottom: 328 },
    spawn: { x: 92, y: 278, facing: 'right' },
    exits: [
      {
        id: 'museum-return',
        label: 'RETURN',
        x: 78,
        y: 292,
        radius: 38,
        targetWorld: 'museum',
        targetSpawn: { x: 482, y: 284, facing: 'down' },
      },
    ],
    props: [
      {
        id: 'eris-terminal',
        label: 'Talk to Eris',
        x: 320,
        y: 236,
        radius: 40,
        eventType: 'eris-terminal',
        message: 'Eris con is awake in this temporary world. API hook can replace this response later.',
      },
      {
        id: 'memory-node',
        label: 'Memory',
        x: 320,
        y: 112,
        radius: 34,
        eventType: 'notice',
        message: 'Memory node: this will become the place where Eris explains what she keeps and why.',
      },
      {
        id: 'observer-node',
        label: 'Observer',
        x: 198,
        y: 210,
        radius: 34,
        eventType: 'notice',
        message: 'Observer node: read-only context, watching without silently changing the workspace.',
      },
      {
        id: 'tools-node',
        label: 'Tools',
        x: 442,
        y: 210,
        radius: 34,
        eventType: 'notice',
        message: 'Tools node: future API actions live behind explicit user interaction.',
      },
    ],
  },
};

export function createInitialState(worldId = 'museum') {
  const world = WORLD_DEFS[worldId] ?? WORLD_DEFS.museum;
  return {
    worldId: world.id,
    player: { ...world.spawn },
    inventory: [],
    message: '',
    worlds: {
      ashes: {
        items: [...(WORLD_DEFS.ashes.items ?? [])],
      },
    },
    elapsed: 0,
  };
}

export function currentWorld(state) {
  return WORLD_DEFS[state.worldId] ?? WORLD_DEFS.museum;
}

export function movePlayer(state, input, dt) {
  const world = currentWorld(state);
  const next = cloneState(state);
  const vector = inputVector(input);
  const distance = PLAYER_SPEED * Math.max(0, dt);

  next.player.x += vector.x * distance;
  next.player.y += vector.y * distance;

  // 8-hướng facing theo cách Ashes dùng
  const dx = vector.x;
  const dy = vector.y;
  if (dx < 0 && dy < 0) next.player.facing = 'up_left';
  else if (dx > 0 && dy < 0) next.player.facing = 'up_right';
  else if (dx < 0 && dy > 0) next.player.facing = 'down_left';
  else if (dx > 0 && dy > 0) next.player.facing = 'down_right';
  else if (dx < 0) next.player.facing = 'left';
  else if (dx > 0) next.player.facing = 'right';
  else if (dy < 0) next.player.facing = 'up';
  else if (dy > 0) next.player.facing = 'down';

  next.player.x = clamp(next.player.x, world.bounds.left, world.bounds.right);
  next.player.y = clamp(next.player.y, world.bounds.top, world.bounds.bottom);
  next.elapsed += Math.max(0, dt);
  return next;
}

export function nearestInteractable(state) {
  const world = currentWorld(state);
  const candidates = [
    ...(world.exits ?? []),
    ...(state.worldId === 'ashes' ? state.worlds.ashes.items : []),
    ...(world.props ?? []),
  ];

  let nearest = null;
  let nearestDistance = Infinity;
  for (const candidate of candidates) {
    const d = Math.hypot(state.player.x - candidate.x, state.player.y - candidate.y);
    if (d <= candidate.radius && d < nearestDistance) {
      nearest = candidate;
      nearestDistance = d;
    }
  }
  return nearest;
}

export function applyInteraction(state) {
  const target = nearestInteractable(state);
  if (!target) {
    return {
      state: { ...cloneState(state), message: 'Move closer to an object.' },
      events: [{ type: 'empty' }],
    };
  }

  if (target.targetWorld) {
    const next = cloneState(state);
    next.worldId = target.targetWorld;
    next.player = { ...target.targetSpawn };
    next.message = `Entered ${currentWorld(next).label}.`;
    return { state: next, events: [{ type: 'world-change', targetWorld: target.targetWorld }] };
  }

  if (state.worldId === 'ashes' && target.id === 'frost-shard') {
    const next = cloneState(state);
    next.inventory = [...next.inventory, target.label];
    next.worlds.ashes.items = next.worlds.ashes.items.filter((item) => item.id !== target.id);
    next.message = `Picked up ${target.label}.`;
    return { state: next, events: [{ type: 'pickup', item: target.label }] };
  }

  const next = cloneState(state);
  next.message = target.message ?? target.label;
  return {
    state: next,
    events: [{ type: target.eventType ?? 'notice', message: next.message, id: target.id }],
  };
}

export function erisReply(message, node = 'terminal') {
  const trimmed = String(message ?? '').trim();
  if (!trimmed) {
    return 'Eris con waits. Choose a node or type something first.';
  }
  return `Eris con heard "${trimmed}" from ${node}. The real API can answer here later.`;
}

function inputVector(input) {
  let x = 0;
  let y = 0;
  if (input.left) x -= 1;
  if (input.right) x += 1;
  if (input.up) y -= 1;
  if (input.down) y += 1;
  if (x && y) {
    x *= Math.SQRT1_2;
    y *= Math.SQRT1_2;
  }
  return { x, y };
}

function cloneState(state) {
  return {
    ...state,
    player: { ...state.player },
    inventory: [...state.inventory],
    worlds: {
      ashes: {
        items: [...state.worlds.ashes.items],
      },
    },
  };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

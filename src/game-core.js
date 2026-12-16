import { buildFeaturedExits, getMemoryReturnSpawn } from './content/featured-layout.js';
import { markPassedMemoryFootprints, updateMemoryFootprintGuidance } from './worlds/memory-footprints.js';

const PLAYER_SPEED = 148;
const ASHES_FIELD_SOURCE_WIDTH = 456;
const ASHES_FIELD_SOURCE_HEIGHT = 474;
const ASHES_FIELD_SCALE = 4;

const treePoints = [
  [14, 30], [143, -1], [306, -1], [475, -1], [646, -1], [818, -1], [989, -1], [1170, -20],
  [1341, -20], [1493, -21], [1644, -20], [1816, -20], [104, 40], [269, 40], [431, 40],
  [605, 40], [778, 42], [948, 40], [1121, -26], [1259, 30], [1410, 31], [1583, 34],
  [1734, 35], [33, 1839], [204, 1839], [422, 1839], [732, 1841], [903, 1841], [1121, 1841],
  [1327, 1838], [1565, 1883], [1783, 1883], [70, 1890], [307, 1891], [542, 1891],
  [785, 1890], [1022, 1891], [1241, 1839], [1480, 1882], [1717, 1883],
];

const appleTreePoints = [
  [1023, 403], [481, 591], [1566, 147], [506, 741], [1060, 1475], [1186, 1555],
  [1633, 1145], [1572, 1671], [1333, 575], [1517, 1642], [923, 1595], [433, 1188],
  [423, 712], [234, 256], [1026, 978], [1409, 798], [564, 698],
];

const grassPoints = [
  [439, 992], [645, 1628], [255, 1008], [252, 1225], [189, 1041], [1762, 513],
  [1710, 54], [1551, 1530], [1494, 1320], [681, 1723], [139, 1600], [345, 1614],
  [529, 1639], [1572, 1148], [1552, 1270], [1266, 1363], [1384, 1245], [1227, 1496],
  [1271, 1535], [1439, 1511], [1674, 1266], [583, 1572], [1369, 577], [1254, 517],
  [1425, 566], [1622, 700], [207, 860], [1166, 216], [823, 49], [1465, 664],
  [116, 1244], [1117, 394], [1669, 1526], [161, 680], [396, 873], [51, 580],
  [208, 717], [211, 708],
];

const grassPatchPoints = [
  [689, 817], [387, 419], [1292, 203], [1515, 123], [1495, 294], [1228, 339],
  [631, 533], [644, 72], [486, 670], [486, 1068], [486, 1289], [899, 1151],
  [957, 1352], [1261, 1208], [1493, 1107], [1024, 1130], [842, 1461], [968, 1518],
  [420, 492], [359, 359], [546, 351], [693, 142], [135, 397], [182, 1297],
];

export const ASHES_FIELD = {
  sourceWidth: ASHES_FIELD_SOURCE_WIDTH,
  sourceHeight: ASHES_FIELD_SOURCE_HEIGHT,
  assetScale: ASHES_FIELD_SCALE,
  width: ASHES_FIELD_SOURCE_WIDTH * ASHES_FIELD_SCALE,
  height: ASHES_FIELD_SOURCE_HEIGHT * ASHES_FIELD_SCALE,
  layers: [
    { id: 'base', asset: 'field', effect: 'albedo' },
    { id: 'grass-field-detail', asset: 'grassFieldDetail', effect: 'grass-detail', alpha: 0.6 },
    { id: 'grass-edge-detail', asset: 'grassEdgeDetail', effect: 'grass-detail', alpha: 0.72 },
    { id: 'cloud-shadow', effect: 'cloud-shadow', alpha: 0.18 },
  ],
  props: [
    ...treePoints.map(([x, y], index) => ({ id: `tree-${index + 1}`, kind: 'tree', x, y, phase: index * 0.37 })),
    ...appleTreePoints.map(([x, y], index) => ({ id: `apple-tree-${index + 1}`, kind: 'appleTree', x, y, phase: 1.7 + index * 0.43 })),
    ...grassPoints.map(([x, y], index) => ({ id: `grass-${index + 1}`, kind: 'grass', x, y, phase: index * 0.53 })),
    ...grassPatchPoints.map(([x, y], index) => ({ id: `grass-patch-${index + 1}`, kind: 'grassPatch', x, y, phase: index * 0.41 })),
  ],
};

export const WORLD_DEFS = {
  museum: {
    id: 'museum',
    label: 'Căn Phòng Trắng — White Room',
    width: 2400,
    height: 1600,
    camera: 'follow',
    viewScale: 1,
    // Giới hạn Hyou di chuyển gọn trong không gian Căn Phòng Trắng.
    bounds: { left: 968, top: 1016, right: 1432, bottom: 1348 },
    spawn: { x: 1200, y: 1200, facing: 'up' },
    exits: [
      {
        id: 'journey-door',
        kind: 'memory-door',
        memoryPreview: 'journey',
        accent: '#a9b8ad',
        label: 'CÁNH CỬA HÀNH TRÌNH',
        x: 1200,
        y: 1022,
        radius: 68,
        action: {
          type: 'enter-world',
          targetWorld: 'journey',
          targetSpawn: { x: 720, y: 2910, facing: 'up' },
        },
      },
    ],
    props: [
      {
        id: 'eris-companion',
        kind: 'eris-companion',
        accent: '#9c9ab8',
        label: 'TRÒ CHUYỆN VỚI ERIS',
        x: 1345,
        y: 1135,
        radius: 62,
        action: {
          type: 'emit',
          eventType: 'eris-terminal',
          message: 'Eris ngẩng lên nhìn thẳng vào bạn.',
        },
      },
      {
        id: 'author-memory',
        kind: 'profile',
        memoryId: 'author',
        accent: '#8d96aa',
        label: 'NGƯỜI LƯU GIỮ',
        x: 1055,
        y: 1135,
        radius: 58,
        action: { type: 'notice', message: 'Một mảnh ký ức về người tạo nên căn phòng này.' },
      },
      {
        id: 'memory-bulletin',
        kind: 'bulletin',
        memoryId: 'journal',
        accent: '#a39988',
        label: 'MẢNH GHI CHÉP',
        x: 1055,
        y: 1285,
        radius: 58,
        action: {
          type: 'notice',
          message: 'Bước qua cánh cửa phía Bắc để đi dọc bậc thang ký ức qua từng repository.',
        },
      },
      {
        id: 'memory-archive',
        kind: 'archive',
        memoryId: 'archive',
        accent: '#8d929e',
        label: 'KHO LƯU TRỮ',
        x: 1345,
        y: 1285,
        radius: 60,
        action: { type: 'notice', message: 'Toàn bộ tác phẩm và ghi chép đã lưu lại.' },
      },
    ],
  },
  journey: {
    id: 'journey',
    label: 'Hành Trình Bậc Thang Ký Ức',
    width: 1440,
    height: 3200,
    camera: 'follow',
    viewScale: 1,
    bounds: { left: 320, top: 380, right: 1120, bottom: 3060 },
    spawn: { x: 720, y: 2910, facing: 'up' },
    exits: [
      {
        id: 'return-white-room',
        kind: 'memory-door',
        memoryPreview: 'plain',
        accent: '#b5afa2',
        label: 'QUAY VỀ PHÒNG TRẮNG',
        x: 720,
        y: 3045,
        radius: 68,
        action: {
          type: 'enter-world',
          targetWorld: 'museum',
          targetSpawn: { x: 1200, y: 1105, facing: 'down' },
        },
      },
      {
        id: 'ashes-door',
        kind: 'memory-door',
        memoryId: 'ashes',
        memoryPreview: 'field',
        accent: '#7ea688',
        chapter: 'CHẶNG 03 · 2D PIXEL RPG',
        label: '03 / ASHES OF A DYING WORLD',
        x: 610,
        y: 1880,
        radius: 68,
        action: {
          type: 'enter-world',
          targetWorld: 'ashes',
          targetSpawn: { x: 336, y: 1320, facing: 'down' },
        },
      },
      {
        id: 'eris-door',
        kind: 'memory-door',
        memoryId: 'eris',
        memoryPreview: 'constellation',
        accent: '#9791c8',
        chapter: 'CHẶNG 06 · ĐỈNH HÀNH TRÌNH',
        label: '06 / ERIS AI COMPANION',
        x: 560,
        y: 640,
        radius: 68,
        action: {
          type: 'enter-world',
          targetWorld: 'eris',
          targetSpawn: { x: 92, y: 278, facing: 'right' },
        },
      },
    ],
    props: [
      {
        id: 'journey-origins',
        kind: 'monolith',
        memoryId: 'origins',
        accent: '#a29482',
        chapter: 'CHẶNG 01 · KHỞI ĐẦU',
        label: '01 / COMIC-STORE & CINEMA',
        x: 610,
        y: 2620,
        radius: 62,
        action: { type: 'notice', message: 'Những viên gạch đầu tiên: comic-store & cinema_managerment.' },
      },
      {
        id: 'journey-abalone',
        kind: 'monolith',
        memoryId: 'tntt-abalone',
        accent: '#7f9580',
        chapter: 'CHẶNG 02 · MACHINE LEARNING',
        label: '02 / ABALONE AGE (TNTT)',
        x: 830,
        y: 2250,
        radius: 62,
        action: { type: 'notice', message: 'Dự đoán tuổi bào ngư bằng Machine Learning.' },
      },
      {
        id: 'journey-happyfish',
        kind: 'monolith',
        memoryId: 'happyfish-abyss',
        accent: '#648fa3',
        chapter: 'CHẶNG 04 · WEBGL SIMULATION',
        label: '04 / HAPPYFISH ABYSS',
        x: 830,
        y: 1510,
        radius: 62,
        action: { type: 'notice', message: 'Bể sinh thái 2D Spine WebGL — 20 loài cá, Boids & Utility AI.' },
      },
      {
        id: 'journey-brewlite',
        kind: 'monolith',
        memoryId: 'brewlite',
        accent: '#8a796b',
        chapter: 'CHẶNG 05 · FULL-STACK & BACKEND',
        label: '05A / BREWLITE PWA',
        x: 540,
        y: 1120,
        radius: 62,
        action: { type: 'notice', message: 'Next.js Mobile-first PWA + NestJS + PostgreSQL Prisma.' },
      },
      {
        id: 'journey-relic',
        kind: 'monolith',
        memoryId: 'relic',
        accent: '#b08b57',
        chapter: 'CHẶNG 05 · DISTRIBUTED SYSTEMS',
        label: '05B / RELIC · SPRING BOOT 4.1',
        x: 900,
        y: 1120,
        radius: 62,
        action: { type: 'notice', message: 'Modular Monolith → Microservices, Kafka, VNPay & 150 Testcontainers tests.' },
      },
      {
        id: 'journey-anima',
        kind: 'monolith',
        memoryId: 'anima',
        accent: '#6f9473',
        chapter: 'CHẶNG 06 · ĐỈNH HÀNH TRÌNH',
        label: '06 / ANIMA · HD-2D GODOT 4.7',
        x: 880,
        y: 640,
        radius: 62,
        action: { type: 'notice', message: 'Thế giới HD-2D địa hình Terrain3D và 9.220+ MultiMesh foliage.' },
      },
    ],
  },
  ashes: {
    id: 'ashes',
    label: 'Ashes Field 01',
    width: ASHES_FIELD.width,
    height: ASHES_FIELD.height,
    camera: 'follow',
    viewScale: 0.8,
    bounds: { left: 112, top: 216, right: 1712, bottom: 1720 },
    spawn: { x: 336, y: 1320, facing: 'down' },
    exits: [
      {
        id: 'museum-return',
        label: 'QUAY LẠI HÀNH TRÌNH',
        x: 256,
        y: 1368,
        radius: 72,
        action: {
          type: 'enter-world',
          targetWorld: 'journey',
          targetSpawn: { x: 610, y: 1965, facing: 'down' },
        },
      },
    ],
    initialState: {
      interactables: [
        {
          id: 'frost-shard',
          label: 'Frost shard',
          x: 840,
          y: 1168,
          radius: 56,
          action: { type: 'pickup' },
        },
      ],
    },
    props: [
      {
        id: 'ashes-update-table',
        label: 'Field marker',
        x: 1320,
        y: 904,
        radius: 64,
        action: {
          type: 'notice',
          message: 'Ashes field slice: real map scale, shader pass, trees and grass. Combat is intentionally off.',
        },
      },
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
        label: 'QUAY LẠI HÀNH TRÌNH',
        x: 78,
        y: 292,
        radius: 38,
        action: {
          type: 'enter-world',
          targetWorld: 'journey',
          targetSpawn: { x: 560, y: 730, facing: 'down' },
        },
      },
    ],
    props: [
      {
        id: 'eris-terminal',
        label: 'Talk to Eris',
        x: 320,
        y: 236,
        radius: 40,
        action: {
          type: 'emit',
          eventType: 'eris-terminal',
          message: 'Eris con is awake in this temporary world. API hook can replace this response later.',
        },
      },
      {
        id: 'memory-node',
        label: 'Memory',
        x: 320,
        y: 112,
        radius: 34,
        action: {
          type: 'notice',
          message: 'Memory node: this will become the place where Eris explains what she keeps and why.',
        },
      },
      {
        id: 'observer-node',
        label: 'Observer',
        x: 198,
        y: 210,
        radius: 34,
        action: {
          type: 'notice',
          message: 'Observer node: read-only context, watching without silently changing the workspace.',
        },
      },
      {
        id: 'tools-node',
        label: 'Tools',
        x: 442,
        y: 210,
        radius: 34,
        action: {
          type: 'notice',
          message: 'Tools node: future API actions live behind explicit user interaction.',
        },
      },
    ],
  },
};

export function createInitialState(worldId = 'museum') {
  const world = WORLD_DEFS[worldId] ?? WORLD_DEFS.museum;
  const worlds = Object.fromEntries(
    Object.entries(WORLD_DEFS).map(([id, definition]) => [
      id,
      cloneData(definition.initialState ?? {}),
    ]),
  );
  // Các dấu chân đã bước qua được lưu theo phiên chơi, kể cả khi vào Ashes/Eris rồi trở về.
  worlds.museum.passedFootprints = {};
  // Mỗi vật thể chỉ được 'đánh thức' một lần trong phiên để sóng ký ức không lặp vô hạn.
  worlds.museum.awakened = {};
  worlds.museum.guidance = { routeId: null, movement: { x: 0, y: -1 }, updatedAt: 0 };

  return {
    worldId: world.id,
    player: { ...world.spawn },
    inventory: [],
    message: '',
    worlds,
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

  // 8-hướng facing theo cách Ashes dùng.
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
  if (world.id === 'museum') {
    // Thế giới chỉ phản hồi khi người chơi tiến vào vùng gần ký ức.
    const awaken = next.worlds.museum.awakened;
    for (const item of [...(world.exits ?? []), ...(world.props ?? [])]) {
      if (!Object.hasOwn(awaken, item.id) && Math.hypot(next.player.x - item.x, next.player.y - item.y) <= 275) {
        awaken[item.id] = next.elapsed;
      }
    }
    if (distance > 0 && (vector.x !== 0 || vector.y !== 0)) {
      updateMemoryFootprintGuidance(world, next, vector);
      markPassedMemoryFootprints(world, next);
    } else {
      updateMemoryFootprintGuidance(world, next, null);
    }
  }
  return next;
}

export function nearestInteractable(state) {
  const world = currentWorld(state);
  const worldState = state.worlds[world.id] ?? {};
  const candidates = [
    ...(world.exits ?? []),
    ...(worldState.interactables ?? []),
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
    const next = cloneState(state);
    next.message = 'Move closer to an object.';
    return { state: next, events: [{ type: 'empty' }] };
  }

  const action = target.action ?? { type: 'notice', message: target.label };
  const handler = INTERACTION_HANDLERS[action.type] ?? INTERACTION_HANDLERS.notice;
  return handler(state, target, action);
}

const INTERACTION_HANDLERS = {
  'enter-world': (state, target, action) => {
    const targetWorld = WORLD_DEFS[action.targetWorld];
    if (!targetWorld) {
      return interactionNotice(state, target, {
        message: `Unknown world: ${action.targetWorld ?? 'undefined'}.`,
      });
    }

    const next = cloneState(state);
    next.worldId = targetWorld.id;
    next.player = { ...(action.targetSpawn ?? targetWorld.spawn) };
    // Không hiện thông báo debug kiểu 'Entered world': cửa và nhịp fade tự kể chuyện.
    next.message = '';
    return {
      state: next,
      events: [{ type: 'world-change', targetWorld: targetWorld.id, id: target.id }],
    };
  },

  pickup: (state, target, action) => {
    const next = cloneState(state);
    const worldState = next.worlds[next.worldId] ?? (next.worlds[next.worldId] = {});
    const interactables = worldState.interactables ?? [];
    worldState.interactables = interactables.filter((item) => item.id !== target.id);

    const inventoryItem = action.inventoryItem ?? target.label;
    next.inventory = [...next.inventory, inventoryItem];
    next.message = action.message ?? `Picked up ${target.label}.`;
    return {
      state: next,
      events: [{ type: 'pickup', item: inventoryItem, id: target.id }],
    };
  },

  emit: (state, target, action) => {
    const next = cloneState(state);
    next.message = action.message ?? target.label;
    return {
      state: next,
      events: [{
        type: action.eventType ?? 'notice',
        message: next.message,
        id: target.id,
      }],
    };
  },

  notice: interactionNotice,
};

function interactionNotice(state, target, action) {
  const next = cloneState(state);
  next.message = action.message ?? target.label;
  return {
    state: next,
    events: [{ type: 'notice', message: next.message, id: target.id }],
  };
}

export function erisReply(message) {
  const trimmed = String(message ?? '').trim();
  if (!trimmed) {
    return 'Eris đang nghe đây. Cứ hỏi tôi về Cao Nguyễn Yên Hoà, ANIMA, RELIC, HappyFish Abyss hay kiến trúc của chính tôi nhé.';
  }
  const lower = trimmed.toLowerCase();
  const q = lower.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  if (/\b(relic|java|spring|backend|kafka|vnpay|microservice)\b/.test(q)) {
    return 'RELIC là dự án backend nặng đô nhất của Hoà: Java 21, Spring Boot 4.1, Spring Modulith, Redis, RabbitMQ, Kafka, VNPay IPN và 150 test chạy thật trên Testcontainers.';
  }
  if (/\b(happyfish|abyss|spine|webgl|boids|sinh thai|be ca|loai ca|nuoi ca)\b/.test(q) || /\bcá\b/.test(lower)) {
    return 'HappyFish Abyss là bể sinh thái 2D khắc nghiệt Hoà viết bằng Spine 3.8.99 WebGL chạy thẳng offline trên trình duyệt — có 20 loài cá, O2/NH3, Boids và Utility AI săn mồi đấy.';
  }
  if (/\b(brewlite|pwa|nextjs|nestjs|cafe|ca phe)\b/.test(q)) {
    return 'BrewLite là đồ án Công nghệ Phần mềm ở SGU của Hoà: Next.js Mobile-first PWA nối NestJS + PostgreSQL Prisma và đã deploy live trên Vercel.';
  }
  if (/\b(anima|terrain|hd-2d|hd2d|shader|whispering)\b/.test(q)) {
    return 'ANIMA là dự án game HD-2D trên Godot 4.7 Forward+ dùng Terrain3D, hơn 9.200 cụm cỏ MultiMesh, 12 GLSL shader và Party Combat AI 2 lớp.';
  }
  if (/\b(ashes|tan sinh|hyou|pixel)\b/.test(q)) {
    return 'Ashes of a Dying World (Tàn Sinh) là game RPG 2D pixel art bằng Godot C# — bạn có thể bước thẳng qua cánh cửa trong Memory World để điều khiển Hyou chơi thử đấy.';
  }
  if (/\b(repo|du an khac|hanh trinh|github|lam gi)\b/.test(q)) {
    return 'Hoà đi qua khá nhiều mảng đấy: game có ANIMA, Ashes, HappyFish Abyss; AI có tôi (Eris) và AbaloneAge ML; còn backend/web có RELIC (Spring Boot 4.1), BrewLite (Next.js/NestJS) và Spring Test Demo.';
  }
  if (/\b(hoa|gtvk|ai|tac gia|chu nhan|sgu|sai gon)\b/.test(q)) {
    return 'Cao Nguyễn Yên Hoà (Gtvkun) là sinh viên CNTT Đại học Sài Gòn. Cậu ấy làm đều tay từ hệ thống phân tán Java/Spring Boot (RELIC), AI Agent/Live2D (Eris) cho tới game Godot (ANIMA, Ashes).';
  }
  return 'Tôi đang ở chế độ dự phòng nên tín hiệu hơi mỏng, nhưng tôi vẫn nhớ khá rõ hành trình của Hoà từ RELIC, BrewLite, HappyFish Abyss đến ANIMA và Ashes. Bạn muốn hỏi sâu về dự án nào?';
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
  return cloneData(state);
}

function cloneData(value) {
  if (typeof structuredClone === 'function') {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

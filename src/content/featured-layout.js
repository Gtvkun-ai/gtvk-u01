import { listFeaturedProjects } from './content-queries.js';

// Slot trưng bày cố định: dù có 100 repo, White Space vẫn chỉ có tối đa 3 cửa.
// Đổi featured trong memories.js thì nội dung slot tự đổi, không chỉnh tọa độ game-core.
export const FEATURED_SLOTS = [
  { x: 1200, y: 840 },
  { x: 1640, y: 1180 },
  { x: 1600, y: 880 },
];

// Vị trí vào demo của các world thật; repo không có demo không được tự tạo world ảo.
const DEMO_ENTRY_POINTS = {
  ashes: { x: 336, y: 1320, facing: 'down' },
  eris: { x: 92, y: 278, facing: 'right' },
};

export function buildFeaturedExits(projects = listFeaturedProjects()) {
  return projects.slice(0, FEATURED_SLOTS.length).map((project, index) => {
    const point = FEATURED_SLOTS[index];
    const entry = DEMO_ENTRY_POINTS[project.worldId];
    return {
      id: `${project.id}-door`,
      label: project.title.toUpperCase(),
      ...point,
      radius: 60,
      accent: project.accent ?? '#bac1ca',
      memoryPreview: project.memoryPreview ?? 'plain',
      memoryId: project.id,
      kind: 'memory-door',
      action: entry
        ? { type: 'enter-world', targetWorld: project.worldId, targetSpawn: { ...entry } }
        : { type: 'notice', message: `Ký ức ${project.title} chưa có bản demo trong trang này.` },
    };
  });
}

// Demo quay về đúng cửa hiện hành, kể cả khi đổi thứ tự featured.
// Nếu tác phẩm không còn featured, trả người chơi về spawn an toàn thay vì cửa cũ.
export function getMemoryReturnSpawn(worldId, fallback = { x: 1200, y: 1190, facing: 'up' }, projects = listFeaturedProjects()) {
  const door = buildFeaturedExits(projects).find((item) => item.action.targetWorld === worldId);
  if (!door) return { ...fallback };
  return door.x === 1200
    ? { x: door.x, y: door.y + 92, facing: 'down' }
    : { x: door.x - 100, y: door.y, facing: 'left' };
}

import { MEMORIES } from './memories.js';
import { JOURNAL } from './journal.js';
import { PROFILE } from './profile.js';
import { assertValidContentRegistry } from './content-schema.js';

// Single source of truth: mọi dự án/bài viết mới nằm ở memories.js hoặc journal.js.
// Registry chuẩn hóa thành danh sách chung; White Space không cần biết có bao nhiêu repo.
export const PROJECTS = Object.values(MEMORIES);
assertValidContentRegistry({ projects: PROJECTS, journal: JOURNAL, profile: PROFILE });

export const CONTENT_REGISTRY = [
  ...PROJECTS.map((item, index) => ({ ...item, archiveKind: 'project', archiveOrder: 1000 - index })),
  ...JOURNAL.map((item, index) => ({
    ...item,
    type: 'journal-entry',
    archiveKind: 'journal',
    summary: item.excerpt,
    archiveOrder: 500 + index,
  })),
];

export const ARCHIVE = {
  id: 'archive',
  type: 'archive',
  edition: 'KHO LƯU TRỮ / 00',
  title: 'Những gì còn ở đây',
  subtitle: 'Tác phẩm, thử nghiệm và các mảnh ghi chép.',
};

export function getRegistryItem(id) {
  return CONTENT_REGISTRY.find((item) => item.id === id) ?? null;
}

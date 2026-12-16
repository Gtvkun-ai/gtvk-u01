import { PROFILE } from './profile.js';
import { ARCHIVE, getRegistryItem } from './registry.js';
import { listJournalFeed } from './content-queries.js';

// Một vật thể map chỉ trỏ memoryId. Registry chịu trách nhiệm tìm nội dung.
export function getContentForTarget(target) {
  if (!target?.memoryId) return null;
  if (target.memoryId === 'author') return PROFILE;
  if (target.memoryId === 'archive') return ARCHIVE;
  if (target.memoryId === 'journal') return {
    id: 'journal', type: 'journal', edition: 'GHI CHÉP / 01', title: 'Nhật ký', entries: listJournalFeed(),
  };
  return getRegistryItem(target.memoryId);
}

import { MEMORIES } from './memories.js';
import { PROFILE } from './profile.js';
import { JOURNAL } from './journal.js';

// Mọi object chỉ định một memoryId; trình xem không cần biết tọa độ bản đồ.
export function getContentForTarget(target) {
  if (!target?.memoryId) return null;
  if (target.memoryId === 'author') return PROFILE;
  if (target.memoryId === 'journal') return { id: 'journal', type: 'journal', edition: 'GHI CHÉP / 01', title: 'Nhật ký', entries: JOURNAL };
  return MEMORIES[target.memoryId] ?? null;
}

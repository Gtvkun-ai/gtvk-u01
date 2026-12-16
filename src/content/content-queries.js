import { CONTENT_REGISTRY, PROJECTS } from './registry.js';
import { JOURNAL } from './journal.js';

const fold = (value) => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

// Gói dữ liệu tĩnh đủ cho portfolio: tìm kiếm không dấu, lọc dự án/nhật ký,
// sắp theo thứ tự tác giả chọn; tránh giả định có ngày đăng khi dữ liệu chưa có.
export function queryArchive({ search = '', type = 'all', order = 'curated' } = {}, records = CONTENT_REGISTRY) {
  const needle = fold(search.trim());
  const matching = records.filter((item) => {
    if (type !== 'all' && item.archiveKind !== type) return false;
    if (!needle) return true;
    return fold([item.title, item.subtitle, item.summary, item.status, ...(item.mediums ?? []), item.tag].join(' ')).includes(needle);
  });
  return [...matching].sort((a, b) => {
    if (order === 'title') return a.title.localeCompare(b.title, 'vi');
    return (b.archiveOrder ?? 0) - (a.archiveOrder ?? 0) || a.title.localeCompare(b.title, 'vi');
  });
}

// Chỉ hiện tối đa 3 cửa ở khu chính, lấy theo flag từ dữ liệu, không cứng tên Ashes/Eris.
export function listFeaturedProjects(limit = 3, projects = PROJECTS) {
  return projects.filter((item) => item.featured === true)
    .sort((a, b) => (a.featuredOrder ?? 999) - (b.featuredOrder ?? 999) || a.title.localeCompare(b.title, 'vi'))
    .slice(0, limit);
}

// Có publishedAt thật thì ưu tiên ngày, còn không giữ thứ tự thêm bài (mới cuối file).
export function listJournalFeed(journal = JOURNAL) {
  return [...journal].sort((a, b) => {
    if (a.publishedAt && b.publishedAt) return b.publishedAt.localeCompare(a.publishedAt);
    // Ngày có thật được xếp trước, bài không ngày vẫn theo thứ tự được thêm vào file.
    if (a.publishedAt) return -1;
    if (b.publishedAt) return 1;
    return journal.indexOf(b) - journal.indexOf(a);
  });
}

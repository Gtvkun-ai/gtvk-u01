// Quy ước dữ liệu tối thiểu để thêm nội dung mà không phải sửa renderer.
// Không giả ngày đăng, tài khoản, đường link hay demo chưa có thật.
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RESERVED_IDS = new Set(['author', 'journal', 'archive']);

export function isSafeExternalUrl(raw) {
  if (typeof raw !== 'string') return false;
  try {
    const url = new URL(raw);
    return ['https:', 'http:'].includes(url.protocol);
  } catch { return false; }
}

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

function nonEmpty(value) { return typeof value === 'string' && value.trim().length > 0; }

// Trả về lỗi (không throw): tiện hiển thị trong tests/CI và cho người thêm repo mới.
export function validateContentRegistry({ projects = [], journal = [], profile = null } = {}) {
  const errors = [];
  const seen = new Set(RESERVED_IDS);
  if (!Array.isArray(projects) || !Array.isArray(journal)) return ['projects và journal phải là mảng'];

  for (const [index, item] of projects.entries()) {
    const at = `projects[${index}]`;
    if (!item || typeof item !== 'object') { errors.push(`${at}: phải là object`); continue; }
    if (!nonEmpty(item.id) || !ID_PATTERN.test(item.id)) errors.push(`${at}.id: chỉ dùng chữ thường, số và dấu -`);
    else if (seen.has(item.id)) errors.push(`${at}.id: trùng hoặc trùng ID hệ thống (${item.id})`);
    else seen.add(item.id);
    if (!nonEmpty(item.title)) errors.push(`${at}.title: không được trống`);
    if (!nonEmpty(item.summary)) errors.push(`${at}.summary: không được trống`);
    if (item.type !== 'project') errors.push(`${at}.type: phải là project`);
    if (item.featured !== undefined && typeof item.featured !== 'boolean') errors.push(`${at}.featured: phải là boolean`);
    if (item.featuredOrder !== undefined && !Number.isFinite(item.featuredOrder)) errors.push(`${at}.featuredOrder: phải là số`);
    if (item.publishedAt !== undefined && !isValidDate(item.publishedAt)) errors.push(`${at}.publishedAt: cần YYYY-MM-DD hợp lệ`);
    if (item.worldId !== undefined && (!nonEmpty(item.worldId) || !ID_PATTERN.test(item.worldId))) errors.push(`${at}.worldId: tên world không hợp lệ`);
    if (item.links !== undefined && !Array.isArray(item.links)) errors.push(`${at}.links: phải là mảng`);
    for (const [linkIndex, link] of (Array.isArray(item.links) ? item.links : []).entries()) {
      if (!nonEmpty(link?.label) || !isSafeExternalUrl(link?.url)) errors.push(`${at}.links[${linkIndex}]: cần label và URL http(s) hợp lệ`);
    }
  }

  for (const [index, item] of journal.entries()) {
    const at = `journal[${index}]`;
    if (!item || typeof item !== 'object') { errors.push(`${at}: phải là object`); continue; }
    if (!nonEmpty(item.id) || !ID_PATTERN.test(item.id)) errors.push(`${at}.id: chỉ dùng chữ thường, số và dấu -`);
    else if (seen.has(item.id)) errors.push(`${at}.id: trùng ID (${item.id})`);
    else seen.add(item.id);
    if (!nonEmpty(item.title)) errors.push(`${at}.title: không được trống`);
    if (!nonEmpty(item.excerpt)) errors.push(`${at}.excerpt: không được trống`);
    if (!Array.isArray(item.paragraphs) || !item.paragraphs.length || item.paragraphs.some((line) => !nonEmpty(line))) errors.push(`${at}.paragraphs: cần ít nhất một đoạn văn`);
    if (item.publishedAt !== undefined && !isValidDate(item.publishedAt)) errors.push(`${at}.publishedAt: cần YYYY-MM-DD hợp lệ`);
  }

  if (!profile || !nonEmpty(profile.title) || profile.id !== 'author') errors.push('profile: cần id=author và title');
  return errors;
}

export function assertValidContentRegistry(contents) {
  const errors = validateContentRegistry(contents);
  if (errors.length) throw new Error(`Dữ liệu Memory World không hợp lệ:\n- ${errors.join('\n- ')}`);
}

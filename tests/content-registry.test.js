import test from 'node:test';
import assert from 'node:assert/strict';
import { MEMORIES } from '../src/content/memories.js';
import { PROFILE } from '../src/content/profile.js';
import { JOURNAL } from '../src/content/journal.js';
import { ARCHIVE, CONTENT_REGISTRY, PROJECTS, getRegistryItem } from '../src/content/registry.js';
import { listFeaturedProjects, listJournalFeed, queryArchive } from '../src/content/content-queries.js';
import { buildFeaturedExits, getMemoryReturnSpawn } from '../src/content/featured-layout.js';
import { isSafeExternalUrl, validateContentRegistry } from '../src/content/content-schema.js';
import { getContentForTarget } from '../src/content/catalog.js';
import { WORLD_DEFS, createInitialState, nearestInteractable } from '../src/game-core.js';

test('registry hợp nhất dự án và ghi chép, không bịa hồ sơ/ngày/đường dẫn', () => {
  assert.equal(validateContentRegistry({ projects: PROJECTS, journal: JOURNAL, profile: PROFILE }).length, 0);
  assert.equal(CONTENT_REGISTRY.length, PROJECTS.length + JOURNAL.length);
  assert.equal(new Set(CONTENT_REGISTRY.map((entry) => entry.id)).size, CONTENT_REGISTRY.length);
  assert.equal(getRegistryItem('ashes').title, MEMORIES.ashes.title);
  assert.equal(getRegistryItem('white-space').archiveKind, 'journal');
  assert.equal(getRegistryItem('absent'), null);
  assert.equal(ARCHIVE.type, 'archive');
});

test('schema bắt ID trùng, ngày sai, link nguy hiểm và dữ liệu thiếu', () => {
  const good = { id: 'future-repo', type: 'project', title: 'Repo', summary: 'Mô tả', links: [], featured: false };
  const bad = {
    ...good, title: '', publishedAt: '2026-02-30', links: [{ label: 'X', url: 'javascript:alert(1)' }],
  };
  const errors = validateContentRegistry({ projects: [good, bad], journal: JOURNAL, profile: PROFILE });
  assert.ok(errors.some((e) => e.includes('trùng')));
  assert.ok(errors.some((e) => e.includes('.title')));
  assert.ok(errors.some((e) => e.includes('publishedAt')));
  assert.ok(errors.some((e) => e.includes('links')));
  assert.equal(isSafeExternalUrl('https://github.com/example/repo'), true);
  assert.equal(isSafeExternalUrl('data:text/html,test'), false);
});

test('kho lưu trữ tìm kiếm không dấu, lọc dự án/nhật ký, thứ tự ổn định', () => {
  assert.equal(queryArchive().length, CONTENT_REGISTRY.length);
  assert.ok(queryArchive({ search: 'khoang trang' }).some((item) => item.id === 'white-space'));
  assert.ok(queryArchive({ search: 'pixel ART', type: 'project' }).some((item) => item.id === 'ashes'));
  assert.ok(queryArchive({ type: 'journal' }).every((item) => item.archiveKind === 'journal'));
  assert.ok(queryArchive({ type: 'project' }).every((item) => item.archiveKind === 'project'));
  assert.deepEqual(queryArchive({ search: 'kho co that khong' }), []);
  const titles = queryArchive({ order: 'title' }).map((item) => item.title);
  assert.deepEqual(titles, [...titles].sort((a, b) => a.localeCompare(b, 'vi')));
  assert.notEqual(queryArchive({ order: 'title' }), CONTENT_REGISTRY, 'truy vấn không mutate danh sách gốc');
});

test('feed nhật ký đưa ghi chép mới lên đầu mà không tạo ngày giả', () => {
  assert.equal(listJournalFeed()[0].id, 'awakening');
  const extended = [...JOURNAL, { id: 'new-entry', title: 'Mới', excerpt: 'x', paragraphs: ['y'] }];
  assert.equal(listJournalFeed(extended)[0].id, 'new-entry');
  assert.deepEqual(JOURNAL.map((item) => item.id), ['white-space', 'footprints', 'awakening']);
});

test('thêm repo thường chỉ cần data: vào archive, không mọc thêm cửa', () => {
  const example = { id: 'sample-repo', type: 'project', title: 'Sample repo', summary: 'Chưa có demo', featured: false, links: [] };
  const projects = [...PROJECTS, example];
  assert.equal(validateContentRegistry({ projects, journal: JOURNAL, profile: PROFILE }).length, 0);
  assert.ok(queryArchive({}, [...CONTENT_REGISTRY, { ...example, archiveKind: 'project' }]).some((entry) => entry.id === example.id));
  assert.equal(listFeaturedProjects(3, projects).length, listFeaturedProjects().length);
  assert.equal(buildFeaturedExits(listFeaturedProjects(3, projects)).length, 2);
});

test('bật featured thay dự án trong slot, không tạo world giả hoặc đụng tọa độ', () => {
  const custom = { id: 'sample-feature', type: 'project', title: 'Dự án chưa có demo', summary: 'Chỉ giới thiệu', featured: true, featuredOrder: 0 };
  const chosen = listFeaturedProjects(3, [...PROJECTS, custom]);
  assert.equal(chosen[0].id, 'sample-feature');
  const exits = buildFeaturedExits(chosen);
  assert.equal(exits[0].id, 'sample-feature-door');
  assert.equal(exits[0].x, WORLD_DEFS.museum.exits[0].x);
  assert.equal(exits[0].action.type, 'notice');
  assert.equal(exits.length, 3);
  assert.equal(exits[1].action.type, 'enter-world');
});

test('White Room có Archive, Eris và Cánh Cửa Hành Trình hoạt động đúng', () => {
  const archive = WORLD_DEFS.museum.props.find((item) => item.memoryId === 'archive');
  assert.ok(archive);
  assert.ok(archive.y > WORLD_DEFS.museum.spawn.y);
  assert.equal(getContentForTarget(archive).type, 'archive');
  const state = createInitialState();
  state.player = { x: archive.x, y: archive.y, facing: 'up' };
  assert.equal(nearestInteractable(state)?.id, 'memory-archive');
  assert.ok(WORLD_DEFS.museum.exits.some((item) => item.id === 'journey-door' && item.kind === 'memory-door'));
  assert.ok(WORLD_DEFS.museum.props.some((item) => item.id === 'eris-companion'));
});

test('quay về đúng vị trí cửa featured, hoặc spawn an toàn khi không còn trưng bày', () => {
  const first = buildFeaturedExits()[0];
  assert.deepEqual(getMemoryReturnSpawn('ashes'), { x: first.x, y: first.y + 92, facing: 'down' });
  assert.deepEqual(getMemoryReturnSpawn('unknown-world'), { x: 1200, y: 1190, facing: 'up' });
});

test('khi đổi thứ tự featured, điểm quay về tự dời sang cửa mới', () => {
  const projects = listFeaturedProjects(3, [
    { ...MEMORIES.ashes, featuredOrder: 2 },
    { ...MEMORIES.eris, featuredOrder: 1 },
  ]);
  const erisAtFirst = buildFeaturedExits(projects)[0];
  assert.equal(erisAtFirst.memoryId, 'eris');
  assert.deepEqual(getMemoryReturnSpawn('eris', WORLD_DEFS.museum.spawn, projects), {
    x: erisAtFirst.x, y: erisAtFirst.y + 92, facing: 'down',
  });
  assert.deepEqual(getMemoryReturnSpawn('ashes', WORLD_DEFS.museum.spawn, []), WORLD_DEFS.museum.spawn);
});

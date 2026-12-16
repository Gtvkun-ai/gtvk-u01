import test from 'node:test';
import assert from 'node:assert/strict';

import { createInitialState, nearestInteractable, WORLD_DEFS } from '../src/game-core.js';
import { MEMORIES } from '../src/content/memories.js';
import { PROFILE } from '../src/content/profile.js';
import { JOURNAL, findJournalEntry } from '../src/content/journal.js';
import { getContentForTarget } from '../src/content/catalog.js';
import { createGameRuntime } from '../src/runtime/game-runtime.js';

const museum = WORLD_DEFS.museum;

function fakeCanvas() {
  const ctx = { save() {}, restore() {}, translate() {}, scale() {}, clearRect() {}, fillRect() {} };
  return { width: 960, height: 540, getContext: () => ctx };
}

test('cửa Ashes/Eris trong Journey và các vật thể Phòng Trắng ánh xạ đúng nội dung', () => {
  const journeyMemoryItems = [...WORLD_DEFS.journey.exits, ...WORLD_DEFS.journey.props].filter((i) => i.memoryId);
  assert.ok(journeyMemoryItems.length >= 8);
  for (const item of journeyMemoryItems) {
    const content = getContentForTarget(item);
    assert.ok(content, `${item.id} phải có nội dung`);
    assert.ok(content.title);
  }
  const roomMemoryItems = museum.props.filter((i) => i.memoryId);
  assert.equal(roomMemoryItems.length, 3);
  for (const item of roomMemoryItems) {
    assert.ok(getContentForTarget(item)?.title);
  }
  assert.equal(MEMORIES.ashes.worldId, 'ashes');
  assert.equal(MEMORIES.eris.worldId, 'eris');
  assert.equal(PROFILE.id, 'author');
  assert.equal(getContentForTarget(null), null);
  assert.equal(getContentForTarget({ memoryId: '__unknown__' }), null);
});

test('nhật ký và phần giới thiệu dùng thông tin và liên kết GitHub thật', () => {
  assert.ok(JOURNAL.length >= 3);
  assert.equal(new Set(JOURNAL.map((item) => item.id)).size, JOURNAL.length);
  assert.equal(findJournalEntry(JOURNAL[0].id), JOURNAL[0]);
  assert.equal(findJournalEntry('absent'), null);
  assert.match(PROFILE.links[0]?.url ?? '', /^https:\/\/github\.com\/Gtvkun-ai/);
  assert.match(MEMORIES.ashes.links[0]?.url ?? '', /^https:\/\/github\.com\/Gtvkun-ai\/ashes-of-a-dying-world$/);
  assert.match(MEMORIES.eris.links[0]?.url ?? '', /^https:\/\/github\.com\/Gtvkun-ai\/eris$/);
  assert.match(MEMORIES.anima.links[0]?.url ?? '', /^https:\/\/github\.com\/Gtvkun-ai\/anima$/);
});

test('bước gần cửa Ashes trong Journey, E mở trang giới thiệu; CTA sau đó mới chuyển world', () => {
  const saved = globalThis.requestAnimationFrame;
  const savedCancel = globalThis.cancelAnimationFrame;
  let nextFrame = null;
  let now = performance.now();
  globalThis.requestAnimationFrame = (fn) => { nextFrame = fn; return 1; };
  globalThis.cancelAnimationFrame = () => { nextFrame = null; };
  try {
    let paused = false;
    const inspections = [];
    const worldChanges = [];
    const runtime = createGameRuntime({
      canvas: fakeCanvas(),
      assets: {},
      initialWorld: 'journey',
      renderers: { journey() {}, ashes() {} },
      getInputState: () => ({}),
      isPaused: () => paused,
      onMemoryInspect: (item) => {
        inspections.push(item.memoryId);
        paused = true;
        return true;
      },
      onInteractionEvent: (event) => { if (event.type === 'world-change') worldChanges.push(event); },
    });
    const ashesDoor = WORLD_DEFS.journey.exits.find((e) => e.id === 'ashes-door');
    runtime.getState().player.x = ashesDoor.x;
    runtime.getState().player.y = ashesDoor.y;
    runtime.start();
    assert.equal(nearestInteractable(runtime.getState())?.id, 'ashes-door');
    runtime.interact();
    assert.deepEqual(inspections, ['ashes']);
    assert.equal(runtime.getState().worldId, 'journey');
    assert.equal(runtime.isTransitioning(), false);
    runtime.interact(); // đọc panel không thể spam E.
    assert.deepEqual(inspections, ['ashes']);
    paused = false; // người chơi nhấn "Bước vào demo".
    runtime.interact({ bypassPreview: true });
    assert.equal(runtime.isTransitioning(), true);
    for (let i = 0; i < 26; i += 1) { now += 50; nextFrame(now); }
    assert.equal(runtime.getState().worldId, 'ashes');
    assert.equal(worldChanges.length, 1);
    runtime.stop();
  } finally {
    globalThis.requestAnimationFrame = saved;
    globalThis.cancelAnimationFrame = savedCancel;
  }
});

test('tương tác với profile, journal và archive mở nội dung, không chuyển thế giới', () => {
  for (const item of museum.props.filter((p) => p.memoryId)) {
    const state = createInitialState();
    state.player.x = item.x;
    state.player.y = item.y;
    assert.equal(nearestInteractable(state)?.id, item.id);
    assert.ok(['profile', 'journal', 'archive'].includes(getContentForTarget(item)?.type));
  }
});

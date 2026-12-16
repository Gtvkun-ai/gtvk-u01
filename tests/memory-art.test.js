import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createInitialState, WORLD_DEFS } from '../src/game-core.js';
import { ASSET_SOURCES } from '../src/runtime/assets.js';
import { MEMORY_ART, getMemoryArtKey, getMemoryArtSources, drawMemoryArt } from '../src/runtime/memory-art.js';
import { renderMuseum } from '../src/worlds/museum-renderer.js';

// Đọc header PNG (IHDR) bằng Node builtin; không yêu cầu Pillow khi chạy npm test.
function getPngDimensions(path) {
  const bytes = readFileSync(path);
  assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

test('7 sprite PNG thật đều tồn tại, kích thước nguyên và có trong asset loader', () => {
  const sources = getMemoryArtSources();
  assert.equal(Object.keys(sources).length, 7);
  for (const [key, spec] of Object.entries(MEMORY_ART)) {
    assert.equal(ASSET_SOURCES[key], spec.path);
    const dimensions = getPngDimensions(spec.path);
    assert.ok(dimensions.width > 0 && dimensions.height > 0);
    assert.equal(spec.width % dimensions.width, 0);
    assert.equal(spec.height % dimensions.height, 0);
  }
});

test('sprite cửa được chọn bằng loại preview thay vì ID Ashes/Eris', () => {
  assert.equal(getMemoryArtKey({ kind: 'memory-door', id: 'custom-a', memoryPreview: 'field' }), 'doorField');
  assert.equal(getMemoryArtKey({ kind: 'memory-door', id: 'custom-b', memoryPreview: 'constellation' }), 'doorConstellation');
  assert.equal(getMemoryArtKey({ kind: 'memory-door', id: 'new-repo', memoryPreview: 'unknown' }), 'doorPlain');
  assert.equal(getMemoryArtKey({ kind: 'archive' }), 'archive');
  assert.equal(getMemoryArtKey({ kind: 'bulletin' }), 'bulletin');
  assert.equal(getMemoryArtKey({ kind: 'profile' }), 'profile');
  assert.equal(getMemoryArtKey({ kind: 'unknown' }), null);
});

test('art vẽ vào world-space, giữ nguyên anchor của từng vật thể', () => {
  const calls = [];
  const ctx = { drawImage: (...args) => calls.push(args) };
  const item = { kind: 'memory-door', memoryPreview: 'field', x: 1200, y: 840 };
  const img = { tag: 'door-ashes-image' };
  assert.equal(drawMemoryArt(ctx, item, { doorField: img }), true);
  assert.deepEqual(calls[0], [img, 1168, 754, 64, 92]);
  assert.equal(drawMemoryArt(ctx, item, {}), false, 'asset thiếu có fallback');
});

test('renderer ưu tiên sprite thật; Hyou tiếp tục vẽ đúng một lần', () => {
  const state = createInitialState();
  const ashes = WORLD_DEFS.museum.exits[0];
  state.player.x = ashes.x;
  state.player.y = ashes.y;
  state.elapsed = 9;
  const calls = [];
  const gradient = { addColorStop() {} };
  const ctx = {
    save() {}, restore() {}, fillRect() {}, strokeRect() {},
    beginPath() {}, ellipse() {}, fill() {}, moveTo() {}, lineTo() {}, stroke() {}, rect() {}, clip() {},
    fillText() {}, translate() {}, scale() {}, rotate() {},
    createRadialGradient: () => gradient,
    drawImage(image, ...args) { calls.push([image, ...args]); },
  };
  const doorImage = { tag: 'door' };
  const hyouImage = { tag: 'hyou' };
  renderMuseum({
    ctx, world: WORLD_DEFS.museum, state,
    assets: { doorPlain: doorImage, hyou: hyouImage }, moving: false, animationFrame: 0,
  });
  assert.ok(calls.some(([img]) => img === doorImage));
  assert.equal(calls.filter(([img]) => img === hyouImage).length, 1);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_DEFS } from '../src/game-core.js';
import { createGameRuntime } from '../src/runtime/game-runtime.js';

function fakeCanvas() {
  const gradient = { addColorStop() {} };
  const ctx = {
    save() {}, restore() {}, clearRect() {}, fillRect() {}, translate() {}, scale() {},
    strokeRect() {}, beginPath() {}, ellipse() {}, arc() {}, fill() {}, stroke() {},
    moveTo() {}, lineTo() {}, rect() {}, clip() {}, fillText() {}, drawImage() {},
    createRadialGradient() { return gradient; },
  };
  return { width: 960, height: 540, getContext: () => ctx };
}

test('runtime giữ world cũ trong fade, khóa tương tác lặp, phát world-change đúng một lần', () => {
  const savedRaf = globalThis.requestAnimationFrame;
  const savedCancel = globalThis.cancelAnimationFrame;
  let frame = null;
  let id = 0;
  let worldChanges = 0;
  globalThis.requestAnimationFrame = (cb) => { frame = cb; return ++id; };
  globalThis.cancelAnimationFrame = () => { frame = null; };

  try {
    // Không can thiệp state private: cho nhân vật đi thật tới cửa bằng 42 nhịp game.
    let now = performance.now();
    const movingRuntime = createGameRuntime({
      canvas: fakeCanvas(), assets: {},
      renderers: { museum: () => {}, ashes: () => {} },
      initialWorld: 'museum', getInputState: () => ({ up: true }),
      onInteractionEvent: (event) => { if (event.type === 'world-change') worldChanges += 1; },
    });
    movingRuntime.start();
    for (let i = 0; i < 42; i += 1) {
      now += 50;
      frame(now);
    }
    const door = WORLD_DEFS.museum.exits[0];
    assert.ok(Math.abs(movingRuntime.getState().player.y - door.y) <= door.radius);
    movingRuntime.interact();
    assert.equal(movingRuntime.getState().worldId, 'museum');
    assert.equal(movingRuntime.isTransitioning(), true);
    movingRuntime.interact();
    assert.equal(worldChanges, 0);
    for (let i = 0; i < 30; i += 1) { now += 50; frame(now); }
    assert.equal(movingRuntime.getState().worldId, 'journey');
    assert.equal(worldChanges, 1);
    assert.equal(movingRuntime.isTransitioning(), false);
    movingRuntime.stop();
  } finally {
    globalThis.requestAnimationFrame = savedRaf;
    globalThis.cancelAnimationFrame = savedCancel;
  }
});

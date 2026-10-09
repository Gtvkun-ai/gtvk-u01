import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import * as museumRenderer from '../src/worlds/museum-renderer.js';
import { createInitialState, movePlayer, WORLD_DEFS } from '../src/game-core.js';
import { computeViewport } from '../src/runtime/view.js';

test('museum shell removes persistent website chrome around the canvas', () => {
  const html = readFileSync('index.html', 'utf8');

  assert.doesNotMatch(html, /class="topbar"/);
  assert.doesNotMatch(html, /class="control-strip"/);
  assert.match(html, /id="interactionPrompt"/);
  assert.match(html, /id="discoveryHint"/);
  assert.match(html, /id="inventoryPeek"/);
  assert.match(html, /id="messagePlaque"/);
});

test('museum door labels are revealed only for the nearby door', () => {
  assert.equal(typeof museumRenderer.getMuseumExhibitPresentation, 'function');

  const state = createInitialState('museum');
  const world = WORLD_DEFS.museum;
  state.player.x = world.exits[0].x;
  state.player.y = world.exits[0].y;

  const presentation = museumRenderer.getMuseumExhibitPresentation(world, state);
  const ashes = presentation.find((item) => item.id === 'ashes-door');
  const eris = presentation.find((item) => item.id === 'eris-door');

  assert.equal(ashes?.active, true);
  assert.equal(ashes?.showLabel, true);
  assert.equal(eris?.showLabel, false);
});

test('museum renderer owns its exhibit rendering instead of generic always-on labels', () => {
  const source = readFileSync('src/worlds/museum-renderer.js', 'utf8');
  assert.doesNotMatch(source, /drawGenericInteractables/);
  assert.match(source, /getMuseumExhibitPresentation/);
});

test('White Space rộng hơn màn hình và dùng camera theo nhân vật', () => {
  const museum = WORLD_DEFS.museum;
  assert.ok(museum.width > 960);
  assert.ok(museum.height > 540);
  assert.equal(museum.camera, 'follow');
  assert.equal(museum.viewScale, 1);
  assert.ok(museum.exits[0].y < museum.spawn.y);
  assert.ok(museum.exits[1].x > museum.spawn.x);
  assert.ok(museum.props[0].x < museum.spawn.x);
  const camera = computeViewport({ width: 960, height: 540 }, museum, createInitialState());
  assert.equal(camera.scale, 1);
  assert.equal(camera.x + museum.spawn.x, 480);
  assert.equal(camera.y + museum.spawn.y, 270);
});

test('ký ức tăng độ rõ khi Hyou đến gần và biến mất khi đi xa', () => {
  const { memoryVisibility } = museumRenderer;
  assert.equal(memoryVisibility(600), 0);
  assert.equal(memoryVisibility(0), 1);
  assert.ok(memoryVisibility(350) < memoryVisibility(250));
  assert.ok(memoryVisibility(250) < memoryVisibility(120));

  const state = createInitialState();
  const before = museumRenderer.getMuseumExhibitPresentation(WORLD_DEFS.museum, state);
  assert.ok(before.every((item) => !item.showLabel));

  const ashesDoor = WORLD_DEFS.museum.exits[0];
  state.player.x = ashesDoor.x;
  state.player.y = ashesDoor.y;
  const after = museumRenderer.getMuseumExhibitPresentation(WORLD_DEFS.museum, state);
  assert.equal(after.find((item) => item.id === ashesDoor.id)?.opacity, 1);
  assert.equal(after.find((item) => item.id === 'eris-door')?.opacity, 0);
});

test('renderer White Space có thể vẽ placeholder bằng Canvas mà không cần asset map', () => {
  let characters = 0;
  const gradient = { addColorStop() {} };
  const ctx = {
    fillRect() {}, strokeRect() {}, save() {}, restore() {},
    beginPath() {}, ellipse() {}, fill() {}, moveTo() {}, lineTo() {}, stroke() {}, rect() {}, clip() {},
    fillText() {}, translate() {}, scale() {},
    createRadialGradient: () => gradient,
    drawImage() { characters += 1; },
  };
  const state = createInitialState();
  const ashesDoor = WORLD_DEFS.museum.exits[0];
  state.player.x = ashesDoor.x;
  state.player.y = ashesDoor.y;
  museumRenderer.renderMuseum({
    ctx, world: WORLD_DEFS.museum, state,
    assets: { hyou: {} }, moving: false, animationFrame: 0,
  });
  assert.equal(characters, 1);
});


test('ký ức chỉ thức tỉnh một lần khi Hyou đến gần, không tạo sóng lặp vô hạn', () => {
  const initial = createInitialState();
  assert.deepEqual(initial.worlds.museum.awakened, {});
  let approaching = movePlayer(initial, { up: true }, .25); // còn cách cửa hơn 275
  assert.ok(!Object.hasOwn(approaching.worlds.museum.awakened, 'ashes-door'));
  approaching = movePlayer(approaching, { up: true }, .40);
  assert.ok(Object.hasOwn(approaching.worlds.museum.awakened, 'ashes-door'));
  const firstTime = approaching.worlds.museum.awakened['ashes-door'];
  approaching = movePlayer(approaching, { up: true }, .55);
  assert.equal(approaching.worlds.museum.awakened['ashes-door'], firstTime);
  assert.ok(!Object.hasOwn(initial.worlds.museum.awakened, 'ashes-door'));
});

test('cửa ký ức dùng cùng khung tối giản nhưng preview theo data của từng dự án', () => {
  const world = WORLD_DEFS.museum;
  assert.equal(world.exits.find((door) => door.id === 'ashes-door').memoryPreview, 'field');
  assert.equal(world.exits.find((door) => door.id === 'eris-door').memoryPreview, 'constellation');
});

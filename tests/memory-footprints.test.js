import test from 'node:test';
import assert from 'node:assert/strict';

import { applyInteraction, createInitialState, movePlayer, WORLD_DEFS } from '../src/game-core.js';
import {
  buildMemoryFootprintRoutes,
  getVisibleMemoryFootprints,
  updateMemoryFootprintGuidance,
} from '../src/worlds/memory-footprints.js';

const museum = WORLD_DEFS.museum;

test('dấu chân chỉ lộ một cụm nhỏ trước mặt Hyou, không hiện toàn bản đồ', () => {
  const state = createInitialState();
  updateMemoryFootprintGuidance(museum, state, { x: 0, y: -1 });
  const visible = getVisibleMemoryFootprints(museum, state);

  assert.ok(visible.length >= 2, 'phải có dấu chân ban đầu hướng lên cửa');
  assert.ok(visible.length <= 7, 'không quá bốn cặp trên màn hình');
  assert.ok(visible.every((step) => step.routeId === 'journey-door'));
  assert.ok(visible.every((step) => step.y < state.player.y));
  assert.ok(visible.every((step) => Math.hypot(step.x - state.player.x, step.y - state.player.y) <= 172));
  assert.ok(visible.every((step) => step.opacity > 0 && step.opacity <= 0.24));
});

test('đi chéo vẫn được chấp nhận sau khi đã nghiêng rõ về một hướng nội dung', () => {
  let state = createInitialState();
  state = movePlayer(state, { right: true }, 0.18); // nghiêng rõ sang Eris trước.
  state = movePlayer(state, { right: true, up: true }, 0.12); // sau đó mới đi chéo.
  const visible = getVisibleMemoryFootprints(museum, state);
  assert.ok(visible.length > 0);
  assert.ok(visible.every((step) => step.routeId === 'eris-companion'));
  assert.ok(visible.every((step) => step.renderDirection.x > 0 && step.renderDirection.y <= 0));
});

test('hệ thống giữ một ít quán tính, không đổi mục tiêu quá gắt khi chỉ lệch nhẹ', () => {
  const state = createInitialState();
  updateMemoryFootprintGuidance(museum, state, { x: 1, y: 0 });
  assert.equal(state.worlds.museum.guidance.routeId, 'eris-companion');

  // Người chơi khựng lại: vẫn giữ ý định trước đó.
  updateMemoryFootprintGuidance(museum, state, null);
  const visible = getVisibleMemoryFootprints(museum, state);
  assert.ok(visible.every((step) => step.routeId === 'eris-companion'));
});

test('quay sang phải/trái chỉ hiện dấu dẫn về đúng nơi có nội dung', () => {
  const state = createInitialState();
  updateMemoryFootprintGuidance(museum, state, { x: 1, y: 0 });
  assert.ok(getVisibleMemoryFootprints(museum, state).every((step) => step.routeId === 'eris-companion'));
  updateMemoryFootprintGuidance(museum, state, { x: -1, y: 0 });
  assert.ok(getVisibleMemoryFootprints(museum, state).every((step) => ['author-memory', 'memory-bulletin'].includes(step.routeId)));
  updateMemoryFootprintGuidance(museum, state, { x: 0, y: 1 });
  assert.ok(getVisibleMemoryFootprints(museum, state).every((step) => ['memory-archive', 'memory-bulletin'].includes(step.routeId)));
  assert.ok(getVisibleMemoryFootprints(museum, state).length > 0);
});

test('dấu chân tan dần khi Hyou bước qua và không tái sinh khi quay lại', () => {
  const before = createInitialState();
  const first = buildMemoryFootprintRoutes(museum)[0].steps[0];
  updateMemoryFootprintGuidance(museum, before, { x: 0, y: -1 });
  assert.ok(getVisibleMemoryFootprints(museum, before).some((step) => step.id === first.id));

  const after = movePlayer(before, { up: true }, 0.23);
  assert.ok(Object.hasOwn(after.worlds.museum.passedFootprints, first.id));
  assert.ok(!Object.hasOwn(before.worlds.museum.passedFootprints, first.id), 'state cũ không bị mutate');

  const fading = getVisibleMemoryFootprints(museum, after).find((step) => step.id === first.id);
  assert.ok(fading && fading.opacity > 0, 'dấu vừa bước qua vẫn còn rất mờ');

  const later = { ...after, elapsed: after.elapsed + 0.5 };
  assert.ok(!getVisibleMemoryFootprints(museum, later).some((step) => step.id === first.id));
  const turnedBack = { ...later, player: { ...later.player, facing: 'down' } };
  const returnToStart = movePlayer(turnedBack, { down: true }, 0.23);
  assert.ok(Object.hasOwn(returnToStart.worlds.museum.passedFootprints, first.id));
  const facingUpAgain = { ...returnToStart, player: { ...returnToStart.player, facing: 'up' } };
  assert.ok(!getVisibleMemoryFootprints(museum, facingUpAgain).some((step) => step.id === first.id));
});

test('dấu chân giữ trạng thái đã mất ngay cả khi đi qua Journey rồi trở về Phòng Trắng', () => {
  let state = movePlayer(createInitialState(), { up: true }, 0.23);
  const passedBefore = Object.keys(state.worlds.museum.passedFootprints);
  assert.ok(passedBefore.length > 0);

  state = {
    ...state,
    player: { x: museum.exits[0].x, y: museum.exits[0].y, facing: 'up' },
  };
  const enterJourney = applyInteraction(state).state;
  assert.equal(enterJourney.worldId, 'journey');
  assert.deepEqual(Object.keys(enterJourney.worlds.museum.passedFootprints), passedBefore);
  const returnSpot = WORLD_DEFS.journey.exits[0];
  enterJourney.player = { x: returnSpot.x, y: returnSpot.y, facing: 'down' };
  const returned = applyInteraction(enterJourney).state;
  assert.equal(returned.worldId, 'museum');
  assert.deepEqual(Object.keys(returned.worlds.museum.passedFootprints), passedBefore);
});

test('thêm một điểm nội dung mới chỉ cần data, dấu chân tự sinh theo vị trí đó', () => {
  const newWorld = {
    ...museum,
    exits: [],
    props: [{ id: 'new-memory', x: museum.spawn.x, y: museum.spawn.y - 270 }],
  };
  const routes = buildMemoryFootprintRoutes(newWorld);
  assert.equal(routes.length, 1);
  assert.equal(routes[0].id, 'new-memory');
  assert.ok(routes[0].steps.length > 0);
  const state = createInitialState();
  updateMemoryFootprintGuidance(newWorld, state, { x: 0, y: -1 });
  assert.ok(getVisibleMemoryFootprints(newWorld, state).every((step) => step.routeId === 'new-memory'));
});

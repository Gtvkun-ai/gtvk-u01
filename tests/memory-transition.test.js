import test from 'node:test';
import assert from 'node:assert/strict';
import { applyInteraction, createInitialState, WORLD_DEFS } from '../src/game-core.js';
import {
  TRANSITION_DURATION, TRANSITION_SWAP_TIME,
  advanceMemoryTransition, createMemoryTransition, memoryTransitionOpacity,
} from '../src/runtime/memory-transition.js';

test('màn trắng chỉ commit world khi đạt đỉnh fade, không nhảy cảnh quá sớm', () => {
  const state = createInitialState();
  const ashesDoor = WORLD_DEFS.museum.exits[0];
  state.player = { x: ashesDoor.x, y: ashesDoor.y, facing: 'up' };
  const result = applyInteraction(state);
  const start = createMemoryTransition(result, state);
  assert.ok(start);
  assert.equal(start.fromWorld, 'museum');
  assert.equal(start.toWorld, 'journey');
  assert.equal(memoryTransitionOpacity(start), 0);

  const before = advanceMemoryTransition(start, TRANSITION_SWAP_TIME - .01);
  assert.equal(before.commit, null);
  assert.ok(memoryTransitionOpacity(before.transition) < 1);
  const peak = advanceMemoryTransition(before.transition, .01);
  assert.equal(peak.commit?.state.worldId, 'journey');
  assert.equal(peak.commit?.events[0].type, 'world-change');
  assert.equal(memoryTransitionOpacity(peak.transition), 1);

  const next = advanceMemoryTransition(peak.transition, .2);
  assert.equal(next.commit, null, 'world-change chỉ phát ra đúng một lần');
  const finished = advanceMemoryTransition(next.transition, TRANSITION_DURATION);
  assert.equal(finished.transition, null);
  assert.equal(finished.commit, null);
});

test('chuyển ngược từ Ashes về Journey cũng dùng hiệu ứng, không mất vị trí', () => {
  const state = createInitialState('ashes');
  const exit = WORLD_DEFS.ashes.exits[0];
  state.player = { x: exit.x, y: exit.y, facing: 'down' };
  const result = applyInteraction(state);
  const transition = createMemoryTransition(result, state);
  assert.equal(transition.toWorld, 'journey');
  const changed = advanceMemoryTransition(transition, TRANSITION_SWAP_TIME);
  assert.equal(changed.commit.state.player.x, 610);
  assert.equal(changed.commit.state.player.y, 1965);
});

test('bảng tin/interaction notice không chạy chuyển cảnh', () => {
  const state = createInitialState();
  const board = WORLD_DEFS.museum.props[0];
  state.player = { x: board.x, y: board.y, facing: 'left' };
  assert.equal(createMemoryTransition(applyInteraction(state), state), null);
});

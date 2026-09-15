import test from 'node:test';
import assert from 'node:assert/strict';

import {
  applyInteraction,
  createInitialState,
  movePlayer,
  nearestInteractable,
} from '../src/game-core.js';

test('museum Ashes door switches into the Ashes mini world', () => {
  const state = createInitialState();
  state.player.x = 356;
  state.player.y = 250;

  assert.equal(nearestInteractable(state)?.id, 'ashes-door');

  const result = applyInteraction(state);

  assert.equal(result.state.worldId, 'ashes');
  assert.deepEqual(result.state.player, { x: 84, y: 330, facing: 'down' });
  assert.equal(result.events[0].type, 'world-change');
});

test('movement is clamped to the current world bounds', () => {
  const state = createInitialState();
  state.player.x = 4;
  state.player.y = 4;

  const moved = movePlayer(state, { left: true, up: true }, 1);

  assert.equal(moved.player.x, 32);
  assert.equal(moved.player.y, 32);
});

test('Ashes item pickup records inventory and removes the item', () => {
  const state = createInitialState('ashes');
  state.player.x = 210;
  state.player.y = 292;

  assert.equal(nearestInteractable(state)?.id, 'frost-shard');

  const result = applyInteraction(state);

  assert.deepEqual(result.state.inventory, ['Frost shard']);
  assert.equal(result.state.worlds.ashes.items.length, 0);
  assert.equal(result.events[0].type, 'pickup');
});

test('Eris terminal interaction keeps the user inside the Eris world', () => {
  const state = createInitialState('eris');
  state.player.x = 320;
  state.player.y = 236;

  assert.equal(nearestInteractable(state)?.id, 'eris-terminal');

  const result = applyInteraction(state);

  assert.equal(result.state.worldId, 'eris');
  assert.equal(result.events[0].type, 'eris-terminal');
  assert.match(result.events[0].message, /Eris con/i);
});

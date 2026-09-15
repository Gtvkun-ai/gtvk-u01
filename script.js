import { erisReply, nearestInteractable } from './src/game-core.js';
import { ASSET_SOURCES, loadAssets } from './src/runtime/assets.js';
import { createGameRuntime } from './src/runtime/game-runtime.js';
import { createInputController } from './src/runtime/input.js';
import { renderAshes } from './src/worlds/ashes-renderer.js';
import { renderEris } from './src/worlds/eris-renderer.js';
import { renderMuseum } from './src/worlds/museum-renderer.js';

const canvas = document.querySelector('#gameCanvas');
const worldName = document.querySelector('#worldName');
const worldHint = document.querySelector('#worldHint');
const promptText = document.querySelector('#promptText');
const inventoryText = document.querySelector('#inventoryText');
const messageText = document.querySelector('#messageText');
const terminal = document.querySelector('#erisTerminal');
const terminalLog = document.querySelector('#terminalLog');
const terminalInput = document.querySelector('#terminalInput');
const closeTerminal = document.querySelector('#closeTerminal');
const mobileInteract = document.querySelector('#mobileInteract');

const assets = await loadAssets(ASSET_SOURCES);
const requestedWorld = new URLSearchParams(window.location.search).get('world');
const initialWorld = requestedWorld === 'ashes' ? 'ashes' : undefined;

let runtime;
const input = createInputController({
  moveButtons: document.querySelectorAll('[data-move]'),
  interactButton: mobileInteract,
  onInteract: () => runtime?.interact(),
  canInteract: () => terminal.hidden,
  onEscape: () => {
    if (!terminal.hidden) terminal.hidden = true;
  },
});

runtime = createGameRuntime({
  canvas,
  assets,
  initialWorld,
  renderers: {
    museum: renderMuseum,
    ashes: renderAshes,
    eris: renderEris,
  },
  getInputState: () => input.getState(),
  isPaused: () => !terminal.hidden,
  onHudUpdate: updateHud,
  onInteractionEvent: handleInteractionEvent,
});

terminal.addEventListener('submit', (event) => {
  event.preventDefault();
  const value = terminalInput.value.trim();
  if (!value) return;
  terminalSay('You', value);
  terminalSay('Eris con', erisReply(value));
  terminalInput.value = '';
});

closeTerminal.addEventListener('click', () => {
  terminal.hidden = true;
});

document.body.classList.add('game-ready');
runtime.start();

function updateHud(state, world) {
  const near = nearestInteractable(state);
  worldName.textContent = world.label;
  worldHint.textContent =
    world.id === 'museum'
      ? 'A quiet room. Doors are the thumbnails.'
      : world.id === 'ashes'
        ? 'Field 01 at game scale. Shader pass, trees, grass, no combat.'
        : 'This world owns its own rules.';
  promptText.textContent = near ? `${near.label} - press E` : 'Move near something.';
  inventoryText.textContent = state.inventory.length ? state.inventory.join(', ') : 'Empty';
  messageText.textContent = state.message || 'WASD / Arrow keys to move. E / Enter to interact.';
}

function handleInteractionEvent(event) {
  if (event.type === 'eris-terminal') {
    terminal.hidden = false;
    terminalInput.focus();
  }
}

function terminalSay(speaker, text) {
  const p = document.createElement('p');
  const strong = document.createElement('strong');
  strong.textContent = `${speaker}: `;
  p.append(strong, document.createTextNode(text));
  terminalLog.append(p);
  terminalLog.scrollTop = terminalLog.scrollHeight;
}

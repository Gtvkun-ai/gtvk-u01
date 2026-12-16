import { getContentForTarget } from './src/content/catalog.js';
import { createMemoryPanel } from './src/runtime/memory-panel.js';
import { startAutoUpdateWatcher } from './src/runtime/auto-update.js';
import { createErisLiveTerminal } from './src/runtime/eris-live2d-terminal.js';
import { erisReply, nearestInteractable } from './src/game-core.js';
import { ASSET_SOURCES, loadAssets } from './src/runtime/assets.js';
import { createGameRuntime } from './src/runtime/game-runtime.js';
import { createInputController } from './src/runtime/input.js';
import { renderAshes } from './src/worlds/ashes-renderer.js';
import { renderEris } from './src/worlds/eris-renderer.js';
import { renderMuseum } from './src/worlds/museum-renderer.js';

const canvas = document.querySelector('#gameCanvas');
const worldReadout = document.querySelector('#worldReadout');
const worldName = document.querySelector('#worldName');
const worldHint = document.querySelector('#worldHint');
const interactionPrompt = document.querySelector('#interactionPrompt');
const interactionName = document.querySelector('#interactionName');
const discoveryHint = document.querySelector('#discoveryHint');
const inventoryPeek = document.querySelector('#inventoryPeek');
const inventoryText = document.querySelector('#inventoryText');
const messagePlaque = document.querySelector('#messagePlaque');
const messageText = document.querySelector('#messageText');
const terminal = document.querySelector('#erisTerminal');
const terminalLog = document.querySelector('#terminalLog');
const terminalInput = document.querySelector('#terminalInput');
const closeTerminal = document.querySelector('#closeTerminal');
const toggleVoice = document.querySelector('#toggleVoice');
const live2dCanvas = document.querySelector('#erisLive2dCanvas');
const live2dStatus = document.querySelector('#erisLive2dStatus');
const emotionBadge = document.querySelector('#erisEmotionBadge');
const mobileInteract = document.querySelector('#mobileInteract');
const memoryOverlay = document.querySelector('#memoryOverlay');

const assets = await loadAssets(ASSET_SOURCES);
const requestedWorld = new URLSearchParams(window.location.search).get('world');
const initialWorld = requestedWorld === 'ashes' || requestedWorld === 'eris' ? requestedWorld : undefined;

let runtime;
let lastMessage = '';
let messageVisibleUntil = 0;
// Khi đang mở trang ký ức, game tạm dừng. Không chuyển world khi người chơi chỉ đang đọc.
const memoryPanel = createMemoryPanel({
  root: memoryOverlay,
  onEnter: (target) => {
    input.clear();
    // Click CTA chỉ hợp lệ nếu Hyou vẫn đang ở vùng tương tác của đúng cánh cửa.
    if (nearestInteractable(runtime.getState())?.id === target?.id) {
      runtime.interact({ bypassPreview: true });
    }
  },
  onClose: () => input.clear(),
});

const input = createInputController({
  moveButtons: document.querySelectorAll('[data-move]'),
  interactButton: mobileInteract,
  onInteract: () => runtime?.interact(),
  canInteract: () => terminal.hidden && !memoryPanel.isOpen,
  isBlocked: () => !terminal.hidden || memoryPanel.isOpen,
  onEscape: () => {
    if (memoryPanel.isOpen) memoryPanel.close();
    else if (!terminal.hidden) terminal.hidden = true;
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
  isPaused: () => !terminal.hidden || memoryPanel.isOpen,
  onHudUpdate: updatePresentation,
  onInteractionEvent: handleInteractionEvent,
  onMemoryInspect: (target) => {
    const item = getContentForTarget(target);
    if (!item) return false;
    input.clear();
    return memoryPanel.open(item, target);
  },
});

const erisTerminal = createErisLiveTerminal({
  terminal,
  terminalLog,
  terminalInput,
  toggleVoice,
  live2dCanvas,
  live2dStatus,
  emotionBadge,
  fallbackReply: erisReply,
});

closeTerminal.addEventListener('click', () => {
  erisTerminal.close();
});

document.querySelectorAll('[data-quick]').forEach((btn) => {
  btn.addEventListener('click', (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    const mode = btn.getAttribute('data-quick');
    input.clear();
    if (mode === 'eris') {
      if (memoryPanel.isOpen) memoryPanel.close();
      erisTerminal.open();
      return;
    }
    if (!terminal.hidden) erisTerminal.close();
    const item = getContentForTarget({ memoryId: mode });
    if (item) memoryPanel.open(item, { memoryId: mode });
  });
});

document.body.classList.add('game-ready');
runtime.start();
startAutoUpdateWatcher({ isBusy: () => !terminal.hidden });

function updatePresentation(state, world, transitioning = false) {
  const near = nearestInteractable(state);
  const inMuseum = world.id === 'museum';

  document.body.dataset.world = world.id;
  document.body.dataset.transitioning = transitioning ? 'true' : 'false';

  worldReadout.hidden = inMuseum || transitioning;
  if (!inMuseum) {
    worldName.textContent = world.label;
    worldHint.textContent = world.id === 'ashes'
      ? 'Field 01 / playable exhibit'
      : 'Living archive / prototype chamber';
  }

  interactionPrompt.hidden = !near || transitioning || memoryPanel.isOpen || !terminal.hidden;
  if (near) interactionName.textContent = formatInteractionLabel(near);

  discoveryHint.hidden = transitioning || memoryPanel.isOpen || !(inMuseum && state.elapsed < 7 && !near);

  inventoryPeek.hidden = transitioning || state.inventory.length === 0;
  inventoryText.textContent = state.inventory.join(' · ');

  if (state.message && state.message !== lastMessage) {
    lastMessage = state.message;
    messageVisibleUntil = performance.now() + 4200;
  }

  const showMessage = Boolean(state.message) && performance.now() < messageVisibleUntil;
  messagePlaque.hidden = transitioning || memoryPanel.isOpen || !showMessage;
  if (showMessage) messageText.textContent = state.message;
}

function formatInteractionLabel(target) {
  if (target.action?.type === 'enter-world') return target.label;
  if (target.action?.type === 'pickup') return `TAKE / ${target.label}`;
  return target.label;
}

function handleInteractionEvent(event) {
  if (event.type === 'eris-terminal') {
    erisTerminal.open();
  }
}

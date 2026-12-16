import { getContentForTarget } from './src/content/catalog.js';
import { createMemoryPanel } from './src/runtime/memory-panel.js';
import { startAutoUpdateWatcher } from './src/runtime/auto-update.js';
import { createErisLiveTerminal } from './src/runtime/eris-live2d-terminal.js';
import { createPortfolioShell } from './src/runtime/portfolio-shell.js';
import { erisReply, nearestInteractable } from './src/game-core.js';
import { ASSET_SOURCES, loadAssets } from './src/runtime/assets.js';
import { createGameRuntime } from './src/runtime/game-runtime.js';
import { createInputController } from './src/runtime/input.js';
import { renderAshes } from './src/worlds/ashes-renderer.js';
import { renderEris } from './src/worlds/eris-renderer.js';
import { getJourneyChapterName, renderJourney } from './src/worlds/journey-renderer.js';
import { renderMuseum } from './src/worlds/museum-renderer.js';

const $ = (sel) => document.querySelector(sel);
const canvas = $('#gameCanvas');
const worldReadout = $('#worldReadout');
const worldName = $('#worldName');
const worldHint = $('#worldHint');
const interactionPrompt = $('#interactionPrompt');
const interactionName = $('#interactionName');
const discoveryHint = $('#discoveryHint');
const inventoryPeek = $('#inventoryPeek');
const inventoryText = $('#inventoryText');
const messagePlaque = $('#messagePlaque');
const messageText = $('#messageText');
const terminal = $('#erisTerminal');
const memoryOverlay = $('#memoryOverlay');

const params = new URLSearchParams(window.location.search);
const requestedWorld = params.get('world');
const initialWorld = ['journey', 'ashes', 'eris'].includes(requestedWorld) ? requestedWorld : undefined;
const initialMode = params.get('mode') === 'memory' || Boolean(initialWorld) ? 'memory' : 'editorial';

const assets = await loadAssets(ASSET_SOURCES);

let runtime;
let erisTerminal;
let shell;
let lastMessage = '';
let messageVisibleUntil = 0;

const memoryPanel = createMemoryPanel({
  root: memoryOverlay,
  onEnter: (target) => {
    input.clear();
    if (shell?.mode === 'memory' && nearestInteractable(runtime.getState())?.id === target?.id) {
      runtime.interact({ bypassPreview: true });
    }
  },
  onOpenEris: () => erisTerminal?.open(),
  onClose: () => input.clear(),
});

const input = createInputController({
  moveButtons: document.querySelectorAll('[data-move]'),
  interactButton: $('#mobileInteract'),
  onInteract: () => runtime?.interact(),
  canInteract: () => shell?.mode === 'memory' && terminal.hidden && !memoryPanel.isOpen,
  isBlocked: () => shell?.mode !== 'memory' || !terminal.hidden || memoryPanel.isOpen,
  onEscape: () => {
    if (memoryPanel.isOpen) memoryPanel.close();
    else if (!terminal.hidden) erisTerminal.close();
  },
});

runtime = createGameRuntime({
  canvas,
  assets,
  initialWorld,
  renderers: { museum: renderMuseum, journey: renderJourney, ashes: renderAshes, eris: renderEris },
  getInputState: () => input.getState(),
  isPaused: () => shell?.mode !== 'memory' || !terminal.hidden || memoryPanel.isOpen,
  onHudUpdate: updatePresentation,
  onInteractionEvent: (event) => { if (event.type === 'eris-terminal') erisTerminal.open(); },
  onMemoryInspect: (target) => {
    const item = getContentForTarget(target);
    if (!item) return false;
    input.clear();
    return memoryPanel.open(item, target);
  },
});

erisTerminal = createErisLiveTerminal({
  backdrop: $('#erisBackdrop'),
  terminal,
  terminalLog: $('#terminalLog'),
  terminalInput: $('#terminalInput'),
  toggleVoice: $('#toggleVoice'),
  live2dCanvas: $('#erisLive2dCanvas'),
  live2dStatus: $('#erisLive2dStatus'),
  emotionBadge: $('#erisEmotionBadge'),
  fallbackReply: erisReply,
});

$('#closeTerminal').addEventListener('click', () => erisTerminal.close());

document.body.classList.add('game-ready');
shell = createPortfolioShell({
  editorialShell: $('#editorialShell'),
  gameShell: $('#gameShell'),
  runtime,
  input,
  memoryPanel,
  erisTerminal,
  terminal,
  getContentForTarget,
  initialMode,
  initialWorld,
});
startAutoUpdateWatcher({ isBusy: () => !terminal.hidden });

function updatePresentation(state, world, transitioning = false) {
  const near = nearestInteractable(state);
  const inMuseum = world.id === 'museum';

  document.body.dataset.world = world.id;
  document.body.dataset.transitioning = transitioning ? 'true' : 'false';

  worldReadout.hidden = inMuseum || transitioning;
  if (!inMuseum) {
    worldName.textContent = world.id === 'journey' ? 'Hành Trình Bậc Thang' : world.label;
    worldHint.textContent = world.id === 'journey'
      ? getJourneyChapterName(state.player.y)
      : world.id === 'ashes'
        ? 'Field 01 / playable exhibit'
        : 'Living archive / prototype chamber';
  }

  interactionPrompt.hidden = !near || transitioning || memoryPanel.isOpen || !terminal.hidden;
  if (near) {
    interactionName.textContent = near.action?.type === 'pickup' ? `TAKE / ${near.label}` : near.label;
  }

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

import {
  applyInteraction,
  createInitialState,
  currentWorld,
  erisReply,
  movePlayer,
  nearestInteractable,
  WORLD_DEFS,
} from './src/game-core.js';

const canvas = document.querySelector('#gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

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

const assets = await loadAssets({
  hyou: 'assets/ashes/hyou-walk.png',
  hyouDiag: 'assets/ashes/hyou-walk-diagonal.png',
  field: 'assets/ashes/field-01.png',
});

document.body.classList.add('game-ready');

let state = createInitialState();
let lastTime = performance.now();
let frameTimer = 0;
let animationFrame = 0;
const keys = new Set();

function loadAssets(sources) {
  const entries = Object.entries(sources);
  return Promise.all(
    entries.map(([key, src]) =>
      new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve([key, image]);
        image.onerror = () => reject(new Error(`Failed to load ${src}`));
        image.src = src;
      }),
    ),
  ).then((loaded) => Object.fromEntries(loaded));
}

function inputState() {
  return {
    left: keys.has('ArrowLeft') || keys.has('a'),
    right: keys.has('ArrowRight') || keys.has('d'),
    up: keys.has('ArrowUp') || keys.has('w'),
    down: keys.has('ArrowDown') || keys.has('s'),
    upLeft: (keys.has('ArrowUp') || keys.has('w')) && (keys.has('ArrowLeft') || keys.has('a')),
    upRight: (keys.has('ArrowUp') || keys.has('w')) && (keys.has('ArrowRight') || keys.has('d')),
    downLeft: (keys.has('ArrowDown') || keys.has('s')) && (keys.has('ArrowLeft') || keys.has('a')),
    downRight: (keys.has('ArrowDown') || keys.has('s')) && (keys.has('ArrowRight') || keys.has('d')),
  };
}

function tick(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  const moving = Object.values(inputState()).some(Boolean);
  if (!terminal.hidden) {
    draw(moving);
    requestAnimationFrame(tick);
    return;
  }

  if (moving) {
    state = movePlayer(state, inputState(), dt);
    frameTimer += dt;
    if (frameTimer > 0.22) {
      frameTimer = 0;
      animationFrame = (animationFrame + 1) % 6;
    }
  } else {
    animationFrame = 0;
  }

  draw(moving);
  requestAnimationFrame(tick);
}

function draw(moving) {
  const world = currentWorld(state);
  const view = viewport(world);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(view.x, view.y);
  ctx.scale(view.scale, view.scale);

  if (world.id === 'museum') drawMuseum(world);
  if (world.id === 'ashes') drawAshes(world);
  if (world.id === 'eris') drawEris(world);

  drawInteractables(world);
  drawPlayer(moving);
  ctx.restore();
  drawLetterbox(view);
  updateHud();
}

function viewport(world) {
  const scale = Math.min(canvas.width / world.width, canvas.height / world.height);
  return {
    scale,
    x: (canvas.width - world.width * scale) / 2,
    y: (canvas.height - world.height * scale) / 2,
  };
}

function drawLetterbox(view) {
  ctx.save();
  ctx.fillStyle = '#f3f1ec';
  if (view.x > 0) {
    ctx.fillRect(0, 0, view.x, canvas.height);
    ctx.fillRect(canvas.width - view.x, 0, view.x, canvas.height);
  }
  if (view.y > 0) {
    ctx.fillRect(0, 0, canvas.width, view.y);
    ctx.fillRect(0, canvas.height - view.y, canvas.width, view.y);
  }
  ctx.restore();
}

function drawMuseum(world) {
  ctx.fillStyle = '#f8f7f3';
  ctx.fillRect(0, 0, world.width, world.height);

  ctx.fillStyle = '#ebe7dd';
  ctx.fillRect(34, 42, world.width - 68, world.height - 84);
  ctx.strokeStyle = '#d3cec2';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 42, world.width - 68, world.height - 84);

  ctx.fillStyle = 'rgba(30, 28, 24, 0.055)';
  for (let y = 276; y < world.height - 40; y += 14) {
    ctx.fillRect(42, y, world.width - 84, 1);
  }

  ctx.fillStyle = '#e1ddd2';
  ctx.fillRect(128, 207, 102, 14);
  ctx.fillRect(154, 182, 50, 25);
  drawLabel('UPDATE', 179, 174, '#44433e');
}

function drawAshes(world) {
  ctx.fillStyle = '#4f8b35';
  ctx.fillRect(0, 0, world.width, world.height);
  ctx.drawImage(assets.field, 0, 0, world.width, world.height);

  const t = state.elapsed;
  for (const slime of world.slimes ?? []) {
    const x = slime.x + Math.sin(t * 1.8 + slime.phase) * slime.patrolRadius;
    const y = slime.y + Math.cos(t * 1.5 + slime.phase) * 4;
    drawSlime(x, y);
  }

  for (const item of state.worlds.ashes.items) {
    drawDiamond(item.x, item.y - 10, 7, '#bfeaff', '#436c8c');
  }

  ctx.fillStyle = '#6c4a2f';
  ctx.fillRect(306, 202, 54, 32);
  ctx.fillStyle = '#d8c69f';
  ctx.fillRect(311, 207, 44, 20);
  drawLabel('UPDATE', 333, 197, '#f8f2dc');
}

function drawEris(world) {
  ctx.fillStyle = '#101716';
  ctx.fillRect(0, 0, world.width, world.height);

  ctx.strokeStyle = 'rgba(82, 215, 208, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 0; x < world.width; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, world.height);
    ctx.stroke();
  }
  for (let y = 0; y < world.height; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(world.width, y);
    ctx.stroke();
  }

  const nodes = WORLD_DEFS.eris.props.filter((prop) => prop.id !== 'eris-terminal');
  ctx.strokeStyle = 'rgba(82, 215, 208, 0.45)';
  ctx.lineWidth = 2;
  for (const node of nodes) {
    ctx.beginPath();
    ctx.moveTo(320, 236);
    ctx.lineTo(node.x, node.y);
    ctx.stroke();
  }

  ctx.fillStyle = '#0b1110';
  ctx.strokeStyle = '#52d7d0';
  ctx.lineWidth = 2;
  ctx.strokeRect(266, 216, 108, 42);
  ctx.fillText('>_', 306, 242);
}

function drawInteractables(world) {
  const near = nearestInteractable(state);
  for (const exit of world.exits ?? []) {
    const active = near?.id === exit.id;
    ctx.fillStyle = world.id === 'museum' ? '#fefefe' : 'rgba(255,255,255,0.9)';
    ctx.strokeStyle = active ? '#111412' : '#bdb7aa';
    ctx.lineWidth = active ? 3 : 2;
    ctx.fillRect(exit.x - 21, exit.y - 40, 42, 54);
    ctx.strokeRect(exit.x - 21, exit.y - 40, 42, 54);
    drawLabel(exit.label, exit.x, exit.y - 52, active ? '#111412' : '#79746a');
  }

  for (const prop of world.props ?? []) {
    const active = near?.id === prop.id;
    if (world.id === 'eris') {
      drawNode(prop.x, prop.y, prop.label, active);
    } else if (!prop.id.includes('table')) {
      drawLabel(prop.label, prop.x, prop.y - 28, active ? '#111412' : '#79746a');
    }
  }
}

function drawPlayer(moving) {
  const { sheet, row, flipX } = resolveDirectionSprite(state.player.facing);
  const height = state.worldId === 'ashes' ? 38 : 42;
  const width = height * 0.55;
  const destY = state.player.y - height + 8 + (moving ? Math.sin(state.elapsed * 22) * 1 : 0);

  // Diagonal animations are stored reversed in the sprite sheet
  const isDiag = state.player.facing.includes('_');
  const frameOrder = isDiag && !flipX ? [3, 2, 1, 0] : [0, 1, 2, 3];
  const srcFrame = frameOrder[animationFrame % 4];
  const sourceX = srcFrame * 16;
  const sourceY = row * 32;

  ctx.save();
  if (state.worldId === 'museum') {
    ctx.filter = 'grayscale(1) brightness(1.55) contrast(0.84)';
    ctx.globalAlpha = 0.86;
  }

  if (flipX) {
    ctx.translate(state.player.x, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(sheet, sourceX, sourceY, 16, 32, -width / 2, destY, width, height);
  } else {
    ctx.drawImage(sheet, sourceX, sourceY, 16, 32, state.player.x - width / 2, destY, width, height);
  }
  ctx.restore();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.beginPath();
  ctx.ellipse(state.player.x, state.player.y + 5, height * 0.22, height * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Trả về { sheet, row, flipX } theo đúng sprite layout từ Ashes:
// walk.png:          row0=down, row1=left, row2=right(reversed), row3=up
// walk-diagonal.png: row0=down_left, row1=up_left, row2=up_right(reversed), row3=down_right(reversed)
// Các hướng *right dùng row *left với flipX=true để tiết kiệm sprite
function resolveDirectionSprite(facing) {
  switch (facing) {
    case 'down':       return { sheet: assets.hyou,     row: 0, flipX: false };
    case 'left':       return { sheet: assets.hyou,     row: 1, flipX: false };
    case 'right':      return { sheet: assets.hyou,     row: 1, flipX: true  };
    case 'up':         return { sheet: assets.hyou,     row: 3, flipX: false };
    case 'down_left':  return { sheet: assets.hyouDiag, row: 0, flipX: false };
    case 'up_left':    return { sheet: assets.hyouDiag, row: 1, flipX: false };
    case 'up_right':   return { sheet: assets.hyouDiag, row: 1, flipX: true  };
    case 'down_right': return { sheet: assets.hyouDiag, row: 0, flipX: true  };
    default:           return { sheet: assets.hyou,     row: 0, flipX: false };
  }
}

function drawSlime(x, y) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + 10, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5bdd58';
  ctx.strokeStyle = '#24752d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, 17, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#eaffdf';
  ctx.beginPath();
  ctx.arc(x + 4, y - 5, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawNode(x, y, label, active) {
  ctx.fillStyle = active ? 'rgba(82, 215, 208, 0.2)' : 'rgba(82, 215, 208, 0.08)';
  ctx.strokeStyle = active ? '#e9fffc' : '#52d7d0';
  ctx.lineWidth = active ? 3 : 2;
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawLabel(label, x, y - 32, active ? '#e9fffc' : '#8de7e2');
}

function drawDiamond(x, y, radius, fill, stroke) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - radius);
  ctx.lineTo(x + radius, y);
  ctx.lineTo(x, y + radius);
  ctx.lineTo(x - radius, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawLabel(text, x, y, color) {
  ctx.save();
  ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function updateHud() {
  const world = currentWorld(state);
  const near = nearestInteractable(state);
  worldName.textContent = world.label;
  worldHint.textContent =
    world.id === 'museum' ? 'A quiet room. Doors are the thumbnails.' : 'This world owns its own rules.';
  promptText.textContent = near ? `${near.label} - press E` : 'Move near something.';
  inventoryText.textContent = state.inventory.length ? state.inventory.join(', ') : 'Empty';
  messageText.textContent = state.message || 'WASD / Arrow keys to move. E / Enter to interact.';
}

function interact() {
  const result = applyInteraction(state);
  state = result.state;
  const event = result.events[0];
  if (event.type === 'eris-terminal') {
    terminal.hidden = false;
    terminalInput.focus();
  }
  updateHud();
}

function terminalSay(speaker, text) {
  const p = document.createElement('p');
  const strong = document.createElement('strong');
  strong.textContent = `${speaker}: `;
  p.append(strong, document.createTextNode(text));
  terminalLog.append(p);
  terminalLog.scrollTop = terminalLog.scrollHeight;
}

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

window.addEventListener('keydown', (event) => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  const movingKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd'];
  if (movingKeys.includes(key)) {
    event.preventDefault();
    keys.add(key);
  }
  if ((key === 'e' || key === 'Enter') && !event.repeat && terminal.hidden) {
    event.preventDefault();
    interact();
  }
  if (key === 'Escape' && !terminal.hidden) {
    terminal.hidden = true;
  }
});

window.addEventListener('keyup', (event) => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  keys.delete(key);
});

window.addEventListener('blur', () => keys.clear());
mobileInteract.addEventListener('click', interact);

document.querySelectorAll('[data-move]').forEach((button) => {
  const moveKey = {
    up: 'ArrowUp',
    down: 'ArrowDown',
    left: 'ArrowLeft',
    right: 'ArrowRight',
  }[button.dataset.move];

  const start = (event) => {
    event.preventDefault();
    keys.add(moveKey);
    button.setPointerCapture?.(event.pointerId);
  };
  const stop = (event) => {
    keys.delete(moveKey);
    if (button.hasPointerCapture?.(event.pointerId)) {
      button.releasePointerCapture(event.pointerId);
    }
  };

  button.addEventListener('pointerdown', start);
  button.addEventListener('pointerup', stop);
  button.addEventListener('pointercancel', stop);
  button.addEventListener('pointerleave', stop);
});

requestAnimationFrame(tick);

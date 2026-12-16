import { drawMemoryArt, MEMORY_ART } from '../runtime/memory-art.js';
import { getVisibleMemoryFootprints } from './memory-footprints.js';
import { nearestInteractable } from '../game-core.js';
import { drawLabel, drawPlayer } from '../runtime/shared-render.js';

// WHITE SPACE v0.7 — "trống là nền, ký ức là điểm màu".
// Vật thể dùng pixel sprite thật. Không tilemap/tường: mọi khoảng trắng được giữ nguyên.
// Nếu sprite chưa tải, fallback Canvas vẫn giữ được tương tác thay vì làm game trắng trơn.
const REVEAL_NEAR = 130;
const REVEAL_FAR = 420;
const RIPPLES_LAST = 1.25;

function clamp01(value) { return Math.max(0, Math.min(1, value)); }
function smoothstep(value) { const t = clamp01(value); return t * t * (3 - 2 * t); }

export function memoryVisibility(distance) {
  if (distance >= REVEAL_FAR) return 0;
  if (distance <= REVEAL_NEAR) return 1;
  return smoothstep((REVEAL_FAR - distance) / (REVEAL_FAR - REVEAL_NEAR));
}

export function getMuseumExhibitPresentation(world, state) {
  const near = nearestInteractable(state);
  const awakened = state.worlds?.[world.id]?.awakened ?? {};
  return [...(world.exits ?? []), ...(world.props ?? [])].map((item) => {
    const distance = Math.hypot(state.player.x - item.x, state.player.y - item.y);
    const awakenedAt = awakened[item.id];
    return {
      ...item,
      distance,
      opacity: memoryVisibility(distance),
      awakenedAt,
      active: near?.id === item.id,
      showLabel: near?.id === item.id,
    };
  });
}

export function renderMuseum({ ctx, world, state, assets, moving, animationFrame }) {
  const exhibits = getMuseumExhibitPresentation(world, state);
  ctx.fillStyle = '#f8f7f3';
  ctx.fillRect(0, 0, world.width, world.height);

  drawPaperFloor(ctx, state);
  drawQuietAtmosphere(ctx, state);
  // Dấu chân ở dưới nhân vật, thưa và có nhịp lệch tự nhiên.
  for (const step of getVisibleMemoryFootprints(world, state)) drawMemoryFootprint(ctx, step, state.elapsed, assets);
  // "Khung hồi ức khuyết": motif riêng cho world, không phải bóng đèn của OMORI.
  // Motif khung ký ức giờ thuộc một object giới thiệu tác giả, không còn đè lên Hyou.

  for (const item of exhibits) {
    if (item.opacity <= 0) continue;
    ctx.save();
    ctx.globalAlpha = item.opacity;
    drawExhibitShadow(ctx, item);
    // Với cửa, vầng sáng nhẹ nằm bên dưới sprite, không làm nhòe pixel của nó.
    if (item.kind === 'memory-door' && assets?.[item.memoryPreview === 'field' ? 'doorField' : item.memoryPreview === 'constellation' ? 'doorConstellation' : 'doorPlain']) drawDoorHalo(ctx, item, state.elapsed);
    const hasArt = drawMemoryArt(ctx, item, assets, state.elapsed);
    if (!hasArt) {
      // Fallback cho lúc asset chưa tải hoặc một test cung cấp canvas mock.
      if (item.kind === 'memory-door') drawMemoryDoor(ctx, item, state.elapsed);
      else if (item.kind === 'bulletin') drawBulletin(ctx, item, state.elapsed);
      else if (item.kind === 'archive') drawMemoryArchive(ctx, item, state.elapsed);
      else if (item.kind === 'profile') drawMemoryRelic(ctx, item.x, item.y - 12, state.elapsed, state.player);
    }
    if (hasArt && item.showLabel) {
      const key = item.kind === 'memory-door' ? 'doorPlain' : item.kind;
      const height = MEMORY_ART[key]?.height ?? 64;
      drawLabel(ctx, item.label, item.x, item.y - height - 15, '#3b3d48');
    } else if (!hasArt && item.kind === 'profile' && item.showLabel) {
      drawLabel(ctx, item.label, item.x, item.y - 55, '#3b3d48');
    }
    ctx.restore();
    drawMemoryAwakening(ctx, item, state.elapsed);
  }

  drawDistanceMist(ctx, state.player.x, state.player.y);
  drawPlayer(ctx, state, assets, moving, animationFrame);
  drawOpeningWhisper(ctx, world, state);
  // Lần đầu mở website: khoảng trắng từ từ nhường chỗ cho Hyou, không spawn đột ngột.
  if (state.elapsed < 1.1) {
    ctx.fillStyle = `rgba(248,247,243,${1 - smoothstep(state.elapsed / 1.1)})`;
    ctx.fillRect(0, 0, world.width, world.height);
  }
}

function drawPaperFloor(ctx, state) {
  const { x, y } = state.player;
  // Quầng sáng giấy ấm dịu quanh vị trí Hyou.
  const light = ctx.createRadialGradient(x, y - 16, 18, x, y, 420);
  light.addColorStop(0, 'rgba(255,255,253,0.9)');
  light.addColorStop(0.55, 'rgba(247,245,239,0.22)');
  light.addColorStop(1, 'rgba(235,231,222,0.28)');
  ctx.fillStyle = light;
  ctx.fillRect(x - 520, y - 340, 1040, 680);

  // Dấu định vị kiến trúc (+) rất mảnh trên sàn giấy: tạo cảm giác chiều sâu và chuyển động.
  const step = 160;
  const startX = Math.floor((x - 520) / step) * step;
  const startY = Math.floor((y - 340) / step) * step;
  ctx.save();
  ctx.strokeStyle = 'rgba(116,112,102,0.14)';
  ctx.lineWidth = 1;
  for (let gx = startX; gx <= x + 520; gx += step) {
    for (let gy = startY; gy <= y + 340; gy += step) {
      const dist = Math.hypot(gx - x, gy - y);
      if (dist > 440) continue;
      ctx.globalAlpha = (1 - dist / 440) * 0.55;
      ctx.beginPath();
      ctx.moveTo(gx - 4, gy);
      ctx.lineTo(gx + 4, gy);
      ctx.moveTo(gx, gy - 4);
      ctx.lineTo(gx, gy + 4);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Hạt giấy mỹ thuật cố định theo tọa độ thế giới (không nháy giữa các frame).
  const grainCell = 96;
  const gStartX = Math.floor((x - 480) / grainCell) * grainCell;
  const gStartY = Math.floor((y - 300) / grainCell) * grainCell;
  ctx.save();
  for (let gx = gStartX; gx <= x + 480; gx += grainCell) {
    for (let gy = gStartY; gy <= y + 300; gy += grainCell) {
      const hash = Math.abs(Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453) % 1;
      const px = gx + Math.floor(hash * 72);
      const py = gy + Math.floor(((hash * 17) % 1) * 72);
      ctx.fillStyle = hash > 0.5 ? 'rgba(128,123,112,0.065)' : 'rgba(255,255,255,0.22)';
      ctx.fillRect(px, py, 2, 1);
    }
  }
  ctx.restore();
}

function drawExhibitShadow(ctx, item) {
  const rx = item.kind === 'memory-door' ? 28 : item.kind === 'bulletin' ? 26 : 20;
  const ry = item.kind === 'memory-door' ? 8 : 7;
  const sy = item.kind === 'memory-door' ? item.y + 5 : item.y + 6;
  ctx.save();
  ctx.globalAlpha *= 0.14;
  ctx.fillStyle = '#3c3932';
  ctx.beginPath();
  ctx.ellipse(item.x, sy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}


function drawDoorHalo(ctx, item, elapsed) {
  const { x, y, accent = '#aeb9c7' } = item;
  const breath = .75 + .25 * Math.sin(elapsed * 1.2);
  const halo = ctx.createRadialGradient(x, y - 32, 9, x, y - 32, 100);
  halo.addColorStop(0, `${accent}36`);
  halo.addColorStop(1, `${accent}00`);
  ctx.save();
  ctx.globalAlpha *= .65 * breath;
  ctx.fillStyle = halo;
  ctx.fillRect(x - 100, y - 132, 200, 200);
  ctx.restore();
}

function drawMemoryArchive(ctx, item, elapsed) {
  // Một xấp hồ sơ nhỏ, không biến mỗi repo thành một cánh cửa trên map.
  const { x, y } = item;
  const lift = Math.round(Math.sin(elapsed * .95) * 1.5);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + lift));
  ctx.fillStyle = '#e7e8eb'; ctx.fillRect(-21, -20, 42, 29);
  ctx.strokeStyle = item.active ? '#303440' : '#868994';
  ctx.lineWidth = 2; ctx.strokeRect(-21, -20, 42, 29);
  ctx.fillStyle = '#fafafa'; ctx.fillRect(-14, -29, 26, 24);
  ctx.strokeRect(-14, -29, 26, 24);
  ctx.fillStyle = '#b8bdca';
  ctx.fillRect(-8, -21, 14, 2); ctx.fillRect(-8, -15, 16, 2); ctx.fillRect(-8, -9, 10, 2);
  ctx.fillStyle = '#a2a9bc'; ctx.fillRect(13, -13, 3, 4);
  ctx.restore();
  if (item.showLabel) drawLabel(ctx, item.label, x, y - 53, '#494c5b');
}

function drawMemoryRelic(ctx, x, y, elapsed, player) {
  const levitate = Math.round(Math.sin(elapsed * 1.2) * 2);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + levitate));

  // Một bức ảnh chưa hoàn chỉnh, mép bị đứt: đủ khác biệt và dễ vẽ lại bằng tay.
  const near = clamp01((190 - Math.hypot(player.x - x, player.y - y)) / 125);
  const breathe = .62 + Math.sin(elapsed * 1.7) * .14 + near * .25;
  const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 77);
  halo.addColorStop(0, `rgba(171,181,206,${.10 * breathe})`);
  halo.addColorStop(1, 'rgba(171,181,206,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(-77, -77, 154, 154);

  ctx.strokeStyle = '#888eaa';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-17, -18); ctx.lineTo(16, -18); ctx.lineTo(16, -4);
  ctx.moveTo(16, 5); ctx.lineTo(16, 16); ctx.lineTo(-15, 16);
  ctx.moveTo(-17, 16); ctx.lineTo(-17, -5);
  ctx.stroke();
  ctx.fillStyle = '#c5cddd';
  ctx.fillRect(-7, -7, 14, 11);
  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(-4, -6, 8, 7);
  ctx.fillStyle = '#7d87b0';
  ctx.fillRect(10, -8, 3, 3);
  ctx.fillRect(-20, 1, 3, 3);
  ctx.fillRect(17, -22, 2, 2);
  ctx.restore();
}

function drawQuietAtmosphere(ctx, state) {
  const { x, y } = state.player;
  const t = state.elapsed;
  // Chỉ một vài mảng sương cực nhạt trôi rất chậm quanh người chơi.
  for (let i = 0; i < 3; i += 1) {
    const fx = x + Math.sin(t * .12 + i * 2.9) * 145 + (i - 1) * 150;
    const fy = y + Math.cos(t * .09 + i * 2.4) * 96 + (i - 1) * 80;
    const fog = ctx.createRadialGradient(fx, fy, 8, fx, fy, 145);
    fog.addColorStop(0, 'rgba(186,195,222,0.041)');
    fog.addColorStop(1, 'rgba(186,195,222,0)');
    ctx.fillStyle = fog;
    ctx.fillRect(fx - 145, fy - 145, 290, 290);
  }
  // Bụi ký ức thưa, lặp lại theo tọa độ thế giới chứ không phải random mỗi frame.
  for (let i = 0; i < 12; i += 1) {
    const px = x - 370 + ((i * 179 + 47) % 740) + Math.sin(t * .4 + i) * 7;
    const py = y - 220 + ((i * 131 + 63) % 440) + Math.cos(t * .33 + i * 2) * 6;
    const pulse = .028 + (Math.sin(t * .8 + i * 1.73) + 1) * .035;
    ctx.fillStyle = `rgba(100,114,150,${pulse})`;
    ctx.fillRect(Math.round(px), Math.round(py), i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
  }
}

function drawMemoryDoor(ctx, item, elapsed) {
  const { x, y, accent = '#aeb9c7', active, opacity, memoryPreview } = item;
  const reveal = smoothstep(opacity);
  const breath = .82 + Math.sin(elapsed * 1.85) * .18;

  // Vầng màu chỉ quanh cửa, không vẽ một cung điện hay portal khổng lồ.
  ctx.save();
  const halo = ctx.createRadialGradient(x, y - 29, 5, x, y - 29, 110);
  halo.addColorStop(0, `${accent}5c`); // màu accent RGB đã chốt từ data, pha alpha rất nhẹ.
  halo.addColorStop(1, `${accent}00`);
  ctx.globalAlpha *= reveal * breath * .36;
  ctx.fillStyle = halo;
  ctx.fillRect(x - 110, y - 139, 220, 220);
  ctx.restore();

  // Khung cố ý bị khuyết nét khi ở xa, rồi "nhớ ra" đủ bốn cạnh khi đến gần.
  const top = y - 66;
  ctx.fillStyle = '#fff';
  ctx.fillRect(x - 22, top, 44, 72);
  ctx.strokeStyle = active ? '#333443' : '#787a85';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 22, y + 6); ctx.lineTo(x - 22, top);
  ctx.moveTo(x - 22, top); ctx.lineTo(x - 22 + 44 * reveal, top);
  ctx.moveTo(x + 22, top); ctx.lineTo(x + 22, y + 6 - 72 * (1 - reveal));
  ctx.moveTo(x + 22, y + 6); ctx.lineTo(x - 22 + 44 * (1 - reveal), y + 6);
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 19, top + 3, 38, 65);
  ctx.clip();
  ctx.globalAlpha *= .40 + .22 * breath;
  if (memoryPreview === 'field') drawFieldMemory(ctx, x, y);
  else if (memoryPreview === 'constellation') drawConstellationMemory(ctx, x, y, elapsed);
  else {
    ctx.fillStyle = accent;
    ctx.fillRect(x - 19, top + 3, 38, 65);
  }
  ctx.restore();

  ctx.fillStyle = '#5e6070';
  ctx.fillRect(x + 12, y - 30, 3, 3);
  if (active) {
    ctx.fillStyle = '#656b84';
    ctx.fillRect(x - 26, y - 69, 3, 3);
    ctx.fillRect(x + 23, y + 8, 3, 3);
  }
  if (item.showLabel) drawLabel(ctx, item.label, x, top - 21, '#494c5b');
}

function drawFieldMemory(ctx, x, y) {
  // Ba dải màu pixel: gợi Ashes nhưng vẫn là một mảnh hồi ức, không vẽ bức tranh.
  ctx.fillStyle = '#e6eee8'; ctx.fillRect(x - 19, y - 63, 38, 43);
  ctx.fillStyle = '#b4c7b5'; ctx.fillRect(x - 19, y - 24, 38, 27);
  ctx.fillStyle = '#90ad97'; ctx.fillRect(x - 19, y - 13, 38, 16);
  ctx.fillStyle = '#d4e1d3';
  ctx.fillRect(x - 16, y - 31, 9, 8); ctx.fillRect(x - 7, y - 37, 10, 14);
  ctx.fillRect(x + 4, y - 28, 13, 10);
  ctx.fillStyle = '#f7f9f4';
  ctx.fillRect(x - 10, y - 47, 6, 2); ctx.fillRect(x + 4, y - 51, 4, 2);
}

function drawConstellationMemory(ctx, x, y, elapsed) {
  ctx.fillStyle = '#aaa6c0'; ctx.fillRect(x - 19, y - 63, 38, 66);
  ctx.fillStyle = '#7c799a'; ctx.fillRect(x - 19, y - 14, 38, 17);
  const phase = Math.sin(elapsed * 1.4) > 0 ? 1 : 0;
  ctx.fillStyle = '#fcfafc';
  ctx.fillRect(x - 10, y - 48, 3, 3); ctx.fillRect(x + 6, y - 35, 2 + phase, 2);
  ctx.fillRect(x - 2, y - 58, 2, 2); ctx.fillRect(x + 12, y - 53, 2, 2);
  ctx.strokeStyle = 'rgba(244,240,255,.65)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x - 9, y - 47); ctx.lineTo(x + 7, y - 34); ctx.lineTo(x + 13, y - 52); ctx.stroke();
}

function drawBulletin(ctx, item, elapsed) {
  const { x, y, active } = item;
  ctx.save();
  ctx.translate(x, y + Math.round(Math.sin(elapsed * .6) * .6));
  ctx.fillStyle = '#fff'; ctx.fillRect(-30, -36, 60, 48);
  ctx.strokeStyle = active ? '#3b3b46' : '#858594'; ctx.lineWidth = 2;
  ctx.strokeRect(-30, -36, 60, 48);
  ctx.fillStyle = '#e1e0e3';
  ctx.fillRect(-21, -28, 14, 18); ctx.fillRect(4, -24, 15, 23);
  ctx.fillRect(-16, -4, 12, 9);
  ctx.fillStyle = '#9293a7';
  ctx.fillRect(-17, -24, 6, 2); ctx.fillRect(7, -20, 8, 2);
  ctx.restore();
  if (item.showLabel) drawLabel(ctx, item.label, x, y - 56, '#494c5b');
}

function drawMemoryAwakening(ctx, item, elapsed) {
  // Chỉ gợn một lần khi ký ức đầu tiên được nhận ra, không pulse liên tục gây rối.
  if (!Number.isFinite(item.awakenedAt)) return;
  const age = elapsed - item.awakenedAt;
  if (age < 0 || age > RIPPLES_LAST) return;
  const t = age / RIPPLES_LAST;
  const centerY = item.y - (item.action?.type === 'enter-world' ? 28 : 12);
  ctx.save();
  ctx.globalAlpha = item.opacity * (1 - smoothstep(t)) * .27;
  ctx.strokeStyle = item.accent ?? '#aaa9b9';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(item.x, centerY, 22 + 84 * t, 14 + 55 * t, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawOpeningWhisper(ctx, world, state) {
  // Một câu chỉ xuất hiện ở đầu chuyến đi, không trở thành HUD thường trực.
  const age = state.elapsed;
  if (age > 5.1 || Math.hypot(state.player.x - world.spawn.x, state.player.y - world.spawn.y) > 130) return;
  const alpha = smoothstep((age - .4) / 1.1) * (1 - smoothstep((age - 3.5) / 1.6));
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha * .38;
  ctx.font = '10px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#73768a';
  ctx.fillText('Có những thứ vẫn còn ở đây.', world.spawn.x, world.spawn.y + 105);
  ctx.restore();
}

function drawDistanceMist(ctx, x, y) {
  const radius = 570;
  const fog = ctx.createRadialGradient(x, y, 145, x, y, radius);
  fog.addColorStop(0, 'rgba(248,247,243,0)');
  fog.addColorStop(.6, 'rgba(248,247,243,0.04)');
  fog.addColorStop(1, 'rgba(248,247,243,0.78)');
  ctx.fillStyle = fog;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawMemoryFootprint(ctx, step, elapsed, assets) {
  const x = Math.round(step.x);
  const y = Math.round(step.y);
  const d = step.renderDirection ?? step.direction;
  const diagonal = Math.abs(d.x) > .35 && Math.abs(d.y) > .35;
  const flicker = 0.85 + .15 * Math.sin(elapsed * 1.9 + x * .14 + y * .07);
  ctx.save();
  ctx.globalAlpha = step.opacity * flicker;
  if (assets?.footprint && typeof ctx.rotate === 'function') {
    // Sprite mẫu hướng lên. Quay liên tục theo vector, không ép ngang/dọc 4 hướng.
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(d.y, d.x) + Math.PI / 2);
    ctx.drawImage(assets.footprint, -5, -5, 10, 10);
    ctx.restore();
    return;
  }
  ctx.fillStyle = '#868b9c';
  if (diagonal) {
    const sx = Math.sign(d.x) || 1; const sy = Math.sign(d.y) || -1;
    ctx.fillRect(x - 2, y - 2, 5, 5);
    ctx.fillRect(x + sx * 3 - 1, y + sy * 3 - 1, 3, 3);
  } else if (Math.abs(d.x) >= Math.abs(d.y)) {
    const sx = Math.sign(d.x) || 1;
    ctx.fillRect(x - 3, y - 2, 7, 5);
    ctx.fillRect(x + sx * 4 - 1, y - 1, 3, 3);
  } else {
    const sy = Math.sign(d.y) || 1;
    ctx.fillRect(x - 2, y - 3, 5, 7);
    ctx.fillRect(x - 1, y + sy * 4 - 1, 3, 3);
  }
  ctx.restore();
}

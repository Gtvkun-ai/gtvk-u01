import { drawMemoryArt, MEMORY_ART } from '../runtime/memory-art.js';
import { getVisibleMemoryFootprints } from './memory-footprints.js';
import { nearestInteractable } from '../game-core.js';
import { drawLabel, drawPlayer } from '../runtime/shared-render.js';

// WHITE ROOM v2.0 — Căn Phòng Trắng khởi đầu cùng Eris và Cánh Cửa Hành Trình.
// Bước qua cánh cửa phía Bắc sẽ mở ra Hành Trình Bậc Thang & Sương Mù (world 'journey').
const REVEAL_NEAR = 180;
const REVEAL_FAR = 520;
const RIPPLES_LAST = 1.25;

const ROOM = { left: 940, top: 990, right: 1460, bottom: 1372 };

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
  // Không gian sương mờ dịu bên ngoài khung Căn Phòng Trắng.
  ctx.fillStyle = '#eae5dc';
  ctx.fillRect(0, 0, world.width, world.height);

  drawWhiteRoomArchitecture(ctx, state);
  drawRoomSunbeams(ctx, state.elapsed);

  for (const step of getVisibleMemoryFootprints(world, state)) {
    drawMemoryFootprint(ctx, step, state.elapsed, assets);
  }

  for (const item of exhibits) {
    if (item.opacity <= 0) continue;
    ctx.save();
    ctx.globalAlpha = item.opacity;
    drawExhibitShadow(ctx, item);
    if (item.kind === 'memory-door') {
      drawJourneyDoorLightSpill(ctx, item, state.elapsed);
      if (assets?.doorPlain) drawDoorHalo(ctx, item, state.elapsed);
    }

    let hasArt = false;
    if (item.kind === 'eris-companion') {
      drawErisCompanion(ctx, item, state.elapsed);
      hasArt = true;
    } else {
      hasArt = drawMemoryArt(ctx, item, assets, state.elapsed);
    }

    if (!hasArt) {
      if (item.kind === 'memory-door') drawMemoryDoor(ctx, item, state.elapsed);
      else if (item.kind === 'bulletin') drawBulletin(ctx, item, state.elapsed);
      else if (item.kind === 'archive') drawMemoryArchive(ctx, item, state.elapsed);
      else if (item.kind === 'profile') drawMemoryRelic(ctx, item.x, item.y - 12, state.elapsed, state.player);
    }

    if (item.showLabel) {
      const yOffset = item.kind === 'memory-door' ? 84 : item.kind === 'eris-companion' ? 58 : 56;
      drawLabel(ctx, item.label, item.x, item.y - yOffset, '#262830');
    }
    ctx.restore();
    drawMemoryAwakening(ctx, item, state.elapsed);
  }

  drawPlayerAuraAndStep(ctx, state, moving);
  drawPlayer(ctx, state, assets, moving, animationFrame);
  drawQuietAtmosphere(ctx, state);
  drawOpeningWhisper(ctx, world, state);

  if (state.elapsed < 1.0) {
    ctx.fillStyle = `rgba(243,239,231,${1 - smoothstep(state.elapsed / 1.0)})`;
    ctx.fillRect(0, 0, world.width, world.height);
  }
}

function drawWhiteRoomArchitecture(ctx, state) {
  const { left, top, right, bottom } = ROOM;
  const w = right - left;
  const h = bottom - top;
  const wallH = 54;

  // Bóng đổ mềm bao quanh căn phòng nổi giữa khoảng sương.
  ctx.save();
  ctx.fillStyle = 'rgba(42,38,32,0.08)';
  ctx.fillRect(left + 8, top - wallH + 10, w, h + wallH);

  // Tường phía Bắc (nơi đặt Cánh Cửa Hành Trình).
  ctx.fillStyle = '#f2eee6';
  ctx.fillRect(left, top - wallH, w, wallH);
  ctx.fillStyle = '#e4dfd5';
  ctx.fillRect(left, top - 6, w, 6);

  // Sàn Căn Phòng Trắng (giấy trắng ấm tinh khiết).
  ctx.fillStyle = '#faf8f3';
  ctx.fillRect(left, top, w, h);

  // Đường vân lát sàn tinh tế.
  ctx.strokeStyle = 'rgba(130,122,108,0.1)';
  ctx.lineWidth = 1;
  for (let y = top + 34; y < bottom; y += 34) {
    ctx.beginPath();
    ctx.moveTo(left + 12, y);
    ctx.lineTo(right - 12, y);
    ctx.stroke();
  }

  // Tấm thảm dệt tối giản ở giữa phòng.
  const cx = 1200;
  const cy = 1200;
  ctx.fillStyle = '#f2eee5';
  ctx.fillRect(cx - 102, cy - 64, 204, 128);
  ctx.strokeStyle = 'rgba(116,108,96,0.24)';
  ctx.strokeRect(cx - 102, cy - 64, 204, 128);
  ctx.strokeStyle = 'rgba(116,108,96,0.12)';
  ctx.strokeRect(cx - 94, cy - 56, 188, 112);

  // Vạch dẫn nhẹ từ thảm lên thẳng Cánh Cửa Hành Trình phía Bắc.
  ctx.strokeStyle = 'rgba(128,144,132,0.28)';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 64);
  ctx.lineTo(cx, top + 24);
  ctx.stroke();

  // Viền kiến trúc sắc nét của căn phòng.
  ctx.strokeStyle = '#6c6860';
  ctx.lineWidth = 2;
  ctx.strokeRect(left, top - wallH, w, h + wallH);

  // Nhãn phòng rất mảnh ở góc trên trái của tường.
  ctx.font = '9px ui-monospace, monospace';
  ctx.fillStyle = 'rgba(104,98,88,0.62)';
  ctx.textAlign = 'left';
  ctx.fillText('ROOM 00 / WHITE SANCTUARY', left + 16, top - wallH + 18);

  // Chỉ dẫn nhỏ gần cửa phía Bắc.
  const pulse = 0.45 + 0.25 * Math.sin(state.elapsed * 1.8);
  ctx.textAlign = 'center';
  ctx.fillStyle = `rgba(92,104,96,${pulse.toFixed(2)})`;
  ctx.fillText('▲  MỞ CỬA ĐỂ BƯỚC RA HÀNH TRÌNH', cx, top - wallH - 12);
  ctx.restore();
}

function drawRoomSunbeams(ctx, elapsed) {
  const drift = Math.sin(elapsed * 0.18) * 10;
  ctx.save();
  ctx.fillStyle = 'rgba(255,252,240,0.34)';
  for (let i = 0; i < 2; i += 1) {
    const bx = 1020 + i * 165 + drift;
    ctx.beginPath();
    ctx.moveTo(bx, ROOM.top - 50);
    ctx.lineTo(bx + 82, ROOM.top - 50);
    ctx.lineTo(bx - 18, ROOM.bottom - 10);
    ctx.lineTo(bx - 100, ROOM.bottom - 10);
    ctx.fill();
  }
  ctx.restore();
}

function drawJourneyDoorLightSpill(ctx, item, elapsed) {
  const { x, y, active } = item;
  const breath = 0.8 + 0.2 * Math.sin(elapsed * 1.5);
  // Sương mù & ánh sáng tràn qua khe cửa vào trong Căn Phòng Trắng.
  ctx.save();
  ctx.globalAlpha *= (active ? 0.45 : 0.3) * breath;
  ctx.fillStyle = '#c8d6cc';
  ctx.beginPath();
  ctx.moveTo(x - 22, y + 4);
  ctx.lineTo(x + 22, y + 4);
  ctx.lineTo(x + 68, y + 86);
  ctx.lineTo(x - 68, y + 86);
  ctx.fill();
  ctx.restore();

  // Hạt sương nhỏ trôi từ khe cửa xuống sàn.
  ctx.save();
  for (let i = 0; i < 5; i += 1) {
    const phase = (elapsed * 0.45 + i * 0.22) % 1;
    const mx = x + Math.sin(elapsed * 1.1 + i * 1.9) * 26;
    const my = y + 6 + phase * 62;
    ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.45;
    ctx.fillStyle = '#a2b7a9';
    ctx.fillRect(Math.round(mx), Math.round(my), 3, 2);
  }
  ctx.restore();
}

function drawErisCompanion(ctx, item, elapsed) {
  const { x, y, active } = item;
  const bob = Math.round(Math.sin(elapsed * 1.8) * 1.5);

  // Vầng sáng ánh trăng dịu quanh Eris trong căn phòng trắng.
  const halo = ctx.createRadialGradient(x, y - 16, 4, x, y - 16, 56);
  halo.addColorStop(0, active ? 'rgba(164,158,214,0.34)' : 'rgba(164,158,214,0.18)');
  halo.addColorStop(1, 'rgba(164,158,214,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - 56, y - 72, 112, 112);

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));

  // Đôi giày đen nhỏ.
  ctx.fillStyle = '#1e1f26';
  ctx.fillRect(-5, -2, 4, 5);
  ctx.fillRect(1, -2, 4, 5);

  // Áo khoác xanh rêu dịu & váy xám than đặc trưng của Eris.
  ctx.fillStyle = '#363842';
  ctx.fillRect(-8, -10, 16, 8);
  ctx.fillStyle = '#9db3a2';
  ctx.fillRect(-9, -22, 18, 13);
  ctx.fillStyle = '#f5f4f0';
  ctx.fillRect(-3, -21, 6, 11);
  // Khăn quàng cổ xanh bạc hà nhạt.
  ctx.fillStyle = '#c9ddd4';
  ctx.fillRect(-6, -24, 12, 4);

  // Tóc bạc dài bồng bềnh.
  ctx.fillStyle = '#d8dce6';
  ctx.fillRect(-11, -37, 22, 16);
  ctx.fillRect(-12, -31, 4, 14);
  ctx.fillRect(8, -31, 4, 14);
  // Khuôn mặt & đôi mắt sâu nhìn trực diện.
  ctx.fillStyle = '#faf3ec';
  ctx.fillRect(-7, -34, 14, 10);
  ctx.fillStyle = '#3b4248';
  ctx.fillRect(-5, -30, 3, 3);
  ctx.fillRect(2, -30, 3, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-4, -30, 1, 1);
  ctx.fillRect(3, -30, 1, 1);

  // Vành mũ phù thủy tím đêm nhỏ (gợi Live2D eris_witch).
  ctx.fillStyle = '#2d2b3b';
  ctx.fillRect(-13, -39, 26, 3);
  ctx.fillRect(-8, -45, 16, 6);
  ctx.fillStyle = '#a9a2de';
  ctx.fillRect(-7, -40, 14, 2);

  ctx.restore();

  // Chấm sáng nhỏ bay quanh Eris.
  for (let i = 0; i < 3; i += 1) {
    const a = elapsed * 1.1 + i * 2.1;
    const sx = x + Math.cos(a) * 20;
    const sy = y - 22 + Math.sin(a * 1.3) * 10;
    ctx.fillStyle = 'rgba(154,148,208,0.6)';
    ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
  }
}

function drawPlayerAuraAndStep(ctx, state, moving) {
  const { x, y } = state.player;
  const aura = ctx.createRadialGradient(x, y - 6, 4, x, y - 6, 56);
  aura.addColorStop(0, 'rgba(255,255,252,0.4)');
  aura.addColorStop(1, 'rgba(255,255,252,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(x - 56, y - 62, 112, 112);

  if (moving) {
    const phase = (state.elapsed * 2.1) % 1;
    ctx.save();
    ctx.globalAlpha = (1 - phase) * 0.22;
    ctx.strokeStyle = '#7c766a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 9 + phase * 14, 4 + phase * 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawExhibitShadow(ctx, item) {
  const rx = item.kind === 'memory-door' ? 28 : item.kind === 'eris-companion' ? 16 : 22;
  const ry = item.kind === 'memory-door' ? 8 : 6;
  ctx.save();
  ctx.globalAlpha *= 0.16;
  ctx.fillStyle = '#38342c';
  ctx.beginPath();
  ctx.ellipse(item.x, item.y + 5, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDoorHalo(ctx, item, elapsed) {
  const { x, y, accent = '#a9b8ad' } = item;
  const breath = .78 + .22 * Math.sin(elapsed * 1.3);
  const halo = ctx.createRadialGradient(x, y - 34, 8, x, y - 34, 115);
  halo.addColorStop(0, `${accent}54`);
  halo.addColorStop(1, `${accent}00`);
  ctx.save();
  ctx.globalAlpha *= .72 * breath;
  ctx.fillStyle = halo;
  ctx.fillRect(x - 115, y - 149, 230, 230);
  ctx.restore();
}

function drawMemoryArchive(ctx, item, elapsed) {
  const { x, y } = item;
  const lift = Math.round(Math.sin(elapsed * .95) * 1.5);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + lift));
  ctx.fillStyle = '#e7e4dc'; ctx.fillRect(-21, -20, 42, 29);
  ctx.strokeStyle = item.active ? '#2b2d34' : '#7e7a72';
  ctx.lineWidth = 2; ctx.strokeRect(-21, -20, 42, 29);
  ctx.fillStyle = '#fdfcfa'; ctx.fillRect(-14, -29, 26, 24);
  ctx.strokeRect(-14, -29, 26, 24);
  ctx.fillStyle = '#b4afa4';
  ctx.fillRect(-8, -21, 14, 2); ctx.fillRect(-8, -15, 16, 2); ctx.fillRect(-8, -9, 10, 2);
  ctx.restore();
}

function drawMemoryRelic(ctx, x, y, elapsed, player) {
  const levitate = Math.round(Math.sin(elapsed * 1.2) * 2);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + levitate));
  const near = clamp01((190 - Math.hypot(player.x - x, player.y - y)) / 125);
  const breathe = .62 + Math.sin(elapsed * 1.7) * .14 + near * .25;
  const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 74);
  halo.addColorStop(0, `rgba(164,158,188,${.14 * breathe})`);
  halo.addColorStop(1, 'rgba(164,158,188,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(-74, -74, 148, 148);
  ctx.strokeStyle = '#7e839c';
  ctx.lineWidth = 2;
  ctx.strokeRect(-16, -16, 32, 32);
  ctx.fillStyle = '#c5cddd';
  ctx.fillRect(-7, -7, 14, 11);
  ctx.restore();
}

function drawMemoryDoor(ctx, item, elapsed) {
  const { x, y, active } = item;
  const top = y - 66;
  ctx.fillStyle = '#fffdf8';
  ctx.fillRect(x - 22, top, 44, 72);
  ctx.strokeStyle = active ? '#262830' : '#6d6960';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 22, top, 44, 72);
  ctx.fillStyle = 'rgba(169,184,173,0.42)';
  ctx.fillRect(x - 18, top + 4, 36, 64);
  const shimmer = 0.5 + 0.5 * Math.sin(elapsed * 1.8);
  ctx.fillStyle = `rgba(255,255,255,${(0.35 + shimmer * 0.35).toFixed(2)})`;
  ctx.fillRect(x - 10, top + 14, 20, 44);
  ctx.fillStyle = '#4f525c';
  ctx.fillRect(x + 12, y - 30, 3, 3);
}

function drawBulletin(ctx, item, elapsed) {
  const { x, y, active } = item;
  ctx.save();
  ctx.translate(x, y + Math.round(Math.sin(elapsed * .6) * .6));
  ctx.fillStyle = '#fffdf8'; ctx.fillRect(-26, -32, 52, 42);
  ctx.strokeStyle = active ? '#2b2d34' : '#7e7a72'; ctx.lineWidth = 2;
  ctx.strokeRect(-26, -32, 52, 42);
  ctx.fillStyle = '#e4dfd4';
  ctx.fillRect(-18, -24, 14, 16); ctx.fillRect(2, -20, 14, 20);
  ctx.restore();
}

function drawQuietAtmosphere(ctx, state) {
  const { x, y } = state.player;
  const t = state.elapsed;
  const moteColors = ['rgba(188,162,114,', 'rgba(128,154,134,', 'rgba(146,142,188,'];
  for (let i = 0; i < 16; i += 1) {
    const px = x - 340 + ((i * 197 + 53) % 680) + Math.sin(t * .35 + i * 1.4) * 10;
    const py = y - 220 + (((i * 139 + 71) - t * 6) % 440 + 440) % 440;
    const pulse = 0.14 + (Math.sin(t * 1.1 + i * 1.73) + 1) * 0.14;
    ctx.fillStyle = `${moteColors[i % 3]}${pulse.toFixed(3)})`;
    ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
  }
}

function drawMemoryAwakening(ctx, item, elapsed) {
  if (!Number.isFinite(item.awakenedAt)) return;
  const age = elapsed - item.awakenedAt;
  if (age < 0 || age > RIPPLES_LAST) return;
  const t = age / RIPPLES_LAST;
  ctx.save();
  ctx.globalAlpha = item.opacity * (1 - smoothstep(t)) * .32;
  ctx.strokeStyle = item.accent ?? '#9a96ab';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(item.x, item.y - 16, 22 + 76 * t, 14 + 48 * t, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawOpeningWhisper(ctx, world, state) {
  const age = state.elapsed;
  if (age > 6.5 || Math.hypot(state.player.x - world.spawn.x, state.player.y - world.spawn.y) > 140) return;
  const alpha = smoothstep((age - .3) / 1.0) * (1 - smoothstep((age - 4.6) / 1.8));
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha * .65;
  ctx.font = '10.5px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#534f47';
  ctx.fillText('Eris ở bên phải · Mở cánh cửa phía Bắc để bước lên bậc thang ký ức.', world.spawn.x, ROOM.bottom + 24);
  ctx.restore();
}

function drawMemoryFootprint(ctx, step, elapsed, assets) {
  const x = Math.round(step.x);
  const y = Math.round(step.y);
  const d = step.renderDirection ?? step.direction;
  const flicker = 0.85 + .15 * Math.sin(elapsed * 1.9 + x * .14 + y * .07);
  ctx.save();
  ctx.globalAlpha = step.opacity * flicker;
  if (assets?.footprint && typeof ctx.rotate === 'function') {
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(d.y, d.x) + Math.PI / 2);
    ctx.drawImage(assets.footprint, -5, -5, 10, 10);
    ctx.restore();
    return;
  }
  ctx.fillStyle = '#7e796e';
  ctx.fillRect(x - 2, y - 2, 5, 5);
  ctx.restore();
}

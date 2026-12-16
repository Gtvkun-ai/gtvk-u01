import { drawMemoryArt, MEMORY_ART } from '../runtime/memory-art.js';
import { getVisibleMemoryFootprints } from './memory-footprints.js';
import { nearestInteractable } from '../game-core.js';
import { drawLabel, drawPlayer } from '../runtime/shared-render.js';

// WHITE SPACE v1.0 — Sunlit Paper Sanctuary.
// Vật thể dùng pixel sprite thật kết hợp kiến trúc sàn gallery, đường dẫn ký ức,
// vệt nắng cửa sổ trần và hạt bụi ánh sáng để thế giới có chiều sâu và sức sống.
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
  ctx.fillStyle = '#f3efe7';
  ctx.fillRect(0, 0, world.width, world.height);

  drawSanctuaryFloor(ctx, world, state, exhibits);
  drawSunbeams(ctx, state);

  // Dấu chân ở dưới nhân vật, thưa và có nhịp lệch tự nhiên.
  for (const step of getVisibleMemoryFootprints(world, state)) {
    drawMemoryFootprint(ctx, step, state.elapsed, assets);
  }

  for (const item of exhibits) {
    if (item.opacity <= 0) continue;
    ctx.save();
    ctx.globalAlpha = item.opacity;
    drawExhibitShadow(ctx, item);
    if (item.kind === 'memory-door') {
      drawDoorLightSpill(ctx, item, state.elapsed);
      if (assets?.[item.memoryPreview === 'field' ? 'doorField' : item.memoryPreview === 'constellation' ? 'doorConstellation' : 'doorPlain']) {
        drawDoorHalo(ctx, item, state.elapsed);
      }
    }
    const hasArt = drawMemoryArt(ctx, item, assets, state.elapsed);
    if (!hasArt) {
      // Fallback cho lúc asset chưa tải hoặc một test cung cấp canvas mock.
      if (item.kind === 'memory-door') drawMemoryDoor(ctx, item, state.elapsed);
      else if (item.kind === 'bulletin') drawBulletin(ctx, item, state.elapsed);
      else if (item.kind === 'archive') drawMemoryArchive(ctx, item, state.elapsed);
      else if (item.kind === 'profile') drawMemoryRelic(ctx, item.x, item.y - 12, state.elapsed, state.player);
    }
    drawExhibitParticles(ctx, item, state.elapsed);
    if (hasArt && item.showLabel) {
      const key = item.kind === 'memory-door' ? 'doorPlain' : item.kind;
      const height = MEMORY_ART[key]?.height ?? 64;
      drawLabel(ctx, item.label, item.x, item.y - height - 16, '#2b2d34');
    } else if (!hasArt && item.kind === 'profile' && item.showLabel) {
      drawLabel(ctx, item.label, item.x, item.y - 55, '#2b2d34');
    }
    ctx.restore();
    drawMemoryAwakening(ctx, item, state.elapsed);
  }

  drawPlayerAuraAndStep(ctx, state, moving);
  drawPlayer(ctx, state, assets, moving, animationFrame);
  drawQuietAtmosphere(ctx, state);
  drawDistanceMist(ctx, state.player.x, state.player.y);
  drawOpeningWhisper(ctx, world, state);

  // Lần đầu mở thế giới: màn sáng ấm từ từ mở ra quanh Hyou.
  if (state.elapsed < 1.1) {
    ctx.fillStyle = `rgba(243,239,231,${1 - smoothstep(state.elapsed / 1.1)})`;
    ctx.fillRect(0, 0, world.width, world.height);
  }
}

function drawSanctuaryFloor(ctx, world, state, exhibits) {
  const { x: px, y: py } = state.player;
  const sx = world.spawn.x;
  const sy = world.spawn.y;

  // 1. Quầng sáng trung tâm ấm áp quanh người chơi và quảng trường trung tâm.
  const sanctuaryGlow = ctx.createRadialGradient(sx, sy, 20, sx, sy, 520);
  sanctuaryGlow.addColorStop(0, 'rgba(255,253,247,0.95)');
  sanctuaryGlow.addColorStop(0.55, 'rgba(247,243,234,0.45)');
  sanctuaryGlow.addColorStop(1, 'rgba(232,225,213,0)');
  ctx.fillStyle = sanctuaryGlow;
  ctx.fillRect(sx - 520, sy - 520, 1040, 1040);

  // 2. Lưới phiến đá gallery cực mảnh + dấu định vị kiến trúc (+).
  const step = 120;
  const startX = Math.floor((px - 560) / step) * step;
  const startY = Math.floor((py - 360) / step) * step;
  ctx.save();
  ctx.strokeStyle = 'rgba(118,109,95,0.16)';
  ctx.lineWidth = 1;
  for (let gx = startX; gx <= px + 560; gx += step) {
    for (let gy = startY; gy <= py + 360; gy += step) {
      const dist = Math.hypot(gx - px, gy - py);
      if (dist > 480) continue;
      const alpha = (1 - dist / 480);
      ctx.globalAlpha = alpha * 0.65;
      ctx.beginPath();
      ctx.moveTo(gx - 5, gy);
      ctx.lineTo(gx + 5, gy);
      ctx.moveTo(gx, gy - 5);
      ctx.lineTo(gx, gy + 5);
      ctx.stroke();

      // Điểm chấm nhỏ giữa ô lát đá tạo cảm giác sàn đá mài thủ công.
      ctx.fillStyle = 'rgba(138,128,112,0.14)';
      ctx.fillRect(gx + 60, gy + 60, 2, 2);
    }
  }
  ctx.restore();

  // 3. Vòng tròn Quảng Trường Trung Tâm (Sanctuary Medallion) quanh spawn.
  ctx.save();
  ctx.strokeStyle = 'rgba(116,108,96,0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 68, 46, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(116,108,96,0.16)';
  ctx.beginPath();
  ctx.ellipse(sx, sy, 118, 80, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(116,108,96,0.1)';
  ctx.beginPath();
  ctx.ellipse(sx, sy, 126, 86, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 4 dấu chỉ hướng kim cương quanh vòng tròn trung tâm (N / E / S / W).
  ctx.fillStyle = 'rgba(104,96,86,0.34)';
  for (const [dx, dy] of [[0, -80], [118, 0], [0, 80], [-118, 0]]) {
    ctx.beginPath();
    ctx.moveTo(sx + dx, sy + dy - 4);
    ctx.lineTo(sx + dx + 4, sy + dy);
    ctx.lineTo(sx + dx, sy + dy + 4);
    ctx.lineTo(sx + dx - 4, sy + dy);
    ctx.fill();
  }
  ctx.restore();

  // 4. Đường dẫn đá lát & sợi chỉ ánh sáng nối từ trung tâm tới từng điểm ký ức.
  for (const item of exhibits) {
    const dx = item.x - sx;
    const dy = item.y - sy;
    const len = Math.hypot(dx, dy);
    if (len < 60) continue;
    const ux = dx / len;
    const uy = dy / len;

    // Độ sáng đường dẫn tăng nhẹ khi người chơi tiến gần về hướng đó.
    const proximity = clamp01(1 - item.distance / 560);
    const accent = item.accent ?? '#9a968e';

    ctx.save();
    // Đường dẫn mảnh trên nền sàn.
    ctx.strokeStyle = 'rgba(122,114,102,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx + ux * 82, sy + uy * 56);
    ctx.lineTo(item.x - ux * 42, item.y - uy * 32);
    ctx.stroke();

    // Các phiến đá bước (stepping stones) dọc theo lối đi.
    const stones = Math.max(3, Math.floor((len - 130) / 48));
    for (let i = 1; i <= stones; i += 1) {
      const t = i / (stones + 1);
      const bx = sx + dx * t;
      const by = sy + dy * t;
      const distPlayer = Math.hypot(bx - px, by - py);
      if (distPlayer > 520) continue;
      const stoneAlpha = (0.16 + proximity * 0.22) * clamp01(1 - distPlayer / 520);
      ctx.globalAlpha = stoneAlpha;
      ctx.fillStyle = i % 2 === 0 ? '#cfc7b8' : '#dad3c5';
      ctx.fillRect(Math.round(bx - 6), Math.round(by - 3), 12, 6);
      ctx.fillStyle = accent;
      ctx.globalAlpha = stoneAlpha * 0.45;
      ctx.fillRect(Math.round(bx - 2), Math.round(by - 1), 4, 2);
    }

    // Bệ sàn tròn (plinth ring) tại đích đến — hiện mờ dịu ngay cả từ khoảng cách trung bình.
    const plinthVis = clamp01(1 - item.distance / 540);
    if (plinthVis > 0) {
      ctx.globalAlpha = plinthVis * (0.24 + item.opacity * 0.34);
      ctx.strokeStyle = item.active ? '#3c3a35' : accent;
      ctx.lineWidth = item.active ? 1.5 : 1;
      ctx.beginPath();
      ctx.ellipse(item.x, item.y + 4, 42, 24, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Vòng trong mảnh.
      ctx.globalAlpha = plinthVis * 0.14;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.ellipse(item.x, item.y + 4, 34, 19, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawSunbeams(ctx, state) {
  const { x, y } = state.player;
  const t = state.elapsed;
  // 3 dải nắng xiên nhẹ từ cửa sổ trần, trôi chậm theo thời gian.
  ctx.save();
  for (let i = 0; i < 3; i += 1) {
    const drift = Math.sin(t * 0.14 + i * 2.1) * 34;
    const baseX = x - 340 + i * 310 + drift;
    const topY = y - 340;
    const botY = y + 340;
    const width = 95 + (i % 2) * 38;
    const slant = 210;

    ctx.fillStyle = i === 1 ? 'rgba(255,252,240,0.28)' : 'rgba(255,250,236,0.18)';
    ctx.beginPath();
    ctx.moveTo(baseX, topY);
    ctx.lineTo(baseX + width, topY);
    ctx.lineTo(baseX + width - slant, botY);
    ctx.lineTo(baseX - slant, botY);
    ctx.fill();
  }
  ctx.restore();
}

function drawDoorLightSpill(ctx, item, elapsed) {
  const { x, y, memoryPreview, accent = '#9ca8b8', active } = item;
  const breath = 0.82 + 0.18 * Math.sin(elapsed * 1.4);
  const spillColor = memoryPreview === 'field'
    ? '#7ca887'
    : memoryPreview === 'constellation'
      ? '#8b84c4'
      : accent;

  // Vệt ánh sáng màu tràn ra sàn ngay phía trước khung cửa.
  ctx.save();
  ctx.globalAlpha *= (active ? 0.34 : 0.22) * breath;
  ctx.fillStyle = spillColor;
  ctx.beginPath();
  ctx.moveTo(x - 20, y + 3);
  ctx.lineTo(x + 20, y + 3);
  ctx.lineTo(x + 58, y + 66);
  ctx.lineTo(x - 58, y + 66);
  ctx.fill();
  ctx.restore();
}

function drawExhibitParticles(ctx, item, elapsed) {
  if (item.opacity < 0.2) return;
  const { x, y, kind, memoryPreview } = item;
  const color = kind === 'memory-door'
    ? (memoryPreview === 'field' ? '#6f9e7b' : '#857dc2')
    : '#9e927c';
  const count = kind === 'memory-door' ? 6 : 3;

  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const phase = (elapsed * 0.45 + i * 0.31) % 1;
    const px = x + Math.sin(elapsed * 0.9 + i * 2.3) * (kind === 'memory-door' ? 30 : 20);
    const py = y - 6 - phase * (kind === 'memory-door' ? 76 : 46);
    const alpha = Math.sin(phase * Math.PI) * 0.65;
    ctx.globalAlpha = item.opacity * alpha;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(px), Math.round(py), i % 2 === 0 ? 2 : 3, i % 2 === 0 ? 2 : 3);
  }
  ctx.restore();
}

function drawPlayerAuraAndStep(ctx, state, moving) {
  const { x, y } = state.player;
  const t = state.elapsed;

  // Quầng sáng dịu quanh Hyou giúp nhân vật nổi bật tự nhiên trên nền giấy.
  const aura = ctx.createRadialGradient(x, y - 6, 4, x, y - 6, 68);
  aura.addColorStop(0, 'rgba(255,255,252,0.48)');
  aura.addColorStop(1, 'rgba(255,255,252,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(x - 68, y - 74, 136, 136);

  // Vòng gợn bước chân rất mảnh khi Hyou đang di chuyển.
  if (moving) {
    const phase = (t * 2.1) % 1;
    ctx.save();
    ctx.globalAlpha = (1 - phase) * 0.24;
    ctx.strokeStyle = '#7c766a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 10 + phase * 18, 5 + phase * 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawExhibitShadow(ctx, item) {
  const rx = item.kind === 'memory-door' ? 30 : item.kind === 'bulletin' ? 28 : 22;
  const ry = item.kind === 'memory-door' ? 9 : 8;
  const sy = item.kind === 'memory-door' ? item.y + 5 : item.y + 6;
  ctx.save();
  ctx.globalAlpha *= 0.18;
  ctx.fillStyle = '#38342c';
  ctx.beginPath();
  ctx.ellipse(item.x, sy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDoorHalo(ctx, item, elapsed) {
  const { x, y, accent = '#aeb9c7' } = item;
  const breath = .78 + .22 * Math.sin(elapsed * 1.3);
  const halo = ctx.createRadialGradient(x, y - 34, 8, x, y - 34, 124);
  halo.addColorStop(0, `${accent}54`);
  halo.addColorStop(1, `${accent}00`);
  ctx.save();
  ctx.globalAlpha *= .78 * breath;
  ctx.fillStyle = halo;
  ctx.fillRect(x - 124, y - 158, 248, 248);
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
  ctx.fillStyle = '#8e887b'; ctx.fillRect(13, -13, 3, 4);
  ctx.restore();
  if (item.showLabel) drawLabel(ctx, item.label, x, y - 53, '#2b2d34');
}

function drawMemoryRelic(ctx, x, y, elapsed, player) {
  const levitate = Math.round(Math.sin(elapsed * 1.2) * 2);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + levitate));

  const near = clamp01((190 - Math.hypot(player.x - x, player.y - y)) / 125);
  const breathe = .62 + Math.sin(elapsed * 1.7) * .14 + near * .25;
  const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 82);
  halo.addColorStop(0, `rgba(164,158,188,${.14 * breathe})`);
  halo.addColorStop(1, 'rgba(164,158,188,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(-82, -82, 164, 164);

  ctx.strokeStyle = '#7e839c';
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
  // Mảng sương sáng ấm trôi chậm tạo chiều sâu không gian.
  for (let i = 0; i < 3; i += 1) {
    const fx = x + Math.sin(t * .12 + i * 2.9) * 165 + (i - 1) * 170;
    const fy = y + Math.cos(t * .09 + i * 2.4) * 106 + (i - 1) * 84;
    const fog = ctx.createRadialGradient(fx, fy, 10, fx, fy, 165);
    fog.addColorStop(0, i === 1 ? 'rgba(182,178,214,0.065)' : 'rgba(214,202,178,0.06)');
    fog.addColorStop(1, 'rgba(214,202,178,0)');
    ctx.fillStyle = fog;
    ctx.fillRect(fx - 165, fy - 165, 330, 330);
  }

  // Hạt bụi ánh sáng & phấn ký ức bay lơ lửng 2 tầng.
  const moteColors = ['rgba(188,162,114,', 'rgba(128,154,134,', 'rgba(146,142,188,'];
  for (let i = 0; i < 24; i += 1) {
    const px = x - 440 + ((i * 197 + 53) % 880) + Math.sin(t * .35 + i * 1.4) * 14;
    const py = y - 260 + (((i * 139 + 71) - t * (6 + (i % 3) * 3)) % 520 + 520) % 520;
    const pulse = 0.14 + (Math.sin(t * 1.1 + i * 1.73) + 1) * 0.16;
    const size = i % 4 === 0 ? 3 : 2;
    ctx.fillStyle = `${moteColors[i % 3]}${pulse.toFixed(3)})`;
    ctx.fillRect(Math.round(px), Math.round(py), size, size);
  }
}

function drawMemoryDoor(ctx, item, elapsed) {
  const { x, y, accent = '#aeb9c7', active, opacity, memoryPreview } = item;
  const reveal = smoothstep(opacity);
  const breath = .82 + Math.sin(elapsed * 1.85) * .18;

  ctx.save();
  const halo = ctx.createRadialGradient(x, y - 29, 5, x, y - 29, 120);
  halo.addColorStop(0, `${accent}72`);
  halo.addColorStop(1, `${accent}00`);
  ctx.globalAlpha *= reveal * breath * .44;
  ctx.fillStyle = halo;
  ctx.fillRect(x - 120, y - 149, 240, 240);
  ctx.restore();

  const top = y - 66;
  ctx.fillStyle = '#fffdf8';
  ctx.fillRect(x - 22, top, 44, 72);
  ctx.strokeStyle = active ? '#2b2d34' : '#73706a';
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
  ctx.globalAlpha *= .46 + .24 * breath;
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
    ctx.fillStyle = '#4e5266';
    ctx.fillRect(x - 26, y - 69, 3, 3);
    ctx.fillRect(x + 23, y + 8, 3, 3);
  }
  if (item.showLabel) drawLabel(ctx, item.label, x, top - 21, '#2b2d34');
}

function drawFieldMemory(ctx, x, y) {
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
  ctx.fillStyle = '#fffdf8'; ctx.fillRect(-30, -36, 60, 48);
  ctx.strokeStyle = active ? '#2b2d34' : '#7e7a72'; ctx.lineWidth = 2;
  ctx.strokeRect(-30, -36, 60, 48);
  ctx.fillStyle = '#e4dfd4';
  ctx.fillRect(-21, -28, 14, 18); ctx.fillRect(4, -24, 15, 23);
  ctx.fillRect(-16, -4, 12, 9);
  ctx.fillStyle = '#8b877d';
  ctx.fillRect(-17, -24, 6, 2); ctx.fillRect(7, -20, 8, 2);
  ctx.restore();
  if (item.showLabel) drawLabel(ctx, item.label, x, y - 56, '#2b2d34');
}

function drawMemoryAwakening(ctx, item, elapsed) {
  if (!Number.isFinite(item.awakenedAt)) return;
  const age = elapsed - item.awakenedAt;
  if (age < 0 || age > RIPPLES_LAST) return;
  const t = age / RIPPLES_LAST;
  const centerY = item.y - (item.action?.type === 'enter-world' ? 28 : 12);
  ctx.save();
  ctx.globalAlpha = item.opacity * (1 - smoothstep(t)) * .36;
  ctx.strokeStyle = item.accent ?? '#9a96ab';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(item.x, centerY, 24 + 92 * t, 15 + 60 * t, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawOpeningWhisper(ctx, world, state) {
  const age = state.elapsed;
  if (age > 5.5 || Math.hypot(state.player.x - world.spawn.x, state.player.y - world.spawn.y) > 130) return;
  const alpha = smoothstep((age - .4) / 1.1) * (1 - smoothstep((age - 3.8) / 1.7));
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha * .52;
  ctx.font = '11px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5c5850';
  ctx.fillText('Có những thế giới vẫn đang chờ phía sau từng cánh cửa.', world.spawn.x, world.spawn.y + 108);
  ctx.restore();
}

function drawDistanceMist(ctx, x, y) {
  const radius = 560;
  const fog = ctx.createRadialGradient(x, y, 165, x, y, radius);
  fog.addColorStop(0, 'rgba(243,239,231,0)');
  fog.addColorStop(.68, 'rgba(235,229,218,0.12)');
  fog.addColorStop(1, 'rgba(220,213,200,0.68)');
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
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(d.y, d.x) + Math.PI / 2);
    ctx.drawImage(assets.footprint, -5, -5, 10, 10);
    ctx.restore();
    return;
  }
  ctx.fillStyle = '#7e796e';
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

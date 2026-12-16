import { drawMemoryArt } from '../runtime/memory-art.js';
import { nearestInteractable } from '../game-core.js';
import { drawLabel, drawPlayer } from '../runtime/shared-render.js';

// JOURNEY WORLD — Hành Trình Bậc Thang & Sương Mù Dẫn Đường qua từng Repository của Gtvkun.
// Hyou leo từ chân bậc thang (y=2910) qua 6 chặng ký ức lên tới Đỉnh Hành Trình (y=440).

const LANDINGS = [
  { y: 3000, w: 300, h: 170, title: 'NGƯỠNG CỬA PHÒNG TRẮNG', accent: '#b5afa2' },
  { y: 2620, w: 420, h: 150, title: 'CHẶNG 01 · NHỮNG VIÊN GẠCH ĐẦU TIÊN', accent: '#a29482' },
  { y: 2250, w: 420, h: 150, title: 'CHẶNG 02 · TRÍ TUỆ & DỮ LIỆU', accent: '#7f9580' },
  { y: 1880, w: 440, h: 160, title: 'CHẶNG 03 · THẾ GIỚI 2D PIXEL', accent: '#7ea688' },
  { y: 1510, w: 420, h: 150, title: 'CHẶNG 04 · MÔ PHỎNG SINH THÁI WEBGL', accent: '#648fa3' },
  { y: 1120, w: 540, h: 168, title: 'CHẶNG 05 · FULL-STACK & HỆ THỐNG PHÂN TÁN', accent: '#b08b57' },
  { y: 640,  w: 540, h: 186, title: 'CHẶNG 06 · ĐỈNH HÀNH TRÌNH HIỆN TẠI', accent: '#9791c8' },
  { y: 430,  w: 280, h: 96,  title: 'ĐÀI QUAN SÁT · VẪN ĐANG VIẾT TIẾP', accent: '#8e93a8' },
];

const STAIR_FLIGHTS = [
  { fromY: 2915, toY: 2695, x: 720, w: 124 },
  { fromY: 2545, toY: 2325, x: 720, w: 124 },
  { fromY: 2175, toY: 1960, x: 720, w: 124 },
  { fromY: 1800, toY: 1585, x: 720, w: 124 },
  { fromY: 1435, toY: 1204, x: 720, w: 132 },
  { fromY: 1036, toY: 733,  x: 720, w: 140 },
  { fromY: 547,  toY: 478,  x: 720, w: 104 },
];

function clamp01(v) { return Math.max(0, Math.min(1, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }

export function getJourneyChapterName(playerY) {
  if (playerY > 2800) return 'Ngưỡng Cửa Phòng Trắng';
  if (playerY > 2430) return 'Chặng 01 · Những Viên Gạch Đầu Tiên';
  if (playerY > 2060) return 'Chặng 02 · Trí Tuệ & Dữ Liệu (ML)';
  if (playerY > 1690) return 'Chặng 03 · Ashes of a Dying World';
  if (playerY > 1320) return 'Chặng 04 · HappyFish Abyss WebGL';
  if (playerY > 880)  return 'Chặng 05 · BrewLite & RELIC';
  return 'Chặng 06 · Đỉnh Hành Trình (Eris & ANIMA)';
}

export function renderJourney({ ctx, world, state, assets, moving, animationFrame }) {
  const { player, elapsed } = state;
  const near = nearestInteractable(state);

  // 1. Nền sương trời đổi sắc nhẹ theo độ cao khi Hyou leo lên.
  drawElevationBackdrop(ctx, world, player.y);

  // 2. Các tầng mây sương trôi ở hậu cảnh (trước khi vẽ bậc thang).
  drawDriftingCloudBanks(ctx, player, elapsed, 'back');

  // 3. Vẽ từng nhịp bậc thang đá nối giữa các chiếu nghỉ.
  for (const flight of STAIR_FLIGHTS) {
    drawStairFlight(ctx, flight, player, elapsed);
  }

  // 4. Vẽ từng chiếu nghỉ (terrace) với tên chặng khắc trên sàn đá.
  for (const landing of LANDINGS) {
    drawTerraceLanding(ctx, landing, player, elapsed);
  }

  // 5. Hạt sương dẫn đường trôi nhẹ lên phía trước Hyou.
  drawGuidingMistWisps(ctx, player, elapsed);

  // 6. Vẽ các bia ký ức (monolith) và cánh cửa demo dọc hành trình.
  const interactables = [...(world.exits ?? []), ...(world.props ?? [])];
  for (const item of interactables) {
    const dist = Math.hypot(player.x - item.x, player.y - item.y);
    if (dist > 640) continue;
    const isNear = near?.id === item.id;
    const reveal = clamp01(1 - Math.max(0, dist - 220) / 380);

    ctx.save();
    ctx.globalAlpha = 0.25 + reveal * 0.75;
    drawExhibitShadow(ctx, item);
    if (item.kind === 'memory-door') {
      drawDoorSpill(ctx, item, elapsed, isNear);
      const hasArt = drawMemoryArt(ctx, item, assets, elapsed);
      if (!hasArt) drawFallbackDoor(ctx, item, isNear);
    } else {
      drawRepoMonolith(ctx, item, elapsed, isNear);
    }

    if (isNear || dist < 175) {
      const labelY = item.kind === 'memory-door' ? item.y - 84 : item.y - 72;
      drawLabel(ctx, item.label, item.x, labelY, isNear ? '#1f2127' : '#57544c');
    }
    ctx.restore();
  }

  // 7. Hyou & vòng gợn bước chân trên đá.
  drawPlayerStepJuice(ctx, state, moving);
  drawPlayer(ctx, state, assets, moving, animationFrame);

  // 8. Sương mù tiền cảnh dạt ra hai bên khi Hyou đi tới.
  drawDriftingCloudBanks(ctx, player, elapsed, 'front');
  drawEdgeMistVignette(ctx, player.x, player.y);
}

function drawElevationBackdrop(ctx, world, playerY) {
  const progress = clamp01((2960 - playerY) / 2520);
  // Chuyển sắc mềm từ giấy sương ấm -> xanh sương núi -> vàng hoàng hôn -> tím ánh trăng đỉnh tháp.
  const r = Math.round(lerp(236, 232, progress));
  const g = Math.round(lerp(232, 230, progress));
  const b = Math.round(lerp(223, 242, progress));
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, world.width, world.height);

  // Dải nắng xiên dịu xuyên qua sương.
  ctx.save();
  ctx.fillStyle = 'rgba(255,253,246,0.22)';
  for (let i = 0; i < 3; i += 1) {
    const bx = 420 + i * 260;
    const by = playerY - 380;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + 110, by);
    ctx.lineTo(bx - 90, by + 780);
    ctx.lineTo(bx - 200, by + 780);
    ctx.fill();
  }
  ctx.restore();
}

function drawStairFlight(ctx, flight, player, elapsed) {
  const { fromY, toY, x, w } = flight;
  if (Math.abs((fromY + toY) * 0.5 - player.y) > 720) return;

  const left = x - w / 2;
  const h = fromY - toY;
  const stepH = 14;
  const count = Math.max(4, Math.floor(h / stepH));

  ctx.save();
  // Bóng đổ nền của cầu thang nổi trên biển sương.
  ctx.fillStyle = 'rgba(54,50,44,0.1)';
  ctx.fillRect(left + 7, toY + 6, w, h);

  // Lan can đá mảnh hai bên.
  ctx.fillStyle = '#d5cfc2';
  ctx.fillRect(left - 8, toY, 8, h);
  ctx.fillRect(left + w, toY, 8, h);
  ctx.strokeStyle = '#9a9386';
  ctx.lineWidth = 1;
  ctx.strokeRect(left - 8, toY, 8, h);
  ctx.strokeRect(left + w, toY, 8, h);

  // Từng bậc thang đá có mặt sáng và gờ bóng rõ ràng.
  for (let i = 0; i < count; i += 1) {
    const sy = toY + i * stepH;
    ctx.fillStyle = i % 2 === 0 ? '#faf8f2' : '#f4f0e8';
    ctx.fillRect(left, sy, w, stepH - 3);
    ctx.fillStyle = '#dcd6c9';
    ctx.fillRect(left, sy + stepH - 3, w, 3);
  }

  // Hai chiếc đèn lồng đá nhỏ ở đầu và cuối nhịp thang.
  const glow = 0.72 + 0.28 * Math.sin(elapsed * 2.1 + toY * 0.01);
  for (const ly of [fromY - 8, toY + 8]) {
    for (const lx of [left - 4, left + w + 4]) {
      const halo = ctx.createRadialGradient(lx, ly, 2, lx, ly, 26);
      halo.addColorStop(0, `rgba(242,216,158,${(0.42 * glow).toFixed(2)})`);
      halo.addColorStop(1, 'rgba(242,216,158,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(lx - 26, ly - 26, 52, 52);
      ctx.fillStyle = '#5a554c';
      ctx.fillRect(lx - 3, ly - 3, 6, 6);
      ctx.fillStyle = '#fff3cf';
      ctx.fillRect(lx - 1, ly - 1, 2, 2);
    }
  }
  ctx.restore();
}

function drawTerraceLanding(ctx, landing, player, elapsed) {
  if (Math.abs(landing.y - player.y) > 680) return;
  const cx = 720;
  const left = cx - landing.w / 2;
  const top = landing.y - landing.h / 2;
  const near = clamp01(1 - Math.abs(landing.y - player.y) / 360);

  ctx.save();
  // Bóng chiếu nghỉ trên biển mây.
  ctx.fillStyle = 'rgba(46,42,36,0.1)';
  ctx.fillRect(left + 8, top + 10, landing.w, landing.h);

  // Mặt sàn đá chiếu nghỉ.
  ctx.fillStyle = '#fbf9f4';
  ctx.fillRect(left, top, landing.w, landing.h);
  ctx.fillStyle = '#e2dcd0';
  ctx.fillRect(left, top + landing.h - 6, landing.w, 6);

  // Viền đá kiến trúc & khung trong mảnh.
  ctx.strokeStyle = '#8b8579';
  ctx.lineWidth = 2;
  ctx.strokeRect(left, top, landing.w, landing.h);
  ctx.strokeStyle = 'rgba(139,133,121,0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(left + 10, top + 10, landing.w - 20, landing.h - 20);

  // Quầng màu dịu đặc trưng của chặng khi Hyou bước tới.
  if (near > 0) {
    const aura = ctx.createRadialGradient(cx, landing.y, 12, cx, landing.y, landing.w * 0.48);
    aura.addColorStop(0, `${landing.accent}24`);
    aura.addColorStop(1, `${landing.accent}00`);
    ctx.globalAlpha = near * (0.75 + 0.25 * Math.sin(elapsed * 1.4));
    ctx.fillStyle = aura;
    ctx.fillRect(left, top, landing.w, landing.h);
  }

  // Tên chặng khắc tinh tế trên mặt sàn đá.
  ctx.globalAlpha = 0.42 + near * 0.36;
  ctx.font = '9.5px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#58544b';
  ctx.fillText(landing.title, cx, top + landing.h - 16);
  ctx.restore();
}

function drawRepoMonolith(ctx, item, elapsed, active) {
  const { x, y, accent = '#8b8579' } = item;
  const floatY = Math.round(Math.sin(elapsed * 1.6 + x * 0.02) * 2);

  // Vòng bệ sàn quanh bia ký ức.
  ctx.save();
  ctx.strokeStyle = active ? '#282a30' : accent;
  ctx.lineWidth = active ? 1.5 : 1;
  ctx.globalAlpha *= active ? 0.85 : 0.45;
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 32, 16, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Quầng sáng dịu sau bia ký ức.
  const halo = ctx.createRadialGradient(x, y - 24, 4, x, y - 24, 62);
  halo.addColorStop(0, `${accent}48`);
  halo.addColorStop(1, `${accent}00`);
  ctx.fillStyle = halo;
  ctx.fillRect(x - 62, y - 86, 124, 124);

  // Thân bia đá (Memory Stele) tối giản.
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + floatY));
  ctx.fillStyle = '#fdfcf8';
  ctx.fillRect(-18, -54, 36, 54);
  ctx.strokeStyle = active ? '#1f2127' : '#6c6860';
  ctx.lineWidth = 2;
  ctx.strokeRect(-18, -54, 36, 54);

  // Ô màu ký ức & đường khắc mã nguồn bên trong bia.
  ctx.fillStyle = accent;
  ctx.fillRect(-12, -46, 24, 16);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillRect(-8, -42, 10, 3);
  ctx.fillRect(-8, -36, 15, 2);

  ctx.fillStyle = '#c9c3b6';
  ctx.fillRect(-11, -22, 22, 2);
  ctx.fillRect(-11, -16, 16, 2);
  ctx.fillRect(-11, -10, 19, 2);
  ctx.restore();

  // Đốm sáng nhỏ bay lên từ bia ký ức.
  for (let i = 0; i < 4; i += 1) {
    const phase = (elapsed * 0.48 + i * 0.27) % 1;
    const px = x + Math.sin(elapsed * 1.1 + i * 2.1) * 18;
    const py = y - 10 - phase * 58;
    ctx.fillStyle = accent;
    ctx.save();
    ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.7;
    ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
    ctx.restore();
  }
}

function drawDoorSpill(ctx, item, elapsed, active) {
  const { x, y, accent = '#8fa895' } = item;
  const breath = 0.82 + 0.18 * Math.sin(elapsed * 1.5);
  ctx.save();
  ctx.globalAlpha *= (active ? 0.36 : 0.22) * breath;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(x - 20, y + 4);
  ctx.lineTo(x + 20, y + 4);
  ctx.lineTo(x + 54, y + 58);
  ctx.lineTo(x - 54, y + 58);
  ctx.fill();
  ctx.restore();
}

function drawFallbackDoor(ctx, item, active) {
  const { x, y, accent = '#8fa895' } = item;
  ctx.fillStyle = '#fffdf8';
  ctx.fillRect(x - 22, y - 66, 44, 72);
  ctx.strokeStyle = active ? '#1f2127' : '#6c6860';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 22, y - 66, 44, 72);
  ctx.fillStyle = accent;
  ctx.fillRect(x - 18, y - 62, 36, 64);
}

function drawExhibitShadow(ctx, item) {
  ctx.save();
  ctx.globalAlpha *= 0.16;
  ctx.fillStyle = '#38342c';
  ctx.beginPath();
  ctx.ellipse(item.x, item.y + 5, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGuidingMistWisps(ctx, player, elapsed) {
  // Những đốm sương sáng dẫn đường trôi nhẹ lên trên theo trục cầu thang phía trước Hyou.
  ctx.save();
  for (let i = 0; i < 12; i += 1) {
    const phase = (elapsed * 0.22 + i / 12) % 1;
    const wy = player.y + 80 - phase * 420;
    if (wy < 400 || wy > 3020) continue;
    const wx = 720 + Math.sin(elapsed * 0.8 + i * 1.7) * 34;
    const alpha = Math.sin(phase * Math.PI) * 0.55;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#d8c79e';
    ctx.fillRect(Math.round(wx), Math.round(wy), 3, 3);
  }
  ctx.restore();
}

function drawDriftingCloudBanks(ctx, player, elapsed, layer) {
  const isFront = layer === 'front';
  const count = isFront ? 8 : 10;
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const baseY = Math.floor((player.y - 420) / 140) * 140 + i * 115;
    const drift = Math.sin(elapsed * (isFront ? 0.24 : 0.15) + i * 1.9) * 36;
    // Khi Hyou đến gần cao độ đám mây, sương mù tự dạt nhẹ ra hai bên để mở tầm nhìn.
    const yDist = Math.abs(baseY - player.y);
    const partOffset = (1 - clamp01(yDist / 260)) * 75;
    const cx = 720 + side * (isFront ? 290 + partOffset : 240 + partOffset * 0.6) + drift;
    const r = isFront ? 155 : 190;

    const cloud = ctx.createRadialGradient(cx, baseY, 16, cx, baseY, r);
    cloud.addColorStop(0, isFront ? 'rgba(250,248,242,0.44)' : 'rgba(252,250,245,0.52)');
    cloud.addColorStop(1, 'rgba(250,248,242,0)');
    ctx.fillStyle = cloud;
    ctx.fillRect(cx - r, baseY - r, r * 2, r * 2);
  }
  ctx.restore();
}

function drawPlayerStepJuice(ctx, state, moving) {
  if (!moving) return;
  const phase = (state.elapsed * 2.1) % 1;
  ctx.save();
  ctx.globalAlpha = (1 - phase) * 0.24;
  ctx.strokeStyle = '#7c766a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(state.player.x, state.player.y + 6, 9 + phase * 15, 4 + phase * 7, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawEdgeMistVignette(ctx, x, y) {
  const radius = 560;
  const fog = ctx.createRadialGradient(x, y, 180, x, y, radius);
  fog.addColorStop(0, 'rgba(238,234,226,0)');
  fog.addColorStop(0.72, 'rgba(232,228,220,0.16)');
  fog.addColorStop(1, 'rgba(218,213,204,0.62)');
  ctx.fillStyle = fog;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

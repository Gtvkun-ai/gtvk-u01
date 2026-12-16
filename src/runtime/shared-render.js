import { nearestInteractable } from '../game-core.js';

export function drawGenericInteractables(ctx, world, state) {
  const near = nearestInteractable(state);

  for (const exit of world.exits ?? []) {
    const active = near?.id === exit.id;
    ctx.fillStyle = world.id === 'museum' ? '#fefefe' : 'rgba(255,255,255,0.9)';
    ctx.strokeStyle = active ? '#111412' : '#bdb7aa';
    ctx.lineWidth = active ? 3 : 2;
    ctx.fillRect(exit.x - 21, exit.y - 40, 42, 54);
    ctx.strokeRect(exit.x - 21, exit.y - 40, 42, 54);
    drawLabel(ctx, exit.label, exit.x, exit.y - 52, active ? '#111412' : '#79746a');
  }

  for (const prop of world.props ?? []) {
    const active = near?.id === prop.id;
    if (world.id === 'eris') {
      drawNode(ctx, prop.x, prop.y, prop.label, active);
    } else if (!prop.id.includes('table')) {
      drawLabel(ctx, prop.label, prop.x, prop.y - 28, active ? '#111412' : '#79746a');
    }
  }
}

export function drawPlayer(ctx, state, assets, moving, animationFrame) {
  const useRun = moving && Boolean(assets.hyouRun && assets.hyouRunDiag);
  const { sheet, row, srcFrame } = resolveDirectionSprite(state.player.facing, assets, {
    useRun,
    moving,
    animationFrame,
  });
  const height = state.worldId === 'ashes' ? 38 : 44;
  const width = height * 0.5;
  const destY = Math.round(state.player.y - height + 8);
  const sourceX = srcFrame * 16;
  const sourceY = row * 32;

  ctx.save();
  // Giữ màu xanh nguyên bản của Hyou: đó là điểm màu duy nhất giữa White Space.
  // Bóng đặt TRƯỚC sprite để không che mất bàn chân nhân vật.
  ctx.fillStyle = state.worldId === 'museum' ? 'rgba(35,35,45,0.12)' : 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(state.player.x, state.player.y + 5, height * 0.21, height * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();

  if (sheet) {
    ctx.drawImage(sheet, sourceX, sourceY, 16, 32, Math.round(state.player.x - width / 2), destY, width, height);
  }
  ctx.restore();
}

export function drawNode(ctx, x, y, label, active) {
  ctx.fillStyle = active ? 'rgba(82, 215, 208, 0.2)' : 'rgba(82, 215, 208, 0.08)';
  ctx.strokeStyle = active ? '#e9fffc' : '#52d7d0';
  ctx.lineWidth = active ? 3 : 2;
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawLabel(ctx, label, x, y - 32, active ? '#e9fffc' : '#8de7e2');
}

export function drawDiamond(ctx, x, y, radius, fill, stroke) {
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

export function drawLabel(ctx, text, x, y, color) {
  ctx.save();
  ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function resolveDirectionSprite(facing, assets, { useRun = false, moving = false, animationFrame = 0 } = {}) {
  // Khớp chính xác bảng AtlasTexture 8 hướng từ hyou_body.tscn (Ashes of a Dying World):
  // - run.png / run_4_direction.png: 6 frame mỗi hướng (xs = 0..80), không cần flipX.
  // - walk.png / walk_4_direction.png: 4 frame đứng/đi bộ từng hướng riêng biệt.
  if (useRun) {
    const f = animationFrame % 6;
    switch (facing) {
      case 'down': return { sheet: assets.hyouRun, row: 0, srcFrame: f };
      case 'left': return { sheet: assets.hyouRun, row: 1, srcFrame: f };
      case 'right': return { sheet: assets.hyouRun, row: 2, srcFrame: f };
      case 'up': return { sheet: assets.hyouRun, row: 3, srcFrame: f };
      case 'down_left': return { sheet: assets.hyouRunDiag, row: 0, srcFrame: f };
      case 'down_right': return { sheet: assets.hyouRunDiag, row: 1, srcFrame: f };
      case 'up_left': return { sheet: assets.hyouRunDiag, row: 2, srcFrame: f };
      case 'up_right': return { sheet: assets.hyouRunDiag, row: 3, srcFrame: f };
      default: return { sheet: assets.hyouRun, row: 0, srcFrame: f };
    }
  }
  const f = moving ? (animationFrame % 4) : 0;
  const rev = moving ? (3 - (animationFrame % 4)) : 3;
  switch (facing) {
    case 'down': return { sheet: assets.hyou, row: 0, srcFrame: f };
    case 'left': return { sheet: assets.hyou, row: 1, srcFrame: f };
    case 'right': return { sheet: assets.hyou, row: 2, srcFrame: moving ? [1, 0, 3, 2][f] : 0 };
    case 'up': return { sheet: assets.hyou, row: 3, srcFrame: f };
    case 'down_left': return { sheet: assets.hyouDiag, row: 0, srcFrame: f };
    case 'up_left': return { sheet: assets.hyouDiag, row: 1, srcFrame: f };
    case 'up_right': return { sheet: assets.hyouDiag, row: 2, srcFrame: rev };
    case 'down_right': return { sheet: assets.hyouDiag, row: 3, srcFrame: rev };
    default: return { sheet: assets.hyou, row: 0, srcFrame: 0 };
  }
}

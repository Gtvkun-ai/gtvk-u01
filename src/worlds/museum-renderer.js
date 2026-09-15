import { drawGenericInteractables, drawLabel, drawPlayer } from '../runtime/shared-render.js';

export function renderMuseum({ ctx, world, state, assets, moving, animationFrame }) {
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
  drawLabel(ctx, 'UPDATE', 179, 174, '#44433e');

  drawGenericInteractables(ctx, world, state);
  drawPlayer(ctx, state, assets, moving, animationFrame);
}

// site/js/liquid.js : spring-driven liquid surface shared by the wordmark and the vials
import { range } from './stage.js';

const COLUMNS = 48;

export const createSurface = () => {
  let heights = new Float32Array(COLUMNS);
  const speeds = new Float32Array(COLUMNS);

  const splash = (position, force) => {
    const center = Math.round(position * (COLUMNS - 1));
    range(COLUMNS).forEach((index) => {
      speeds[index] += force * Math.exp(-((index - center) ** 2) / 8);
    });
  };

  const step = (delta) => {
    const next = heights.map((height, index) => {
      const left = heights[Math.max(0, index - 1)];
      const right = heights[Math.min(COLUMNS - 1, index + 1)];
      speeds[index] += ((left + right - 2 * height) * 190 - height * 14 - speeds[index] * 1.5) * delta;
      return height + speeds[index] * delta;
    });
    heights = next;
  };

  // traces the body of liquid below `level` inside the given box
  const trace = (ctx, { x, width, level, bottom, time, swell }) => {
    ctx.beginPath();
    ctx.moveTo(x, bottom);
    heights.forEach((height, index) => {
      const across = index / (COLUMNS - 1);
      const roll = Math.sin(across * 7 + time * 1.9) * swell + Math.sin(across * 13 - time * 2.7) * swell * 0.45;
      ctx.lineTo(x + across * width, Math.min(bottom, level + height + roll));
    });
    ctx.lineTo(x + width, bottom);
    ctx.closePath();
  };

  return { splash, step, trace };
};

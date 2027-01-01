// site/js/vials.js : three vials filled in proportion to the tokens each read costs
import { addScene, clamp, ease, lerp, onceSeen, pointerIn, TAU } from './stage.js';
import { createSurface } from './liquid.js';

const DOSES = [827, 192, 24];
const POUR = 2.4;

export const initVials = (canvas) => {
  const vials = DOSES.map((tokens, index) => ({ tokens, index, surface: createSurface(), lastX: 0 }));
  let poured = -1;
  let clock = 0;

  const boxOf = (index, width, height) => {
    const column = width / DOSES.length;
    const wide = Math.min(column * 0.62, 210);
    return { x: column * (index + 0.5) - wide / 2, top: 14, wide, bottom: height - 20 };
  };

  const glass = (ctx, { x, top, wide, bottom }) => {
    ctx.beginPath();
    ctx.roundRect(x, top, wide, bottom - top, [4, 4, wide * 0.3, wide * 0.3]);
  };

  const drawStream = (ctx, box, level, pouring, time) => {
    if (!pouring) return;
    const middle = box.x + box.wide / 2;
    ctx.fillStyle = '#ff3a55';
    ctx.fillRect(middle - 3 + Math.sin(time * 9), 0, 6, level);
  };

  const drawVial = (ctx, vial, { width, height, time, delta, still }) => {
    const box = boxOf(vial.index, width, height);
    const progress = still ? 1 : clamp((clock - poured) / POUR);
    const share = poured < 0 && !still ? 0 : Math.min(vial.tokens / DOSES[0], ease(progress) * 1.02);
    const level = lerp(box.bottom, box.top + 26, share);
    const pouring = !still && poured >= 0 && progress < 1 && share < vial.tokens / DOSES[0];
    pouring && vial.surface.splash(0.5, 9);
    vial.surface.step(still ? 0 : delta);

    ctx.save();
    glass(ctx, box);
    ctx.fillStyle = '#12090b';
    ctx.fill();
    ctx.clip();
    drawStream(ctx, box, level, pouring, time);
    ctx.fillStyle = '#8c1124';
    vial.surface.trace(ctx, { x: box.x, width: box.wide, level: level - 5, bottom: box.bottom, time: time + 2, swell: still ? 0 : 3 });
    ctx.fill();
    ctx.fillStyle = '#ff3a55';
    vial.surface.trace(ctx, { x: box.x, width: box.wide, level, bottom: box.bottom, time, swell: still ? 0 : 3 });
    ctx.fill();
    drawBubbles(ctx, box, level, time, still);
    ctx.fillStyle = 'rgb(255 255 255 / .14)';
    ctx.fillRect(box.x + box.wide * 0.1, box.top + 20, Math.max(4, box.wide * 0.055), box.bottom - box.top - 70);
    ctx.restore();

    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.roundRect(box.x - 9, box.top - 8, box.wide + 18, 14, 4);
    ctx.fill();
  };

  const drawBubbles = (ctx, box, level, time, still) => {
    if (still) return;
    ctx.fillStyle = 'rgb(255 190 200 / .5)';
    [0.22, 0.4, 0.61, 0.8].forEach((across, index) => {
      const rise = (time * (0.16 + index * 0.05) + across) % 1;
      const y = lerp(box.bottom, level, rise);
      ctx.beginPath();
      ctx.arc(box.x + box.wide * across + Math.sin(time * 2 + index) * 4, y, (1 - rise) * 2 + 1.4, 0, TAU);
      ctx.fill();
    });
  };

  const scene = addScene({ canvas, draw: (ctx, frame) => {
    clock += frame.delta;
    vials.forEach((vial) => drawVial(ctx, vial, frame));
  } });

  canvas.addEventListener('pointermove', (event) => {
    const { x } = pointerIn(canvas, event);
    vials.forEach((vial) => {
      const box = boxOf(vial.index, scene.width, scene.height);
      const inside = x > box.x && x < box.x + box.wide;
      inside && vial.surface.splash((x - box.x) / box.wide, clamp((x - vial.lastX) * 4, -80, 80));
      vial.lastX = x;
    });
  });
  onceSeen(canvas, () => { poured = clock; });
};

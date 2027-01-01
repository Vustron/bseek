// site/js/wordmark.js : BSEEK lettering that fills with blood, sloshes under the pointer and drips
import { addScene, clamp, ease, lerp, pointerIn, range, seeded, TAU } from './stage.js';
import { createSurface } from './liquid.js';

const WORD = 'BSEEK';
const FILL = 0.84;

export const initWordmark = (canvas) => {
  const surface = createSurface();
  const buffer = document.createElement('canvas');
  const paint = buffer.getContext('2d');
  const random = seeded(91);
  let type = { size: 0, width: 0, baseline: 0, top: 0, font: '' };
  let spouts = [];
  let born = 0;
  let lastX = 0;

  // finds where letter ink touches the baseline, so drips only leave real strokes
  const findSpouts = (ratio) => {
    const row = Math.round((type.baseline - 3) * ratio);
    const pixels = paint.getImageData(0, row, buffer.width, 1).data;
    const inked = range(buffer.width).filter((x) => pixels[x * 4 + 3] > 200 && pixels[(x + 6) * 4 + 3] > 200 && pixels[Math.max(0, x - 6) * 4 + 3] > 200);
    return [0.05, 0.19, 0.34, 0.5, 0.63, 0.79, 0.95].map((share, index) => ({
      x: inked[Math.floor(share * (inked.length - 1))] / ratio,
      reach: lerp(0.3, 1, random()),
      wide: lerp(2.6, 5.5, random()),
      period: lerp(3.6, 7.5, random()),
      offset: index * 0.83,
    }));
  };

  const layout = (width, height, ratio) => {
    buffer.width = canvas.width;
    buffer.height = canvas.height;
    paint.setTransform(ratio, 0, 0, ratio, 0, 0);
    paint.font = '100px Anton, Impact, sans-serif';
    const size = Math.min((width - 6) / paint.measureText(WORD).width * 100, height * 0.84);
    const font = `${size}px Anton, Impact, sans-serif`;
    paint.font = font;
    const ink = paint.measureText(WORD);
    type = { size, font, width: ink.width, baseline: ink.actualBoundingBoxAscent + 4, top: 4 };
    paint.fillText(WORD, 2, type.baseline);
    spouts = width ? findSpouts(ratio) : [];
  };

  const drawSpout = (ctx, spout, { height, time, still }) => {
    const cycle = still ? 0.55 : ((time + spout.offset * 2) % spout.period) / spout.period;
    const room = height - type.baseline;
    const stretch = ease(cycle / 0.6) * clamp((1 - cycle) / 0.25);
    const length = room * 0.72 * spout.reach * stretch;
    const tip = type.baseline + length;
    ctx.beginPath();
    ctx.moveTo(spout.x - spout.wide * 1.5, type.baseline - 2);
    ctx.quadraticCurveTo(spout.x - spout.wide * 0.5, type.baseline + 2, spout.x - spout.wide * 0.55, tip);
    ctx.arc(spout.x, tip, spout.wide * 0.8, Math.PI, 0, true);
    ctx.quadraticCurveTo(spout.x + spout.wide * 0.5, type.baseline + 2, spout.x + spout.wide * 1.5, type.baseline - 2);
    ctx.fill();
    const fall = clamp((cycle - 0.6) / 0.28);
    if (still || fall <= 0 || fall >= 1) return;
    ctx.beginPath();
    ctx.ellipse(spout.x, type.baseline + room * 0.72 * spout.reach + fall * fall * room * 1.2, spout.wide * 0.7, spout.wide * (0.9 + fall), 0, 0, TAU);
    ctx.fill();
  };

  const draw = (ctx, frame) => {
    const { width, height, time, delta, still } = frame;
    born ||= time;
    const filled = still ? 1 : ease((time - born) / 2.6);
    const level = lerp(type.baseline, lerp(type.baseline, type.top, FILL), filled);
    surface.step(still ? 0 : delta);

    paint.clearRect(0, 0, width, height);
    paint.globalCompositeOperation = 'source-over';
    paint.font = type.font;
    paint.fillStyle = '#3a0d16';
    paint.fillText(WORD, 2, type.baseline);
    paint.globalCompositeOperation = 'source-atop';
    const blood = paint.createLinearGradient(0, type.top, 0, type.baseline);
    blood.addColorStop(0, '#ff3a55');
    blood.addColorStop(0.45, '#dc1f3a');
    blood.addColorStop(1, '#b3142c');
    paint.fillStyle = '#8c1124';
    surface.trace(paint, { x: 0, width: type.width + 4, level: level - type.size * 0.035, bottom: height, time: time * 0.8 + 2, swell: still ? 2 : type.size * 0.022 });
    paint.fill();
    paint.fillStyle = blood;
    surface.trace(paint, { x: 0, width: type.width + 4, level, bottom: height, time, swell: still ? 2 : type.size * 0.022 });
    paint.fill();

    ctx.drawImage(buffer, 0, 0, width, height);
    ctx.fillStyle = '#b3142c';
    ctx.globalAlpha = filled;
    spouts.forEach((spout) => drawSpout(ctx, spout, frame));
    ctx.globalAlpha = 1;
  };

  canvas.addEventListener('pointermove', (event) => {
    const { x } = pointerIn(canvas, event);
    surface.splash(clamp(x / type.width), clamp((x - lastX) * 5, -110, 110));
    lastX = x;
  });
  canvas.addEventListener('pointerdown', (event) => surface.splash(clamp(pointerIn(canvas, event).x / type.width), 260));

  addScene({ canvas, layout, draw });
  return { exit: () => ({ x: type.width, y: type.baseline * 0.55 }) };
};

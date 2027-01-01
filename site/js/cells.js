// site/js/cells.js : 512 vector dimensions clotting from 8 bits to 1 bit
import { addScene, clamp, ease, isStill, lerp, onceSeen, range, seeded, TAU } from './stage.js';

const COLUMNS = 32;
const ROWS = 16;
const SQUEEZE_SECONDS = 2.6;

export const initCells = (canvas, slider) => {
  const random = seeded(512);
  const bytes = document.getElementById('bytes');
  const note = document.getElementById('bytes-note');
  const grid = range(COLUMNS * ROWS).map((index) => {
    const column = index % COLUMNS;
    const row = Math.floor(index / COLUMNS);
    const wave = Math.sin(column * 0.42 + row * 0.5) * 0.28 + Math.cos(row * 0.9 - column * 0.21) * 0.22;
    return { column, row, value: clamp(0.5 + wave + (random() - 0.5) * 0.6), delay: (column / COLUMNS) * 0.6 + random() * 0.15 };
  });
  let amount = 0;
  let playing = false;

  const report = () => {
    bytes.textContent = Math.round(lerp(520, 80, amount));
    note.textContent = amount > 0.5 ? 'bytes per chunk, in memory' : 'bytes per chunk, on disk';
  };

  const draw = (ctx, { width, height, time, delta, still }) => {
    if (playing) {
      amount = still ? 1 : clamp(amount + delta / SQUEEZE_SECONDS);
      playing = amount < 1;
      slider.value = amount * 100;
      report();
    }
    const pitch = Math.min(width / COLUMNS, height / ROWS);
    grid.forEach(({ column, row, value, delay }) => {
      const clot = ease((amount * 1.0001 - delay) / 0.25);
      const breath = still ? 0 : Math.sin(time * 1.6 + column * 0.3 + row * 0.4) * 0.05 * (1 - clot);
      const level = lerp(value + breath, value > 0.5 ? 1 : 0, clot);
      const radius = pitch * lerp(0.2, 0.46, level);
      ctx.fillStyle = `rgb(${lerp(44, 240, level)} ${lerp(20, 42, level)} ${lerp(25, 72, level)})`;
      ctx.beginPath();
      ctx.arc((column + 0.5) * pitch, (row + 0.5) * pitch, radius, 0, TAU);
      ctx.fill();
    });
  };

  const scene = addScene({ canvas, draw });
  slider.addEventListener('input', () => {
    playing = false;
    amount = slider.value / 100;
    scene.dirty = true;
    report();
  });
  onceSeen(canvas, () => {
    playing = slider.value === '0' && !isStill();
  }, 0.6);
};

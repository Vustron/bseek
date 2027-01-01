// site/js/signature.js : writes Vustron's brush signature in blood, hovering writes it again
import { onceSeen } from './stage.js';

// where the brush strokes end: x, y, length and width of each run of blood, in signature units
const RUNS = [
  [82, 296, 104, 7],
  [248, 268, 128, 9],
  [488, 246, 86, 6],
  [655, 222, 66, 5],
  [730, 232, 118, 8],
  [896, 196, 92, 6],
];
const WRITE_MS = 1900;

const runPath = ([x, y, long, wide], index) => {
  const neck = wide * 0.42;
  const shape = `M${x - wide} ${y}Q${x - neck} ${y + 8} ${x - neck} ${y + long * 0.6}C${x - neck} ${y + long * 0.8} ${x - wide * 0.8} ${y + long} ${x} ${y + long}C${x + wide * 0.8} ${y + long} ${x + neck} ${y + long * 0.8} ${x + neck} ${y + long * 0.6}Q${x + neck} ${y + 8} ${x + wide} ${y}Z`;
  const style = `--rest:${0.5 + (index % 3) * 0.2};--time:${5 + (index % 4) * 0.9}s;--wait:${((index * 0.7) % 2.1).toFixed(1)}s`;
  return `<path d="${shape}" style="${style}"/>`;
};

export const initSignature = (signature, drips) => {
  let written = 0;
  drips.innerHTML = RUNS.map(runPath).join('');

  const write = () => {
    written = performance.now();
    signature.classList.remove('signed');
    signature.getBoundingClientRect();
    signature.classList.add('signed');
  };

  onceSeen(signature, write, 0.5);
  signature.closest('a').addEventListener('pointerenter', () => performance.now() - written > WRITE_MS && write());
};

// site/js/fusion.js : reciprocal rank fusion, drawn as blood running from two lists into one
import { addScene, range, TAU } from './stage.js';
import { rankings } from './data.js';

const K = 60;
const worth = (rank) => Math.floor(100000 / (K + rank));
const scoreOf = (symbol) => ['lex', 'sem'].map((list) => rankings[list].indexOf(symbol) + 1).filter(Boolean).map(worth);
const sum = (values) => values.reduce((total, value) => total + value, 0);

export const initFusion = (container, canvas) => {
  const fused = rankings.lex.map((symbol) => ({ symbol, parts: scoreOf(symbol) })).sort((a, b) => sum(b.parts) - sum(a.parts));
  const listOf = (name) => container.querySelector(`[data-list=${name}] ol`);
  let links = [];
  let active = null;

  const breakable = (symbol) => symbol.replaceAll('_', '_<wbr>');
  const plain = (symbol, index) => `<li data-symbol="${symbol}"><span>${index + 1}. ${breakable(symbol)}</span><span>${worth(index + 1)}</span></li>`;
  listOf('lex').innerHTML = rankings.lex.map(plain).join('');
  listOf('sem').innerHTML = rankings.sem.map(plain).join('');
  listOf('fused').innerHTML = fused.map(({ symbol, parts }) => `<li data-symbol="${symbol}"><span>${symbol}</span><b>${sum(parts)}</b><small>${parts.join(' + ')}</small></li>`).join('');

  const layout = () => {
    const home = container.getBoundingClientRect();
    const rows = [...container.querySelectorAll('.list:not(.fused) li')];
    links = rows.flatMap((row) => {
      const goal = listOf('fused').querySelector(`[data-symbol="${row.dataset.symbol}"]`);
      if (!goal) return [];
      const from = row.getBoundingClientRect();
      const to = goal.getBoundingClientRect();
      const stacked = to.top > from.bottom && to.left <= from.right;
      const a = stacked ? { x: from.left + from.width / 2, y: row.parentElement.getBoundingClientRect().bottom } : { x: from.right, y: from.top + from.height / 2 };
      const b = stacked ? { x: from.left + from.width / 2, y: to.top } : { x: to.left, y: to.top + to.height / 2 };
      const shift = ({ x, y }) => ({ x: x - home.left, y: y - home.top });
      return [{ symbol: row.dataset.symbol, a: shift(a), b: shift(b), stacked }];
    });
  };

  const controls = ({ a, b, stacked }) => (stacked
    ? [{ x: a.x, y: (a.y + b.y) / 2 }, { x: b.x, y: (a.y + b.y) / 2 }]
    : [{ x: (a.x + b.x) / 2, y: a.y }, { x: (a.x + b.x) / 2, y: b.y }]);

  const pointOn = (link, t) => {
    const [c, d] = controls(link);
    const s = 1 - t;
    const mix = (axis) => s ** 3 * link.a[axis] + 3 * s * s * t * c[axis] + 3 * s * t * t * d[axis] + t ** 3 * link.b[axis];
    return { x: mix('x'), y: mix('y') };
  };

  const drawLink = (ctx, link, { time, still }) => {
    const [c, d] = controls(link);
    const lit = link.symbol === active;
    ctx.globalAlpha = active && !lit ? 0.25 : 1;
    ctx.strokeStyle = lit ? '#ff3a55' : '#7d1a2b';
    ctx.lineWidth = lit ? 7 : 3.5;
    ctx.beginPath();
    ctx.moveTo(link.a.x, link.a.y);
    ctx.bezierCurveTo(c.x, c.y, d.x, d.y, link.b.x, link.b.y);
    ctx.stroke();
    ctx.fillStyle = lit ? '#ffd3da' : '#ff3a55';
    still || range(3).forEach((index) => {
      const t = (time * 0.38 + index / 3 + link.a.y * 0.013) % 1;
      const point = pointOn(link, t * t * (3 - 2 * t));
      ctx.beginPath();
      ctx.arc(point.x, point.y, 4.4 - Math.abs(t - 0.5) * 3, 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  };

  const scene = addScene({ canvas, layout, draw: (ctx, frame) => links.forEach((link) => drawLink(ctx, link, frame)) });

  const light = (symbol) => {
    active = fused.some((row) => row.symbol === symbol) ? symbol : null;
    container.querySelectorAll('li').forEach((row) => row.classList.toggle('on', row.dataset.symbol === active));
    scene.dirty = true;
  };
  container.addEventListener('pointerover', (event) => light(event.target.closest('li')?.dataset.symbol));
  container.addEventListener('pointerleave', () => light(null));
};

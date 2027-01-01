// site/js/veins.js : the repository drawn as a vascular tree, with searches sent through it as blood
import { addScene, clamp, ease, lerp, pointerIn, range, seeded, TAU } from './stage.js';
import { files, queries } from './data.js';

const SAMPLES = 22;
const CELLS = 130;
const TRAVEL = 1.25;
const HIT_ROOM = 2.8;
const baseName = (path) => path.split('/').pop();
const kilobytes = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

// folds paths into nodes, children keep the repository order
const buildTree = () => {
  const nodes = new Map([['', { path: '', depth: 0, children: [] }]]);
  const link = (path) => {
    const known = nodes.get(path);
    if (known) return known;
    const parent = link(path.split('/').slice(0, -1).join('/'));
    const node = { path, parent, depth: parent.depth + 1, children: [] };
    parent.children.push(node);
    nodes.set(path, node);
    return node;
  };
  files.forEach(({ path, bytes }) => Object.assign(link(path), { bytes }));
  return [...nodes.values()];
};

const nodes = buildTree();
const root = nodes[0];
const gather = (node) => (node.children.length ? node.children.flatMap(gather) : [node]);
const leaves = gather(root);
const branches = nodes.filter((node) => node.parent);
nodes.forEach((node) => { node.load = gather(node).length; });
const hitPaths = new Set(queries.flatMap(({ hits }) => hits.map(([path]) => path)));
const lineage = (node) => (node.parent ? [...lineage(node.parent), node] : []);

const heartbeat = (time) => {
  const phase = (time % 1.6) / 1.6;
  return Math.exp(-(((phase - 0.1) / 0.05) ** 2)) + 0.6 * Math.exp(-(((phase - 0.27) / 0.06) ** 2));
};

export const initVeins = (canvas, tip, wordmark) => {
  const backdrop = document.createElement('canvas');
  const still = backdrop.getContext('2d');
  const random = seeded(4242);
  const cells = range(CELLS).map(() => ({ leaf: leaves[Math.floor(random() * leaves.length)], at: random(), speed: lerp(0.1, 0.22, random()), drift: random() * 2 - 1, size: lerp(1.3, 2.7, random()) }));
  let region = {};
  let wanted = [];
  let sent = -9;
  let clock = 0;
  let hover = null;

  const measure = (width, height) => {
    const box = canvas.getBoundingClientRect();
    const word = document.getElementById('wordmark').getBoundingClientRect();
    const { x, y } = wordmark.exit();
    const tall = innerWidth <= 1100;
    const copy = document.querySelector('.hero-copy').getBoundingClientRect().bottom - box.top;
    return tall
      ? { tall, width, height, from: { x: width * 0.5, y: copy + 26 }, start: 22, end: width - 22, deep: copy + 405 }
      : { tall, width, height, from: { x: word.left - box.left + x - 4, y: word.top - box.top + y }, start: 34, end: height - 34, deep: width - 44 };
  };

  // along runs away from the heart, across runs over the leaves
  const place = (along, across) => {
    const { tall, from, start, end, deep } = region;
    const side = lerp(start, end, across);
    return tall ? { x: side, y: lerp(from.y, deep, along) } : { x: lerp(from.x, deep, along), y: side };
  };

  const sampleBranch = (node) => {
    const a = node.parent.point;
    const b = node.point;
    const bend = (random() - 0.5) * 22;
    const c = region.tall ? { x: a.x + bend, y: lerp(a.y, b.y, 0.55) } : { x: lerp(a.x, b.x, 0.5), y: a.y + bend };
    const d = region.tall ? { x: b.x - bend, y: lerp(a.y, b.y, 0.5) } : { x: lerp(a.x, b.x, 0.5), y: b.y - bend };
    return range(SAMPLES + 1).map((index) => {
      const t = index / SAMPLES;
      const s = 1 - t;
      const mix = (axis) => s ** 3 * a[axis] + 3 * s * s * t * c[axis] + 3 * s * t * t * d[axis] + t ** 3 * b[axis];
      return { x: mix('x'), y: mix('y') };
    });
  };

  const girth = (node) => 0.9 + Math.sqrt(node.load) * (region.tall ? 1.15 : 1.75);

  // one tapered stroke from the parent's width to the node's own
  const strokeBranch = (ctx, node, extra = 0, until = 1) => {
    const wide = node.parent === root ? girth(node) * 1.5 : Math.min(girth(node.parent), girth(node) * 2.2);
    const last = Math.ceil(until * SAMPLES);
    node.line.slice(0, last).forEach((point, index) => {
      const next = node.line[index + 1];
      ctx.lineWidth = lerp(wide, girth(node), index / SAMPLES) + extra;
      ctx.beginPath();
      ctx.moveTo(point.x, point.y);
      ctx.lineTo(next.x, next.y);
      ctx.stroke();
    });
  };

  const sprout = (ctx, point, angle, length) => {
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    range(7).reduce((at) => {
      const turn = at.angle + (random() - 0.5) * 1.1;
      const next = { x: at.x + Math.cos(turn) * length / 7, y: at.y + Math.sin(turn) * length / 7, angle: turn };
      ctx.lineTo(next.x, next.y);
      return next;
    }, { ...point, angle });
    ctx.stroke();
  };

  const paintBackdrop = (ratio) => {
    backdrop.width = canvas.width;
    backdrop.height = canvas.height;
    still.setTransform(ratio, 0, 0, ratio, 0, 0);
    still.lineCap = 'round';
    still.lineWidth = 0.8;
    still.strokeStyle = '#3a141c';
    branches.forEach((node) => range(3).forEach(() => {
      const point = node.line[4 + Math.floor(random() * (SAMPLES - 6))];
      sprout(still, point, random() * TAU, lerp(18, region.tall ? 40 : 78, random()));
    }));
    still.strokeStyle = '#4b121e';
    branches.forEach((node) => strokeBranch(still, node, 1.6));
    still.strokeStyle = '#7d1a2b';
    branches.forEach((node) => strokeBranch(still, node, -0.6));
  };

  const layout = (width, height, ratio) => {
    region = measure(width, height);
    root.point = region.from;
    // files that recorded searches hit get extra room and alternate in depth, so their drops never collide
    const rooms = leaves.map((leaf) => (hitPaths.has(leaf.path) ? HIT_ROOM : 1));
    const total = rooms.reduce((sum, room) => sum + room, 0);
    let used = 0;
    let hit = 0;
    leaves.forEach((leaf, index) => {
      const across = (used + rooms[index] / 2) / total;
      const reach = hitPaths.has(leaf.path) ? [1, 0.8][hit++ % 2] : lerp(0.8, 1, random());
      used += rooms[index];
      const lung = 0.66 + 0.34 * Math.sin(Math.PI * across);
      const along = lung * reach * (leaf.depth === 1 ? 0.72 : 1);
      leaf.across = across;
      leaf.radius = 1.8 + Math.sqrt(leaf.bytes) / (region.tall ? 62 : 40);
      leaf.point = place(along, across);
    });
    branches.filter((node) => node.children.length).forEach((node) => {
      const own = gather(node);
      const across = own.reduce((sum, leaf) => sum + leaf.across, 0) / own.length;
      node.point = place([0, 0.24, 0.5][node.depth] ?? 0.6, lerp(0.5, across, 0.92));
    });
    branches.forEach((node) => { node.line = sampleBranch(node); });
    leaves.forEach((leaf) => { leaf.route = lineage(leaf).flatMap((node) => node.line); });
    paintBackdrop(ratio);
  };

  const along = (route, at) => route[Math.min(route.length - 1, Math.floor(at * route.length))];

  const drawCells = (ctx, { time, delta }) => {
    const push = 0.5 + heartbeat(time) * 2.2;
    ctx.fillStyle = '#ff5068';
    cells.forEach((cell) => {
      cell.at = (cell.at + cell.speed * push * delta) % 1;
      const point = along(cell.leaf.route, cell.at);
      const sway = cell.drift * (1 - cell.at) * 4;
      ctx.beginPath();
      ctx.ellipse(point.x + sway, point.y + sway, cell.size, cell.size * 0.66, cell.at * 9, 0, TAU);
      ctx.fill();
    });
  };

  // blood front moves from the heart outward, rank by rank
  const progressOf = (rank) => clamp((clock - sent - rank * 0.16) / TRAVEL);

  const drawRush = (ctx, match, moving) => {
    const path = lineage(match.leaf);
    const front = ease(progressOf(match.first)) * path.length;
    ctx.lineCap = 'round';
    path.forEach((node, index) => {
      const until = clamp(front - index);
      ctx.strokeStyle = '#4a0f1c';
      strokeBranch(ctx, node, 9, until);
      ctx.strokeStyle = '#f02a48';
      strokeBranch(ctx, node, 0.4, until);
    });
    if (!moving) return;
    ctx.fillStyle = '#ffd3da';
    range(7).forEach((index) => {
      const at = ((clock * 0.42 + index / 7) % 1) * clamp(front / path.length);
      const point = along(match.leaf.route, at);
      ctx.beginPath();
      ctx.arc(point.x, point.y, 1.7, 0, TAU);
      ctx.fill();
    });
  };

  const drawDrop = (ctx, match, moving) => {
    const grown = ease((clock - sent - match.first * 0.16 - TRAVEL * 0.8) / 0.5);
    if (grown <= 0) return;
    const { x, y } = match.leaf.point;
    const beat = moving ? heartbeat(clock) : 0;
    const radius = lerp(match.leaf.radius, Math.max(region.tall ? 11 : 13, match.leaf.radius * 1.4), grown) + beat * 1.6;
    const ring = (clock * 0.55 + match.first * 0.2) % 1;
    ctx.strokeStyle = `rgb(255 80 104 / ${moving ? (1 - ring) * 0.7 : 0.35})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, radius + 4 + (moving ? ring * 24 : 6), 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#ff3a55';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.font = '600 14px "Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = grown;
    ctx.fillText(match.first + 1, x, y + 1);
    region.tall || drawLabel(ctx, match, radius);
    ctx.globalAlpha = 1;
  };

  const drawLabel = (ctx, match, radius) => {
    const text = baseName(match.leaf.path);
    const wide = ctx.measureText(text).width + 14;
    const x = match.leaf.point.x - radius - wide - 10;
    ctx.fillStyle = 'rgb(9 9 9 / .88)';
    ctx.fillRect(x, match.leaf.point.y - 13, wide, 26);
    ctx.fillStyle = '#f2f2f2';
    ctx.fillText(text, x + wide / 2, match.leaf.point.y + 1);
  };

  const draw = (ctx, frame) => {
    const moving = !frame.still;
    clock = moving ? clock + frame.delta : sent + 9;
    ctx.globalAlpha = wanted.length ? 0.75 : 1;
    ctx.drawImage(backdrop, 0, 0, frame.width, frame.height);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#a81c31';
    leaves.forEach((leaf) => {
      ctx.beginPath();
      ctx.arc(leaf.point.x, leaf.point.y, leaf.radius + (leaf === hover ? 4 : 0), 0, TAU);
      ctx.fill();
    });
    moving && drawCells(ctx, { time: clock, delta: frame.delta });
    wanted.forEach((match) => drawRush(ctx, match, moving));
    wanted.forEach((match) => drawDrop(ctx, match, moving));
  };

  const scene = addScene({ canvas, layout, draw });

  canvas.parentElement.addEventListener('pointermove', (event) => {
    const at = pointerIn(canvas, event);
    const near = leaves.map((leaf) => ({ leaf, gap: Math.hypot(leaf.point.x - at.x, leaf.point.y - at.y) })).sort((a, b) => a.gap - b.gap)[0];
    hover = near.gap < 20 ? near.leaf : null;
    scene.dirty = true;
    tip.hidden = !hover;
    if (!hover) return;
    tip.textContent = `${hover.path}, ${kilobytes(hover.bytes)}`;
    const left = clamp(hover.point.x - tip.offsetWidth / 2, 8, scene.width - tip.offsetWidth - 8);
    tip.style.translate = `${left}px ${Math.max(4, hover.point.y - 48)}px`;
  });
  canvas.parentElement.addEventListener('pointerleave', () => { tip.hidden = true; hover = null; });

  // several hits can share one file, the drop carries the best rank
  const seek = (hits) => {
    const paths = hits.map(([path]) => path);
    wanted = leaves.filter((leaf) => paths.includes(leaf.path)).map((leaf) => ({ leaf, first: paths.indexOf(leaf.path) }));
    sent = clock;
    scene.dirty = true;
  };
  return { seek };
};

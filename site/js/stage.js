// site/js/stage.js : shared canvas ticker, pause switch and math helpers

export const TAU = Math.PI * 2;
export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const lerp = (from, to, amount) => from + (to - from) * amount;
export const ease = (amount) => 1 - (1 - clamp(amount)) ** 3;
export const range = (count) => Array.from({ length: count }, (_, index) => index);

// repeatable pseudo-random numbers keep the drawings identical on every visit
export const seeded = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const scenes = new Set();
let paused = reduced.matches;
let previous = 0;

export const isStill = () => paused;

const fit = (scene) => {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const { clientWidth: width, clientHeight: height } = scene.canvas;
  Object.assign(scene, { width, height, dirty: true });
  scene.canvas.width = Math.round(width * ratio);
  scene.canvas.height = Math.round(height * ratio);
  scene.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  scene.layout?.(width, height, ratio);
};

const paint = (scene, time, delta) => {
  scene.dirty = false;
  scene.ctx.clearRect(0, 0, scene.width, scene.height);
  scene.draw(scene.ctx, { width: scene.width, height: scene.height, time, delta, still: paused });
};

const tick = (now) => {
  const delta = Math.min((now - previous) / 1000, 0.05);
  previous = now;
  [...scenes]
    .filter((scene) => scene.visible && scene.width && (!paused || scene.dirty))
    .forEach((scene) => paint(scene, now / 1000, delta));
  requestAnimationFrame(tick);
};

const resizer = new ResizeObserver((entries) => entries.forEach(({ target }) => fit(target.scene)));
const watcher = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
  target.scene.visible = isIntersecting;
  target.scene.dirty = true;
}), { rootMargin: '80px' });

// a scene is { canvas, layout?(w, h, ratio), draw(ctx, frame) }
export const addScene = (scene) => {
  scene.ctx = scene.canvas.getContext('2d');
  scene.canvas.scene = scene;
  scenes.add(scene);
  fit(scene);
  resizer.observe(scene.canvas);
  watcher.observe(scene.canvas);
  return scene;
};

export const refit = () => scenes.forEach(fit);

export const setStill = (value) => {
  paused = value;
  document.documentElement.classList.toggle('still', value);
  scenes.forEach((scene) => { scene.dirty = true; });
  dispatchEvent(new CustomEvent('stillchange'));
};

// runs once when the element is first well inside the viewport
export const onceSeen = (element, callback, threshold = 0.35) => {
  const observer = new IntersectionObserver((entries) => {
    const seen = entries.some((entry) => entry.isIntersecting);
    seen && (observer.disconnect(), callback());
  }, { threshold });
  observer.observe(element);
};

export const pointerIn = (canvas, event) => {
  const box = canvas.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
};

reduced.addEventListener('change', (event) => setStill(event.matches));
setStill(paused);
requestAnimationFrame(tick);

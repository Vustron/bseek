// site/js/console.js : types a recorded search, sends it into the veins and lists the hits
import { isStill, onceSeen, range } from './stage.js';
import { queries } from './data.js';

const TYPE_MS = 26;
const HOLD_MS = 7500;

export const initConsole = (veins) => {
  const typed = document.getElementById('typed');
  const hits = document.getElementById('hits');
  const chips = document.getElementById('queries');
  let timers = [];
  let active = 0;

  const later = (callback, delay) => timers.push(setTimeout(callback, delay));

  const list = (query) => {
    hits.replaceChildren(...query.hits.map(([path, lines, symbol], index) => {
      const row = document.createElement('li');
      const rank = Object.assign(document.createElement('b'), { textContent: index + 1 });
      const name = Object.assign(document.createElement('span'), { textContent: symbol });
      const where = Object.assign(document.createElement('i'), { textContent: `${path.split('/').pop()}:${lines}` });
      row.append(rank, name, where);
      return row;
    }));
  };

  const run = (index, auto) => {
    const query = queries[index];
    const still = isStill();
    const typing = still ? 0 : query.text.length * TYPE_MS;
    active = index;
    timers.forEach(clearTimeout);
    timers = [];
    [...chips.children].forEach((chip, place) => chip.setAttribute('aria-pressed', place === index));
    list(query);
    typed.textContent = still ? query.text : '';
    still || range(query.text.length).forEach((at) => later(() => { typed.textContent = query.text.slice(0, at + 1); }, at * TYPE_MS));
    later(() => veins.seek(query.hits), typing);
    [...hits.children].forEach((row, place) => later(() => row.classList.add('in'), still ? 0 : typing + 1050 + place * 160));
    auto && !still && later(() => run((index + 1) % queries.length, true), typing + HOLD_MS);
  };

  chips.replaceChildren(...queries.map(({ text }, index) => {
    const chip = Object.assign(document.createElement('button'), { type: 'button', textContent: text });
    chip.addEventListener('click', () => run(index, false));
    return chip;
  }));
  addEventListener('stillchange', () => run(active, false));
  onceSeen(chips.closest('.hero'), () => run(0, true), 0.05);
};

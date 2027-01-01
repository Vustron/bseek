// site/js/race.js : search times replayed as bars that stop when each tool finishes
import { clamp, isStill, onceSeen } from './stage.js';
import { races } from './data.js';
import { initTabs } from './tabs.js';

const SLOWDOWN = 5;

export const initRace = () => {
  const lanes = document.getElementById('lanes');
  const note = document.getElementById('race-note');
  let current = races[0];
  let frame = 0;

  const show = (elapsed) => {
    const longest = Math.max(...current.lanes.map(([, ms]) => ms));
    current.lanes.forEach(([, ms, label], index) => {
      const lane = lanes.children[index];
      lane.querySelector('.fill').style.width = `${clamp(elapsed / longest, 0, ms / longest) * 100}%`;
      lane.querySelector('b').textContent = elapsed >= ms ? label : `${Math.round(elapsed)} ms`;
    });
    return elapsed < longest;
  };

  const start = () => {
    cancelAnimationFrame(frame);
    if (isStill()) return show(Infinity);
    const began = performance.now();
    const step = (now) => {
      const running = show(Math.max(0, now - began) / SLOWDOWN);
      running && (frame = requestAnimationFrame(step));
    };
    frame = requestAnimationFrame(step);
  };

  const pick = (race) => {
    current = race;
    note.textContent = race.note;
    lanes.innerHTML = race.lanes.map(([name]) => `<div class="lane"><span>${name}</span><b></b><div class="track"><div class="fill"></div></div></div>`).join('');
    start();
  };

  initTabs(document.getElementById('race-tabs'), races, pick);
  cancelAnimationFrame(frame);
  show(Infinity);
  onceSeen(lanes, start);
  document.getElementById('race-again').addEventListener('click', start);
};

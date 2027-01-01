// site/js/main.js : starts every section once the fonts used by the canvases are ready
import { installs, organs, tools } from './data.js';
import { isStill, refit, setStill } from './stage.js';
import { initCells } from './cells.js';
import { initConsole } from './console.js';
import { initDrips } from './drips.js';
import { initFusion } from './fusion.js';
import { initRace } from './race.js';
import { initSignature } from './signature.js';
import { initTabs } from './tabs.js';
import { initVeins } from './veins.js';
import { initVials } from './vials.js';
import { initWordmark } from './wordmark.js';

const byId = (id) => document.getElementById(id);

const initMotion = () => {
  const button = byId('motion');
  const label = () => { button.textContent = isStill() ? 'play motion' : 'pause motion'; };
  button.addEventListener('click', () => setStill(!isStill()));
  addEventListener('stillchange', label);
  label();
};

const initOrgans = () => {
  const largest = organs[0][1];
  const size = (bytes) => (bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`);
  byId('organs').innerHTML = organs.map(([name, bytes, role]) => `<div class="organ" style="--size:${(bytes / largest) * 100}%"><b>${name}</b><i>${size(bytes)}</i><span>${role}</span></div>`).join('');
};

const initTools = () => {
  const show = ({ cmd, out }) => {
    byId('tool-cmd').textContent = cmd;
    byId('tool-out').replaceChildren(...out.split('\n').map((text, index) => {
      const line = Object.assign(document.createElement('span'), { textContent: text || ' ' });
      line.style.setProperty('--i', index);
      return line;
    }));
  };
  initTabs(byId('tool-tabs'), tools, show, ({ name, about }) => `<b>${name}</b><span>${about}</span>`);
};

const initInstall = () => {
  const code = byId('install-code');
  const status = byId('copied');
  let timer = 0;
  const report = (text) => {
    clearTimeout(timer);
    status.textContent = text;
    timer = setTimeout(() => { status.textContent = ''; }, 2000);
  };
  initTabs(byId('install-tabs'), installs, (install) => {
    code.textContent = install.code;
    byId('install-note').textContent = install.note;
  });
  byId('copy').addEventListener('click', () => navigator.clipboard.writeText(code.textContent).then(() => report('copied'), () => report('copy failed')));
};

const start = () => {
  const wordmark = initWordmark(byId('wordmark'));
  initConsole(initVeins(byId('veins'), byId('vein-tip'), wordmark));
  initVials(byId('vials'));
  initFusion(byId('fusion'), byId('streams'));
  initCells(byId('cells'), byId('squeeze'));
  initSignature(byId('signature'), byId('signature-drips'));
  document.fonts.ready.then(refit);
};

initMotion();
initOrgans();
initTools();
initInstall();
initDrips(byId('drips'));
initRace();
Promise.allSettled([document.fonts.load('40px Anton'), document.fonts.load('600 14px "Plex Mono"')]).then(start);

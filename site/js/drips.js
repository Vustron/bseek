// site/js/drips.js : drips hanging from the red band, CSS scroll timelines stretch them
import { lerp, range, seeded } from './stage.js';

export const initDrips = (svg) => {
  const random = seeded(77);
  const count = 17;
  svg.innerHTML = range(count).map((index) => {
    const x = ((index + 0.2 + random() * 0.6) / count) * 1200;
    const wide = lerp(7, 19, random());
    const long = lerp(28, 158, random() ** 1.5);
    return `<path d="M${x - wide * 2.6} 0C${x - wide} 2 ${x - wide * 0.7} 14 ${x - wide * 0.55} ${long * 0.5}C${x - wide * 0.5} ${long * 0.75} ${x - wide * 0.9} ${long} ${x} ${long}C${x + wide * 0.9} ${long} ${x + wide * 0.5} ${long * 0.75} ${x + wide * 0.55} ${long * 0.5}C${x + wide * 0.7} 14 ${x + wide} 2 ${x + wide * 2.6} 0Z"/>`;
  }).join('');
};

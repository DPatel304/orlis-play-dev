/* The clean look's brand pieces (decision 0045), each made in one place:
   - the two squares: a blue square lower left and a violet one upper right, tilted a little (no face, no cube);
   - the wordmark "Orlis Play", "Play" in the blue to violet gradient;
   - the frosted Home pill that takes the logo's place on every screen but Home;
   - the launch scene: the logo whose two cubes hop in, the glow, the ring and the sparks (ui/launch.js plays it when a game is picked);
   - the small icon set the menus share (line and fill icons in currentColor, no emoji).
   Colours live in style.css (--blue, --violet, --grad); nothing here carries a colour code. */
import { button, onPick } from './cursor.js';
import { h } from './screens.js';
import { sfx } from '../audio/sound.js';
import { assets } from '../games/assets/index.js';
import { color } from '../games/assets/palette.js';

/* the two squares as an inline SVG (fills come from the .sq-b and .sq-v classes) */
export const twoSquares = (cls = 'lm') =>
  `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><rect class="sq-b" x="4" y="40" width="56" height="56" rx="15"/>` +
  `<g transform="rotate(10 66 34)"><rect class="sq-v" x="40" y="8" width="52" height="52" rx="14"/></g></svg>`;

/* the mark and the wordmark, as one element: a span you can size with font-size */
export function logo({ size = null, light = false } = {}){
  const el = h('span', 'lg' + (light ? ' light' : ''), `${twoSquares()}<b>Orlis <i>Play</i></b>`);
  if (size) el.style.fontSize = size;
  return el;
}

const ICONS = {
  house: '<path d="M3.4 11.6 12 4l8.6 7.6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10.4V19a1 1 0 0 0 1 1h3.4v-5h3.2v5H17a1 1 0 0 0 1-1v-8.6" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  play: '<path d="M7.2 4.6v14.8L19 12z" fill="currentColor" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>',
  again: '<path d="M19 12a7 7 0 1 1-2.1-5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M19.6 3.6v4.8h-4.8" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
  down: '<path d="M4 8.5l8 8 8-8" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
  up: '<path d="M4 15.5l8-8 8 8" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
  gear: '<circle cx="12" cy="12" r="5.6" fill="none" stroke="currentColor" stroke-width="2.6"/><g stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.5 1.5M17.1 17.1l1.5 1.5M5.4 18.6l1.5-1.5M17.1 6.9l1.5-1.5"/></g>',
  person: '<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M4 20c1-4.4 4-6 8-6s7 1.6 8 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  out: '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  get: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
  back: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  /* painted-look line icons for Create Pro's cards and the no-slots screen (no emoji) */
  link: '<path d="M10 14a4.2 4.2 0 0 0 6 0l3-3a4.2 4.2 0 0 0-6-6l-1 1M14 10a4.2 4.2 0 0 0-6 0l-3 3a4.2 4.2 0 0 0 6 6l1-1" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  hammer: '<path d="M14 6l4 4M5 19l8.5-8.5M11 4l4-1 6 6-1 4-4 1-5-5z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  tv: '<rect x="3" y="5" width="18" height="12.5" rx="2.4" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M8 21h8M12 17.5V21" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  key: '<circle cx="8" cy="15" r="4.2" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M11 12l9-9M17 6l3 3M14 9l2.4 2.4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  slot: '<rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-dasharray="3.4 3.4"/><path d="M12 8.6v6.8M8.6 12h6.8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  clock: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M12 7.4V12l3.2 2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  plus: '<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  pencil: '<path d="M14.5 4.5l5 5L9 20H4v-5z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  heart: '<path d="M12 20.2s-7.6-4.6-7.6-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.6 2.6c0 5.6-7.6 10.2-7.6 10.2z" fill="currentColor" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>',
  /* the groups of games in Home's category menu (section-colours.js) */
  bolt: '<path d="M13 2.5 5.5 13.5H11l-1 8 8.5-11.5H13z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  team: '<g fill="currentColor"><circle cx="8.5" cy="8" r="4"/><circle cx="16.8" cy="9" r="3.2"/><path d="M2.2 19.8c0-4 2.6-6.3 6.3-6.3s6.3 2.3 6.3 6.3zM16.5 19.8c0-2.6-.8-4.7-2.2-6.2 4.3-1 7.5 1.5 7.5 6.2z"/></g>',
  cup: '<path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0zM12 13.5V18M8.5 20h7" fill="currentColor" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.5 6h-3c0 3 1.2 4.5 3.5 4.7M16.5 6h3c0 3-1.2 4.5-3.5 4.7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  moon: '<path d="M19.5 14.5a8 8 0 0 1-10-10 8 8 0 1 0 10 10z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  planet: '<circle cx="12" cy="12" r="5.6" fill="currentColor"/><ellipse cx="12" cy="12" rx="10.5" ry="3.6" transform="rotate(-35 12 12)" fill="none" stroke="currentColor" stroke-width="2"/>',
  gift: '<path d="M4 9.5h16M12 9.5V20M5.5 9.5V20h13V9.5M12 9.5C8 9.5 7 4 9.6 4 11.5 4 12 7 12 9.5c0-2.5.5-5.5 2.4-5.5C17 4 16 9.5 12 9.5z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  star: '<path d="M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>'
};
export const icon = (name) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;
export const ICON_NAMES = Object.keys(ICONS);

/* A colour token from style.css (--paper, --blue, ...) for canvas drawing; a plain fallback where there is no page (the tests). */
export function tok(name, fallback = 'white'){
  try { const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v || fallback; } catch { return fallback; }
}

/* The way back, in the logo's place (top left) on every screen but Home: one small frosted pill with a chevron and where it goes. */
export function homeButton(fn, label = 'Home'){
  const b = onPick(button(`${icon('back')}<span>${label}</span>`, 'homebtn frost'), () => { sfx.select?.(); fn(); });
  b.setAttribute('aria-label', label);
  return b;
}

/* The launch scene (ui/launch.js drives it frame by frame): a glow, a ring, ten sparks, the Orlis logo whose two cubes (blue, violet) can hop in on their own, and a place for
   the picked game's name card. Colours: the logo's own classes (style.css tokens) and the palette by name for the sparks. */
const SPARKS = ['touch.skyBlue', 'touch.bubblegum', 'fav.purple', 'earth.snow', 'touch.tangerine', 'touch.skyBlue', 'earth.snow', 'touch.bubblegum', 'fav.purple', 'earth.snow'];
export function launchScene(){
  const el = h('div', 'lscene');
  const glow = h('div', 'lglow'), ring = h('div', 'lring'), logoWrap = h('div', 'llogo'), card = h('div', 'lcardwrap');
  const lg = h('span', 'lg',   /* (ink and the gradient, on the paper ground: owner, 2026-12-03) */
    '<svg class="lm" viewBox="0 0 100 100" aria-hidden="true"><g class="cb"><rect class="sq-b" x="4" y="40" width="56" height="56" rx="15"/></g>' +
    '<g class="cv"><g transform="rotate(10 66 34)"><rect class="sq-v" x="40" y="8" width="52" height="52" rx="14"/></g></g></svg><b>Orlis <i>Play</i></b>');
  logoWrap.appendChild(lg);
  el.append(glow, ring, logoWrap);
  const sparks = SPARKS.map((n) => { const d = h('div', 'lspark'); d.style.background = color(n); el.appendChild(d); return d; });
  el.appendChild(card);
  return { el, glow, ring, logoWrap, lg, cubeB: lg.querySelector('.cb'), cubeV: lg.querySelector('.cv'), word: lg.querySelector('b'), sparks, card };
}

/* A painted prop (the games' own art, from the kit) as a small canvas: the Make a game tiles' pictures and a game's icon on its results
   card. opts go to assets.draw (a colour, for the ones that take one). */
export function propIcon(id, size = 160, opts = {}, cls = 'hprop'){
  const cv = document.createElement('canvas'); cv.width = cv.height = size; cv.className = cls;
  const c = cv.getContext && cv.getContext('2d');
  if (c) try { c.translate(size / 2, size / 2); assets.draw(c, id, 0, 0, size * 0.86, opts); } catch {}
  return cv;
}
/* the painted prop that stands for each game on its results card (a game without one gets its own icon) */
export const GAME_PROP = {
  'pop-party': ['balloon', { color: color('ui.go') }], 'keep-it-up': ['beachball'], 'stack-it-high': ['block'], 'sleepy-bear': ['star'], 'rocket-race': ['rocket'],
  'sky-painter': ['sparkle'], 'save-the-harvest': ['basket'], 'animal-gym': ['heart'], 'leaf-pile': ['star'], 'ptero-flight': ['star']
};

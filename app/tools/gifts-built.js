/* Canvas stills of the built weekly gifts (decisions 0106, 0107): see tools/gifts-built-shots.mjs. Open tools/gifts-built.html?frame=glasses on a static server of app/.
     glasses   the three pairs of glasses on a sweep of faces, at the new height (a plain face in the first row for the eyes to be compared with)
     four      one child wearing four items, in a few poses, next to a plain Cubo
   Capture only: nothing here is in the app. */
import { color } from '../src/games/assets/palette.js';
import { body, head } from '../src/toolbox/avatar-art.js';
import '../src/toolbox/paper-cut.js';

const W = 1920, H = 1080, c = document.getElementById('c').getContext('2d');
const frame = new URLSearchParams(location.search).get('frame') || 'glasses';
const FONT = 'Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif';
const rr = (x, y, w, h, q) => { c.beginPath(); c.moveTo(x + q, y); c.arcTo(x + w, y, x + w, y + h, q); c.arcTo(x + w, y + h, x, y + h, q); c.arcTo(x, y + h, x, y, q); c.arcTo(x, y, x + w, y, q); c.closePath(); };
function back(){ const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color('sky.high')); g.addColorStop(1, color('meadow.haze')); c.fillStyle = g; c.fillRect(0, 0, W, H); }

/* every eye and mouth the kit draws that matters for glasses: the plain ones, the happy and the wink, the gasp (wide eyes, high brows, "o") and the wink with a raised brow */
const FACES = [
  { eyes: 'dot', mouth: 'smile' }, { eyes: 'dot', mouth: 'grin' }, { eyes: 'happy', mouth: 'grin' }, { eyes: 'wide', mouth: 'gasp', brow: 'up' },
  { eyes: 'wink', mouth: 'open', brow: 'raise' }, { eyes: 'sleepy', mouth: 'o' }, { eyes: 'star', mouth: 'tongue' }, { eyes: 'dot', mouth: 'cat' }
];
function glasses(){
  back();
  const rows = [[null, 'plain Cubo'], ['round-glasses'], ['star-glasses'], ['heart-glasses']], cw = 232, ch = 250, x0 = 28, y0 = 40;
  rows.forEach(([id], r) => FACES.forEach((f, k) => {
    const x = x0 + k * (cw + 4), y = y0 + r * (ch + 8);
    rr(x, y, cw, ch, 22); c.fillStyle = color('earth.snow') + 'cc'; c.fill();
    head(c, x + cw / 2, y + ch / 2 + 8, 92, { colour: ['sky', 'green', 'yellow', 'pink'][(r + k) % 4], face: f, top: 'none', outfit: 'plain', outfitColour: 'shade.card', extra: 'none', wear: id ? { face: id } : undefined }, 1.3);
  }));
  c.font = `700 22px ${FONT}`; c.fillStyle = color('shade.ink'); c.fillText('top row: no glasses; then round, star and heart glasses on the same faces', x0, H - 14);
}
function four(){
  back();
  const FOUR = { hat: 'party-hat', face: 'star-glasses', neck: 'bow-tie', back: 'cape' };
  const look = (colour, wear) => ({ colour, face: { eyes: 'happy', mouth: 'grin' }, top: 'none', outfit: 'plain', outfitColour: 'shade.card', extra: 'none', wear });
  const S = 520, base = H - 70;
  [['pink', FOUR, 'stand', 0.5], ['sky', null, 'stand', 0], ['green', { hat: 'sun-hat', neck: 'scarf' }, 'cheer', 0], ['yellow', { hat: 'chef-hat', face: 'round-glasses', back: 'cape' }, 'sweep', 0]].forEach(([col, wear, pose], i) => {
    const x = 270 + i * 460;
    body(c, x, base, S, look(col, wear), 0.4 + i, pose, { still: true });
  });
}
await document.fonts.load('700 40px Outfit'); await document.fonts.ready;
({ glasses, four }[frame] || glasses)();
window.__ready = true;

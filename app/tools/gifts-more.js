/* Canvas stills of the 30 accessories (decisions 0106, 0107; the second library of 18): see tools/gifts-more-shots.mjs. Open tools/gifts-more.html?frame=m1 on a static server of app/.
     m1     all 30 on Cubo, the four band colours in turn, each labelled
     m2     all 30 tag silhouettes at the real tag size on Home (and at 2x), the way the gifts row draws them
     m4     four kids, each wearing four items, old and new mixed
     m5     the four new items for the eyes on a sweep of faces (every eye and mouth the kit draws), a plain face on top: the eyes and mouth must show
     sheet  a working sheet: every item's tag at the real size, at 480x270's size, and big (not committed)
   Capture only: nothing here is in the app. */
import { color } from '../src/games/assets/palette.js';
import { body, head } from '../src/toolbox/avatar-art.js';
import { ACCESSORIES, icon } from '../src/toolbox/accessories.js';
import '../src/toolbox/paper-cut.js';

const frame = new URLSearchParams(location.search).get('frame') || 'm1';
const cv = document.getElementById('c'), c = cv.getContext('2d');
const FONT = 'Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif';
const rr = (x, y, w, h, q) => { c.beginPath(); c.moveTo(x + q, y); c.arcTo(x + w, y, x + w, y + h, q); c.arcTo(x + w, y + h, x, y + h, q); c.arcTo(x, y + h, x, y, q); c.arcTo(x, y, x + w, y, q); c.closePath(); };
const size = (w, h) => { cv.width = w; cv.height = h; };
function back(W, H){ const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color('sky.high')); g.addColorStop(1, color('meadow.haze')); c.fillStyle = g; c.fillRect(0, 0, W, H); }
const COLS = ['sky', 'green', 'yellow', 'pink'];
const look = (colour, wear, face = { eyes: 'happy', mouth: 'grin' }) => ({ colour, face, top: 'none', outfit: 'plain', outfitColour: 'shade.card', extra: 'none', wear });
const nice = (id) => id.replace(/-/g, ' ');
/* the tag the gifts row draws on a present: a cream disc with an ink edge and the item's silhouette (toolbox/gift-art.js present(); tr is the tag's radius) */
function tag(x, y, tr){
  c.beginPath(); c.arc(x, y, tr, 0, 7); c.fillStyle = color('shade.card'); c.fill(); c.lineWidth = Math.max(1.5, tr * 0.09); c.strokeStyle = color('shade.ink'); c.stroke();
}
const tagIcon = (id, x, y, tr) => { tag(x, y, tr); icon(c, id, x, y + tr * 0.03, tr * 1.5, { silhouette: 'shade.ink' }); };

function m1(){
  /* 30 items: 6 across, 5 down; each on a Cubo (the four colours in turn), the name under its feet */
  const W = 1920, H = 1700; size(W, H); back(W, H);
  const cw = W / 6, ch = H / 5, S = 200;
  ACCESSORIES.forEach((a, i) => {
    const col = i % 6, row = Math.floor(i / 6), x = col * cw + cw / 2, y = row * ch;
    rr(col * cw + 8, y + 8, cw - 16, ch - 16, 22); c.fillStyle = color('earth.snow') + '88'; c.fill();
    const wear = { [a.slot]: a.id };
    body(c, x, y + ch - 72, S, look(COLS[(i + Math.floor(i / 6)) % 4], wear, { eyes: i % 3 === 0 ? 'dot' : 'happy', mouth: i % 3 === 0 ? 'smile' : 'grin' }), i * 0.37, 'stand', { still: true });
    c.font = `700 24px ${FONT}`; c.textAlign = 'center'; c.fillStyle = color('shade.ink'); c.fillText(nice(a.id), x, y + ch - 36);
    c.font = `600 15px ${FONT}`; c.fillStyle = color('shade.inkSoft'); c.fillText(({ hat: 'head', face: 'eyes', neck: 'neck', back: 'back' })[a.slot], x, y + ch - 14);
  });
  c.textAlign = 'left';
}
function m2(){
  const W = 1920, H = 1560; size(W, H);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color('night.sky')); g.addColorStop(1, color('night.dusk')); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.font = `700 26px ${FONT}`; c.fillStyle = color('earth.snow'); c.textAlign = 'left';
  const TR = 44;
  c.fillText('the tag at its real size on Home (a 1920 x 1080 screen)', 40, 44);
  ACCESSORIES.forEach((a, i) => { const col = i % 10, row = Math.floor(i / 10); tagIcon(a.id, 40 + TR + col * 188 + 20, 70 + TR + 8 + row * 112, TR); });
  c.fillStyle = color('earth.snow'); c.fillText('the same tags at 2x', 40, 430);
  ACCESSORIES.forEach((a, i) => { const col = i % 10, row = Math.floor(i / 10); tagIcon(a.id, 40 + TR * 2 + col * 186, 450 + TR * 2 + 14 + row * 200, TR * 2); });
  /* the same tags on a 480 x 270 screen (a tag 22 px across), drawn at that size and shown four times as big, the pixels as they are */
  c.fillStyle = color('earth.snow'); c.fillText('on a 480 x 270 screen (a tag 22 px across), shown 4x as big', 40, 1090);
  const small = document.createElement('canvas'); small.width = 10 * 30; small.height = 3 * 30; const sc = small.getContext('2d');
  const keep = c; sc.fillStyle = color('night.dusk'); sc.fillRect(0, 0, small.width, small.height);
  ACCESSORIES.forEach((a, i) => { const col = i % 10, row = Math.floor(i / 10), x = col * 30 + 15, y = row * 30 + 15, tr = 11;
    sc.beginPath(); sc.arc(x, y, tr, 0, 7); sc.fillStyle = color('shade.card'); sc.fill(); sc.lineWidth = Math.max(1.5, tr * 0.09); sc.strokeStyle = color('shade.ink'); sc.stroke();
    icon(sc, a.id, x, y + tr * 0.03, tr * 1.5, { silhouette: 'shade.ink' }); });
  c.imageSmoothingEnabled = false; c.drawImage(small, 40, 1110, small.width * 4, small.height * 4); c.imageSmoothingEnabled = true;
}
function m4(){
  const W = 1920, H = 1080; size(W, H); back(W, H);
  const SETS = [
    ['pink', { hat: 'wizard-hat', face: 'cat-eye-glasses', neck: 'medal', back: 'butterfly-wings' }, 'cheer'],
    ['sky', { hat: 'pirate-hat', face: 'star-glasses', neck: 'flower-lei', back: 'jetpack' }, 'stand'],
    ['green', { hat: 'headphones', face: 'square-shades', neck: 'scarf', back: 'shell-backpack' }, 'stand'],
    ['yellow', { hat: 'bunny-ears', face: 'snorkel-mask', neck: 'tie', back: 'cape' }, 'wave']
  ];
  SETS.forEach(([col, wear, pose], i) => body(c, 250 + i * 470, H - 70, 500, look(col, wear), 0.4 + i, pose, { still: true }));
}
/* every eye and mouth the kit draws that matters for face items (as tools/gifts-built.js does for the first three pairs of glasses) */
const FACES = [
  { eyes: 'dot', mouth: 'smile' }, { eyes: 'dot', mouth: 'grin' }, { eyes: 'happy', mouth: 'grin' }, { eyes: 'wide', mouth: 'gasp', brow: 'up' },
  { eyes: 'wink', mouth: 'open', brow: 'raise' }, { eyes: 'sleepy', mouth: 'o' }, { eyes: 'star', mouth: 'tongue' }, { eyes: 'dot', mouth: 'cat' }
];
function m5(){
  const W = 1920, H = 1420; size(W, H); back(W, H);
  const rows = [[null, 'plain Cubo'], ['snorkel-mask'], ['ski-goggles'], ['cat-eye-glasses'], ['square-shades']], cw = 232, ch = 270, x0 = 28, y0 = 30;
  rows.forEach(([id], r) => FACES.forEach((f, k) => {
    const x = x0 + k * (cw + 4), y = y0 + r * (ch + 6);
    rr(x, y, cw, ch, 22); c.fillStyle = color('earth.snow') + 'cc'; c.fill();
    head(c, x + cw / 2, y + ch / 2 + 18, 92, { colour: COLS[(r + k) % 4], face: f, top: 'none', outfit: 'plain', outfitColour: 'shade.card', extra: 'none', wear: id ? { face: id } : undefined }, 1.3);
  }));
  c.font = `700 22px ${FONT}`; c.fillStyle = color('shade.ink'); c.fillText('top row: no item; then the snorkel mask, ski goggles, cat-eye glasses and square shades on the same faces', x0, H - 14);
}
function sheet(){
  const W = 1920, H = 1500; size(W, H);
  c.fillStyle = color('shade.paper'); c.fillRect(0, 0, W, H);
  c.font = `600 14px ${FONT}`; c.textAlign = 'center';
  ACCESSORIES.forEach((a, i) => {
    const col = i % 6, row = Math.floor(i / 6), x = col * 320 + 160, y = row * 300 + 10;
    tagIcon(a.id, x - 90, y + 60, 44); tagIcon(a.id, x - 90, y + 140, 11);
    icon(c, a.id, x + 50, y + 100, 170, { silhouette: 'shade.ink' });
    icon(c, a.id, x + 60, y + 235, 100, {});
    c.fillStyle = color('shade.ink'); c.fillText(a.id, x, y + 290);
  });
}
await document.fonts.load('700 40px Outfit'); await document.fonts.ready;
({ m1, m2, m4, m5, sheet }[frame] || m1)();
window.__ready = true;

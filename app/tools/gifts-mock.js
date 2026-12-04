/* The canvas stills of the weekly-gifts mock-up (g1, g4, g5, g6, g7): see tools/gifts-mock.mjs. Open tools/gifts-mock.html?frame=g1 on a dev server.
   Mock-up only: nothing here is in the app. */
import { color } from '../src/games/assets/palette.js';
import { lettering } from '../src/games/results-stage.js';
import { cubo, present, itemTile, nightBackdrop, rays, confetti, sparkle, streamer, rr, INK, FONT, PAPERS, rnd, icon } from './gifts-mock-art.js';

const W = 1920, H = 1080, cv = document.getElementById('c'), c = cv.getContext('2d');
const q = new URLSearchParams(location.search), frame = q.get('frame') || 'g1';

/* the twelve, each on a Cubo of a different band colour (three of each colour), with a face to match */
export const TWELVE = [
  ['party-hat', 'sky', 'joy'], ['sun-hat', 'green', 'smile'], ['leaf-crown', 'yellow', 'grin'], ['beanie', 'pink', 'happy'],
  ['cowboy-hat', 'pink', 'wink'], ['chef-hat', 'sky', 'smile'], ['round-glasses', 'green', 'grin'], ['star-glasses', 'yellow', 'smile'],
  ['heart-glasses', 'sky', 'wink'], ['bow-tie', 'pink', 'tongue'], ['scarf', 'green', 'joy'], ['cape', 'yellow', 'happy']
];

function skyBackdrop(){
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color('sky.high')); g.addColorStop(0.6, color('sky.low')); g.addColorStop(1, color('meadow.haze'));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}

/* g1: twelve accessories, a 4 x 3 grid */
function g1(x0 = 0, y0 = 0, w = W, h = H, { small = false } = {}){
  c.save(); c.translate(x0, y0); c.scale(w / W, h / H);
  skyBackdrop();
  const m = 24, gap = 16, cw = (W - m * 2 - gap * 3) / 4, ch = (H - m * 2 - gap * 2) / 3;
  TWELVE.forEach(([id, colour, face], i) => {
    const col = i % 4, row = Math.floor(i / 4), x = m + col * (cw + gap), y = m + row * (ch + gap);
    c.save(); c.fillStyle = color('shade.shadow') + '33'; c.filter = 'blur(12px)'; rr(c, x + 4, y + 12, cw, ch, 34); c.fill(); c.restore();
    rr(c, x, y, cw, ch, 34); const g = c.createLinearGradient(0, y, 0, y + ch); g.addColorStop(0, color('earth.snow')); g.addColorStop(1, color('shade.paper')); c.fillStyle = g; c.fill();
    c.fillStyle = color('meadow.haze'); c.beginPath(); c.ellipse(x + cw / 2, y + ch - 36, cw * 0.36, 18, 0, 0, 7); c.fill();
    cubo(c, x + cw / 2, y + ch - 30, 232, { colour, face, items: [id] });
  });
  c.restore();
}

/* the third present is "any game": a stack of mini covers on a plain Orlis tile (drawn into the Home still by the tool; kept here for the sheet) */
const MINI = ['thing.purple', 'thing.orange', 'thing.teal'];
function anyGameTile(x, y, s){
  c.save(); c.translate(x, y);
  rr(c, 0, 0, s, s, s * 0.08); const g = c.createLinearGradient(0, 0, s, s); g.addColorStop(0, color('thing.purple', 'shade')); g.addColorStop(1, color('night.dusk')); c.fillStyle = g; c.fill();
  MINI.forEach((p, i) => { c.save(); c.translate(s * (0.5 + (i - 1) * 0.19), s * (0.46 + Math.abs(i - 1) * 0.05)); c.rotate((i - 1) * 0.2); rr(c, -s * 0.16, -s * 0.16, s * 0.32, s * 0.32, s * 0.04); c.fillStyle = color(p); c.fill(); c.lineWidth = s * 0.012; c.strokeStyle = INK(); c.stroke(); c.restore(); });
  c.restore();
}

/* g4 / g5: the unwrap. A present bursts, Cubo comes out wearing the item (mock: the party hat on pink Mia, the present of Pop Party) */
function unwrapBackdrop(){
  nightBackdrop(c, W, H, { glow: { x: W / 2, y: H * 0.5, r: 900 } });
}
/* short burst strokes round a point */
function pops(cx, cy, r0, r1, n, rot = 0){
  c.save(); c.translate(cx, cy); c.rotate(rot); c.lineCap = 'round';
  for (let i = 0; i < n; i++){ const a = -Math.PI * 0.95 + i / (n - 1) * Math.PI * 0.9, l = i % 2 ? r1 : r1 * 0.8; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * l, Math.sin(a) * l); c.strokeStyle = color('shade.ink'); c.lineWidth = 17; c.stroke(); c.strokeStyle = color('earth.snow'); c.lineWidth = 9; c.stroke(); }
  c.restore();
}
function g4(){
  unwrapBackdrop();
  rays(c, W / 2, H * 0.55, 1300, 16, 0.1, 0.13);
  const bx = W / 2, by = H * 0.9, S = 420, mouth = by - S * 0.7;
  /* confetti behind everything, then the ribbons streaming out of the box */
  confetti(c, 150, { x: 0, y: 0, w: W, h: H }, 11, { fromX: bx, fromY: mouth - 140, spread: 1.05, scale: 1.8 });
  streamer(c, [[bx - 150, mouth + 10], [bx - 300, mouth - 190], [bx - 470, mouth - 210], [bx - 560, mouth - 360], [bx - 690, mouth - 420], [bx - 780, mouth - 330], [bx - 730, mouth - 250], [bx - 650, mouth - 290]], 40, { col: 'thing.orange' });
  streamer(c, [[bx + 150, mouth + 10], [bx + 310, mouth - 220], [bx + 480, mouth - 230], [bx + 600, mouth - 390], [bx + 730, mouth - 430], [bx + 800, mouth - 330], [bx + 740, mouth - 260]], 40, { col: 'thing.teal' });
  streamer(c, [[bx - 80, mouth - 10], [bx - 200, mouth - 330], [bx - 130, mouth - 520], [bx - 230, mouth - 640], [bx - 330, mouth - 600], [bx - 330, mouth - 520]], 34, { col: 'shade.card' });
  streamer(c, [[bx + 90, mouth - 10], [bx + 190, mouth - 340], [bx + 150, mouth - 540], [bx + 260, mouth - 650], [bx + 350, mouth - 600]], 34, { col: 'thing.orange' });
  /* the lid, flung up and away */
  c.save(); c.translate(280, 350); c.rotate(-0.55); present(c, 0, 0, 250, { paper: 'thing.purple', tag: false, bow: true, shadow: false }); c.restore();
  /* the box with its flaps out, Cubo popping up out of it wearing the new item, then the front of the box over Cubo's feet */
  present(c, bx, by, S, { paper: 'thing.purple', tag: false, open: true });
  cubo(c, bx, by - 105, 540, { colour: 'pink', face: 'joy', items: ['party-hat'], pose: 'cheer' });
  c.save(); c.beginPath(); c.rect(0, mouth - 6, W, 600); c.clip(); present(c, bx, by, S, { paper: 'thing.purple', tag: false, open: true, shadow: false }); c.restore();
  pops(bx, mouth - 60, 400, 500, 13);
  [[bx - 400, by - 620, 46, 0.2], [bx + 420, by - 700, 54, 0], [bx - 620, by - 330, 36, 0.4], [bx + 650, by - 330, 40, 0.1], [bx + 250, by - 900, 34, 0.3], [bx - 230, by - 940, 38, 0]].forEach(([x, y, r, a]) => sparkle(c, x, y, r, 'earth.snow', a));
}
function g5(){
  unwrapBackdrop();
  rays(c, W / 2, H * 0.5, 1300, 20, 0.05, 0.1);
  const bx = W / 2, by = H * 0.9;
  confetti(c, 130, { x: 0, y: 0, w: W, h: H * 0.92 }, 19, { scale: 1.5 });
  /* a soft pool of light on the floor under Cubo */
  c.save(); const fg = c.createRadialGradient(bx, by, 10, bx, by, 380); fg.addColorStop(0, color('earth.snow') + '66'); fg.addColorStop(1, color('earth.snow') + '00'); c.fillStyle = fg; c.beginPath(); c.ellipse(bx, by, 420, 70, 0, 0, 7); c.fill(); c.restore();
  /* the emptied box and its lid on the floor, a ribbon between */
  c.save(); c.translate(bx + 520, by + 6); c.rotate(0.06); present(c, 0, 0, 250, { paper: 'thing.purple', tag: false, open: true }); c.restore();
  c.save(); c.translate(bx - 560, by + 14); c.rotate(-0.3); present(c, 0, 0, 200, { paper: 'thing.purple', tag: false, bow: true, shadow: false }); c.restore();
  streamer(c, [[bx - 420, by - 24], [bx - 300, by - 70], [bx - 230, by - 30], [bx - 160, by - 62]], 30, { col: 'thing.orange' });
  streamer(c, [[bx + 400, by - 30], [bx + 300, by - 80], [bx + 240, by - 30]], 30, { col: 'thing.teal' });
  cubo(c, bx, by - 20, 640, { colour: 'pink', face: 'wink', items: ['party-hat'], pose: 'wave', t: 0.1 });
  /* a glint on the new hat */
  sparkle(c, bx - 84, by - 640 - 0.31 * 640 + 150, 54, 'earth.snow', 0.2);
  [[bx - 400, 330, 54, 0.2], [bx + 400, 290, 66, 0], [bx - 540, 640, 38, 0.4], [bx + 600, 640, 44, 0.1], [bx + 150, 130, 34, 0.3], [bx - 220, 150, 40, 0]].forEach(([x, y, r, a]) => sparkle(c, x, y, r, 'earth.snow', a));
}

/* g6: Customise Cubo in the dark Home look */
function g6(){
  nightBackdrop(c, W, H, { glow: { x: W * 0.5, y: H * 0.36, r: 800 } });
  /* the name, top left, as Home's title (white, 700) */
  c.save(); c.font = `700 64px ${FONT}`; c.fillStyle = color('earth.snow'); c.shadowColor = color('shade.ink') + '88'; c.shadowBlur = 16; c.shadowOffsetY = 3; c.fillText('Mia', 64, 112); c.restore();
  const items = ['party-hat', 'sun-hat', 'star-glasses', 'bow-tie', 'beanie', 'round-glasses', 'cowboy-hat'];
  const lit = 2, s = 180, gap = 22, x0 = 64, y = 790;
  /* Cubo, big, wearing the lit tile's item, live */
  cubo(c, W * 0.5, H * 0.6, 540, { colour: 'pink', face: 'joy', items: [items[lit]], pose: 'stand', t: 0 });
  /* the tiles, below, one row of Home's squares that runs on past the screen: the family's items first, then what is still to come */
  const n = 12;
  for (let i = 0; i < n; i++){
    const x = x0 + i * (s + gap);
    if (i < items.length){
      if (i === lit){ c.save(); c.translate(x + s / 2, y + s); c.scale(1.12, 1.12); c.translate(-s / 2, -s - 10); itemTile(c, 0, 0, s, items[i], { lit: true }); c.restore(); }
      else itemTile(c, x, y, s, items[i]);
    } else itemTile(c, x, y, s, null, { locked: true, paper: PAPERS[i % 3] });
  }
  /* a small caret over the lit tile: what is on it is what Cubo wears */
  const cx = x0 + lit * (s + gap) + s / 2;
  c.save(); c.beginPath(); c.moveTo(cx - 20, 744); c.lineTo(cx + 20, 744); c.lineTo(cx, 716); c.closePath(); c.fillStyle = color('earth.snow'); c.fill(); c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = color('shade.ink'); c.stroke(); c.restore();
}

/* g7: the sheet */
async function g7(){
  c.fillStyle = color('night.sky'); c.fillRect(0, 0, W, H);
  const pad = 24, tw = (W - pad * 4) / 3, th = tw * 9 / 16;
  const shots = (window.__stills || {});
  const names = ['g1', 'g2', 'g3', 'g4', 'g5', 'g6'];
  for (let i = 0; i < 6; i++){
    const x = pad + (i % 3) * (tw + pad), y = (H - (2 * th + pad)) / 2 + Math.floor(i / 3) * (th + pad);
    const im = shots[names[i]];
    c.save(); c.shadowColor = '#00000066'; c.shadowBlur = 24; rr(c, x, y, tw, th, 18); c.fillStyle = color('night.shade'); c.fill(); c.restore();
    if (im){ c.save(); rr(c, x, y, tw, th, 18); c.clip(); c.drawImage(im, x, y, tw, th); c.restore(); }
  }
}

const frames = { g1: () => g1(), g4, g5, g6, g7 };
await document.fonts.load('700 40px Outfit'); await document.fonts.load('900 40px Outfit'); await document.fonts.ready;
window.__draw = async (name, stills) => { window.__stills = stills || {}; c.clearRect(0, 0, W, H); await frames[name](); };
await frames[frame]();
window.__ready = true;

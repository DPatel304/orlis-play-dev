/* The three-quarter character stills of Ninja Course (build step 1 of 0103: the art, for the owner to look at; no game engine). Drawn from the 2D kit
   (src/kit2d/index.js), the new side-on figure (src/games/ninja-course/figure-side.js) and the backyard art (tools/ninja-course-art.js); palette by name only.
     tools/ninja-course-side.html?frame=s1   every pose, in blue, labelled, and the ghost
     ...?frame=s2   the run cycle (8 stills) and all four colours running
     ...?frame=s3   the n1 scene again, with the side-on runner and his ghost
     ...?frame=s4   the n2 scene again (four lanes at the laundry-line duck bar)
     ...?frame=s5   the front-on character next to the three-quarter one
     ...?frame=s6   (extra) the jump, the stumble, the climb and the duck as sequences of stills
     ...?frame=s7   before / after: the old full-profile figure next to the three-quarter one, large, in blue
     ...?frame=video   a page that draws any moment of the 5 s clip: window.__frame(t), window.__secs
     ...?frame=dbg   poses side by side, for looking while working (&poses=run,jump&p=0.1,0.5&S=420)
   tools/ninja-course-side.mjs screenshots them into docs/ninja-course/side/. window.__ready is set when the frame is drawn. */
import { color, alpha, installPaperCut, body, crew, drawShellHud } from '../src/kit2d/index.js';
import { PLAYER_COLORS } from '../src/tracking/pose-shared.js';
import { hud as shellHud } from '../src/games/hud.js';
import { drawSide, LOOPS, RUN_FRAMES } from '../src/games/ninja-course/figure-side.js';
import { drawSide as drawProfileOld } from './figure-side-profile-old.js';   /* the first, full-profile figure, kept only for the s7 before/after */
import * as A from './ninja-course-art.js';

installPaperCut();
const W = 1920, H = 1080, c = document.getElementById('c').getContext('2d');
const q = new URLSearchParams(location.search), frame = (q.get('frame') || 'dbg').toLowerCase();
await Promise.all([document.fonts.load('700 20px Fredoka'), document.fonts.load('600 20px Fredoka')]).catch(() => {});
shellHud.introText = '(skipped)';
const look = (i) => crew.lookOf(i);
const FONT = 'Fredoka, Outfit, sans-serif';

/* a label on a little paper pill (the same card and ink edge as the split sign), centred at (x, y) */
function label(text, x, y, size = 38){
  c.save(); c.font = `700 ${size}px ${FONT}`; const w = c.measureText(text).width + size * 1.1, h = size * 1.5;
  c.fillStyle = alpha('shade.shadow', 0.16); c.beginPath(); c.roundRect(x - w / 2 + 3, y - h / 2 + 6, w, h, h / 2); c.fill();
  c.fillStyle = color('shade.card'); c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h / 2); c.fill();
  c.strokeStyle = color('shade.ink'); c.lineWidth = 3.5; c.stroke();
  c.fillStyle = color('shade.ink'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + size * 0.06); c.restore();
}
/* the backyard as a stage for a sheet: sky, sun, clouds, the fence along the back, the tree and the cat, a long lawn below */
function backyardSheet(fenceTop = 300, lawnTop = 470, cat = true){
  A.sky(c, W, lawnTop + 60);
  A.sun(c, 250, 120, 60);
  A.cloud(c, 800, 110, 110); A.cloud(c, 1300, 80, 80); A.cloud(c, 1690, 200, 90);
  A.tree(c, 1790, lawnTop + 20, 250);
  A.fence(c, 0, W, fenceTop, lawnTop + 14);
  if (cat) A.cat(c, 1010, fenceTop + 6, 130, 1, 1, 0.3);
  A.lawn(c, W, lawnTop, H);
  A.warmLight(c, W, H, 250, 120);
}
const standing = (x, y, S, i, pose, t, o) => drawSide(c, x, y, S, look(i), pose, t, o);
const HUD = (players, progress, secs, words, total = 75) => drawShellHud(c, W, H, { scoreStyle: 'faces', goal: progress, words: words ? { icon: 'acrobat', text: words, t: 3 } : undefined },
  { players, colors: PLAYER_COLORS, lookOf: (i) => look(i), present: () => true, now: 9000, clock: { left: secs, total } });

/* ---------- dbg ---------- */
if (frame === 'dbg'){
  c.fillStyle = color('meadow.lawn'); c.fillRect(0, 0, W, H);
  const poses = (q.get('poses') || 'run,jump,duck,climb,stumble,cheer,walk,stand').split(','), n = poses.length, S = +(q.get('S') || 420);
  const p = q.get('p');
  poses.forEach((pose, i) => {
    const x = (i + 0.5) * W / n;
    c.fillStyle = alpha('shade.ink', 0.2); c.fillRect(x - W / n / 2 + 10, 700, W / n - 20, 2);
    const pp = p == null ? 0.5 : +p.split(',')[i % p.split(',').length];
    drawSide(c, x, 700, S * 8 / n, look(+(q.get('who') || 0)), pose, 0, { p: pp });
    c.fillStyle = color('shade.ink'); c.font = `700 40px ${FONT}`; c.textAlign = 'center'; c.fillText(pose + ' ' + pp, x, 800);
  });
}

/* ---------- s1: every pose, in blue ---------- */
if (frame === 's1'){
  backyardSheet(300, 470);
  const S = 250, row1 = 615, row2 = 980, cw = W / 4;
  const cells = [
    ['Run', 'run', 0.125, row1], ['Jump', 'jump', 0.46, row1, { h: 0.5 }], ['Duck', 'duck', 0.5, row1], ['Climb', 'climb', 0.08, row1],
    ['Stumble', 'stumble', 0.56, row2, { t: 0.5 }], ['Cheer (turns to the TV)', 'cheer', 0.38, row2, { front: true }], ['Walk', 'walk', 0.12, row2], ['Ghost (see-through)', 'run', 0.375, row2, { ghost: true }]
  ];
  cells.forEach(([name, pose, p, y, o], i) => {
    const x = (i % 4 + 0.5) * cw;
    if (o && o.front){ body(c, x, y, S, look(0), 0.38 * 0.8, 'cheer'); }
    else if (o && o.ghost){ standing(x + 90, y, S, 0, pose, 0, { p: 0.875, ghost: true }); standing(x - 55, y, S, 0, pose, 0, { p }); }
    else standing(x, y, S, 0, pose, o && o.t || 0, { p, ...(o || {}) });
  });
  cells.forEach(([name, , , y], i) => label(name, (i % 4 + 0.5) * cw, y + 48, 34));
}

/* ---------- s2: the run cycle, and all four colours running ---------- */
if (frame === 's2'){
  backyardSheet(190, 340, false);
  const S = 245, y1 = 540;
  A.track(c, W, 380, 570);
  for (let i = 0; i < RUN_FRAMES; i++){
    const x = (i + 0.5) * W / RUN_FRAMES;
    standing(x, y1, S, 0, 'run', 0, { p: i / RUN_FRAMES });
    label(String(i + 1), x, y1 + 50, 30);
  }
  label('One run cycle: 8 stills, 0.64 s', W / 2, 128, 38);
  A.track(c, W, 790, 1050);
  const S2 = 300;
  [0, 1, 2, 3].forEach((i) => { standing(280 + i * 455, 1000, S2, i, 'run', 0, { p: (i * 0.19 + 0.06) % 1 }); });
  label('Blue, green, yellow, pink', W / 2, 656, 38);
}

/* ---------- s3: n1 again: one player mid-course, the ghost a little ahead ---------- */
if (frame === 's3'){
  const GY = 905, K = 0.88, S = 285;
  A.sky(c, W, 640);
  A.sun(c, 330, 150, 64);
  A.cloud(c, 840, 190, 120); A.cloud(c, 1320, 110, 90); A.cloud(c, 1790, 300, 100);
  A.tree(c, 1700, 650, 245);
  A.house(c, 0, 640, 400, 800);
  A.window_(c, 410, 480, 150, 180);
  A.drainpipe(c, 600, 410, 800);
  A.door(c, 36, 800, 130, 250);
  A.fence(c, 640, W, 540, 805);
  A.cat(c, 960, 540, 150, 1, 1, 0.3);
  A.lawn(c, W, 790, H);
  A.track(c, W, 842, 968);
  A.hose(c, W, 1022, 9, 17);
  A.warmLight(c, W, H, 330, 150);
  A.hurdle(c, 965, GY, K, 0);
  A.hurdle(c, 1160, GY, K, 1);
  A.boxWall(c, 1310, GY, 104, 4);
  A.beam(c, 1715, GY, 270, 120, -0.012);
  A.flag(c, 250, GY, 330, 0.7);
  A.splitSign(c, 250, 478, '0.8 behind');
  standing(740, GY, S, 0, 'run', 0, { p: 0.19, ghost: true });
  A.puff(c, 405, GY - 18, 32, 0.75); A.puff(c, 350, GY - 10, 20, 0.5);
  standing(540, GY, S, 0, 'run', 0, { p: 0.0625 });
  HUD([0], 0.34, 47, 'Jump!');
}

/* ---------- s4: n2 again: four lanes at the laundry-line duck bar ---------- */
if (frame === 's4'){
  const FAV = ['fav.sky', 'fav.green', 'fav.yellow', 'fav.pink'], LH = 240, TOP = 120, S = 215;
  A.sky(c, W, TOP + 40);
  A.sun(c, 640, 52, 40);
  A.cloud(c, 1000, 56, 70); A.cloud(c, 1560, 80, 60);
  const lanes = [
    { bar: 760, off: -46, pose: 'duck', p: 0.5, ghost: { x: 960, p: 0.125 } },
    { bar: 1080, off: 56, pose: 'run', p: 0.0625, ghost: { x: 900, p: 0.25 } },
    { bar: 250, off: 20, pose: 'run', p: 0.3, ghost: { x: 580, p: 0.1 } },
    { bar: 800, off: 100, pose: 'stumble', p: 0.38, ghost: { x: 1010, p: 0.2 } }
  ];
  const RX = 640;
  lanes.forEach((L, i) => {
    const y0 = TOP + i * LH, gy = y0 + 208, lineY = gy - 205;
    c.save(); c.beginPath(); c.rect(0, i ? y0 : 0, W, LH + (i ? 0 : y0)); c.clip();
    c.fillStyle = A.lg(c, 0, y0, 0, y0 + 90, [[0, color('sky.low')], [1, color('earth.peach', 'light')]]); c.fillRect(0, y0, W, 96);
    if (i === 0){ A.tree(c, 1540, y0 + 172, 118); }
    A.fence(c, 0, W, y0 + 52, y0 + 172, [0.5]);
    if (i === 0) A.cat(c, 1240, y0 + 52, 100, 1, 1, 0.3);
    A.lawn(c, W, y0 + 168, y0 + LH);
    c.fillStyle = alpha('earth.snow', 0.75); for (let x = 0; x < W; x += 76) c.fillRect(x, y0 + 232, 46, 4);
    c.fillStyle = color('meadow.deep'); c.globalAlpha = 0.5; c.fillRect(0, y0 + LH - 4, W, 4); c.globalAlpha = 1;
    A.flag(c, 60, gy, 150, 0.5, FAV[i]);
    A.post(c, L.bar - 310, gy + 2, 205); A.post(c, L.bar + 310, gy + 2, 205);
    A.line(c, L.bar - 310, L.bar + 310, lineY - 2, 10);
    A.sheet(c, L.bar - 255, lineY + 2, 118, 104, 0.05, 'sea.sunlit'); A.sheet(c, L.bar + 135, lineY + 4, 118, 96, -0.04, 'earth.peach');
    standing(L.ghost.x, gy, S, i, 'run', 0, { p: L.ghost.p, ghost: true });
    standing(RX, gy, S, i, L.pose, 0, { p: L.p });
    A.noodleBar(c, L.bar, lineY, 40, 210, L.off, 'thing.orange');
    c.restore();
  });
  A.warmLight(c, W, H, 640, 52);
  HUD([0, 1, 2, 3], 0, 41, 'Duck!');
}

/* ---------- s5: front-on next to side-on: the same character ---------- */
if (frame === 's5'){
  A.sky(c, W, 760);
  A.sun(c, 250, 120, 60);
  A.cloud(c, 900, 120, 110); A.cloud(c, 1500, 90, 90);
  A.fence(c, 0, W, 420, 640);
  A.lawn(c, W, 626, H);
  A.warmLight(c, W, H, 250, 120);
  /* the big pair: front-on, then side-on, facing right */
  const S = 410, y1 = 690;
  body(c, 600, y1, S, look(0), 0, 'stand', { still: true });
  standing(1320, y1, S, 0, 'stand', 0, { p: 0.25 });
  label('Front-on (today)', 600, y1 + 72, 42); label('Three-quarter (new)', 1320, y1 + 72, 42);
  /* a row of all four colours, front and side, small */
  const S2 = 165, y2 = 1035;
  [0, 1, 2, 3].forEach((i) => {
    const x = 330 + i * 420;
    body(c, x - 85, y2, S2, look(i), 0, 'stand', { still: true });
    standing(x + 95, y2, S2, i, 'stand', 0, { p: 0.25 });
  });
}

/* ---------- s6: the moves that are not a loop, as a sequence of stills ---------- */
if (frame === 's6'){
  backyardSheet(60, 175, false);
  const S = 200, rows = [440, 720, 985], x0 = 330, dx = 195;
  for (let i = 0; i < 8; i++) standing(x0 + i * dx, rows[0], S, 0, 'jump', 0, { p: [0, 0.14, 0.26, 0.42, 0.58, 0.74, 0.86, 1][i], h: 0.6 });
  for (let i = 0; i < 8; i++) standing(x0 + i * dx, rows[1], S, 0, 'stumble', 0.4 + i * 0.1, { p: [0, 0.1, 0.22, 0.34, 0.5, 0.68, 0.84, 1][i] });
  for (let i = 0; i < 4; i++) standing(x0 + i * dx, rows[2], S, 0, 'climb', 0, { p: i / 4 });
  for (let i = 0; i < 4; i++) standing(x0 + (i + 4) * dx + 40, rows[2], S, 0, 'duck', 0, { p: [0.02, 0.12, 0.5, 0.9][i] });
  label('Jump', 120, rows[0] - 90, 34); label('Stumble', 120, rows[1] - 90, 34); label('Climb', x0 + 1.5 * dx, rows[2] + 52, 34); label('Duck', x0 + 5.5 * dx + 40, rows[2] + 52, 34);
}

/* ---------- s7: before and after: the first full-profile figure and the three-quarter one, large, in blue ---------- */
if (frame === 's7'){
  A.sky(c, W, 1000);
  A.sun(c, 250, 120, 60);
  A.cloud(c, 900, 120, 110); A.cloud(c, 1500, 90, 90);
  A.fence(c, 0, W, 420, 840);
  A.lawn(c, W, 826, H);
  A.warmLight(c, W, H, 250, 120);
  const S = 800, y1 = 1005;
  drawProfileOld(c, 520, y1, S, look(0), 'stand', 0, { p: 0.25 });
  standing(1400, y1, S, 0, 'stand', 0, { p: 0.25 });
  label('Before: full profile', 520, 60, 46); label('After: three-quarter', 1400, 60, 46);
}

/* ---------- video: the run cycle and a jump over a cushion hurdle, with the ghost a little ahead ---------- */
if (frame === 'video'){
  const GY = 905, S = 300, V = 560, RX = 640, SECS = 5, JUMP_AT = 1.6, HURDLE_X = RX + V * (JUMP_AT + 0.4 * LOOPS.jump);
  window.__secs = SECS;
  const jumpOf = (t, at) => t >= at && t <= at + LOOPS.jump ? { pose: 'jump', t: t - at } : { pose: 'run', t };
  window.__frame = (t) => {
    const off = V * t;
    c.clearRect(0, 0, W, H);
    A.sky(c, W, 560);
    A.sun(c, 330 - off * 0.02, 150, 64);
    A.cloud(c, 840 - off * 0.05, 190, 120); A.cloud(c, 1520 - off * 0.05, 110, 90);
    c.save(); c.translate(-off * 0.35, 0);
    A.tree(c, 1700, 650, 245); A.house(c, 0, 640, 400, 800); A.window_(c, 410, 480, 150, 180); A.drainpipe(c, 600, 410, 800); A.door(c, 36, 800, 130, 250);
    c.restore();
    c.save(); c.translate(-((off * 0.35) % 72), 0); A.fence(c, -72, W + 144, 540, 805); c.restore();
    A.lawn(c, W, 790, H);
    c.save(); c.translate(-(off % 76), 0); A.track(c, W + 152, 842, 968); c.restore();
    A.warmLight(c, W, H, 330, 150);
    const hx = HURDLE_X - off; A.hurdle(c, hx, GY, 0.88, 0);
    const g = jumpOf(t + 0.34, JUMP_AT), pl = jumpOf(t, JUMP_AT);
    drawSide(c, RX + 190, GY, S, look(0), g.pose, g.t, { ghost: true, h: 0.7 });
    drawSide(c, RX, GY, S, look(0), pl.pose, pl.t, { h: 0.7 });
  };
  window.__frame(0);
}
window.__ready = true;

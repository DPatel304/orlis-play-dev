/* Last Known Position's characters, drawn properly - for any level with a
   world look (lkp-world.js); the greybox (lkp-art.js) draws them
   otherwise. All lit from the left, like everything else.

     crew     each child's own Cubo, seen from behind: they walk away from us (owner, 2026-12-24)
     beasts   the planet's wildlife: round fluffy puffballs with big amber
              eyes and a glowing flower on top - grumpy, not scary
     robots   gunmetal, on one wheel, a dark visor with one red eye
     Nova     the Commander, on her comms feed */
import { glow } from './world.js';
import { body, sideBody, blinkAt } from '../../../kit/index.js';

const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, 6.2832); c.fill(); };

/* ---------- the crew ---------- */

/* Mirroring a player: their own limbs, from the camera's landmarks, as the angles of Cubo's
   (in steps of 6 degrees, so each drawing can be kept). Legs only when the camera can see them. */
const ASPECT = 16 / 9, turnStep = (v, s) => Math.round(v / s) * s;
export function mirrorBody(lm){
  if (!lm) return null;
  const at = (k) => lm[k] && { x: lm[k].x * ASPECT, y: lm[k].y, v: lm[k].v == null ? 1 : lm[k].v };
  const sl = at(11), sr = at(12), hl = at(23), hr = at(24), nose = at(0);
  if (!sl || !sr || sl.v < 0.4 || sr.v < 0.4) return null;
  const angle = (a, b) => turnStep(Math.atan2(b.x - a.x, b.y - a.y) * 180 / Math.PI, 6);
  const bone = (a, b, c) => (!b || !c || b.v < 0.4 || c.v < 0.4 ? null : [angle(a, b), angle(b, c)]);
  const hipsSeen = hl && hr && hl.v > 0.4 && hr.v > 0.4;
  const sm = { x: (sl.x + sr.x) / 2, y: (sl.y + sr.y) / 2 };
  /* leaning: the line from the hips up to the shoulders, off upright */
  let tilt = 0;
  if (hipsSeen){ const hm = { x: (hl.x + hr.x) / 2, y: (hl.y + hr.y) / 2 }; tilt = Math.atan2(sm.x - hm.x, hm.y - sm.y); }
  else tilt = Math.atan2(sr.y - sl.y, sr.x - sl.x) * 0.8;
  tilt = Math.max(-0.5, Math.min(0.5, tilt));
  /* the head: tipped to one side, towards their nose */
  let head = 0;
  if (nose && nose.v > 0.4){ const w = Math.abs(sr.x - sl.x) || 0.1; head = Math.max(-1, Math.min(1, (nose.x - sm.x) / w * 2)); }
  return {
    arms: [bone(sl, at(13), at(15)), bone(sr, at(14), at(16))],
    legs: hipsSeen ? [bone(hl, at(25), at(27)), bone(hr, at(26), at(28))] : [null, null],
    tilt, head
  };
}

/* What a crew member can be doing, as Cubo's poses (kit body(); arms and legs: [left, right]), at time t. */
const POSE = {
  reach: () => ({ arms: [[-168], [0]] }),
  hang: () => 'reach',
  hug: () => 'hug',
  wave: () => 'wave',
  sit: () => ({ arms: [[-24], [24]], legs: [[-56, -8], [56, 8]] }),
  shrug: () => ({ arms: [[-60, -120], [60, 120]] }),
  ear: () => ({ arms: [[0], [120, 210]] }),
  /* turning one arm this way and that to look it over */
  check: (t) => ({ arms: [[-75, turnStep(-150 + 24 * Math.sin(t * 2.2), 6)], [0]] }),
  /* patting the dust off their legs, one hand then the other */
  dust: (t) => { const k = Math.round(2 * Math.sin(t * 8)); return { armsFront: true, arms: [[-20, 30 + 9 * k], [20, -30 + 9 * k]] }; },
  /* the team's jump: arms flung up, legs kicked out */
  star: (t) => { const k = 3 * Math.round(2 * Math.sin(t * 2.2)); return { arms: [[-125 + k], [125 - k]], legs: [[-24, -6], [30, 52]] }; }
};

/* A crew member: the child's own Cubo (look), h tall, feet at (x, base), seen from behind (side: from the side, going right). t: seconds. st: air (px up), flying (no shadow),
   lean -1..1, duck 0..1, run and runPh (the stride), pose (POSE), body (mirrorBody: copying the player), ground (sat on the grass, 0..1),
   sq (squashed and stretched, 1 = as they are), look and nod (where the eyes go), hit, heal, blink, lost, down,
   facing (towards us: only where they look at you). */
export function drawCrew(c, x, base, h, t, look, st){
  const y = base - (st.air || 0), sat = turnStep(st.ground || 0, 0.1), duck = turnStep(st.duck || 0, 0.25), b = st.body;
  if (!st.flying){ c.fillStyle = 'rgba(58,51,96,.22)'; c.beginPath(); c.ellipse(x, base, h * 0.3, h * 0.05, 0, 0, 6.2832); c.fill(); }
  if (st.heal > 0) glow(c, x, y - h * 0.48, h * 0.6, '#5fe3ff', 0.7 * st.heal);
  const running = st.run > 0.2 && !st.pose && !b, does = st.pose ? POSE[st.pose](t) : running ? 'stomp' : 'stand';
  const pose = { ...(typeof does === 'string' ? { of: does } : does), aloft: true, rot: turnStep((st.lean || 0) * 0.3 + (b ? b.tilt : 0), 0.04), squash: turnStep(1 - (st.sq || 1), 0.04), sqIn: true };
  if (b){ const own = (l) => l.map(a => a || [0]); pose.arms = own(b.arms); pose.legs = own(b.legs); pose.dx = turnStep((b.sway || 0) / 330, 0.01); }
  if (sat){ pose.yo = 0.13 * sat; pose.legs = [[-76 * sat], [76 * sat]]; }
  if (duck) Object.assign(pose, { k: 1 - 0.64 * duck, squash: 0.15 * duck, headDrop: 0.2 * duck, armsOver: true, arms: [[-146 * duck, 158 * duck], [146 * duck, -158 * duck]], legs: [[-34 * duck, 12 * duck], [34 * duck, -12 * duck]] });
  const glance = (v) => Math.round(Math.max(-1, Math.min(1, v)) * 5) / 5;
  const face = { blink: blinkAt(t), look: [glance((st.look || 0) + (b ? b.head : 0)), glance(st.nod || 0)] };
  c.save(); c.translate(x, y);
  /* (sat astride something at (x, base): the hips are there, the legs hang down either side) */
  if (st.pose === 'sit') c.translate(0, h * 0.17);
  const dn = +st.down || 0;
  if (dn > 0){ c.translate(h * 0.42 * dn, -h * 0.14 * dn); c.rotate(-Math.PI / 2 * dn); }
  if (st.lost) c.globalAlpha = 0.35;
  else if (st.blink && Math.floor(t * 12) % 2) c.globalAlpha = 0.5;
  else if (st.down === true) c.globalAlpha = 0.6;
  /* (the stomp has 3 steps a second: the stride's own phase sets its clock) */
  if (st.side && !st.pose && !b) sideBody(c, 0, 0, h, look, st.flying ? 1.2 : running ? st.runPh || 0 : null, { rot: pose.rot, squash: pose.squash + 0.3 * duck });
  else body(c, 0, 0, h, look, running ? Math.max(0, st.runPh || 0) / Math.PI / 3 : t, pose, { face, back: !st.facing });
  if (st.lost){ c.setLineDash?.([6, 6]); c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.beginPath(); c.arc(0, -h * 0.68, h * 0.34, 0, 6.2832); c.stroke(); c.setLineDash?.([]); }
  /* hit: a red flash over them; in healing water: a soft blue glow */
  if (st.hit > 0) glow(c, 0, -h * 0.5, h * 0.58, '#ff3b3b', st.hit * 0.8);
  if (st.heal > 0 && !(st.hit > 0.3)) glow(c, 0, -h * 0.5, h * 0.48, '#8ff0ff', 0.35 * st.heal);
  c.restore();
}

/* ---------- the beasts ---------- */

/* A wild beast, s tall, feet at (x, base): a round fluffy puffball on
   stubby legs, floppy ears, big shiny amber eyes, one tooth, a glowing
   flower sprouting from its head. st as lkp-art.js drawBeast: swing (a
   lunge), flash (just hit), hp. */
export function worldBeast(c, x, base, s, t, st){
  const u = s / 210, bob = Math.abs(Math.sin(t * 6)) * 6 * u, lunge = st.swing > 0 ? Math.sin(st.swing * Math.PI) : 0;
  c.fillStyle = 'rgba(20,15,45,.35)'; c.beginPath(); c.ellipse(x + 20 * u, base, 80 * u, 18 * u, 0, 0, 6.2832); c.fill();
  c.save(); c.translate(x, base - bob + lunge * 14 * u); c.scale(1 + lunge * 0.12, 1 - lunge * 0.1);
  for (const d of [-1, 1]){ c.fillStyle = d < 0 ? '#9b7cc9' : '#6a50a0'; c.beginPath(); c.roundRect((d * 34 - 13) * u, -34 * u, 26 * u, 34 * u, 12 * u); c.fill(); }
  const by = -92 * u, R = 72 * u;
  for (let k = 0; k < 14; k++){ const a = k / 14 * 6.2832; c.fillStyle = Math.cos(a) < -0.2 ? '#c9a8f0' : Math.cos(a) > 0.3 ? '#7a5cb5' : '#a487d8'; circ(c, Math.cos(a) * R * 0.85, by + Math.sin(a) * R * 0.8, 24 * u); }
  const bg = c.createRadialGradient(-25 * u, by - 25 * u, 5 * u, 0, by, R); bg.addColorStop(0, '#e6d4ff'); bg.addColorStop(0.6, '#a98bdc'); bg.addColorStop(1, '#6f53a6');
  c.fillStyle = bg; circ(c, 0, by, R * 0.9);
  c.fillStyle = '#f3e6ff'; c.beginPath(); c.ellipse(0, by + 26 * u, 36 * u, 26 * u, 0, 0, 6.2832); c.fill();
  for (const d of [-1, 1]){
    c.fillStyle = d < 0 ? '#b596e6' : '#7e60b8'; c.beginPath(); c.ellipse(d * 62 * u, by - 30 * u, 16 * u, 30 * u, d * 0.9, 0, 6.2832); c.fill();
    c.fillStyle = '#ffb3d6'; c.beginPath(); c.ellipse(d * 62 * u, by - 30 * u, 7 * u, 18 * u, d * 0.9, 0, 6.2832); c.fill();
  }
  c.strokeStyle = '#4f9f7f'; c.lineWidth = 4 * u; c.beginPath(); c.moveTo(4 * u, by - 62 * u); c.quadraticCurveTo(14 * u, by - 90 * u, 4 * u, by - 104 * u); c.stroke();
  glow(c, 4 * u, by - 108 * u, 34 * u, '#8ff7d6', 0.9);
  c.fillStyle = '#c9fff0'; for (let k = 0; k < 5; k++){ const a = k / 5 * 6.2832; circ(c, 4 * u + Math.cos(a) * 8 * u, by - 108 * u + Math.sin(a) * 8 * u, 6 * u); }
  c.fillStyle = '#ffe58a'; circ(c, 4 * u, by - 108 * u, 5 * u);
  const blink = (t % 3.7) < 0.12;
  for (const d of [-1, 1]){
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(d * 24 * u, by - 8 * u, 19 * u, blink ? 3 * u : 22 * u, 0, 0, 6.2832); c.fill();
    if (!blink){
      c.fillStyle = '#ffb63d'; circ(c, d * 22 * u, by - 4 * u, 13 * u);
      c.fillStyle = '#2a1a10'; circ(c, d * 21 * u, by - 3 * u, 8 * u);
      c.fillStyle = '#ffffff'; circ(c, d * 21 * u - 4 * u, by - 8 * u, 4 * u); circ(c, d * 21 * u + 3 * u, by + u, 2 * u);
    }
    c.strokeStyle = '#4a3577'; c.lineWidth = 4 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(d * 10 * u, by - 32 * u); c.lineTo(d * 34 * u, by - 36 * u); c.stroke();
  }
  c.fillStyle = 'rgba(255,140,190,.55)'; for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 44 * u, by + 14 * u, 10 * u, 6 * u, 0, 0, 6.2832); c.fill(); }
  c.strokeStyle = '#4a3577'; c.lineWidth = 3.5 * u; c.beginPath(); c.arc(0, by + 26 * u, 9 * u, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-5 * u, by + 18 * u); c.lineTo(u, by + 28 * u); c.lineTo(5 * u, by + 18 * u); c.fill();
  if (st.flash > 0.3){ c.globalAlpha = Math.min(1, st.flash) * 0.6; c.fillStyle = '#ffffff'; circ(c, 0, by, R); }
  c.restore();
  if (st.hp < 1) hpBar(c, x, base - s * 1.08, s * 0.55, st.hp);
}

/* ---------- the robots ---------- */

/* A robot, s tall, wheel at (x, base): a gunmetal egg on one wheel,
   jointed arms, a dark visor with one red eye. st as drawRustbot: swing
   (its arm coming down), flash, hp. */
export function worldRobot(c, x, base, s, t, st){
  const u = s / 220, wob = Math.sin(t * 5) * 3 * u, swing = st.swing > 0 ? Math.sin(st.swing * Math.PI) : 0;
  c.fillStyle = 'rgba(20,15,45,.4)'; c.beginPath(); c.ellipse(x + 20 * u, base, 80 * u, 16 * u, 0, 0, 6.2832); c.fill();
  c.save(); c.translate(x, base);
  /* the wheel, spinning */
  c.fillStyle = '#23263f'; c.beginPath(); c.ellipse(0, -22 * u, 30 * u, 24 * u, 0, 0, 6.2832); c.fill();
  c.strokeStyle = '#4a4f75'; c.lineWidth = 3 * u; for (let k = 0; k < 3; k++){ const a = t * 8 + k * 2.09; c.beginPath(); c.moveTo(0, -22 * u); c.lineTo(Math.cos(a) * 22 * u, -22 * u + Math.sin(a) * 18 * u); c.stroke(); }
  c.translate(wob, 0);
  /* neck */
  c.fillStyle = '#6c7299'; c.fillRect(-10 * u, -70 * u, 20 * u, 40 * u); c.fillStyle = '#9ea4c8'; c.fillRect(-10 * u, -70 * u, 6 * u, 40 * u);
  /* the shell, gunmetal, lit from the left */
  const fl = st.flash > 0.4;
  const bg = c.createRadialGradient(-45 * u, -175 * u, 5 * u, 10 * u, -130 * u, 110 * u);
  bg.addColorStop(0, fl ? '#ffffff' : '#c9cdd8'); bg.addColorStop(0.45, fl ? '#ffe0e0' : '#7c8295'); bg.addColorStop(1, fl ? '#d9b0b0' : '#2c3042');
  c.fillStyle = bg; c.beginPath(); c.ellipse(0, -135 * u, 72 * u, 78 * u, 0, 0, 6.2832); c.fill();
  c.strokeStyle = 'rgba(20,20,40,.35)'; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(-70 * u, -120 * u); c.quadraticCurveTo(0, -100 * u, 70 * u, -120 * u); c.stroke();
  c.strokeStyle = 'rgba(255,190,140,.85)'; c.lineWidth = 4 * u; c.beginPath(); c.ellipse(0, -135 * u, 71 * u, 77 * u, 0, Math.PI * 0.75, Math.PI * 1.35); c.stroke();
  /* visor and eye */
  c.fillStyle = '#10132a'; c.beginPath(); c.ellipse(6 * u, -158 * u, 54 * u, 24 * u, 0, 0, 6.2832); c.fill();
  glow(c, 16 * u, -158 * u, 46 * u, '#ff3b55', 0.9);
  c.fillStyle = '#ff4d63'; c.beginPath(); c.ellipse(16 * u, -158 * u, 16 * u, 10 * u, 0, 0, 6.2832); c.fill();
  c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(-16 * u, -168 * u, 24 * u, 6 * u, -0.15, 0, 6.2832); c.fill();
  /* arms: the right one chops down as it swings */
  c.lineCap = 'round';
  c.strokeStyle = '#c2c7e2'; c.lineWidth = 9 * u; c.beginPath(); c.moveTo(-66 * u, -120 * u); c.lineTo(-92 * u, -85 * u); c.lineTo(-84 * u, -50 * u); c.stroke();
  c.fillStyle = '#e9ecf8'; circ(c, -84 * u, -46 * u, 9 * u);
  const ra = -swing * 2.2;
  c.save(); c.translate(66 * u, -120 * u); c.rotate(ra);
  c.strokeStyle = '#6c7299'; c.beginPath(); c.moveTo(0, 0); c.lineTo(26 * u, 35 * u); c.lineTo(18 * u, 70 * u); c.stroke();
  c.fillStyle = '#7b81aa'; circ(c, 18 * u, 74 * u, 9 * u);
  c.restore();
  c.restore();
  if (st.hp < 1) hpBar(c, x, base - s * 1.08, s * 0.55, st.hp);
}

function hpBar(c, x, y, w, frac){
  const h = Math.max(3, w * 0.09);
  c.fillStyle = 'rgba(10,8,30,.6)'; c.beginPath(); c.roundRect(x - w / 2 - 2, y - 2, w + 4, h + 4, h); c.fill();
  c.fillStyle = '#ff6b8a'; c.beginPath(); c.roundRect(x - w / 2, y, Math.max(h, w * frac), h, h / 2); c.fill();
}

/* ---------- Commander Nova ---------- */

/* Nova, the ship's Commander, on her comms feed: confident and kind -
   swept hair tied back, a scar through one brow, a half-smile, a dark
   uniform with rank bars, a headset with a boom mic. Her mouth moves as
   she talks; she blinks. r is her head's size. */
export function commanderFace(c, x, y, r, t, talking){
  const k = r / 50;
  c.save();
  /* uniform: a high collar, an epaulette, rank bars */
  const ug = c.createLinearGradient(x - 90 * k, 0, x + 90 * k, 0); ug.addColorStop(0, '#2f4a7a'); ug.addColorStop(1, '#18284a');
  c.fillStyle = '#d9a989'; c.fillRect(x - 15 * k, y + 28 * k, 30 * k, 30 * k);
  c.fillStyle = ug; c.beginPath(); c.ellipse(x, y + 106 * k, 92 * k, 54 * k, 0, Math.PI, 6.2832); c.fill();
  c.fillStyle = '#22355e'; c.beginPath(); c.moveTo(x - 30 * k, y + 50 * k); c.lineTo(x - 22 * k, y + 74 * k); c.lineTo(x, y + 64 * k); c.lineTo(x + 22 * k, y + 74 * k); c.lineTo(x + 30 * k, y + 50 * k); c.fill();
  c.fillStyle = '#e8b830'; c.beginPath(); c.roundRect(x - 86 * k, y + 60 * k, 40 * k, 12 * k, 3 * k); c.fill();
  for (let i = 0; i < 3; i++) c.fillRect(x + 38 * k + i * 10 * k, y + 74 * k, 6 * k, 14 * k);
  /* face, lit from the left */
  const fg = c.createRadialGradient(x - 18 * k, y - 12 * k, 4 * k, x, y, 54 * k); fg.addColorStop(0, '#fbe1cd'); fg.addColorStop(1, '#d9a78a');
  c.fillStyle = fg; c.beginPath(); c.moveTo(x - 40 * k, y - 20 * k); c.quadraticCurveTo(x - 42 * k, y + 30 * k, x - 10 * k, y + 46 * k); c.lineTo(x + 10 * k, y + 46 * k); c.quadraticCurveTo(x + 42 * k, y + 30 * k, x + 40 * k, y - 20 * k); c.quadraticCurveTo(x, y - 62 * k, x - 40 * k, y - 20 * k); c.fill();
  /* hair: a shaved side, a swept top, tied back */
  c.fillStyle = '#1f1530'; c.beginPath(); c.moveTo(x - 44 * k, y - 4 * k); c.quadraticCurveTo(x - 50 * k, y - 60 * k, x + 4 * k, y - 66 * k); c.quadraticCurveTo(x + 52 * k, y - 62 * k, x + 46 * k, y - 10 * k); c.quadraticCurveTo(x + 30 * k, y - 46 * k, x - 6 * k, y - 40 * k); c.quadraticCurveTo(x - 30 * k, y - 36 * k, x - 44 * k, y - 4 * k); c.fill();
  c.fillStyle = 'rgba(31,21,48,.45)'; c.beginPath(); c.ellipse(x + 41 * k, y - 4 * k, 6 * k, 22 * k, 0, 0, 6.2832); c.fill();
  c.fillStyle = '#1f1530'; c.beginPath(); c.ellipse(x + 52 * k, y - 40 * k, 12 * k, 20 * k, 0.6, 0, 6.2832); c.fill();
  /* eyes, one brow raised; the scar */
  const blink = (t % 4.1) < 0.12;
  for (const d of [-1, 1]){
    if (!blink){ c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x + d * 15 * k, y + 2 * k, 8 * k, 5 * k, 0, 0, 6.2832); c.fill(); c.fillStyle = '#2a1810'; circ(c, x + d * 15 * k, y + 2.5 * k, 4.2 * k); c.fillStyle = '#fff'; circ(c, x + d * 15 * k - 1.5 * k, y + k, 1.3 * k); }
    else { c.strokeStyle = '#2a1810'; c.lineWidth = 2 * k; c.beginPath(); c.moveTo(x + d * 15 * k - 7 * k, y + 2 * k); c.lineTo(x + d * 15 * k + 7 * k, y + 2 * k); c.stroke(); }
    c.strokeStyle = '#1f1530'; c.lineWidth = 3.5 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + d * 6 * k, y - 8 * k); c.lineTo(x + d * 25 * k, y + (d < 0 ? -14 : -9) * k); c.stroke();
  }
  c.strokeStyle = 'rgba(190,120,110,.8)'; c.lineWidth = 2 * k; c.beginPath(); c.moveTo(x + 20 * k, y - 16 * k); c.lineTo(x + 14 * k, y - 4 * k); c.stroke();
  /* the mouth: a half-smile, opening as she talks */
  const open = talking ? Math.abs(Math.sin(t * 14)) : 0;
  if (open > 0.15){ c.fillStyle = '#7a3530'; c.beginPath(); c.ellipse(x + 2 * k, y + 24 * k, 10 * k, 3 * k + open * 5 * k, 0, 0, 6.2832); c.fill(); }
  else { c.strokeStyle = '#a0504a'; c.lineWidth = 3 * k; c.beginPath(); c.moveTo(x - 10 * k, y + 24 * k); c.quadraticCurveTo(x + 4 * k, y + 28 * k, x + 13 * k, y + 20 * k); c.stroke(); }
  /* headset and boom mic */
  c.strokeStyle = '#d6e4f0'; c.lineWidth = 6 * k; c.beginPath(); c.arc(x, y - 8 * k, 54 * k, Math.PI * 1.06, Math.PI * 1.55); c.stroke();
  c.fillStyle = '#d6e4f0'; c.beginPath(); c.roundRect(x - 58 * k, y - 14 * k, 14 * k, 28 * k, 5 * k); c.fill();
  c.lineWidth = 3 * k; c.beginPath(); c.moveTo(x - 50 * k, y + 12 * k); c.lineTo(x - 18 * k, y + 32 * k); c.stroke();
  c.fillStyle = '#ff5b6b'; circ(c, x - 16 * k, y + 32 * k, 3 * k);
  c.restore();
}

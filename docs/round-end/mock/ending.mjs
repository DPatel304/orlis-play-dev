/* The shared round ending, as a MOCK (nothing here is in the app): the blur and the rising stands, the count-up, the spotlight and crown, the buttons.
   Everything is a pure function of the time `t` (seconds since the blur began), so any frame can be drawn on its own: drawEnding(c, scn, t).
   It draws with the app's own pieces: the avatar art (body), the palette by name (color), the app's font and "Finished!" lettering style, and the app's
   real results buttons (their markup is copied by render.mjs into ending.html). The background is a picture of the real Pop Party world (bg.jpg). */
import { color as pal, alpha as palAlpha } from '/src/games/assets/palette.js';
import { body, blinkAt } from '/src/toolbox/avatar-art.js';

export const W = 1920, H = 1080;
export const FONT = 'Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif';

/* ---------- the timeline (seconds after the "Finished!" hold ends) ---------- */
export const T = {
  rise: 0.8,                 /* blur and rise */
  countEnds: [2.6, 3.3, 4.0],/* the count-up: all start together; the lowest score stops first, then the next, the leader last (so about 4 s) */
  gap: 0.45,                 /* a breath after the last number stops */
  spot: 0.7,                 /* the spotlight comes up over this long */
  crownAt: 0.45, crownFall: 0.5,   /* the crown starts to fall this long after the reveal began, and lands 0.5 s later */
  lettersAt: 0.85,           /* the big lettering stamps in */
  buttonsAfter: 1.0,         /* the buttons fade in this long after the lettering */
  buttonsFade: 0.5,
  tail: 2.2                  /* how long the picture holds after the buttons are up */
};
export const countStart = T.rise;
/* when the reveal begins and the buttons come (a team game's single number stops earlier than the three-player count) */
export const revealOf = (scn) => countStart + (scn.kind === 'team' ? scn.teamEnd : T.countEnds[2]) + T.gap;
export const buttonsOf = (scn) => revealOf(scn) + T.lettersAt + T.buttonsAfter;
export const endOf = (scn) => buttonsOf(scn) + T.buttonsFade + T.tail;

/* ---------- the three scenes ---------- */
const LOOKS = {
  Maya: { colour: 'sky', face: { eyes: 'dot', mouth: 'smile' }, top: 'cap', outfit: 'stripes', outfitColour: 'ui.go', extra: 'none' },
  Leo: { colour: 'green', face: { eyes: 'happy', mouth: 'grin' }, top: 'none', outfit: 'overalls', outfitColour: 'ui.gold', extra: 'cheeks' },
  Ava: { colour: 'pink', face: { eyes: 'wide', mouth: 'smile' }, top: 'none', outfit: 'dots', outfitColour: 'touch.skyBlue', extra: 'glasses' }
};
const P = (name, score) => ({ name, look: LOOKS[name], fav: 'fav.' + LOOKS[name].colour, score });
export const SCENES = {
  players: { kind: 'players', players: [P('Maya', 287), P('Leo', 412), P('Ava', 356)], words: 'Winner!' },
  tie: { kind: 'players', players: [P('Maya', 287), P('Leo', 412), P('Ava', 412)], words: "It's a tie!" },
  team: { kind: 'team', players: [P('Maya', 0), P('Leo', 0), P('Ava', 0)], score: 24, words: 'We did it!', teamEnd: 3.2 }
};

/* ---------- small helpers ---------- */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeInOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const rnd = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const rr = (c, x, y, w, h, q) => { c.beginPath(); c.moveTo(x + q, y); c.arcTo(x + w, y, x + w, y + h, q); c.arcTo(x + w, y + h, x, y + h, q); c.arcTo(x, y + h, x, y, q); c.arcTo(x, y, x + w, y, q); c.closePath(); };

/* ---------- the layout ---------- */
const FLOOR = 860;                  /* where the stands stand */
const STAND_MIN = 140, STAND_GROW = 205;
const S_AV = 250;                   /* the avatars' size (their height is 0.875 of it) */
const NAME_Y = 914;

function layout(scn){
  if (scn.kind === 'team') return [{ x: W / 2, w: 880, i: -1 }];
  const w = 380, gap = 40, n = scn.players.length, tot = n * w + (n - 1) * gap, x0 = (W - tot) / 2 + w / 2;
  return scn.players.map((p, i) => ({ x: x0 + i * (w + gap), w, i }));
}

/* the count: every number starts at 0 together and eases out; which one stops first depends on the score's rank (the lowest first), not its size */
function countState(scn, t){
  const c = t - countStart;
  if (scn.kind === 'team'){
    const end = scn.teamEnd, x = clamp(c / end);
    return { vals: [24 * (1 - Math.pow(1 - x, 2.2))], ends: [end], since: [c - end], climbing: [c < end], targets: [24] };
  }
  const sc = scn.players.map(p => p.score), sorted = [...new Set(sc)].sort((a, b) => a - b);
  const ends = sc.map(s => T.countEnds[Math.min(2, sorted.indexOf(s) + (3 - sorted.length))]);
  const vals = sc.map((s, i) => s * (1 - Math.pow(1 - clamp(c / ends[i]), 2.2)));
  return { vals, ends, since: ends.map(e => c - e), climbing: ends.map(e => c < e), targets: sc };
}

/* ---------- the pieces ---------- */
/* "Finished!"'s lettering (round-end.js finishedStamp), with the words and the height as arguments */
export function lettering(c, t, text, cy, sizeK = 1){
  const e = clamp(t / 0.35), ease = 1 - Math.pow(1 - e, 3), over = 1 + 0.6 * Math.pow(1 - e, 2) * (1 - ease * 0.2);
  const size = Math.min(H * 0.24, W * 0.15) * sizeK;
  c.save();
  c.globalAlpha = Math.min(1, e * 3);
  c.translate(W / 2, cy); c.rotate(-0.045 * (1 - ease)); c.scale(over, over);
  c.font = `900 ${Math.round(size)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.shadowColor = palAlpha('shade.ink', 0.35); c.shadowBlur = size * 0.12; c.shadowOffsetY = size * 0.05;
  c.lineWidth = size * 0.2; c.strokeStyle = pal('earth.snow'); c.strokeText(text, 0, 0);
  c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.lineWidth = size * 0.1; c.strokeStyle = pal('shade.ink'); c.strokeText(text, 0, 0);
  c.fillStyle = pal('touch.sunflower'); c.fillText(text, 0, 0);
  c.restore();
}

/* a stand: the cube head's recipe (base colour, a light top edge, a shaded right side, the thin ink edge) at bar-chart size; (x, FLOOR - h) is its top */
function stand(c, x, w, h, fav){
  const base = pal(fav), light = pal(fav, 'light'), shade = pal(fav, 'shade'), top = FLOOR - h, q = 26, x0 = x - w / 2;
  c.save(); c.lineJoin = 'round';
  c.shadowColor = palAlpha('shade.ink', 0.35); c.shadowBlur = 40; c.shadowOffsetY = 14;
  c.fillStyle = base; rr(c, x0, top, w, h + 40, q); c.fill();
  c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.save(); rr(c, x0, top, w, h + 40, q); c.clip();
  c.fillStyle = light; c.fillRect(x0, top, w, 30);
  c.fillStyle = shade; c.fillRect(x0 + w * 0.82, top, w * 0.18, h + 40);
  c.restore();
  c.lineWidth = 6; c.strokeStyle = pal('shade.ink'); rr(c, x0, top, w, h + 40, q); c.stroke();
  c.restore();
}

/* a number, big, on a stand: snow lettering with an ink edge. pop scales it; glow is the tense climb's sunflower halo (0..1) */
function bigNumber(c, text, x, y, size, pop = 1, glow = 0, dx = 0, dy = 0){
  c.save(); c.translate(x + dx, y + dy); c.scale(pop, pop);
  c.font = `900 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (glow > 0){ c.shadowColor = palAlpha('touch.sunflower', 0.95 * glow); c.shadowBlur = size * 0.5 * glow; }
  c.lineWidth = size * 0.17; c.strokeStyle = pal('shade.ink'); c.strokeText(text, 0, 0);
  c.shadowColor = 'transparent'; c.shadowBlur = 0;
  c.fillStyle = pal('earth.snow'); c.fillText(text, 0, 0);
  c.restore();
}
function nameTag(c, text, x, y){
  c.save(); c.font = `800 72px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = 14; c.strokeStyle = pal('shade.ink'); c.strokeText(text, x, y);
  c.fillStyle = pal('earth.snow'); c.fillText(text, x, y);
  c.restore();
}

/* the crown (sunflower gold, the ink edge, three jewels); (x, y) is the middle of its bottom edge, w its width */
function crown(c, x, y, w, rot = 0){
  const h = w * 0.78;
  c.save(); c.translate(x, y); c.rotate(rot); c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-w / 2, 0); c.lineTo(-w / 2 - w * 0.03, -h * 0.82); c.lineTo(-w * 0.25, -h * 0.5); c.lineTo(0, -h); c.lineTo(w * 0.25, -h * 0.5); c.lineTo(w / 2 + w * 0.03, -h * 0.82); c.lineTo(w / 2, 0); c.closePath();
  c.fillStyle = pal('touch.sunflower'); c.fill();
  c.save(); c.clip(); c.fillStyle = pal('touch.sunflower', 'light'); c.fillRect(-w, -h * 1.1, w * 2, h * 0.16); c.fillStyle = pal('touch.sunflower', 'shade'); c.fillRect(w * 0.3, -h * 1.1, w, h * 1.2); c.restore();
  c.lineWidth = w * 0.05; c.strokeStyle = pal('shade.ink'); c.stroke();
  c.fillStyle = pal('touch.cherry'); c.beginPath(); c.arc(0, -h * 0.3, w * 0.075, 0, 6.283); c.fill(); c.lineWidth = w * 0.025; c.stroke();
  c.fillStyle = pal('touch.skyBlue'); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * w * 0.3, -h * 0.2, w * 0.055, 0, 6.283); c.fill(); c.stroke(); }
  c.restore();
}

/* confetti: a pure function of time. A shower from the top and a burst off the winner's stand when the crown lands. */
function confetti(c, t0, t, cols, bx, by){
  const age = t - t0; if (age < 0) return;
  const N = 150;
  for (let i = 0; i < N; i++){
    const burst = i < 70, spawn = burst ? 0 : rnd(i, 3) * 2.6, a = age - spawn; if (a < 0) continue;
    let x, y;
    if (burst){
      const ang = -Math.PI / 2 + (rnd(i, 4) - 0.5) * 2.1, sp = 650 + rnd(i, 5) * 850, dr = Math.exp(-1.4 * a);
      x = bx + Math.cos(ang) * sp * (1 - dr) / 1.4; y = by + Math.sin(ang) * sp * (1 - dr) / 1.4 + 330 * a * a + 60 * a;
    } else {
      x = rnd(i, 6) * W + Math.sin(a * 2 + i) * 40; y = -40 + a * (260 + rnd(i, 7) * 160);
    }
    if (y > H + 40 || x < -40 || x > W + 40) continue;
    c.save(); c.translate(x, y); c.rotate(rnd(i, 8) * 6.28 + a * (2 + rnd(i, 9) * 4)); c.scale(1, Math.cos(a * (3 + rnd(i, 10) * 4) + i));
    c.fillStyle = cols[i % cols.length]; c.fillRect(-11, -6, 22, 12);
    c.restore();
  }
}

/* ---------- one frame ---------- */
let bg = null;
export function setBackground(img){ bg = img; }
const dimCanvas = typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: W, height: H }) : null;

export function drawEnding(c, scn, t, { fin = true } = {}){
  const rise = easeInOut(t / T.rise), cs = countState(scn, t), lay = layout(scn), team = scn.kind === 'team';
  c.clearRect(0, 0, W, H);

  /* the world, blurred and dimmed under a soft veil (it is a little larger so the blur has no clear edge) */
  const bl = 11 * easeOut(t / T.rise);
  c.save(); c.filter = `blur(${bl.toFixed(2)}px)`; c.translate(W / 2, H / 2); c.scale(1.06, 1.06); c.drawImage(bg, -W / 2, -H / 2, W, H); c.restore();
  const ve = easeOut(t / T.rise);
  c.fillStyle = palAlpha('shade.paper', 0.16 * ve); c.fillRect(0, 0, W, H);
  c.fillStyle = palAlpha('shade.ink', 0.34 * ve); c.fillRect(0, 0, W, H);

  /* "Finished!" does not just vanish: it lifts away over the first third of a second */
  if (fin && t < 0.4){
    const k = t / 0.4; c.save(); c.globalAlpha = 1 - easeOut(k); c.translate(0, -k * 60); lettering(c, 1, 'Finished!', H * 0.46); c.restore();
  }

  /* the stage rises from below */
  const dy = (1 - rise) * 640;
  c.save(); c.translate(0, dy);
  const g = c.createLinearGradient(0, FLOOR, 0, H); g.addColorStop(0, palAlpha('shade.ink', 0.0)); g.addColorStop(0.25, palAlpha('shade.ink', 0.5)); g.addColorStop(1, palAlpha('shade.ink', 0.7));
  c.fillStyle = g; c.fillRect(0, FLOOR - 10, W, H - FLOOR + 10 + 700);

  const revealAt = revealOf(scn), reveal = t - revealAt, rv = reveal >= 0;
  const winners = team ? [] : (() => { const m = Math.max(...scn.players.map(p => p.score)); return scn.players.map((p, i) => p.score === m ? i : -1).filter(i => i >= 0); })();
  const tense = cs.climbing.filter(Boolean).length <= 2 && cs.climbing.filter(Boolean).length > 0 && !team && t > countStart;
  const heightOf = (i, v) => {
    const mx = team ? 24 : Math.max(...scn.players.map(p => p.score));
    const settle = cs.since[team ? 0 : i], bounce = settle > 0 ? 1 + 0.04 * Math.exp(-6 * settle) * Math.cos(2 * Math.PI * 3.2 * settle) : 1;
    return (STAND_MIN + STAND_GROW * v / mx) * bounce;
  };

  const pos = [];       /* where each avatar stands, for the crown and the spotlight */
  lay.forEach((L, k) => {
    const v = cs.vals[team ? 0 : L.i], h = heightOf(L.i, t < countStart ? 0 : v), climbing = cs.climbing[team ? 0 : L.i] && t >= countStart;
    const shk = climbing && tense ? 4 * (0.5 + 0.5 * Math.sin(t * 41 + L.i)) : 0, sx = shk * Math.sin(t * 97 + L.i * 2), sy = shk * Math.cos(t * 83 + L.i);
    const fav = team ? 'ui.gold' : scn.players[L.i].fav;
    stand(c, L.x + sx, L.w, h, fav);
    /* the number, big, on the stand's front */
    const settle = cs.since[team ? 0 : L.i], pop = t >= countStart && settle > 0 ? 1 + 0.26 * Math.exp(-6 * settle) * Math.cos(2 * Math.PI * 2.6 * settle) : 1;
    const glow = climbing && tense ? 0.55 + 0.45 * Math.sin(t * 12 + L.i) : 0;
    const txt = String(Math.round(t < countStart ? 0 : v));
    bigNumber(c, txt, L.x + sx, FLOOR - h + (team ? 120 : 98) + sy, team ? 190 : 110, pop * (climbing && tense ? 1.04 : 1), Math.max(0, glow), 0, 0);
    nameTag(c, team ? 'Maya, Leo and Ava' : scn.players[L.i].name, L.x, NAME_Y);
    /* the avatars stand on the top */
    const who = team ? [-1, 0, 1].map((d, j) => ({ x: L.x + d * 300, j })) : [{ x: L.x, j: L.i }];
    for (const a of who){
      const p = scn.players[a.j], tt = t + a.j * 0.37;
      const win = rv && winners.includes(a.j) || (team && rv);
      const hop = settle > 0 && settle < 0.4 ? Math.sin(Math.PI * settle / 0.4) * S_AV * 0.16 : 0;
      /* alive: a gentle bob all the time, arms going; the winner and the team cheer, the others clap and sway (nobody droops) */
      const pose = rv ? (win ? 'cheer' : (a.j % 2 ? 'clap' : 'dance')) : (a.j === 1 ? 'cheer' : a.j === 0 ? 'clap' : 'dance');
      const bob = Math.abs(Math.sin(tt * Math.PI * (win ? 2.4 : 1.7))) * S_AV * (win ? 0.07 : 0.04);
      const by = FLOOR - h + 26 - bob - hop + sy;
      body(c, a.x + sx, by, S_AV, p.look, tt, pose, { face: { blink: blinkAt(tt), look: null, talk: null }, still: false });
      pos.push({ x: a.x, top: by - S_AV * 0.875, i: a.j, standTop: FLOOR - h });
    }
  });
  c.restore();

  /* ----- the reveal: the scene dims except a soft spotlight on the winner (or the team); a crown drops; confetti; the lettering ----- */
  if (rv){
    const sp = easeOut(reveal / T.spot), targets = team ? [{ x: W / 2 }] : pos.filter(p => winners.includes(p.i));
    const d = dimCanvas.getContext('2d'); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H);
    d.fillStyle = palAlpha('shade.ink', 0.5 * sp); d.fillRect(0, 0, W, H);
    d.globalCompositeOperation = 'destination-out';
    for (const tg of targets){
      const R = team ? 880 : 620, gr = d.createRadialGradient(tg.x, 620, R * 0.35, tg.x, 620, R);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.fillRect(0, 0, W, H);
    }
    c.drawImage(dimCanvas, 0, 0);
    /* the beam of light: a pale cone from above onto each lit stand */
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const tg of targets){
      const hw = team ? 560 : 260, bw = team ? 80 : 40, gr = c.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, 'rgba(255,244,207,0)'); gr.addColorStop(0.5, `rgba(255,244,207,${0.09 * sp})`); gr.addColorStop(0.82, `rgba(255,244,207,${0.17 * sp})`); gr.addColorStop(1, 'rgba(255,244,207,0)');
      c.fillStyle = gr; c.beginPath(); c.moveTo(tg.x - bw, 0); c.lineTo(tg.x + bw, 0); c.lineTo(tg.x + hw * 1.25, H); c.lineTo(tg.x - hw * 1.25, H); c.closePath(); c.fill();
    }
    c.restore();
    /* the crowns */
    if (!team) for (const tg of targets){
      const a = reveal - T.crownAt;
      if (a >= 0){
        const f = clamp(a / T.crownFall), restY = tg.top + 22, wC = S_AV * 0.5;
        let yy, rot;
        if (a < T.crownFall){ yy = restY - 520 * (1 - f * f); rot = -0.35 * (1 - f); }
        else { const b = a - T.crownFall; yy = restY - Math.abs(Math.sin(b * Math.PI * 3.1)) * 70 * Math.exp(-4.2 * b); rot = 0.12 * Math.exp(-4 * b) * Math.sin(b * 22); }
        crown(c, tg.x, yy, wC, rot);
      }
    }
    /* confetti: in the winner's colour (both winners' colours in a tie; the three players' in a team game) */
    const cols = (team ? scn.players : winners.map(i => scn.players[i])).flatMap(p => { const f = p.fav; return [pal(f), pal(f, 'light'), pal(f, 'shade'), pal('earth.snow')]; });
    const land = T.crownAt + T.crownFall;
    if (team) confetti(c, revealAt + 0.3, t, cols, W / 2, FLOOR - 400);
    else for (const tg of targets) confetti(c, revealAt + land, t, cols, tg.x, tg.top - 40);
    /* the big lettering, in the same style as "Finished!" */
    if (reveal >= T.lettersAt) lettering(c, reveal - T.lettersAt, scn.words, 110, scn.words.length > 9 ? 0.56 : 0.66);
  }
}

/* the buttons' opacity at time t (the DOM row is faded by the page) */
export const buttonsOpacity = (scn, t) => easeOut((t - buttonsOf(scn)) / T.buttonsFade);

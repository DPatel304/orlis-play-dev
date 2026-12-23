/* The results stage (decision 0088): the shared ending of every game that tallies. After "Finished!" (0087, round-end.js) the live game stays as a blurred,
   dimmed backdrop; one stand per player rises from the bottom with their avatar on it (copying the child through the camera) and their name; the numbers
   count up from 0 and the stands grow with them; then a spotlight, a crown and big lettering ("Winner!", "It's a tie!", "We did it!", "Great job!")
   with confetti; then Play again and Home fade in.

   Everything that decides something is pure and testable without a screen: planFrom (who stands, what ending), countState (the numbers at a time),
   the timeline (timesOf) and the ResultsStage clock. draw() paints one frame as a pure function of the stage's time. It is a port of the owner-approved
   mock-up (docs/round-end/mock/ending.mjs), which has the same drawing and the same timings, with real players and live avatars.
   Time `t` is in seconds since the stage began (the end of the "Finished!" hold); all sizes are in a 1920 x 1080 picture, scaled to the window. */
import { color as pal, alpha as palAlpha, tone } from './assets/palette.js';
import { body, blinkAt, figure } from '../ui/avatar-art.js';
import { hatHeight } from '../ui/accessories.js';

export const FONT = 'Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif';
export const DESIGN_W = 1920, DESIGN_H = 1080;

/* ---------- the named numbers (seconds unless said) ---------- */
export const T = {
  rise: 0.8,                 /* blur and rise: the world blurs and dims, the stands come up from the bottom */
  blurPx: 11,                /* the backdrop's blur, in full-size pixels */
  countLast: 4.0,            /* the count-up: the leader's number stops this long after it starts (so the whole count is about 4 s, whatever the scores) */
  countStep: 0.7,            /* each lower rank stops this much sooner (0.5 with four distinct scores, so the first still has a count to make) */
  countStep4: 0.5,
  countSingle: 3.2,          /* a team's one number, or a lone player's: how long it counts */
  curve: 2.2,                /* the count's ease-out: 1 - (1 - x)^2.2 (fast at first, then crawling the last half second) */
  tenseFrom2: 1.6,           /* with only two players, the tense climb is the last this-many seconds of the count */
  gap: 0.45,                 /* a breath after the last number stops */
  spot: 0.7,                 /* the spotlight comes up over this long */
  crownAt: 0.45, crownFall: 0.5,   /* the crown starts to fall this long after the reveal began, and lands 0.5 s later */
  lettersAt: 0.85,           /* the big lettering stamps in this long after the reveal began */
  buttonsAfter: 1.0,         /* Play again and Home fade in this long after the lettering */
  buttonsFade: 0.5,
  tail: 2.2,                 /* how long the picture is held after the buttons are up (for a recording; the stage itself waits for ever) */
  lift: 0.4                  /* "Finished!" lifts away over this long as the stage begins */
};
export const SIZE = {        /* the 1920 x 1080 picture */
  floor: 820,                /* where the stands stand (0195: a little higher, so each child's award fits on the floor in front) */
  standW: 380, standGap: 40, teamW: 880,
  standMin: 190, standGrow: 180,   /* a stand is at least standMin tall and grows up to standGrow more for the leader (0195: room for the number and what it counts) */
  avatar: 250,               /* the avatars' size (their height is 0.875 of it) */
  numberSize: 104, teamNumberSize: 190,
  unitS: 32, awardS: 30, awardY: 870,   /* (0195) what the number counts, under it; each child's award, in a white pill on the floor in front of their stand */
  lettersY: 110, lettersK: 0.66, lettersLongK: 0.56, lettersXLongK: 0.44   /* "Winner!" is drawn at 66 % of "Finished!"'s size so it clears the crown */
};
export const WORDS = { winner: 'Winner!', tie: "It's a tie!", team: 'We did it!', solo: 'Great job!', tried: 'Good try!' };

/* ---------- who stands, and which ending ---------- */
/* Everything the shell knows when a round has ended, in one place, so the choice can be tested.
     kids   [{ seat, name, look, color, value }]  who played, in seat order (value: their count, or null when the game shows none - a quiet row, a health bar)
     total  the team's number (teamTotal(), else the sum of the counts); a team that ends on 0 gets "Good try!" and no stand (empty: true)
     team   the game says it has one team number (it has teamTotal())
     winner what the game's winner() said: a seat, -1 (a tie, or nobody beats anybody), or null
     passive  a story: nothing to tally
     story  the game ends like a story (its ending() says 'story'): the big words and its own line, no stand and no number
     lowerWins  the numbers are TIMES (a Course game, 0103): the lowest wins; the stands show each time and their height is the inverse of it (the fastest is tallest)
     format   how the numbers are written: 'time' (1:12.4); anything else is a whole number (only a lowerWins plan carries it)
   Returns null when there is no stage to show (a story, or nobody played): the plain card stays for those. Otherwise
     { kind: 'players' | 'team' | 'solo', entries, winners: [index into entries], words, total, numbers: whether numbers count } */
export function planFrom({ kids = [], total = 0, team = false, story = false, winner = null, passive = false, lowerWins = false, format = null } = {}){
  if (passive || !kids.length) return null;
  /* a story ending (Pip's Way Home, Snowman Rescue, Lost Alien Ship): everyone together, the big words and the game's own line, no stand and no number */
  if (story){
    const entries = kids.map(k => ({ seat: k.seat, name: k.name, look: k.look, color: k.color, value: null }));
    return { kind: 'team', entries, winners: [], words: Number(total) > 0 ? (entries.length === 1 ? WORDS.solo : WORDS.team) : WORDS.tried, total: 0, numbers: false, empty: true, story: true };
  }
  if (lowerWins) return planLower({ kids, total, winner, format });
  const entries = kids.map(k => ({ seat: k.seat, name: k.name, look: k.look, color: k.color, value: k.value == null ? null : Math.max(0, Number(k.value) || 0) }));
  const counted = entries.every(e => e.value != null);
  const tot = Math.max(0, Number(total) || 0);
  if (entries.length === 1){
    const e = entries[0], v = e.value != null && !team ? e.value : tot;
    /* a child alone who ends on 0: "Good try!" on the floor, as a team on 0 (the playtest, 2026-12-16: "Great job!" stood over a 0) */
    if (!(v > 0)) return { kind: 'solo', entries, winners: [], words: WORDS.tried, total: 0, numbers: false, empty: true };
    return { kind: 'solo', entries, winners: [], words: WORDS.solo, total: v, numbers: counted || tot > 0 };
  }
  /* a team that ends on 0 gets "Good try!" and no stand: "We did it!" over an empty stand read wrong (the owner, 2026-12-14) */
  const teamEnding = () => {
    const total = counted || tot > 0 ? Math.max(tot, counted ? entries.reduce((s, e) => s + e.value, 0) : 0) : 0;
    return total > 0 ? { kind: 'team', entries, winners: [], words: WORDS.team, total: tot > 0 ? tot : total, numbers: true }
                     : { kind: 'team', entries, winners: [], words: WORDS.tried, total: 0, numbers: false, empty: true };
  };
  if (team || !counted) return teamEnding();
  const max = Math.max(...entries.map(e => e.value));
  if (max <= 0) return teamEnding();                       /* nobody scored: everyone did it together */
  const top = entries.map((e, i) => (e.value === max ? i : -1)).filter(i => i >= 0);
  let winners = top;
  if (Number.isInteger(winner) && winner >= 0){
    const i = entries.findIndex(e => e.seat === winner);
    if (i >= 0) winners = [i];                              /* the game's own winner() (Rocket Race decides by exact miles) */
  } else if (winner === -1 && top.length < 2) return teamEnding();      /* "no contest" with nobody level at the top: a team game */
  return { kind: 'players', entries, winners, words: winners.length > 1 ? WORDS.tie : WORDS.winner, total: 0, numbers: true };
}

/* The plan for a game whose numbers are times, the lowest winning (Course games, 0103): one child alone gets "Great job!" and their own time; two or more get a winner
   (the fastest; "It's a tie!" when two are level) with the stands' heights the inverse of the times. A child with no time (value null) makes it a team ending. */
function planLower({ kids, total, winner, format }){
  const entries = kids.map(k => ({ seat: k.seat, name: k.name, look: k.look, color: k.color, value: k.value == null ? null : Math.max(0, Number(k.value) || 0) }));
  const counted = entries.every(e => e.value != null && e.value > 0), tag = { lower: true, format: format || 'time' };
  if (entries.length === 1){
    const e = entries[0], v = counted ? e.value : Math.max(0, Number(total) || 0);
    return { kind: 'solo', entries, winners: [], words: WORDS.solo, total: v, numbers: v > 0, ...tag };
  }
  if (!counted) return { kind: 'team', entries, winners: [], words: WORDS.team, total: 0, numbers: false, ...tag };
  const min = Math.min(...entries.map(e => e.value));
  let winners = entries.map((e, i) => (e.value === min ? i : -1)).filter(i => i >= 0);
  if (Number.isInteger(winner) && winner >= 0){ const i = entries.findIndex(e => e.seat === winner); if (i >= 0) winners = [i]; }
  return { kind: 'players', entries, winners, words: winners.length > 1 ? WORDS.tie : WORDS.winner, total: 0, numbers: true, ...tag };
}

/* a time as it is written on a stand: 72.4 seconds is 1:12.4, 8.04 is 0:08.0 */
export function timeText(secs){
  const tenths = Math.max(0, Math.round((Number(secs) || 0) * 10)), m = Math.floor(tenths / 600), s = (tenths % 600) / 10;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}

/* ---------- the count-up ---------- */
/* When each number stops, in seconds into the count: by RANK (the lowest score first, the leader last), not by size, so a count of 287 takes no longer than a count
   of 28. Equal scores stop together. The leader's stop is always countLast; each lower rank stops countStep sooner (countStep4 when there are four distinct scores). */
export function endsFor(values){
  const ranks = [...new Set(values)].sort((a, b) => a - b), m = ranks.length;
  const step = m >= 4 ? T.countStep4 : T.countStep;
  return values.map(v => T.countLast - (m - 1 - ranks.indexOf(v)) * step);
}
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const easeCount = (x) => 1 - Math.pow(1 - clamp(x), T.curve);
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeInOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

/* The count at time c (seconds since the count began): for each entry its number now, when it stops, whether it is still climbing and how long since it stopped.
   A team or a lone player has one number (index 0). */
export function countState(plan, c){
  if (plan.kind !== 'players'){
    const end = T.countSingle;
    return { vals: [plan.total * easeCount(c / end)], ends: [end], since: [c - end], climbing: [c < end], targets: [plan.total], tense: false };
  }
  const targets = plan.entries.map(e => e.value), ends = endsFor(plan.lower ? targets.map(v => -v) : targets);      /* (times: the slowest stops first, the fastest, the leader, last) */
  const vals = targets.map((v, i) => v * easeCount(c / ends[i]));
  const climbing = ends.map(e => c < e);
  const n = climbing.filter(Boolean).length, N = plan.entries.length;
  /* with two numbers left climbing they shake and glow and the drumroll intensifies (with only two players, only the last stretch) */
  const tense = n > 0 && n <= 2 && c > 0 && (N >= 3 || c >= T.countLast - T.tenseFrom2);
  return { vals, ends, since: ends.map(e => c - e), climbing, targets, tense };
}

/* The times of the stage's moments, seconds after it began. */
export function timesOf(plan){
  const countStart = T.rise;
  const countEnd = countStart + (!plan.numbers ? 0 : plan.kind === 'players' ? T.countLast : T.countSingle);      /* (no number to show: no wait, and no sound of counting) */
  const reveal = countEnd + T.gap, lettering = reveal + T.lettersAt, buttons = lettering + T.buttonsAfter;
  return { countStart, countEnd, reveal, crown: reveal + T.crownAt + T.crownFall, lettering, buttons, buttonsDone: buttons + T.buttonsFade, end: buttons + T.buttonsFade + T.tail };
}
export const buttonsOpacity = (plan, t) => easeOut((t - timesOf(plan).buttons) / T.buttonsFade);

/* the numbers as written: whole, with a comma over a thousand (Rocket Race's miles) */
export const numText = (v) => { const n = Math.max(0, Math.round(v)); return n >= 1000 ? n.toLocaleString('en-US') : String(n); };

/* ---------- the clock of the stage, and its sounds ---------- */
/* A tick of the count-up every this-many seconds (sfx.drumHit: a soft plink climbing a pentatonic scale, 0120; it was a noise drumroll); faster with two left (the ticks get louder and closer). */
export const DRUM = { every: 0.1, everyTense: 0.055 };
/* sound: { whoosh, drumHit(k 0..1), countDing(rank, of, leader), cymbal, crownLand, winnerFanfare, cheer }: sfx has them all; a test passes a recorder. */
export class ResultsStage {
  constructor(plan, { sound = null } = {}){
    this.plan = plan; this.sound = sound || {}; this.t = 0; this.skipped = false;
    this.times = timesOf(plan);
    this.fired = new Set(); this.nextDrum = this.times.countStart; this.ringed = new Set();
  }
  /* seconds since the stage began */
  get buttonsOn(){ return this.t >= this.times.buttons; }     /* Play again and Home can be chosen from here on (and not before) */
  get revealed(){ return this.t >= this.times.reveal; }
  get done(){ return this.t >= this.times.buttonsDone; }
  /* a grown-up skips straight to the end state: no sounds are played for what was skipped, and the buttons are there at once */
  skip(){
    if (this.done) return false;
    this.skipped = true;
    this.t = this.times.buttonsDone;
    return true;
  }
  say(name, ...a){ if (this.fired.has(name)) return; this.fired.add(name); try { this.sound[name]?.(...a); } catch (e){ /* (no sound is no reason to stop) */ } }
  step(dt){
    const was = this.t; this.t += dt;
    if (this.skipped) return;
    const { plan, times: T_ } = this, t = this.t;
    if (was <= 0) this.say('whoosh');
    /* the drumroll, a hit at a time: closer together and louder when two are left */
    if (t >= T_.countStart && t < T_.countEnd){
      const cs = countState(plan, t - T_.countStart);
      while (this.nextDrum <= t){
        const k = clamp((this.nextDrum - T_.countStart) / (T_.countEnd - T_.countStart));
        try { this.sound.drumHit?.(cs.tense ? 0.65 + 0.35 * k : 0.2 + 0.4 * k); } catch (e){ /* (no sound) */ }
        this.nextDrum += cs.tense ? DRUM.everyTense : DRUM.every;
      }
    }
    /* a "ding" as each number stops (higher for each, the leader's last and bigger) */
    if (plan.numbers && t >= T_.countStart){
      const cs = countState(plan, t - T_.countStart), ranks = [...new Set(cs.ends)].sort((a, b) => a - b);
      cs.ends.forEach((e, i) => {
        if (t - T_.countStart >= e && !this.ringed.has(e)){
          this.ringed.add(e);
          const r = ranks.indexOf(e);
          try { this.sound.countDing?.(r, ranks.length, r === ranks.length - 1); } catch (x){ /* (no sound) */ }
        }
      });
    }
    if (t >= T_.reveal) this.say('cymbal');
    if (t >= T_.crown && plan.kind === 'players') this.say('crownLand');
    if (t >= T_.lettering) this.say(plan.kind === 'players' ? 'winnerFanfare' : 'cheer');
  }
}

/* ---------- the drawing ---------- */
const rnd = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const rr = (c, x, y, w, h, q) => { c.beginPath(); c.moveTo(x + q, y); c.arcTo(x + w, y, x + w, y + h, q); c.arcTo(x + w, y + h, x, y + h, q); c.arcTo(x, y + h, x, y, q); c.arcTo(x, y, x + w, y, q); c.closePath(); };

/* the stands' places, in the 1920 x 1080 picture: one per player, centred; a team has one wide stand */
export function layout(plan){
  if (plan.kind === 'team') return [{ x: DESIGN_W / 2, w: SIZE.teamW, i: -1 }];
  const n = plan.entries.length, w = SIZE.standW, gap = SIZE.standGap, tot = n * w + (n - 1) * gap, x0 = (DESIGN_W - tot) / 2 + w / 2;
  return plan.entries.map((e, i) => ({ x: x0 + i * (w + gap), w, i }));
}

/* "Finished!"'s lettering (round-end.js finishedStamp) with the words and the height as arguments; (W, H) is the picture it is drawn in */
export function lettering(c, W, H, t, text, cy, sizeK = 1){
  const e = clamp(t / 0.35), ease = 1 - Math.pow(1 - e, 3), over = 1 + 0.6 * Math.pow(1 - e, 2) * (1 - ease * 0.2);
  const size = Math.min(H * 0.24, W * 0.15) * sizeK;
  c.save();
  c.globalAlpha *= Math.min(1, e * 3);
  c.translate(W / 2, cy); c.rotate(-0.045 * (1 - ease)); c.scale(over, over);
  c.font = `900 ${Math.round(size)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.shadowColor = palAlpha('shade.ink', 0.35); c.shadowBlur = size * 0.12; c.shadowOffsetY = size * 0.05;
  c.lineWidth = size * 0.16; c.strokeStyle = pal('shade.ink'); c.strokeText(text, 0, 0);       /* (0102: all big lettering is white with a rounded ink outline and a soft drop shadow; the CSS .orlis-word is the same) */
  c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.fillStyle = pal('earth.snow'); c.fillText(text, 0, 0);
  c.restore();
}

/* a stand: the cube head's recipe (base colour, a light top edge, a shaded right side, the thin ink edge) at bar-chart size; (x, floor - h) is its top */
function stand(c, x, w, h, base, floor){
  const light = tone(base, 'light'), shade = tone(base, 'shade'), top = floor - h, q = 26, x0 = x - w / 2;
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

/* a number, big, on a stand: snow lettering with an ink edge, shrunk to fit maxW. pop scales it; glow is the tense climb's sunflower halo (0..1) */
function bigNumber(c, text, x, y, size, maxW, pop = 1, glow = 0){
  c.save(); c.font = `900 ${size}px ${FONT}`;
  const wid = c.measureText ? c.measureText(text).width : 0;
  if (wid > maxW && wid > 0) size = Math.max(24, Math.floor(size * maxW / wid));
  c.translate(x, y); c.scale(pop, pop);
  c.font = `900 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (glow > 0){ c.shadowColor = palAlpha('touch.sunflower', 0.95 * glow); c.shadowBlur = size * 0.5 * glow; }
  c.lineWidth = size * 0.17; c.strokeStyle = pal('shade.ink'); c.strokeText(text, 0, 0);
  c.shadowColor = 'transparent'; c.shadowBlur = 0;
  c.fillStyle = pal('earth.snow'); c.fillText(text, 0, 0);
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

/* confetti: a pure function of time. A shower from the top and a burst off the winner's stand when the crown lands. (W, H): the picture. */
function confetti(c, W, H, t0, t, cols, bx, by){
  const age = t - t0; if (age < 0 || !cols.length) return;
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

/* A child's landmarks moved onto a stand: the same pose (arms, legs, lean, head), at the avatar's size, with the middle of their hips over x and their
   lowest foot on `floorY` (a jump stays on the stand). lm: the camera's landmarks (0..1); (W, H): the picture; S: the avatar's size.
   Returns landmarks for figure() in the same picture, or null when there is not enough of the child to copy (no shoulders). */
export function standLandmarks(lm, W, H, x, floorY, S){
  if (!lm || !lm[11] || !lm[12]) return null;
  const seen = (i) => lm[i] && (lm[i].v ?? lm[i].visibility ?? 1) > 0.3, P = (i) => [lm[i].x * W, lm[i].y * H];
  const ls = P(11), rs = P(12), sw = Math.hypot(ls[0] - rs[0], ls[1] - rs[1]);
  if (!(sw > 6)) return null;
  const ms = [(ls[0] + rs[0]) / 2, (ls[1] + rs[1]) / 2];
  const hipOf = (i, sh) => (seen(i) ? P(i) : [sh[0], sh[1] + sw * 1.5]);
  const lh = hipOf(23, ls), rh = hipOf(24, rs), mh = [(lh[0] + rh[0]) / 2, (lh[1] + rh[1]) / 2];
  const nose = seen(0) ? P(0) : [ms[0], ms[1] - sw * 0.8];
  const D = Math.max(sw * 1.6, Math.min(sw * 4, Math.hypot(nose[0] - mh[0], nose[1] - mh[1])));
  const k = 0.475 * S / D;
  const ank = [27, 28].filter(seen).map(i => P(i)[1]), floor = ank.length ? Math.max(...ank) : mh[1] + D * 1.1;
  return Array.from({ length: Math.max(lm.length, 33) }, (_, i) => {
    const p = lm[i]; if (!p) return { x: 0, y: 0, v: 0 };
    return { x: (x + (p.x * W - mh[0]) * k) / W, y: (floorY + (p.y * H - floor) * k) / H, v: p.v ?? p.visibility ?? 1 };
  });
}

let dimCanvas = null;
function dimLayer(W, H){
  try {
    if (!dimCanvas || dimCanvas.width !== W || dimCanvas.height !== H){
      dimCanvas = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(W, H) : typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: W, height: H }) : null;
    }
    return dimCanvas && dimCanvas.getContext && dimCanvas.getContext('2d') ? dimCanvas : null;
  } catch (e){ return null; }
}

/* The look of one frame (the stage's time t) as a pure drawing. env:
     backdrop  an image or canvas of the live game (drawn blurred and dimmed behind), or null
     poseOf(seat) the camera's landmarks for that player now (or null when they are not in view: their avatar then stands calmly)
     sway  a small slow drift (0..1) for a backdrop that does not move by itself */
export function draw(c, W, H, stage, env = {}){
  const plan = stage.plan, t = stage.t, tm = stage.times;
  const k = Math.min(W / DESIGN_W, H / DESIGN_H), ox = (W - DESIGN_W * k) / 2, oy = (H - DESIGN_H * k) / 2;
  const team = plan.kind === 'team', solo = plan.kind === 'solo', lay = layout(plan);
  const rise = easeInOut(t / T.rise), veil = easeOut(t / T.rise);
  const cs = countState(plan, Math.max(0, t - tm.countStart)), counting = t >= tm.countStart;

  /* the world, blurred and dimmed under a soft veil (where the game had it: no zoom, 0226; drifting a little so it never freezes) */
  if (env.backdrop){
    const bl = T.blurPx * (W / DESIGN_W) * easeOut(t / T.rise), sw = (env.sway || 0) * veil;
    c.drawImage(env.backdrop, 0, 0, W, H);                   /* (under the blurred copy, whose edges fade to nothing) */
    c.save();
    if ('filter' in c && bl > 0.1) c.filter = `blur(${bl.toFixed(2)}px)`;
    c.translate(W / 2 + Math.sin(t * 0.5) * W * 0.004 * sw, H / 2 + Math.cos(t * 0.4) * H * 0.004 * sw);
    c.drawImage(env.backdrop, -W / 2, -H / 2, W, H); c.restore();
  }
  c.fillStyle = palAlpha('earth.snow', 0.28 * veil); c.fillRect(0, 0, W, H);      /* (0195: a light wash, brighter than the old dusk veil) */

  /* "Finished!" does not just vanish: it lifts away over the first moments */
  if (t < T.lift){
    const u = t / T.lift; c.save(); c.globalAlpha = 1 - easeOut(u); c.translate(ox, oy + -u * 60 * k); c.scale(k, k);
    lettering(c, DESIGN_W, DESIGN_H, 1, 'Finished!', DESIGN_H * 0.46); c.restore();
  }

  /* the stage, in the 1920 x 1080 picture, rising from below */
  c.save(); c.translate(ox, oy); c.scale(k, k);
  c.translate(0, (1 - rise) * 640);
  const g = c.createLinearGradient(0, SIZE.floor, 0, DESIGN_H); g.addColorStop(0, palAlpha('shade.ink', 0.0)); g.addColorStop(0.25, palAlpha('shade.ink', 0.22)); g.addColorStop(1, palAlpha('shade.ink', 0.32));
  c.fillStyle = g; c.fillRect(-ox / k - 10, SIZE.floor - 10, W / k + 20, DESIGN_H - SIZE.floor + 10 + 900 + oy / k);

  const reveal = t - tm.reveal, rv = reveal >= 0, winners = plan.winners;
  const maxV = team || solo ? Math.max(1, plan.total) : Math.max(1, ...plan.entries.map(e => e.value));
  /* (times, lowerWins: a stand is as tall as the fastest time is to its own, the inverse of the time, growing with the count) */
  const fastest = plan.lower && !team && !solo ? Math.min(...plan.entries.map(e => e.value)) : 0;
  const heightOf = (i, v) => {
    const settle = cs.since[team || solo ? 0 : i], bounce = counting && settle > 0 ? 1 + 0.04 * Math.exp(-6 * settle) * Math.cos(2 * Math.PI * 3.2 * settle) : 1;
    const share = fastest ? (fastest / Math.max(1e-6, cs.targets[i])) * Math.min(1, v / Math.max(1e-6, cs.targets[i])) : Math.min(1, v / maxV);
    return (SIZE.standMin + SIZE.standGrow * share) * bounce;
  };

  const pos = [];       /* where each avatar stands, for the crown and the spotlight */
  lay.forEach((L) => {
    const one = team || solo, ix = one ? 0 : L.i;
    const v = counting ? cs.vals[ix] : 0, h = plan.empty ? 0 : heightOf(ix, v), climbing = counting && cs.climbing[ix];   /* (empty: a team on 0 stands on the floor, no stand) */
    const tense = cs.tense && climbing;
    const shk = tense ? 4 * (0.5 + 0.5 * Math.sin(t * 41 + L.i)) : 0, sx = shk * Math.sin(t * 97 + L.i * 2), sy = shk * Math.cos(t * 83 + L.i);
    const baseCol = team ? pal('ui.gold') : plan.entries[solo ? 0 : L.i].color;
    if (!plan.empty) stand(c, L.x + sx, L.w, h, baseCol, SIZE.floor);
    const settle = cs.since[ix], pop = counting && settle > 0 ? 1 + 0.26 * Math.exp(-6 * settle) * Math.cos(2 * Math.PI * 2.6 * settle) : 1;
    const glow = tense ? 0.55 + 0.45 * Math.sin(t * 12 + L.i) : 0;
    if (plan.numbers) bigNumber(c, plan.format === 'time' ? timeText(v) : numText(v), L.x + sx, SIZE.floor - h + (team ? 120 : 88) + sy, team ? SIZE.teamNumberSize : SIZE.numberSize, L.w * 0.9, pop * (tense ? 1.04 : 1), Math.max(0, glow));
    /* (0195) what it counts ("balloons popped"), once the number has stopped */
    if (plan.numbers && plan.unitOf && counting && settle > 0){ c.save(); c.globalAlpha *= clamp(settle / 0.3); bigNumber(c, plan.unitOf(cs.targets[ix]), L.x, SIZE.floor - h + (team ? 228 : 152), SIZE.unitS, L.w * 0.86); c.restore(); }
    /* the avatars stand on the top: team = all of them across the one stand */
    const who = team ? plan.entries.map((e, j) => ({ j, x: L.x + (j - (plan.entries.length - 1) / 2) * Math.min(300, (L.w - 160) / Math.max(1, plan.entries.length - 1)) })) : [{ j: ix, x: L.x }];
    for (const a of who){
      const e = plan.entries[a.j], tt = t + a.j * 0.37;
      const win = rv && (team || solo || winners.includes(a.j));
      const hop = counting && settle > 0 && settle < 0.4 ? Math.sin(Math.PI * settle / 0.4) * SIZE.avatar * 0.16 : 0;
      const floorY = SIZE.floor - h + 26 - hop + sy;
      avatarOn(c, e, a.x + sx, floorY, SIZE.avatar, tt, env.poseOf ? env.poseOf(e.seat) : null, win);
      pos.push({ x: a.x, top: floorY - SIZE.avatar * 0.875, i: a.j, standTop: SIZE.floor - h });
    }
  });
  c.restore();

  /* ----- the reveal: the scene dims except a soft spotlight on the winner (or the team); a crown drops; confetti; the lettering ----- */
  if (rv){
    const sp = easeOut(reveal / T.spot), lit = team || solo ? [{ x: DESIGN_W / 2 }] : pos.filter(p => winners.includes(p.i));
    const px = (x) => ox + x * k;
    const dl = dimLayer(W, H), d = dl ? dl.getContext('2d') : null;
    if (d){
      d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H);
      d.fillStyle = palAlpha('shade.ink', 0.3 * sp); d.fillRect(0, 0, W, H);
      d.globalCompositeOperation = 'destination-out';
      for (const tg of lit){
        const R = (team ? 880 : 620) * k, cx = px(tg.x), cy = oy + 620 * k, gr = d.createRadialGradient(cx, cy, R * 0.35, cx, cy, R);
        gr.addColorStop(0, palAlpha('shade.ink', 1)); gr.addColorStop(1, palAlpha('shade.ink', 0));      /* (a hole in the dimming: only the alpha counts) */ d.fillStyle = gr; d.fillRect(0, 0, W, H);
      }
      c.drawImage(dl, 0, 0);
    } else { c.fillStyle = palAlpha('shade.ink', 0.25 * sp); c.fillRect(0, 0, W, H); }
    /* the beam of light: a pale cone from above onto each lit stand */
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const tg of lit){
      const hw = (team ? 560 : 260) * k, bw = (team ? 80 : 40) * k, x = px(tg.x), gr = c.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, palAlpha('sky.sun', 0)); gr.addColorStop(0.5, palAlpha('sky.sun', 0.09 * sp)); gr.addColorStop(0.82, palAlpha('sky.sun', 0.17 * sp)); gr.addColorStop(1, palAlpha('sky.sun', 0));
      c.fillStyle = gr; c.beginPath(); c.moveTo(x - bw, 0); c.lineTo(x + bw, 0); c.lineTo(x + hw * 1.25, H); c.lineTo(x - hw * 1.25, H); c.closePath(); c.fill();
    }
    c.restore();
    c.save(); c.translate(ox, oy); c.scale(k, k);
    /* the crowns (only when somebody beat somebody) */
    if (plan.kind === 'players') for (const tg of lit){
      const a = reveal - T.crownAt;
      if (a >= 0){
        const f = clamp(a / T.crownFall), restY = tg.top + 22 - hatHeight(plan.entries[tg.i] && plan.entries[tg.i].look && plan.entries[tg.i].look.wear) * SIZE.avatar, wC = SIZE.avatar * 0.5;      /* (a winner in a hat is crowned on top of it, 0107) */
        let yy, rot;
        if (a < T.crownFall){ yy = restY - 520 * (1 - f * f); rot = -0.35 * (1 - f); }
        else { const b = a - T.crownFall; yy = restY - Math.abs(Math.sin(b * Math.PI * 3.1)) * 70 * Math.exp(-4.2 * b); rot = 0.12 * Math.exp(-4 * b) * Math.sin(b * 22); }
        crown(c, tg.x, yy, wC, rot);
      }
    }
    /* confetti: in the winner's colour (both winners' colours in a tie; everyone's in a team game; a lone player's own) */
    const who = plan.kind === 'players' ? winners.map(i => plan.entries[i]) : plan.entries;
    const cols = who.flatMap(e => [e.color, tone(e.color, 'light'), tone(e.color, 'shade'), pal('earth.snow')]);
    if (plan.kind === 'players') for (const tg of lit) confetti(c, DESIGN_W, DESIGN_H, tm.reveal + T.crownAt + T.crownFall, t, cols, tg.x, tg.top - 40);
    else confetti(c, DESIGN_W, DESIGN_H, tm.reveal + 0.3, t, cols, DESIGN_W / 2, SIZE.floor - 400);
    /* the big lettering, in the same style as "Finished!" */
    if (reveal >= T.lettersAt) lettering(c, DESIGN_W, DESIGN_H, reveal - T.lettersAt, plan.words, SIZE.lettersY, plan.words.length > 14 ? SIZE.lettersXLongK : plan.words.length > 9 ? SIZE.lettersLongK : SIZE.lettersK);
    /* (0195) every child's award, on the floor in front of them, popping in one after another with the lettering */
    pos.forEach((p, n) => {
      const words = plan.awards && plan.awards[plan.entries[p.i].seat], a = clamp((reveal - T.lettersAt - 0.3 - n * 0.15) / 0.3);
      if (words && a > 0) awardPill(c, words, p.x, SIZE.awardY, SIZE.awardS * (0.8 + 0.2 * a), a);
    });
    c.restore();
  }
}

/* (0195) an award: dark words in a white pill with a small gold star */
function awardPill(c, text, x, y, size, alpha){
  c.save(); c.globalAlpha *= alpha; c.font = `800 ${Math.round(size)}px ${FONT}`; c.textBaseline = 'middle';
  const tw = c.measureText ? c.measureText(text).width : text.length * size * 0.5, h = size * 1.8, w = tw + size * 2.6;
  c.shadowColor = palAlpha('shade.ink', 0.3); c.shadowBlur = size * 0.5; c.shadowOffsetY = size * 0.12;
  c.fillStyle = pal('earth.snow'); rr(c, x - w / 2, y - h / 2, w, h, h / 2); c.fill();
  c.shadowColor = 'transparent';
  c.fillStyle = pal('ui.gold'); c.beginPath();
  for (let k = 0; k < 10; k++){ const an = -Math.PI / 2 + k * Math.PI / 5, q = (k % 2 ? 0.45 : 1) * size * 0.5; c.lineTo(x - w / 2 + size * 1.05 + Math.cos(an) * q, y + Math.sin(an) * q); }
  c.fill();
  c.fillStyle = pal('shade.ink'); c.textAlign = 'left'; c.fillText(text, x - w / 2 + size * 1.75, y + size * 0.04);
  c.restore();
}

/* One avatar on a stand: the child's own pose when the camera has them (figure(), moved onto the stand), else standing calmly (a gentle bob and blink, no sadness).
   The stage's coordinates are the 1920 x 1080 picture, and the child's landmarks are moved into it (the picture's transform is already on c). */
function avatarOn(c, e, x, floorY, S, t, lm, cheer){
  const bob = Math.abs(Math.sin(t * Math.PI * (cheer ? 2.4 : 1.7))) * S * (cheer ? 0.07 : 0.04) * (lm ? 0 : 1);
  if (lm){
    const mapped = standLandmarks(lm, DESIGN_W, DESIGN_H, x, floorY, S);
    if (mapped){
      try { figure(c, mapped, DESIGN_W, DESIGN_H, e.look, t, { lift: 0 }); return; } catch (err){ /* (a drawing problem never stops the ending: stand calmly instead) */ }
    }
  }
  try { body(c, x, floorY - bob, S, e.look, t, 'stand', { face: { blink: blinkAt(t), look: null, talk: null }, still: false }); } catch (err){ /* (nothing to draw) */ }
}

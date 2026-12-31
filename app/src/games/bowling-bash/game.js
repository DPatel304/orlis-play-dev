/* Bowling Bash (LABS; its brief: docs/bowling-bash/README.md): in 3D and first person. Everyone has a lane of their own and bowls at once for 90 seconds, so nobody waits for a turn. All they see of
   themselves is a see-through hand with the ball in it. This file is the rules; lane.js is the lane's sizes and how the ball and pins move, view3d.js the picture, art.js a flat one for a machine with no 3D.

   THE MOVE: let an arm hang, then swing it forward and up, and the ball rolls. It is read from where the hand is under or over the child's own shoulders, in their own size (torso lengths), and how hard they
   swing against how hard they usually do, so it is the same game for a child and a grown-up. A step to the side moves the ball along the line; an arm that swings across sends it that way; and a lean
   while it rolls bends it. Two balls for each ten pins: all of them with the first is a strike, with the second a spare.
   EACH CHILD HAS A LEVEL: pins cleared and it goes up, pins left and it comes back one. On the first the ball is helped to the pins and rails keep it on the lane; higher up there is less help, no rails,
   and a pin is worth more. Everybody gets the giant balls and the golden pins at the same time. The most points wins; a gutter ball takes nothing away.
   A child the camera loses keeps their ball. With the MOUSE, where it points is where the ball is, and a click rolls it. */
import { awaySign, clamp, color, createFx, Juice, L as POINT, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, SEEN, seatColour, sfx, unseen, visOf } from '../../../kit/index.js';
import { again, BALL, GIANT, HALF, LONG, project, rack, run, SPOTS, still } from './lane.js';
import { cover, picture } from './view3d.js';
import { flat } from './art.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* ---------- the rules ---------- */
export const ROUND = 90, FINALE = 75, CELEBRATE = 87.5;
export const GOLD = [[12, 18], [37, 44], [FINALE, ROUND + 1]], GIANTS = [[24, 30], [62, 68]], GLIDE = [50, 62];      /* golden pins pay double; a giant ball; the pins slide from side to side */
export const TOP = 4, PAYS = [1, 1, 1, 2, 2], STRIKE = 10, SPARE = 5;             /* the highest level, what a pin is worth on each, and what clearing them all adds */
export const RAILS = 1, OWN = [0.15, 0.4, 0.65, 0.85, 1];                         /* the last level with rails; how much of the aim is the child's own */
export const SURPRISES = [[12, 'gold'], [24, 'giant'], [37, 'gold'], [50, 'glide'], [62, 'giant'], [FINALE, 'finale'], [CELEBRATE, 'celebrate']];
const LOW = -0.62, HIGH = -0.25, READY = 0.05;                                    /* a hand under LOW (torso lengths from the shoulders) for READY s is ready; over HIGH the ball goes */
const SPEED = 6.4, POCKET = 0.14, SETTLE = 1.8, RELOAD = 0.3;                     /* m/s; how far off the middle a full rack is best hit; s until the pins are counted, and until the next ball */
const ASIDE = 0.26, ACROSS = 1.1, BEND = 7, STEPS = 0.9, REST = [0.34, -0.95];    /* an arm this far out swings straight; m a torso length across sends it; how a lean bends it; m a torso length to the side moves it; where a hand hangs */

const within = (list, t) => list.some(([a, b]) => t >= a && t < b);
export const goldAt = (t) => within(GOLD, t), giantAt = (t) => within(GIANTS, t);
/* how far the pins have slid (m): everybody's for a while, easing in and out, and on the top three levels always, further on each */
export const glideAt = (t, level = 0) => Math.sin((t - GLIDE[0]) * Math.PI / 2) * Math.max(0.1 * clamp(Math.min(t - GLIDE[0], GLIDE[1] - t), 0, 1), 0.07 * (level - RAILS));

/* the pacing checker's timeline (src/games/pacing.js): the rolls are the action all the way through */
export function timeline(){
  const acts = Array.from({ length: Math.floor((CELEBRATE - 4) / 4) + 1 }, (_, k) => ({ t: 4 + k * 4, move: 'bowl', kind: 'action' }));
  return {
    secs: ROUND, short: true,
    zones: [['first-balls', 0, 25, 'warm'], ['rolling', 25, 50, 'build'], ['sliding', 50, FINALE, 'peak'], ['golden', FINALE, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...acts, ...SURPRISES.map(([t, move]) => ({ t, move, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'bowl', extra: [] },
    cues: acts.map(({ t, move }) => ({ t: t - 2, move }))
  };
}

export default {
  id: 'bowling-bash', name: 'Bowling Bash', moods: ['move', 'versus'], unit: 'points', stars: 1, accent: color('touch.lagoon'), secs: ROUND, noHands: true, previewFrom: 1,
  theme: 'outer', moves: ['bowl'],
  create(n){ return new BowlingBash(n); },
  timeline, cover
};

const HANDS = [[POINT.L_WRIST, POINT.L_ELBOW, -1], [POINT.R_WRIST, POINT.R_ELBOW, 1]], PALM = 0.35;      /* (PALM: how far past the wrist the palm is, in forearms) */

class BowlingBash {
  constructor(players){
    const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
    this.players = clamp(players || 1, 1, MAX_PLAYERS); this.order = [];
    this.score = each(() => 0); this.seen = each(() => false); this.strikes = each(() => 0); this.balls = each(() => 0);
    /* a child: hands where theirs are [{ at: [across, up] from the shoulders, v how fast it rises, peak, low: for how long it has hung (s), ready }], main the one with the ball, usual how hard they swing,
       home and mid where they usually and now stand (share of the picture), size their torso, x where the ball is on the line (m), show the hand as drawn; level; throws balls gone at these pins, rolled: one is not counted yet;
       hit how long since the first pin was touched; next until the next ball; drop until new pins have landed; lane: lane.js's */
    this.kids = each(() => ({ hands: HANDS.map(([,, side]) => ({ at: [side * REST[0], REST[1]], v: 0, peak: 0, low: 0, ready: true })), main: 1, usual: 0, home: null, mid: 0, size: 0, x: 0, show: [REST[0], REST[1]],
      level: 0, throws: 0, rolled: false, hit: 0, next: 0, drop: 0, lane: { pins: rack(), ball: null, bumpers: true, off: 0 } }));
    this.t = 0; this.idle = 0; this.said = 0; this.clicks = pose.mouse.clicks || 0; this.over = this.fin = this.hidePlayers = false; this.reduced = reducedMotion();
    this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null;
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  /* everyone seen has a lane, left to right as they stood when they came in */
  _places(){
    if (this.t < 0.2 && pose.admit?.size) this.players = Math.max(...pose.admit) + 1;      /* (the shell makes every round for four) */
    for (let i = 0; i < this.players; i++) if (this._here(i) && !this.seen[i]){
      this.seen[i] = true; this.order.push(i);
      this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
    }
  }
  seats(){ return this.order.length ? this.order : Array.from({ length: this.players }, (_, i) => i); }
  /* a place on child i's lane, in pixels */
  spot(i, x, y, z){ const s = this.seats(); return project(this.W, this.H, s.length, Math.max(0, s.indexOf(i)), x, y, z); }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
    for (; this.said < SURPRISES.length && this.t >= SURPRISES[this.said][0]; this.said++) this._surprise(SURPRISES[this.said][1]);
    this._read(dt, true); this._scene(dt);
    if (this.t >= ROUND) this.over = true;
  }

  /* ---------- the swing ---------- */
  _read(dt, playing){
    this._places();
    const mouse = pose.mouse, clicked = mouse.active && (mouse.clicks || 0) > this.clicks; this.clicks = mouse.clicks || 0;
    for (const i of this.seats()){
      const k = this.kids[i], p = pose.players[i], ease = (n) => 1 - Math.exp(-dt * n);
      let show = REST;
      if (mouse.active && this._here(i)){
        k.x = clamp((mouse.x * this.W - this.spot(i, 0, 0, 0).x) / this.spot(i, 0, 0, 0).k, -0.5, 0.5);
        if (clicked && playing && this._ready(k)) this._roll(i, k.x, 0);
      } else if (this._here(i) && p.lm){
        const lm = p.lm, across = (q) => q.x * 16 / 9, mid = (across(lm[POINT.L_SHOULDER]) + across(lm[POINT.R_SHOULDER])) / 2, top = (lm[POINT.L_SHOULDER].y + lm[POINT.R_SHOULDER].y) / 2, size = Math.max(0.05, p.scale / 2.4);      /* (the tracker's scale is 2.4 torsos) */
        k.size = k.size ? lerp(k.size, size, ease(3)) : size; k.mid = mid; k.home = k.home == null ? mid : lerp(k.home, mid, ease(0.2));      /* (wherever they stay becomes the middle again) */
        if (!k.lane.ball) k.x = lerp(k.x, clamp((mid - k.home) / k.size * STEPS, -0.5, 0.5), ease(12));
        HANDS.forEach(([wrist, elbow, side], n) => {
          const h = k.hands[n], w = lm[wrist], e = lm[elbow], past = visOf(e) >= SEEN ? PALM : 0; if (visOf(w) < SEEN){ h.v = 0; return; }
          const up = (top - w.y - (w.y - e.y) * past) / k.size, was = h.at[1]; h.at = [(across(w) + (across(w) - across(e)) * past - mid) / k.size, up];
          if (!dt) return;
          h.v = lerp(h.v, (up - was) / dt, Math.min(1, dt * 25)); h.low = up < LOW ? h.low + dt : 0;
          if (h.low > READY){ h.ready = true; if (h.v < 0.3) h.peak = 0; }
          h.peak = Math.max(h.peak, h.v);
          if (up > HIGH && h.ready){ h.ready = false; if (playing && this._ready(k)){ k.main = n; this._roll(i, k.x + (h.at[0] - side * ASIDE) * ACROSS, h.peak); } }
        });
        show = k.hands[k.main].at;
      } else if (!unseen(i)) show = k.show;      /* (out of sight: the hand stays where it was, then comes to rest) */
      k.show = k.show.map((v, a) => lerp(v, show[a], ease(20)));
    }
  }
  _ready(k){ return !k.rolled && k.next <= 0; }
  /* where the ball is best sent: beside the middle of a full rack, on the side it comes from; or at the nearest pin that stands */
  best(k){
    const up = k.lane.pins.filter(p => !p.down);
    return up.length === SPOTS.length ? { x: k.x < 0 ? -POCKET : POCKET, z: LONG } : up.reduce((a, b) => b.z < a.z ? b : a, up[0] || { x: 0, z: LONG });
  }
  /* the ball goes toward `to` (m from the middle, at the pins) if the aim were all the child's, and some of the way to the best place when it is not */
  _roll(i, to, peak){
    const k = this.kids[i], push = k.usual && peak ? clamp(Math.log(peak / k.usual), -0.5, 0.5) : 0, vz = SPEED * (1 + push * 0.4), { x, z } = this.best(k), secs = z / vz, r = giantAt(this.t) ? GIANT : BALL;
    if (peak) k.usual = k.usual ? lerp(k.usual, peak, 0.3) : peak;
    const aim = lerp(x + glideAt(this.t + secs, k.level), clamp(to, -1.4, 1.4), OWN[k.level]);
    k.lane.ball = { x: k.x, y: r + 0.12, z: 0, vx: (aim - k.x) / secs, vz, r, bend: 0, spun: 0 }; k.from = k.mid; k.throws++; k.rolled = true; this.balls[i]++; sfx.handWhoosh?.(0.7); sfx.thud?.(0.4);
  }

  /* ---------- the lanes ---------- */
  _lanes(dt){
    for (const i of this.seats()){
      const k = this.kids[i], L = k.lane, b = L.ball; k.next = Math.max(0, k.next - dt); k.drop = Math.max(0, k.drop - dt);
      L.bumpers = k.level <= RAILS;
      if (!k.hit) L.off = lerp(L.off, glideAt(this.t, k.level), 1 - Math.exp(-dt * 12));
      if (b && !b.gutter && this._here(i) && !pose.mouse.active && k.size) { const lean = (k.mid - k.from) / k.size; b.bend = Math.sign(lean) * clamp((Math.abs(lean) - 0.15) * BEND, 0, 1.6); }
      if (b) b.spun += b.vz * dt / b.r;
      let hard = 0; run(L, dt, (what, v) => {
        if (what === 'pin'){ hard = Math.max(hard, v); k.hit ||= 1e-6; }
        else if (what === 'rail') sfx.boing?.(0.4); else sfx.plop?.();
      });
      if (hard) sfx.drumHit?.(clamp(hard * 0.15, 0.3, 1));
      if (k.hit) k.hit += dt;
      if (k.rolled && (still(L) || k.hit > SETTLE)) this._count(i);
    }
  }
  /* what the pins down on lane L are worth to child k */
  _worth(k, L){
    const down = L.pins.filter(p => p.down), clear = down.length === L.pins.length, strike = clear && k.throws === 1;
    return { down, clear, strike, won: (down.length + (strike ? STRIKE : clear ? SPARE : 0)) * PAYS[k.level] * (goldAt(this.t) ? 2 : 1) };
  }
  /* the pins that are down are counted, and swept away; all of them down, or two balls gone, and ten new ones drop in */
  _count(i){
    const k = this.kids[i], L = k.lane, { down, clear, strike, won } = this._worth(k, L), at = this.spot(i, 0, 0.9, LONG); L.ball = null;
    if (!this.fin) this.score[i] += won;      /* (else it has been counted: finish) */
    if (won){ this.j.score(at.x, at.y, won, { color: PLAYER_COLORS[i], level: strike ? 3 : clear ? 2 : 1 }); this.fx?.sparkle(at.x, at.y + at.k * 0.5, goldAt(this.t) || clear ? 'ui.gold' : 'earth.snow', 4 + down.length * (clear ? 3 : 1)); }
    if (strike){ this.strikes[i]++; sfx.cheer?.(); sfx.fanfare?.(); this.fx?.confetti(at.x, at.y, 40, 1.1); } else if (clear){ sfx.hooray?.(); this.fx?.confetti(at.x, at.y, 16, 0.8); } else if (won) sfx.gather?.(Math.min(5, down.length >> 1));
    k.swept = { pins: down, off: L.off, t: this.now };
    if (clear || k.throws === 2){ k.level = clamp(k.level + (clear ? 1 : -1), 0, TOP); L.pins = rack(); k.throws = 0; k.drop = 0.35; }
    else L.pins = again(L.pins);
    k.rolled = false; k.hit = 0; k.next = RELOAD;
  }
  get now(){ return this.t + this.idle; }
  _surprise(kind){
    if (kind === 'gold') sfx.goldenAppears?.();
    if (kind === 'giant') sfx.giantCall?.();
    if (kind === 'glide') sfx.whoosh?.();
    if (kind === 'finale'){ sfx.fanfare?.(); this._confetti(30); }
    if (kind === 'celebrate'){ sfx.hooray?.(); this._confetti(40); }
  }
  _confetti(n){ for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(this.W * x, this.H * 0.3, n, 1.3); }
  _scene(dt){ this.j.step(dt); this.fx ||= createFx({ scale: this.H / 1080, seed: 23, reduced: this.reduced }); this.fx.step(dt); this._lanes(dt); }

  /* (a ball on its way as the time runs out counts: it is rolled to its end at once, unseen) */
  finish(W, H){
    this.W = W; this.H = H; this.fin = true;
    for (const i of this.seats()){
      const k = this.kids[i], L = { ...k.lane, ball: k.lane.ball && { ...k.lane.ball }, pins: k.lane.pins.map(p => ({ ...p })) }; if (!k.rolled) continue;
      for (let s = 0; s < 4 && !still(L); s += 0.05) run(L, 0.05);
      this.score[i] += this._worth(k, L).won;
    }
    this._confetti(40);
  }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.idle += dt; this._read(dt, false); this._scene(dt); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    if (W !== this.W || H !== this.H){ this.W = W; this.H = H; }
    this._places(); const now = this.now, seats = this.seats();
    const kids = seats.map(i => {
      const k = this.kids[i], b = k.lane.ball, ready = this._ready(k), r = giantAt(this.t) ? GIANT : BALL, up = clamp((k.show[1] + 1) / 0.9, 0, 1.2);
      return { i, col: seatColour(i), rails: k.level <= RAILS, off: k.lane.off, pins: k.lane.pins, drop: k.drop / 0.35, swept: k.swept && now - k.swept.t < 0.35 ? { ...k.swept, u: (now - k.swept.t) / 0.35 } : null, ball: b,
        hand: this.hidePlayers ? null : { x: clamp(k.x + (k.show[0] - HANDS[k.main][2] * ASIDE) * 0.35, -0.6, 0.6), y: r + 0.05 + up * 0.32, z: -0.2 + up * 0.3, r, side: HANDS[k.main][2], full: ready ? clamp(1 - k.next / RELOAD, 0, 1) : 0, up },
        aim: ready && !this.hidePlayers && !this.fin ? { from: k.x, to: lerp(this.best(k).x + k.lane.off, k.x, OWN[k.level]) } : null };
    });
    const shown = { t: now, gold: goldAt(this.t), kids };
    if (!picture(c, W, H, shown)) flat(c, W, H, shown);
    for (const { i, hand } of kids) if (hand && unseen(i)){ const p = this.spot(i, hand.x, hand.y + hand.r * 1.6, 0); awaySign(c, p.x, p.y, H * 0.075, PLAYER_COLORS[i]); }
    this.fx?.draw(c); this.j.draw(c, H);
  }

  /* ---------- the shell's side ---------- (no words or move cards in play: the ball in their hand shows what to do) */
  howTo(){ return { move: 'bowl', text: 'Swing your arm and roll the ball!', quiet: true }; }
  needs(i){ return this.fin || this.over || this.balls[i] ? null : 'bowl'; }
  hud(){ return { score: this.score, showLives: false, nightClock: true }; }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){
    const top = Math.max(...this.score), won = this.score.flatMap((s, i) => s === top ? [i] : []);
    return this.tally().length < 2 ? null : top && won.length === 1 ? won[0] : -1;
  }
  value(){ return Math.max(...this.score); }
}

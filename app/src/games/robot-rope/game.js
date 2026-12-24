/* Robot Rope (LABS, a TEAM game; its brief: docs/robot-rope/README.md): two friendly robots on a faraway planet turn one long rope, and everybody jumps it together where they stand.

   THE ROPE waits over the robots' heads, swings down in front of everyone and passes under their feet on the beat (BEATS). It always takes FALL seconds to come
   down, however long it waited, so the time to jump is the same all round: only the waits get shorter. A jump counts from EARLY seconds before the rope to LATE after
   it (the tracker is a moment late). It is a light little planet: whoever jumps in time floats until the rope has gone by, higher the longer the team's run of clean
   turns, and on a GOLDEN rope they sail right up over the hills.
   A star for a jump, three for a golden one. A child the rope catches gets a boing and dizzy stars: nothing is taken away, nobody is out, the rope never stops.

   The jump is read by the existing detector only (JumpWatch, the light HOP touch). With the MOUSE there are no body points: a click is a jump. */
import { color, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, clamp, createFx, dizzyStars, drawPic, Juice, JumpWatch, HOP, Avatars } from '../../../kit/index.js';
import { cover, FOOT, FRIENDS, scene, shadow, standing, robots, rope } from './art.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* ---------- the rules ---------- */
export const ROUND = 90, FINALE = 75, GOLD = [26, 43, 65, 87];
export const BEATS = [4, 8, 12, 15.5, 19, 22.5, 26, 30, 33, 36, 39, 43, 47, 49, 53, 55, 59, 61, 65, 69, 71, 73, 76, 78, 80, 82, 84, 87].map(t => ({ t, gold: GOLD.includes(t) }));
export const FALL = 0.9, RISE = 0.6;                  /* seconds from over the heads to under the feet, and back up behind */
export const EARLY = 0.85, LATE = 0.4;
export const FRIENDS_AT = [12, 36], JELLY = [54, 64]; /* a fuzzy friend hops in; a sky jelly drifts over */
const HOP_SECS = 0.6;                                 /* a jump at no rope in particular */

/* where the rope is at time t: PI waiting over the heads, down through PI/2 in front to 0 under the feet, then up behind to -PI */
export function ropeAt(t){
  const next = BEATS.find(b => t <= b.t + RISE);
  if (!next || t < next.t - FALL) return Math.PI;
  return t < next.t ? Math.PI * (1 - ((t - next.t + FALL) / FALL) ** 1.7) : -Math.PI * (1 - (1 - (t - next.t) / RISE) ** 1.7);
}

/* ---------- the pacing checker's timeline (src/games/pacing.js) ---------- */
export function timeline(){
  const surprises = [...FRIENDS_AT.map(t => [t, 'friend']), ...GOLD.slice(0, 3).map(t => [t, 'golden-rope']), [JELLY[0], 'jelly'], [FINALE, 'golden-lights'], [GOLD[3], 'celebrate']];
  return {
    secs: ROUND, short: true,
    zones: [['slow', 0, 25, 'warm'], ['steady', 25, 50, 'build'], ['doubles', 50, FINALE, 'peak'], ['fast', FINALE, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...BEATS.map(b => ({ t: b.t, move: 'jump', kind: 'action' })), ...surprises.map(([t, move]) => ({ t, move, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'jump', extra: [] },
    cues: BEATS.map(b => ({ t: +(b.t - 2).toFixed(3), move: 'jump' }))
  };
}

export default {
  id: 'robot-rope', name: 'Robot Rope', moods: ['move', 'team'], unit: 'stars', stars: 1, accent: color('thing.orange'), secs: ROUND, noHands: true,
  theme: 'outer', moves: ['jump'],
  create(n){ return new RobotRope(n); },
  timeline, cover
};

class RobotRope {
  constructor(players){
    this.players = Math.min(players, MAX_PLAYERS);
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.score = each(() => 0); this.seen = each(() => false);
    /* each child: when they last jumped (null: that jump is used up), the hop they are drawn in ({ t, secs, high }), and s left of a tumble */
    this.kids = each(() => ({ jumped: null, hop: null, dizzy: 0 }));
    this.watch = new JumpWatch(HOP); this.avatars = new Avatars(); this.clicks = pose.mouse.clicks || 0;
    this.t = 0; this.idle = 0; this.next = 0; this.done = new Set(); this.swung = -1;      /* done: who has this turn already */
    this.run = 0; this.best = 0; this.tries = 0; this.cleared = 0;                          /* (tries, cleared: for the playtest rig) */
    this.over = this.fin = this.hidePlayers = false; this.reduced = reducedMotion(); this.order = null;
    this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null;
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  _all(){ return Array.from({ length: this.players }, (_, i) => i).filter(i => this._here(i)); }
  /* the children in a row between the robots, in the order they stood when the round began */
  _spot(i){
    const all = Array.from({ length: this.players }, (_, k) => k), at = (k) => pose.players[k].centre?.x ?? (k + 0.5) / this.players;
    const row = this.order || all.sort((a, b) => at(a) - at(b));
    return 0.5 + (row.indexOf(i) - (this.players - 1) / 2) * 0.125;
  }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
    if (!this.order && this._all().length) this.order = Array.from({ length: this.players }, (_, i) => i).sort((a, b) => this._spot(a) - this._spot(b));
    this._jumps(dt); this._turn(); this._scene(dt);
    if (this.t >= ROUND) this.over = true;
  }

  /* ---------- the jumps ---------- */
  _jumps(dt){
    const clicks = pose.mouse.clicks || 0, clicked = pose.mouse.active && clicks > this.clicks; this.clicks = clicks;
    const up = this.watch.step(dt, pose.players, this.players), b = this.fin ? null : BEATS[this.next];
    for (const i of this._all()){
      this.seen[i] = true;
      if (!(pose.mouse.active ? clicked : up.includes(i))) continue;
      const k = this.kids[i], until = b ? b.t - this.t : Infinity;
      k.jumped = this.t; k.dizzy = 0;
      k.hop = until < EARLY ? { t: 0, secs: Math.max(HOP_SECS, until + (b.gold ? 1.3 : 0.4)), high: b.gold ? 0.38 : 0.13 + 0.012 * Math.min(8, this.run) } : { t: 0, secs: HOP_SECS, high: 0.08 };
    }
  }
  /* the rope comes round: a jump is a star the moment the rope goes under it; whoever has not jumped LATE after that is caught */
  _turn(){
    const b = BEATS[this.next]; if (!b) return;
    if (this.swung < this.next && this.t >= b.t - FALL){ this.swung = this.next; sfx.handWhoosh?.(b.gold ? 1 : 0.6); }
    if (this.t < b.t) return;
    const all = this._all();
    for (const i of all){
      const k = this.kids[i];
      if (this.done.has(i) || k.jumped == null || k.jumped < b.t - EARLY) continue;
      this.done.add(i); k.jumped = null; this._star(i, b.gold ? 3 : 1);
    }
    if (this.t < b.t + LATE) return;
    const caught = all.filter(i => !this.done.has(i));
    for (const i of caught){ this.kids[i].dizzy = 0.9; this.fx?.dust(this._spot(i) * this.W, FOOT * this.H, 0, 'earth.snow', 6); }
    if (caught.length) sfx.boing?.(1);
    this.tries += all.length; this.cleared += this.done.size;
    this.run = all.length && !caught.length ? this.run + 1 : 0; this.best = Math.max(this.best, this.run);
    if (this.run && this.run % 5 === 0){ sfx.cheer?.(); this._confetti(24); }
    this.next++; this.done.clear();
  }
  _star(i, v){
    this.score[i] += v; if (v > 1) sfx.gold?.(); else sfx.gather?.(this.run % 6);
    const x = this._spot(i) * this.W, y = (FOOT - 0.3 - (this.kids[i].hop?.high ?? 0.08)) * this.H;      /* (over their head at the top of the hop) */
    this.j.score(x, y, v, { color: PLAYER_COLORS[i], level: v }); this.fx?.sparkle(x, y, 'ui.gold', v > 1 ? 16 : 6);
  }

  /* ---------- everything that only moves the picture ---------- */
  _scene(dt){
    this.j.step(dt); this.avatars.t += dt; this.fx ||= createFx({ scale: this.H / 1080, seed: 23, reduced: this.reduced }); this.fx.step(dt);
    for (const k of this.kids){ k.dizzy = Math.max(0, k.dizzy - dt); if (k.hop && (k.hop.t += dt) >= k.hop.secs) k.hop = null; }
    if (this.fin) return;
    const now = (at) => this.t >= at && this.t - dt < at;
    if (FRIENDS_AT.some(now)) sfx.squeak?.();
    if (now(FINALE)){ sfx.fanfare?.(); this._confetti(40); }
    if (now(GOLD[3])){ sfx.hooray?.(); this._confetti(40); }
  }
  _confetti(n){ for (const x of [0.25, 0.5, 0.75]) this.fx?.confetti(this.W * x, this.H * 0.3, n, 1.3); }

  finish(W, H){ this.W = W; this.H = H; this.fin = true; this._confetti(40); }
  /* the Cubos still copy the children through "Finished!", behind How to play and on Ready Set GO; the rope waits */
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.idle += dt; this._jumps(dt); this._scene(dt); for (const k of this.kids) k.jumped = null; }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  _lift(i){ const { hop, dizzy } = this.kids[i]; return hop ? hop.high * 4 * (hop.t / hop.secs) * (1 - hop.t / hop.secs) : 0.02 * Math.abs(Math.sin(dizzy * 14)) * dizzy; }
  draw(c, W, H){
    this.W = W; this.H = H;
    const t = this.t + this.idle, angle = ropeAt(this.t), b = BEATS[Math.max(0, BEATS.findIndex(o => this.t <= o.t + RISE))], look = { gold: b.gold || this.t >= FINALE };
    scene(c, W, H, t);
    const j = (this.t - JELLY[0]) / (JELLY[1] - JELLY[0]); if (j > 0 && j < 1) drawPic(c, 'sky-jelly', (1.1 - j * 1.2) * W, (0.3 + 0.02 * Math.sin(t * 2)) * H, H * 0.16);
    robots(c, W, H, angle);
    /* two faint ropes trail the real one while it swings */
    const ropes = () => { if (!this.reduced && Math.abs(angle) < 3) for (const d of [0.09, 0.05]) rope(c, W, H, ropeAt(this.t - d), { ...look, a: 0.22 }); rope(c, W, H, angle, look); };
    const front = angle > 0 && angle < Math.PI;
    if (!front) ropes();
    FRIENDS.forEach(([id, x], k) => {
      const since = this.t - FRIENDS_AT[k]; if (since < 0) return;
      const u = clamp((this.t - b.t + 0.45) / 0.9, 0, 1), out = 1 - Math.min(1, since / 0.6);      /* (they hop in from the side, then over every rope, just as it comes) */
      standing(c, W, H, id, x + (k ? 1 : -1) * out * 0.3, 0.15, { lift: 0.12 * 4 * u * (1 - u) + 0.1 * Math.sin(out * Math.PI), foot: FOOT + 0.005 });
    });
    if (!this.hidePlayers){
      const size = this.players > 2 ? 0.225 : 0.28;                     /* (four fit between the robots without touching) */
      for (const i of this._all()) shadow(c, this._spot(i) * W, FOOT * H, size * H * 0.27 * (1 - Math.min(0.6, this._lift(i) * 1.8)));
      this.avatars.drawCubos(c, W, H, this.players, { floor: FOOT, size, spotOf: (i) => this._spot(i), liftOf: (i) => this._lift(i) });
      for (const i of this._all()) if (this.kids[i].dizzy) dizzyStars(c, this._spot(i) * W, (FOOT - size - 0.02) * H, H * 0.05, t);
    }
    if (front) ropes();
    this.fx?.draw(c); this.j.draw(c, H);
  }

  /* ---------- the shell's side ---------- */
  howTo(){ return { move: 'jump', text: 'Jump over the rope!' }; }
  /* (the team's count under the clock, as the stars come in; a child alone has it on their own pill) */
  hud(){ return { score: this.score, scoreStyle: 'face', showLives: false, top: this.players > 1 ? { badges: [{ icon: 'star', value: this.teamTotal() }] } : null }; }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i], quiet: true })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){ return null; }
  teamTotal(){ return this.score.reduce((a, b) => a + b, 0); }
  value(){ return this.teamTotal(); }
  summary(n){ const s = this.teamTotal(); return s ? `${n > 1 ? 'Together you' : 'You'} jumped the robots' rope and won ${s} ${s === 1 ? 'star' : 'stars'}!` : null; }

  /* for the playtest rig: seconds until the rope is under the feet (null: no more ropes) */
  untilRope(){ const b = BEATS[this.next]; return b ? b.t - this.t : null; }
}

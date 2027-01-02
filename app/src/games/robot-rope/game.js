/* Robot Rope (LABS, a TEAM game; its brief: docs/robot-rope/README.md): two Block Bots on a faraway planet turn one long rope, and everybody jumps it together where they stand.

   THE ROPE follows a plan of its own every round (turns.js): quicker and quicker, with turns that hang, dawdle or change their mind, so nobody can jump by counting. A jump counts from EARLY
   seconds before the rope is under the feet to LATE after it (the tracker is a moment late). It is a light little planet: whoever jumps in time floats until the rope has gone by, higher the
   longer the team's run of clean turns, and on a GOLDEN rope they sail right up over the hills.
   A star for a jump, three for a golden one. A child the rope catches is flung right off the screen (fly.js) and is OUT until the next round (the owner, 2026-12-29); they keep their stars, and the round ends when nobody is left.

   THE CUBOS are the game's own: one for each child who plays, there all round, and they follow the jumps and nothing else. While the camera cannot see a child, their Cubo hops along by itself, then rests in grey (0279).
   The jump is read by the existing detector only (JumpWatch, the light HOP touch). With the MOUSE there are no body points: a click is a jump. */
import { color, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, clamp, createFx, drawPic, Juice, JumpWatch, HOP, body, crew, unseen } from '../../../kit/index.js';
import { cover, FOOT, FRIENDS, scene, shadow, standing, robots, rope, twinkle } from './art.js';
import { AIR, FLY, FUN, SOUNDS, TRIPS, WOW } from './fly.js';
import { FINALE, ROUND, TRICKS, plan, ropeAt } from './turns.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* a child's look with another face on it (each made once: the drawing keeps what it knows of a look by the object) */
const faces = new WeakMap();
function lookWith(look, face){
  if (!face) return look;
  if (!faces.has(look)) faces.set(look, new Map());
  const made = faces.get(look); if (!made.has(face)) made.set(face, { ...look, face: { ...look.face, ...face } });
  return made.get(face);
}

/* ---------- the rules ---------- */
export const EARLY = 0.6, LATE = 0.35, KIND = 0.25;   /* (KIND: this much earlier is still fine at the plain ropes before the first trick) */
const early = (b) => EARLY + (b.t < TRICKS[0][0] ? KIND : 0);
export const SPARE = 1;                               /* seconds a child just seen again cannot be caught */
export const LOST = 10;                               /* a child nobody has seen for this long is not waited for once the others are out */
export const FRIENDS_AT = [12, 40], JELLY = [54, 64]; /* a Gumdrop hops in; a sky jelly drifts over */
const HOP_SECS = 0.6;                                 /* a jump at no rope in particular */

/* ---------- the pacing checker's timeline (src/games/pacing.js) ---------- */
export function timeline(turns = plan(1)){
  const golds = turns.filter(b => b.gold).map(b => b.t), first = (kind) => turns.find(b => b.kind === kind).t;
  const surprises = [...FRIENDS_AT.map(t => [t, 'friend']), ...golds.slice(0, 3).map(t => [t, 'golden-rope']), ...['hang', 'slow', 'back'].map(k => [first(k), k]), [JELLY[0], 'jelly'], [FINALE, 'golden-lights'], [golds[3], 'celebrate']];
  return {
    secs: ROUND, short: true,
    zones: [['slow', 0, 25, 'warm'], ['tricks', 25, 50, 'build'], ['quick', 50, FINALE, 'peak'], ['fast', FINALE, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...turns.map(b => ({ t: b.t, move: 'jump', kind: 'action' })), ...surprises.map(([t, move]) => ({ t, move, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'jump', extra: [] },
    cues: turns.map(b => ({ t: +(b.t - 2).toFixed(3), move: 'jump' }))
  };
}

export default {
  id: 'robot-rope', name: 'Robot Rope', moods: ['move', 'team'], unit: 'stars', bestId: 'robot-rope-one-hit', stars: 1, accent: color('thing.orange'), secs: ROUND, noHands: true,
  previewFrom: 2,
  theme: 'outer', moves: ['jump'],
  create(n, seed){ return new RobotRope(n, seed); },
  timeline, cover
};

class RobotRope {
  constructor(players, seed = Math.floor(Math.random() * 1e9)){
    this.players = Math.min(players, MAX_PLAYERS);
    this.turns = plan(seed);
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.score = each(() => 0); this.seen = each(() => false);
    /* each child: when they last jumped (null: that jump is used up), the hop they are drawn in ({ t, secs, high }), their flight ({ trip, t, d }; t below 0: the
       rope has them, and a late jump still saves them; from 0 on they are out), how long since the camera saw them, and s left before a rope can
       catch them once it does again */
    this.kids = each(() => ({ jumped: null, hop: null, fly: null, lost: 0, spare: 0 })); this.flown = 0;
    this.watch = new JumpWatch(HOP); this.clicks = pose.mouse.clicks || 0;
    this.t = 0; this.idle = 0; this.next = 0; this.done = new Set(); this.swung = -1;      /* done: who has this turn already */
    this.run = 0; this.best = 0; this.tries = 0; this.cleared = 0;                          /* (tries, cleared: for the playtest rig) */
    this.over = this.fin = this.hidePlayers = false; this.reduced = reducedMotion(); this.order = null;
    this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null;
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  /* who joined (the shell makes every round for four): the row they stood in when the round began, once it has */
  _seats(){ return this.order || Array.from({ length: this.players }, (_, i) => i).filter(i => !pose.admit?.size || pose.admit.has(i)); }
  _all(){ return this._seats().filter(i => this._here(i)); }
  /* the children in a row between the robots, in the order they stood when the round began */
  _spot(i){
    const at = (k) => pose.players[k].centre?.x ?? (k + 0.5) / this.players;
    const row = this.order || this._seats().sort((a, b) => at(a) - at(b));
    return 0.5 + (row.indexOf(i) - (row.length - 1) / 2) * 0.125;
  }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
    if (!this.order && this._all().length) this.order = this._seats().sort((a, b) => this._spot(a) - this._spot(b));
    this._jumps(dt); this._turn(); this._scene(dt);
    if (this.t >= ROUND || this._seats().every(i => this.kids[i].fly ? this.kids[i].fly.t >= FLY : this.kids[i].lost > LOST)) this.over = true;
  }

  /* ---------- the jumps ---------- */
  _jumps(dt){
    const clicks = pose.mouse.clicks || 0, clicked = pose.mouse.active && clicks > this.clicks; this.clicks = clicks;
    const up = this.watch.step(dt, pose.players, this.players), b = this.fin ? null : this.turns[this.next];
    for (const i of this._all()){
      this.seen[i] = true;
      if (!(pose.mouse.active ? clicked : up.includes(i))) continue;
      const k = this.kids[i]; if (k.fly?.t >= 0) continue;
      k.jumped = this.t; k.fly = null; this._hop(k, b, b && b.t - this.t < early(b));
    }
  }
  /* over the rope b (floating until it has gone by), or just a hop */
  _hop(k, b, over){ k.hop = over ? { t: 0, secs: Math.max(HOP_SECS, b.t - this.t + (b.gold ? 0.9 : 0.4)), high: b.gold ? 0.38 : 0.13 + 0.012 * Math.min(8, this.run) } : { t: 0, secs: HOP_SECS, high: 0.08 }; }
  /* the rope comes round: a jump is a star the moment the rope goes under it; whoever has not jumped LATE after that is flung */
  _turn(){
    const b = this.turns[this.next]; if (!b) return;
    if (this.swung < this.next && this.t >= b.drop){ this.swung = this.next; sfx.handWhoosh?.(b.gold ? 1 : 0.6); }
    for (const i of this._seats()) if (!this._here(i) && !unseen(i) && !this.kids[i].hop && !this.kids[i].fly && this.t >= b.t - 0.25 && this.t < b.t) this._hop(this.kids[i], b, true);
    if (this.t < b.t) return;
    for (const i of this._all()){
      const k = this.kids[i]; if (this.done.has(i)) continue;
      if (k.jumped != null && k.jumped >= b.t - early(b)){ this.done.add(i); k.jumped = null; this._star(i, b.gold ? 3 : 1); }
      else if (!k.fly && !k.spare) this._catch(k, i);
    }
    if (this.t < b.t + LATE) return;
    const caught = this._seats().filter(i => this.kids[i].fly?.t < 0);
    for (const i of caught){ this.kids[i].fly.t = 0; for (const side of [-1, 1]) this.fx?.dust(this._spot(i) * this.W, FOOT * this.H, side, 'earth.sand', 6); }
    this.tries += caught.length + this.done.size; this.cleared += this.done.size;
    if (caught.length) this.run = 0; else if (this.done.size) this.best = Math.max(this.best, ++this.run);
    if (!caught.length && this.done.size && this.run % 5 === 0){ sfx.cheer?.(); this._confetti(24); }
    this.next++; this.done.clear();
  }
  /* the rope has them: a stretch and a gasp, and then off they go, each their own way (only one at a time against the glass, so the others can see) */
  _catch(k, i){
    const names = Object.keys(TRIPS); let trip = names[this.flown++ % names.length];
    if (trip === 'splat' && this.kids.some(o => o.fly?.trip === 'splat')) trip = 'twinkle';
    k.fly = { trip, t: -LATE, d: this._spot(i) > 0.5 || (this._spot(i) === 0.5 && this.flown % 2) ? 1 : -1 }; k.hop = null;
  }
  _star(i, v){
    this.score[i] += v; if (v > 1) sfx.gold?.(); else sfx.gather?.(this.run % 6);
    const x = this._spot(i) * this.W, y = (FOOT - 0.3 - (this.kids[i].hop?.high ?? 0.08)) * this.H;      /* (over their head at the top of the hop) */
    this.j.score(x, y, v, { color: PLAYER_COLORS[i], level: v }); this.fx?.sparkle(x, y, 'ui.gold', v > 1 ? 16 : 6);
  }

  /* ---------- everything that only moves the picture ---------- */
  _scene(dt){
    this.j.step(dt); this.fx ||= createFx({ scale: this.H / 1080, seed: 23, reduced: this.reduced }); this.fx.step(dt);
    this.kids.forEach((k, i) => {
      if (this._here(i)){ k.lost = 0; k.spare = Math.max(0, k.spare - dt); } else { k.lost += dt; k.spare = SPARE; }
      if (k.hop && (k.hop.t += dt) >= k.hop.secs) k.hop = null;
      if (!k.fly || k.fly.t < 0 && (k.fly.t = Math.min(-1e-6, k.fly.t + dt)) < 0) return;      /* (held by the rope until _turn lets go) */
      const was = k.fly.t; k.fly.t += dt;
      for (const [at, sound] of SOUNDS[k.fly.trip]) if (at >= was && at < k.fly.t) sfx[sound]?.();
      if (k.fly.trip === 'twinkle' && was < 0.8 && k.fly.t >= 0.8){ const x = this._spot(i) * this.W + k.fly.d * this.W * 0.13; this.fx.sparkle(x, this.H * 0.2, 'ui.gold', 16); this.fx.sparkle(x, this.H * 0.2, 'earth.snow', 8); }
    });
    if (this.fin) return;
    const now = (at) => this.t >= at && this.t - dt < at;
    if (FRIENDS_AT.some(now)) sfx.squeak?.();
    if (now(FINALE)){ sfx.fanfare?.(); this._confetti(40); }
    if (now(this.turns.at(-1).t)){ sfx.hooray?.(); this._confetti(40); }
  }
  _confetti(n){ for (const x of [0.25, 0.5, 0.75]) this.fx?.confetti(this.W * x, this.H * 0.3, n, 1.3); }

  finish(W, H){ this.W = W; this.H = H; this.fin = true; if (this.t >= ROUND) this._confetti(40); }
  /* the Cubos still hop with the children through "Finished!", behind How to play and on Ready Set GO; the rope waits */
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.idle += dt; this._jumps(dt); this._scene(dt); for (const k of this.kids) k.jumped = null; }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  _lift(i){ const { hop } = this.kids[i]; return hop ? hop.high * 4 * (hop.t / hop.secs) * (1 - hop.t / hop.secs) : 0; }
  /* child i's Cubo now, as fly.js describes one (null: out and gone) */
  _cubo(i, size){
    const { hop, fly } = this.kids[i], { W, H } = this, h = size * H, x = this._spot(i) * W, y = FOOT * H - h / 2;
    if (fly?.t >= FLY) return null;
    if (fly?.t >= 0) return TRIPS[fly.trip](fly.t, { W, H, x, y, h, d: fly.d });
    const at = { x, y: y - this._lift(i) * H, turn: 0, k: 1, sx: 1, sy: 1, pose: hop ? AIR : 'stand', face: hop ? FUN : null, layer: 'mid' };
    if (!fly) return at;
    const q = 0.24 * (1 + fly.t / LATE);                              /* (the rope has them: pulled down flat, ready to go) */
    return { ...at, y: y + h * q / 2, sx: 1 + q * 0.8, sy: 1 - q, turn: Math.sin(fly.t * 60) * 0.05, face: WOW };
  }
  _drawCubo(c, i, k, h, t){
    if (k.star != null) return twinkle(c, k.x, k.y, h * 0.42 * k.star, t);
    c.save(); c.translate(k.x, k.y); c.rotate(k.turn); c.scale(k.k * k.sx, k.k * k.sy);
    body(c, 0, h / 2, h, lookWith(crew.lookOf(i), unseen(i) ? null : k.face), t + i * 0.37, k.pose); c.restore();
  }
  draw(c, W, H){
    this.W = W; this.H = H;
    const t = this.t + this.idle, angle = ropeAt(this.turns, this.t), b = this.turns.find(o => this.t <= o.t + 0.4) || this.turns.at(-1), look = { gold: b.gold || this.t >= FINALE };
    const size = this._seats().length > 2 ? 0.225 : 0.28, h = size * H;       /* (four fit between the robots without touching) */
    const cubos = this.hidePlayers ? [] : this._seats().map(i => [i, this._cubo(i, size)]).filter(([, k]) => k), kids = (layer) => { for (const [i, k] of cubos) if (k.layer === layer) this._drawCubo(c, i, k, h, t); };
    scene(c, W, H, t);
    const j = (this.t - JELLY[0]) / (JELLY[1] - JELLY[0]); if (j > 0 && j < 1) drawPic(c, 'sky-jelly', (1.1 - j * 1.2) * W, (0.3 + 0.02 * Math.sin(t * 2)) * H, H * 0.16);
    kids('back');
    FRIENDS.forEach(([id, x], k) => {
      const since = this.t - FRIENDS_AT[k]; if (since < 0) return;
      const u = clamp((this.t - b.t + 0.45) / 0.9, 0, 1), out = 1 - Math.min(1, since / 0.6);      /* (they hop in from the side and then along with every rope, behind it, where it can't go through them) */
      standing(c, W, H, id, x + (k ? 1 : -1) * out * 0.3, 0.13, { lift: 0.12 * 4 * u * (1 - u) + 0.1 * Math.sin(out * Math.PI), foot: FOOT - 0.1 });
    });
    robots(c, W, H, angle);
    /* two faint ropes trail the real one while it swings */
    const ropes = () => { if (!this.reduced && Math.abs(angle) < 3) for (const d of [0.09, 0.05]) rope(c, W, H, ropeAt(this.turns, Math.max(0, this.t - d)), { ...look, a: 0.22 }); rope(c, W, H, angle, look); };
    const front = angle > 0 && angle < Math.PI;
    if (!front) ropes();
    for (const [i, k] of cubos) if (!(this.kids[i].fly?.t >= 0)) shadow(c, k.x, FOOT * H, h * 0.27 * (1 - Math.min(0.6, this._lift(i) * 1.8)));
    kids('mid');
    if (front) ropes();
    kids('front');
    this.fx?.draw(c); this.j.draw(c, H);
  }

  /* ---------- the shell's side ---------- */
  howTo(){ return { move: 'jump', text: 'Jump over the rope!', quiet: true, at: Math.max(0, 0.6 - (this.untilRope() ?? 9)) }; }       /* (at: Cubo jumps as the rope comes, 0298) */
  needs(i){ return this.fin || this.kids[i].fly || this.kids[i].jumped != null || this.score[i] ? null : 'jump'; }
  /* (the team's count under the clock, as the stars come in; a child alone has it on their own pill) */
  hud(){ return { score: this.score, scoreStyle: 'face', showLives: false, top: this._seats().length > 1 ? { badges: [{ icon: 'star', value: this.teamTotal() }] } : null }; }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i], quiet: true })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){ return null; }
  teamTotal(){ return this.score.reduce((a, b) => a + b, 0); }
  value(){ return this.teamTotal(); }
  summary(n){ const s = this.teamTotal(); return s ? `${n > 1 ? 'Together you' : 'You'} jumped the robots' rope and won ${s} ${s === 1 ? 'star' : 'stars'}!` : null; }

  /* for the playtest rig: seconds until the rope is under the feet (null: no more ropes) */
  untilRope(){ const b = this.turns[this.next]; return b ? b.t - this.t : null; }
}

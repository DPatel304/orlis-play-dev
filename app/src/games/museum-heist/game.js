/* Museum Heist on Skates (LABS; its brief: docs/museum-heist/README.md; the owner, 2026-12-29): two pairs of Cubos on roller skates, a museum, and a priceless vase carried between two.

   A RUN is about a minute and one pair's own. They never stop rolling: the two lean together to steer, duck under the red beams, and stand as statues while a guard looks.
   THE SLIP. A bump, a beam in the face, leaning apart or moving in front of the guard, and the vase pops into the air, everything slow. It bobbles over them until BOTH have jumped enough
   (half the ring is each one's; jumping together fills it faster). Too slow and it comes down on something soft with a new crack. It never breaks, and nobody is ever out.
   TURNS. Three or four children are two pairs, who skate one after the other through the same museum with the same traps in it; the waiting pair watches (the owner, 2026-12-28).
   The dearest vase at the getaway van wins: a crack and every second cost. With one or two children there is one run, and they beat their own best.
   A pair of one skates with Cubo, who does what they do; so does a partner the camera has lost.

   heist.js: the numbers and the course. view3d.js: the picture (three.js). art.js: what is drawn over it, the cover, and a flat picture for a machine with no WebGL. */
import { clamp, color, createFx, DuckWatch, HOP, JumpWatch, LeanWatch, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, sfx } from '../../../kit/index.js';
import { AWAY, bumps, CRACKS, EDGE, FALL, FASTER, freeX, fresh, GRACE, harder, HARDER, HELP, JUMPS, LEN, LOOK, MOVING, newCourse, NEXT, SLOW, SPEED, STEER, timeline, TOGETHER, TUG, WARN, worth } from './heist.js';
import { flat, next, rescue } from './art.js';
import { picture } from './view3d.js';

const BODY = [0, 11, 12, 15, 16, 23, 24], DUCK_LATE = 0.18, HOP_SECS = 0.45;
const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));

export default {
  id: 'museum-heist', name: 'Museum Heist on Skates', moods: ['team', 'versus'], unit: 'thousand dollars', bestId: 'museum-heist', stars: 1, accent: color('thing.scarlet'), noHands: true,
  previewFrom: g => g.phase === 'run' && g.z > 20,
  secs: 90, finishLine: true, lastTicks: false,         /* (secs is only nominal, as Ninja Course's: it is over when the last vase is in the van) */
  theme: 'summer', moves: ['lean', 'duck', 'freeze', 'jump'],
  create(n, o){ return new MuseumHeist(n, o); },
  timeline, teachers: '2m',
  /* the cover (ui/cover-art.js): the game itself, held still: two Cubos scrambling under the vase, the guard behind them */
  cover(c, W, H){
    const g = Object.assign(new MuseumHeist(2), { poster: true, z: 150, x: 0, cracks: 2, drop: { t: 0.35, fall: 0.35, fill: [0, 0], last: [0, 0] }, guard: { t: 3, z: 157, side: 1 } }); g.items = []; g._scene(0, W, H);
    const in3D = !!picture(c, W, H, g); if (!in3D) flat(c, W, H, g); return in3D;      /* (false until the models are there) */
  }
};

class MuseumHeist {
  constructor(players, { rnd = Math.random } = {}){
    this.players = clamp(players || 1, 1, MAX_PLAYERS); this.rnd = rnd; this.course = newCourse(rnd);
    this.lean = new LeanWatch(); this.jump = new JumpWatch(HOP); this.duck = new DuckWatch();
    this.kids = each(() => ({ lean: 0, duck: false, hop: -9, move: 0, last: null }));
    this.pairs = [[0, 1]]; this.worths = []; this.go = 0; this.phase = 'run'; this.pt = 0;
    this.t = 0; this.idle = 0; this.over = false; this.W = 1920; this.H = 1080; this.fx = null; this.started = false; this.way = 1; this._ready();
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }

  /* ---------- who skates with whom ---------- */
  /* side by side in the room is side by side on skates: left to right, two and two */
  _pairUp(){
    const on = each(i => i).filter(i => this._here(i)).sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
    if (!on.length) on.push(0);
    this.pairs = on.length > 2 ? [on.slice(0, 2), on.slice(2)] : [on];
  }
  get pair(){ return this.pairs[this.go]; }
  /* the child whose moves skater k makes: their own, or their partner's when there is none or the camera has lost them */
  who(k){ const [a, b] = [this.pair[k], this.pair[1 - k]]; return this._here(a) ? a : this._here(b) ? b : null; }
  skater(k){ const i = this.who(k); return i == null ? null : this.kids[i]; }

  /* ---------- the round ---------- */
  _ready(){
    Object.assign(this, { z: 0, x: 0, vx: 0, clean: 0, runT: 0, cracks: 0, tug: 0, drop: null, grace: 0, guard: null, saved: -9, items: fresh(this.course), ducks: [-9, -9] });
  }
  _to(phase){
    this.phase = phase; this.pt = 0;
    if (phase === 'next'){ this._ready(); sfx.whoosh(); }
    if (phase === 'run'){ this._ready(); sfx.goHorn?.(); }
    if (phase === 'away'){ this.worths[this.go] = worth(this.cracks, this.runT); this.drop = this.guard = null; sfx.fanfare(); sfx.cheer(); this._confetti(40); }
  }
  step(dt, W, H){
    dt = Math.min(dt, 0.1);
    if (!this.started){ this.started = true; this._pairUp(); this._to(this.pairs.length > 1 ? 'next' : 'run'); if (this.phase === 'next') this.pt = -1; }      /* (the shell's GO! lifts first) */
    this.t += dt; this.pt += dt; this._read(dt); this._scene(dt, W, H);
    if (this.phase === 'next'){ if (this.pt >= NEXT) this._to('run'); } else if (this.phase === 'run') this._run(dt); else this._leave(dt);
  }
  _read(dt){
    const P = pose.players, n = this.players, lean = this.lean.step(dt, P, n), duck = this.duck.step(dt, P, n), hop = this.jump.step(dt, P, n);
    this.hops = hop;
    for (let i = 0; i < n; i++){
      const k = this.kids[i], lm = this._here(i) ? P[i].lm : null;
      Object.assign(k, { lean: lean[i].lean, duck: duck[i].down }); if (hop.includes(i)) k.hop = this.t;
      /* how much they are moving: the two quickest points of the body, as Sleepy Bear reads it */
      const v = lm && k.last ? BODY.map(b => lm[b] && k.last[b] ? Math.hypot(lm[b].x - k.last[b].x, lm[b].y - k.last[b].y) / Math.max(dt, 1 / 120) : 0).sort((a, b) => b - a) : [0, 0];
      k.move += ((v[0] + v[1]) / 2 - k.move) * Math.min(1, dt * 6); k.last = lm && lm.map(p => ({ x: p.x, y: p.y }));
    }
  }

  /* ---------- the run ---------- */
  get speed(){ return (SPEED + FASTER * this.clean) * (this.drop ? SLOW : 1); }
  get statues(){ return !!this.guard && this.guard.t > WARN; }
  _run(dt){
    this.runT += dt; this.clean = this.drop ? 0 : this.clean + dt; this.grace = Math.max(0, this.grace - dt);
    const was = this.z, two = [0, 1].map(k => this.skater(k)), seen = two.every(Boolean), next = this.items.find(o => o.at > this.z - 1 && o.kind !== 'guard' && o.kind !== 'beam');
    this.z += this.speed * dt;
    if (was < HARDER && this.z >= HARDER && !this.cracks) this.items = harder(this.items);
    /* they steer together; as statues, while the vase is up or with nobody in view they roll through the nearest gap by themselves */
    const want = this.statues || this.drop || !seen ? (next && next.at - this.z < 12 ? clamp((freeX(next, this.x) - this.x) * 4, -STEER, STEER) : 0) : (two[0].lean + two[1].lean) / 2 * STEER;
    if (want) this.way = Math.sign(want); this.vx = lerp(this.vx, want, 1 - Math.exp(-dt * 9)); this.x = clamp(this.x + this.vx * dt, -EDGE, EDGE);
    const safe = !!this.drop || !!this.guard || this.grace > 0 || !seen;
    this.tug = clamp(this.tug + (!safe && Math.abs(two[0].lean - two[1].lean) > 0.9 ? dt : -dt * 2), 0, TUG);
    if (this.tug >= TUG) this._slip();
    two.forEach((s, k) => { if (!s || s.duck) this.ducks[k] = this.runT; });
    for (const o of this.items) if (!o.done && this.z >= o.at){
      if (o.kind === 'guard'){ o.done = true; if (!this.drop) this._alert(); continue; }
      if (o.kind === 'beam' && !safe){
        /* (the camera sees a duck a moment late, so it is judged a moment late) */
        if (this.z < o.at + DUCK_LATE * this.speed) continue;
        o.done = true; if (this.ducks.some(t => this.runT - t > DUCK_LATE + 0.25)){ sfx.zap(); this._slip(o); } else sfx.whoosh();
      } else { o.done = true; if (!safe && bumps(o, this.x)){ (o.kind === 'puddle' ? sfx.splash : o.kind === 'bear' ? sfx.grumble : sfx.thump)(); this._slip(o); } else if (!safe) sfx.whoosh(); }
    }
    if (this.drop) this._catch(dt);
    if (this.guard) this._look(dt);
    if (this.z >= LEN && was < LEN) this._to('away');
  }
  _slip(o){
    if (this.drop) return;
    if (o) o.hit = true;
    this.tug = 0; this.drop = { t: 0, fall: 0, fill: [0, 0], last: [-9, -9] }; sfx.uhoh(); sfx.slowmo();
  }
  /* both must jump: each fills their own half of the ring, more for a jump together with their partner */
  _catch(dt){
    const d = this.drop; d.t += dt; d.fall += dt;
    const who = [0, 1].map(k => this.who(k)), now = who.map(i => i != null && this.hops.includes(i));
    now.forEach((yes, k) => { if (yes){ d.last[k] = d.t; d.fill[k] += 1 / JUMPS; sfx.boing(0.6); } });
    if (now.some(Boolean) && Math.abs(d.last[0] - d.last[1]) < TOGETHER){ d.fill = d.fill.map(f => f + 1 / JUMPS / 2); d.last = [-9, -9]; sfx.chime(); }
    if (d.t > HELP || who.every(i => i == null)) d.fill = d.fill.map(f => f + dt * 0.4);
    if (d.fill.every(f => f >= 0.99)){ this.drop = null; this.grace = GRACE; this.saved = this.t; sfx.gold(); this.fx?.sparkle(this.W / 2, this.H * 0.5, 'ui.gold', 16); return; }
    if (d.fall >= FALL){ d.fall = 0; this.cracks = Math.min(CRACKS, this.cracks + 1); sfx.crunch(); sfx.boing(1); }
  }
  _alert(){ this.guard = { t: 0, z: this.z + this.speed * WARN + 13, side: this.x > 0 ? -1 : 1, caught: false }; this.tug = 0; sfx.alert(); }
  _look(dt){
    const g = this.guard, was = g.t; g.t += dt;
    if (was < WARN && g.t >= WARN) sfx.hey();
    /* (a moment for the last wobble to settle) */
    if (g.t > WARN + 0.35 && g.t < WARN + LOOK && !this.drop && this.pair.some(i => this._here(i) && this.kids[i].move > MOVING)){ g.caught = true; sfx.siren(true); this._slip(); g.t = WARN + LOOK; }
    if (g.t >= WARN + LOOK + 0.8) this.guard = null;
  }
  _leave(dt){
    this.z += SPEED * dt; this.x = lerp(this.x, 0, 1 - Math.exp(-dt * 5));
    if (this.pt < AWAY) return;
    if (this.go + 1 < this.pairs.length){ this.go++; this._to('next'); } else this.over = true;
  }

  /* ---------- everything that only moves the picture ---------- */
  _scene(dt, W = this.W, H = this.H){ this.W = W; this.H = H; this.idle += dt; this.fx ||= createFx({ scale: H / 1080, seed: 31 }); this.fx.step(dt); }
  _confetti(n){ for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(this.W * x, this.H * 0.3, n, 1.2); }
  startStep(dt, W, H){ this._pairUp(); this._read(dt); this._scene(dt, W, H); }
  holdStep(dt, W, H){ this._scene(dt, W, H); }

  /* ---------- drawing ---------- */
  /* skater k as the pictures want it: their seat (null: Cubo), what their body is doing */
  skater3(k){
    const s = this.skater(k), away = this.phase === 'away';
    return { seat: this.pair[k] ?? null, duck: !!s?.duck && !this.drop && !away, hop: s ? clamp((this.t - s.hop) / HOP_SECS, 0, 1) : 1, flail: !!this.drop, statue: this.statues && !this.drop, cheer: away, lean: s?.lean || 0 };
  }
  draw(c, W, H){
    this.W = W; this.H = H; const view = picture(c, W, H, this) || flat(c, W, H, this);
    if (this.phase === 'next' && this.pt > 0) next(c, W, H, this);
    if (this.phase === 'run' && this.drop) rescue(c, view(this.x, 1.95, 0), H, this);
    this.fx?.draw(c);
  }

  /* ---------- the shell's side ---------- */
  howTo(){ const steps = [['lean', 'Lean to steer!'], ['duck', 'Duck under the beams!'], ['freeze', 'Guard? Freeze!'], ['jump', 'Vase slipped? Both jump!']].map(([move, text], n) => ({ move, text, secs: [3.6, 2.8, 4.2, 3.6][n], ...(move === 'lean' && { side: this.way }) })); return { ...steps[0], steps }; }
  /* the loading screen's moments (0298): a gate on one side of the hall, a beam, the guard, and the vase in the air */
  teach(n){
    if (!this.started){ this.started = true; this._pairUp(); }
    this.phase = 'run'; this._ready(); this.z = 20; const at = (kind, far, open = 0) => ({ kind, at: this.z + far, open, done: false, hit: false });
    this.items = [[at('gate', 16, 1), at('gate', 34, -1)], [at('beam', 14)], [], []][n]; if (n === 2) this._alert(); if (n === 3) this._slip();
    return n > 0;
  }
  needs(i){ return this.ask(i)?.do || null; }
  hud(){ return { score: Array(MAX_PLAYERS).fill(0), scoreStyle: 'faces', showLives: false, hideClock: true }; }
  pausable(){ return false; }        /* (arms go up as they scramble for the vase; Back on the remote still pauses) */
  tally(){ return this.pairs.flatMap((p, n) => p.map(i => ({ label: `Player ${i + 1}`, value: this.worths[n] || 0, color: PLAYER_COLORS[i] }))).sort((a, b) => a.label < b.label ? -1 : 1); }
  /* (two children, one vase: a team, with one number; there is nobody to beat) */
  get teamTotal(){ return this.pairs.length < 2 && this.pair.length > 1 ? () => this.worths[0] || 0 : undefined; }
  /* the pair with the dearer vase, both of them; a tie, or one pair alone, has no winner */
  winner(){ const [a, b] = this.worths; return this.pairs.length < 2 ? null : a === b ? -1 : this.pairs[a > b ? 0 : 1]; }
  value(){ return Math.max(0, ...this.worths.filter(Number.isFinite)); }

  /* for the playtest rig: what seat i should be doing now: { do: 'lean' (dir) | 'duck' | 'freeze' | 'jump' }, or null */
  ask(i){
    if (this.phase !== 'run' || !this.pair.includes(i)) return null;
    if (this.drop) return { do: 'jump' };
    if (this.guard) return this.guard.t < WARN + LOOK ? { do: 'freeze' } : null;
    const o = this.items.find(q => !q.done && q.kind !== 'guard'), d = o ? (o.at - this.z) / this.speed : 9;
    if (!o || d > 2.6) return null;
    if (o.kind === 'beam') return d < 1.5 ? { do: 'duck' } : null;
    const off = freeX(o, this.x) - this.x; return { do: 'lean', dir: bumps(o, this.x) || Math.abs(off) > 0.4 && bumps(o, this.x + Math.sign(-off) * 0.5) ? Math.sign(off) : 0 };
  }
}

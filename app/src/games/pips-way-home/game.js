/* Pip's Way Home: a puppet show in a little theatre, about three minutes long (its brief: docs/pips-way-home/README.md; the owner's pick, 2026-12-22).

   Pip, a baby penguin, floats away on a piece of ice and is brought home. The children mostly WATCH: the curtains open on each act (show.js, all data),
   paper puppets play it out, and the children's Cubos sit in the front row. Five times the show asks them to join in (a small Cubo shows whoever is stuck):
     the ice      reach   wave to Pip                    ArmsUpWatch
     the sea      jump    over the big waves             JumpWatch (HOP)
     the snow     duck    under the icicles              DuckWatch
     the night    lean    sway, and the lights come out  riderLeanOf
     the igloos   jump    by the igloo Pip might be in   JumpWatch, and where the child stands
   A child who does the move gets a sparkle in their own colour, and the puppets do it with them. Nobody has to: the show goes on by itself, and an igloo nobody
   picks opens after a while. The friend (Tumble the snow hare or Wally the walrus) and Pip's igloo change from show to show. No words, no clock, no score.
   The mouse: lean by where it is, click for any other move. */
import { shown, color, Juice, clamp, pose, PLAYER_COLORS, MAX_PLAYERS, PLAYER_FAVS, sfx, createFx, JumpWatch, HOP, DuckWatch, ArmsUpWatch, armsUpOf, riderLeanOf as leanOf, crew, body, cuboFigure } from '../../../kit/index.js';
import * as A from './art.js';
import * as S from './stage.js';
import { ACTS, JOIN, BEATS, RIDE, RIDE_AT, stateAt } from './show.js';
import { cover } from './cover.js';

export const CURTAIN = 1.6, SHUT = 0.5;       /* the curtains open or close over this long, and stay shut this long between acts */
export const SPARK = 1.2;                     /* a child doing the move sparkles this often */
export const LEAN_ON = 0.3;
export const SURPRISE = 3.4;                  /* a wrong igloo's silly surprise, before another can open */
export const PATIENCE = 6;                    /* nobody picks for this long: an igloo opens by itself */
export const FOUND = 8;                       /* Pip is out, and hugs Mum, before the curtains close */
export const IGLOOS = [0.45, 0.66, 0.87];
export const SURPRISES = ['seal', 'snowmen'];
const DOORS = [836, 812, 846], HUG_AT = 3.4;   /* where each igloo stands; Pip has run to Mum this long after coming out */
const THIRD = 0.12, NEAR = 0.15;              /* the middle igloo's half width in the picture; the closest two Cubos stand */

const { smooth } = S;
const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const favOf = (i) => 'fav.' + (PLAYER_FAVS.find(f => color('fav.' + f) === PLAYER_COLORS[i]) || 'sky');
/* the igloos for one show: Pip in one, a surprise in each of the others */
export function dealIgloos(rand = Math.random){ const a = ['pip', ...SURPRISES]; for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/* the igloo a child stands by: left, middle or right of the picture */
export const thirdOf = (x) => x < 0.5 - THIRD ? 0 : x > 0.5 + THIRD ? 2 : 1;
/* how far a hump at the beats has got: 1 on a beat, 0 this many seconds away */
const beat = (q, wide) => Math.max(0, ...BEATS.map(b => 1 - Math.abs(q - b) / wide));

export default {
  id: 'pips-way-home', name: "Pip's Way Home", moods: ['team'], unit: 'rescues', stars: 1, accent: color('fav.sky'),
  previewFrom: 17,
  theme: 'winter',   /* its theme (toolbox/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  secs: 90, endless: true, noHands: true, moves: ['reach', 'jump', 'duck', 'lean'],
  cover,
  create(n, opts = {}){ return new PipsWayHome(n, opts); }
};

/* what the loading screen teaches, act by act */
const LESSONS = [['armsup', 'Wave to Pip!'], ['jump', 'Jump the waves!'], ['duck', 'Duck under the icicles!'], ['lean', 'Sway with the lights!']];

class PipsWayHome {
  constructor(players, { seed = null } = {}){
    this.players = players;
    const rand = this.rand = seed != null ? rng(seed) : Math.random, each = (v) => Array(MAX_PLAYERS).fill(v);
    this.friend = rand() < 0.5 ? 'hare' : 'walrus';
    this.inside = dealIgloos(rand); this.pipAt = this.inside.indexOf('pip');
    this.openAt = [null, null, null]; this.found = false; this.choices = 0;
    this.seen = each(false); this.lean = each(0); this.leanSt = Array.from({ length: MAX_PLAYERS }, () => ({}));
    this.ducking = each(false); this.reaching = each(false); this.jumpAt = each(-9); this.didAt = each(-9); this.metAt = each(-9); this.met = 0; this.sway = 0;
    this.kidX = Array.from({ length: MAX_PLAYERS }, (_, i) => (i + 0.5) / Math.max(1, players));
    this.jw = new JumpWatch(HOP); this.dw = new DuckWatch(); this.aw = new ArmsUpWatch(); this.clicks = pose.mouse.clicks || 0;
    this.t = 0; this.idle = 0; this.over = false; this.reduced = reducedMotion(); this.j = new Juice(); this.fx = null; this.W = 1920; this.H = 1080;
    this._enter(0);
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  get present(){ const out = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this._here(i)) out.push(i); return out; }
  get act(){ return ACTS[this.n]; }
  get node(){ return this.act.id; }

  /* ---------- the show ---------- */
  _enter(n){ S.strike(); this.n = n; this.k = 0; this.played = new Set(); this.ends = ACTS[n].secs; this.askAt = null; }
  /* the move being asked for now, and for how long: { move, q } or null */
  get asked(){
    const j = this.act.join, q = j ? this.k - j.at : -1;
    if (q < 0) return null;
    return (j.pick ? !this.found && this.t - Math.max(...this.openAt.map(o => o ?? -9)) >= SURPRISE : q < JOIN) ? { move: j.move, q } : null;
  }
  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt; this.k += dt;
    this.j.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 29, reduced: this.reduced });
    this.fx.step(dt);
    for (const i of this.present) this.seen[i] = true;
    this._read(dt); this._join(dt); this._kids(dt);
    for (const [at, name] of this.act.sounds) this._once(at, () => sfx[name]?.());
    for (const at of this.act.confetti || []) this._once(at + 0.01, () => { for (const x of [0.3, 0.5, 0.7]) this.fx.confetti(W * x, H * 0.3, 40, 1.3); });
    if (this.k < this.ends + SHUT) return;
    if (this.n === ACTS.length - 1) this.over = true; else this._enter(this.n + 1);
  }
  _once(at, f){ if (this.k >= at && !this.played.has(at)){ this.played.add(at); f(); } }

  /* ---------- the children ---------- */
  _read(dt){
    const n = Math.min(this.players, MAX_PLAYERS), pls = pose.players, mouse = pose.mouse.active;
    let jumped = [];
    if (!mouse) jumped = this.jw.step(dt, pls, n);
    else { const k = pose.mouse.clicks || 0; if (k > this.clicks && this._here(0)) jumped = [0]; this.clicks = k; }
    const dk = this.dw.step(dt, pls, n), au = this.aw.step(dt, pls, n);
    for (let i = 0; i < n; i++){
      const on = this._here(i);
      this.lean[i] += ((on ? leanOf(pls[i], this.leanSt[i], dt) : 0) - this.lean[i]) * Math.min(1, dt * (on ? 8 : 2));
      this.ducking[i] = on && !mouse && !!dk[i]?.down;
      this.reaching[i] = on && !mouse && !!(armsUpOf(pls[i]) || au[i]?.up);
    }
    for (const i of jumped) this._jumped(i, mouse ? pose.mouse.x : null);
  }
  /* seat i jumped (x: where, 0..1, when known: the mouse and the tests give it) */
  _jumped(i, x = null){
    if (i < 0 || i >= this.players) return;
    this.jumpAt[i] = this.t;
    if (pose.mouse.active) this._did(i);
    if (this.act.join?.pick && this.asked) this._open(thirdOf(x ?? pose.players[i]?.centre?.x ?? 0.5), i);
  }
  _did(i){ this.didAt[i] = this.t; }
  _doing(i, move){
    if (this.t - this.didAt[i] < 0.5) return true;
    return move === 'jump' ? this.t - this.jumpAt[i] < 0.3 : move === 'duck' ? this.ducking[i] : move === 'reach' ? this.reaching[i] : Math.abs(this.lean[i]) >= LEAN_ON;
  }
  _join(dt){
    const a = this.asked, doing = a ? this.present.filter(i => this._doing(i, a.move)) : [];
    this.sway = clamp(this.sway + (doing.length ? dt : -dt) * 0.5, 0, 1);
    for (const i of doing) if (this.t - this.metAt[i] >= SPARK) this._meet(i);
    if (!a || !this.act.join.pick){ this.askAt = null; return; }
    this.askAt ??= this.t;
    if (this.t - this.askAt >= PATIENCE) this._open(this.inside.findIndex((what, i) => this.openAt[i] == null && (what !== 'pip' || this.choices === SURPRISES.length)));
  }
  _meet(i){
    this.metAt[i] = this.t; this.met++; sfx.twinkle?.();
    const x = this.kidX[i] * this.W, y = 860 * this._s();
    this.fx?.sparkle(x, y, favOf(i), 10); this.fx?.sparkle(x, y, 'ui.gold', 4);
  }
  /* open igloo `way` (one that is open already: the nearest one still shut) */
  _open(way){
    const i = [0, 1, 2].filter(q => this.openAt[q] == null).sort((a, b) => Math.abs(a - way) - Math.abs(b - way))[0], what = this.inside[i];
    this.openAt[i] = this.t; this.choices++; sfx.pop?.(0.8);
    if (what === 'pip'){ this.found = true; this.ends = this.k + FOUND; sfx.fanfare?.(); this._fxAt(IGLOOS[i], 620, (x, y) => this.fx.confetti(x, y, 40, 1.2)); }
    else if (what === 'seal'){ sfx.snore?.(); this._fxAt(IGLOOS[i] + 0.05, 830, (x, y) => this.fx.dust(x, y, 0, 'earth.snow', 12)); }
    else sfx.boing?.();
  }
  _fxAt(u, y, f){ if (!this.fx) return; const s = this._s(), LW = this.W / s, [x, yy] = S.onScreen(LW, u * S.stageWide(LW), y); f(x * s, yy * s); }
  /* the Cubos in the front row stand under their children, side by side and never on top of each other */
  _kids(dt){
    const here = this.present.sort((a, b) => (pose.players[a].centre?.x ?? 0.5) - (pose.players[b].centre?.x ?? 0.5)), n = here.length, xs = [];
    here.forEach((i, q) => { xs[q] = Math.max(clamp(pose.players[i].centre?.x ?? 0.5, 0.2, 0.8), q ? xs[q - 1] + NEAR : 0); });
    for (let q = n - 1; q >= 0; q--){ xs[q] = Math.min(xs[q], 0.8 - (n - 1 - q) * NEAR); const i = here[q]; this.kidX[i] += (xs[q] - this.kidX[i]) * Math.min(1, dt * 4); }
  }

  /* ---------- drawing ---------- */
  _s(){ return this.H / 1080; }
  draw(c, W, H){
    this.W = W; this.H = H;
    const s = H / 1080, LW = W / s, t = this.t > 0 ? this.t : this.idle;
    c.save(); c.scale(s, s);
    S.stage(c, LW, (SW) => this._drawAct(c, SW, t));
    S.curtains(c, LW, Math.min(this.k, this.ends - this.k) / CURTAIN);
    if (!this.hidePlayers) this._drawKids(c, t, LW);
    c.restore();
    this.fx?.draw(c); this.j.draw(c, H);
  }
  _drawAct(c, SW, t){
    const act = this.act, k = this.k, a = this.asked, q = a ? a.q : -9, r = Math.max(0, k - RIDE_AT), scroll = act.ride ? RIDE * (r < 1 ? r * r / 2 : r - 0.5) : 0;
    S.place(c, SW, act.place, t, { scroll, pines: !act.join?.pick, lights: act.id === 'night' ? clamp(0.12 + smooth((k - act.join.at) / JOIN) * 0.55 + this.sway * 0.25 + smooth((k - 16) / 2) * 0.35, 0, 1) : 1 });
    S.boards(c, SW);
    if (act.raft) A.raft(act.raft[0] * SW, act.raft[1] * SW, act.raft[2]);
    if (act.join?.pick) this._drawIgloos(c, SW, t);
    const arches = act.ride ? BEATS.map(b => SW * 0.5 + (act.join.at + b - k) * RIDE).filter(x => x > -500 && x < SW + 500) : [];
    A.begin(c, SW); for (const x of arches) A.arch(x, S.FEET - 15, 1.9, 'back');
    act.cast.forEach((p, n) => {
      this._puppet(c, SW, p, stateAt(p, k), t, a, q);
      /* (the mound the friend hides behind: the sled comes by in front of it) */
      if (!n && act.ride && scroll < SW){ A.begin(c, SW); A.drift(SW * 0.66 - scroll, 850, 420, 110); }
    });
    if (this.found && act.join?.pick) this._drawPip(c, SW, t);
    A.begin(c, SW); for (const x of arches) A.arch(x, S.FEET - 15, 1.9, 'front');
    if (act.id === 'sea') for (const b of BEATS){ const x = SW * 0.62 + (act.join.at + b - k) * 420; if (x > -300 && x < SW + 300) S.bigWave(c, x, 900); }
    if (act.front){ S.waves(c, SW, 860, t, 'sea.far'); S.waves(c, SW, 925, t + 2, 'sea.sunlit', -1); }
    if (act.snowing) S.snowfall(c, SW, t);
    else if (act.id === 'night') S.snowfall(c, SW, t, smooth((k - 21) / 3));
  }
  /* one puppet: walking bobs it, a happy one bounces, the water rocks it, and while the children are asked for a move it does the move too */
  _puppet(c, SW, p, o, t, a, q){
    if (o.who === 'friend')o.who = this.friend;
    const rolls = p.floats || o.who === 'sled' || o.y > 40, base = o.base || S.FEET;
    if (p.floats) o.y += Math.sin(t * 1.7) * 7;
    else if (!rolls && o.going){ o.y += Math.abs(Math.sin(t * 8)) * 14; o.tilt += Math.sin(t * 8) * 0.05; }
    else if (!rolls && o.pose !== 'stand' && o.face === 'happy') o.y += Math.abs(Math.sin(t * 5 + o.x * 9)) * 14;
    if (o.going < 0 && !rolls) o.dir = -1;
    if (p.joins && a){
      if (a.move === 'jump') o.y += this.act.join.pick ? 110 * smooth(Math.sin(q * 3.4)) : 170 * smooth(beat(q, 0.75));
      else if (a.move === 'duck'){ if (o.who !== 'sled') o.squash = smooth(beat(q - (0.5 - o.x) * SW / RIDE, 1.05) * 2.2); }      /* (down while the arch is over them: it gets to each in turn) */
      else if (a.move === 'lean') o.tilt += Math.sin(q * 2) * 0.16;
      else if (p.floats) o.pose = q % 1.4 < 0.7 ? 'wave' : 'stand';
    }
    if (this.found && o.who === 'mum' && this.act.join?.pick && this.t - this.openAt[this.pipAt] > HUG_AT) o.pose = 'hug';
    S.puppet(c, { ...o, x: o.x * SW }, base);
  }
  _drawIgloos(c, SW, t){
    const pipK = this.found ? this.t - this.openAt[this.pipAt] : -1;
    A.begin(c, SW);
    IGLOOS.forEach((u, i) => {
      /* (a clue: Pip's igloo gives a little shake now and then) */
      const shut = this.openAt[i] == null, shake = shut && i === this.pipAt && this.k > 6 && this.k % 2.4 < 0.6 ? Math.sin(this.k * 40) * 12 : 0;
      A.igloo(u * SW + shake, DOORS[i], 270, { open: shut ? 0 : 1, glow: i === this.pipAt && !shut ? smooth(pipK) : 0 });
    });
    IGLOOS.forEach((u, i) => {
      if (this.openAt[i] == null) return;
      const k = this.t - this.openAt[i];
      if (this.inside[i] === 'seal') this._comeOut(c, u * SW, i, k, { who: 'seal', s: 190, sneeze: k > 0.7 && k < 1.4 ? 0.3 : 0 });
      else if (this.inside[i] === 'snowmen') for (const d of [-1, 1]) this._comeOut(c, u * SW, i, k, { who: 'snowman', s: 170, hat: d < 0 ? 'thing.teal' : 'thing.orange', tilt: d * 0.12 * Math.sin(k * 5) * Math.max(0, 1 - k / SURPRISE) }, d * 70);
    });
  }
  /* Pip comes out, and runs to Mum for a hug */
  _drawPip(c, SW, t){
    const i = this.pipAt, k = this.t - this.openAt[i], go = clamp((k - 1.4) / (HUG_AT - 1.4), 0, 1), run = go > 0 && go < 1, u = IGLOOS[i];
    this._comeOut(c, (u + (0.3 - u) * go) * SW, i, k, { who: 'pip', s: 230, pose: 'flap', face: 'happy', dir: -1, y: Math.abs(Math.sin(t * (run ? 9 : 5))) * 16 });
  }
  /* a puppet comes out of igloo i's door: small in the doorway, and bigger as it steps up to the front (dx: how far to one side it ends) */
  _comeOut(c, x, i, k, p, dx = 0){
    const u = smooth(k / 0.7), z = 0.4 + 0.6 * u;
    c.save(); c.translate(x + dx * u, DOORS[i] + (S.FEET + 10 - DOORS[i]) * u); c.scale(z, z); S.puppet(c, { ...p, x: 0 }, 0); c.restore();
  }
  _drawKids(c, t, LW){
    const party = this.act.id === 'home' && this.k > 4;
    for (let i = 0; i < this.players; i++) if (shown(i)){
      let look = null; try { look = crew.lookOf(i); } catch (err){ look = null; }
      const jump = clamp((this.t - this.jumpAt[i]) / 0.5, 0, 1), up = this.reaching[i] || party || this.t - this.didAt[i] < 0.5, x = this.kidX[i] * LW;
      const y = 1200 - (up ? 36 : 0) - Math.sin(jump * Math.PI) * 80 + (this.ducking[i] ? 70 : 0) - (party ? Math.abs(Math.sin(t * 5 + i)) * 14 : 0);
      c.save(); c.translate(x, y); c.rotate(clamp(this.lean[i] * 0.22, -0.3, 0.3));
      if (look) body(c, 0, 0, 330, look, t + i * 0.7, up ? 'cheer' : 'stand', { back: true }); else cuboFigure(c, 0, 0, 330, up ? 'cheer' : 'stand', t);
      c.restore();
    }
  }

  /* ---------- the shell's side ---------- */
  finish(){ this.fin = true; }
  holdStep(dt){ dt = Math.min(dt, 0.1); this.t += dt; this.j.step(dt); this.fx?.step(dt); }
  startStep(dt){ this.idle += dt; }
  resultsView(on){ this.hidePlayers = !!on; }
  howTo(){ return { move: 'armsup', text: 'Watch the show and join in!', steps: LESSONS.map(([move, text]) => ({ move, text, side: this.moveSoon() === 'lean-left' ? -1 : 1, secs: 2.4 })) }; }
  /* the loading screen's moments (0298): each time the show asks for a move */
  teach(n){ this._enter(n); this.k = this.act.join.at + 1.2; return n > 0; }
  needs(){ return this.asked ? { reach: 'armsup' }[this.asked.move] || this.asked.move : null; }
  hud(){ return { score: Array(MAX_PLAYERS).fill(0), scoreStyle: 'faces', showLives: false, hideClock: true, words: null, moment: null }; }
  pausable(){ return true; }
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++) if (this.seen[i]) rows.push({ label: `Player ${i + 1}`, value: this.found ? 1 : 0, color: PLAYER_COLORS[i], quiet: true });
    return rows;
  }
  winner(){ return null; }
  ending(){ return 'story'; }      /* "We did it!", no stand and no number (the playtest, 2026-12-16) */
  teamTotal(){ return this.found ? 1 : 0; }
  value(){ return this.found ? 1 : 0; }
  summary(n){ return this.found ? `${n > 1 ? 'Together you' : 'You'} brought Pip home!` : null; }

  /* ---------- for the playtest rig and the tests ---------- */
  /* the move wanted now ('hop', 'duck', 'reach', 'lean-left', 'lean-right'), or null */
  moveSoon(){
    const a = this.asked; if (!a || this.act.join.pick) return null;
    if (a.move === 'reach') return 'reach';
    if (a.move === 'lean') return Math.sin(a.q * 2) < 0 ? 'lean-left' : 'lean-right';
    return beat(a.q + 0.2, 0.5) > 0 ? (a.move === 'jump' ? 'hop' : 'duck') : null;
  }
  /* the igloos to pick from, when it is time to: { move, ways, open, node, pip } or null */
  asks(){ return this.act.join?.pick && this.asked ? { move: 'jump', ways: 3, open: this.openAt.map(o => o == null), node: this.node, pip: this.pipAt } : null; }
}

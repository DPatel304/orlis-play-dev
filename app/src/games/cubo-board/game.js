/* Cubo's Board Game (LABS; the plan and mock-ups: docs/cubo-board/README.md). A Spring party board game for 1-4 children, played between their own Orlis games.
   A TURN: everyone JUMPS to roll their own die (1 to 6), then each Cubo hops round the board in seat order; at a fork, that child LEANS left or right to pick the way.
   Landing gives a flower; reaching (or passing) the GOLDEN SPACE plants a golden sunflower in that child's garden, and the golden space pops up somewhere else.
   GAME TIME after every turn: a wheel picks one of the family's games, it is played as a normal 90-second round (the shell opens it, and brings everyone back here after:
   game.opensGames, decision 0171), and everyone gets flowers for it (the winner the most). FIVE game times, then one last turn, the finale; most sunflowers wins (flowers settle a tie).
   Nothing is lost: nobody is ever sent back, nothing is taken. Nothing can get stuck: the dice roll by themselves after AUTO_AT, a fork picks the way to the golden
   space after HELP_AT. THE LOOK: 2.5D (view25d.js) or 3D (view3d.js), the same board and rules (board.js); V switches between them while playing (the owner, 2026-12-14:
   "add a 2.5D and 3D switch, so I can play around with both versions"). THE MOVES: JumpWatch (HOP) and LeanWatch only (0116); a whole-body game (noHands, 0110).
   With the MOUSE: a click is a jump, the pointer's side is the lean. */
import { color, alpha, clamp, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, createFx, JumpWatch, HOP, LeanWatch, Juice, portrait, crew, drawPic } from '../../../kit/index.js';
import { makeBoard, Rules, elev } from './board.js';
import { View25D } from './view25d.js';

export const AUTO_AT = 7, HELP_AT = 6, HOLD = 1.0;                 /* seconds: the dice roll by themselves; a fork picks the way itself; holding a lean to choose */
export const HOP_SECS = 0.36, LAND_SECS = 0.7, SUN_SECS = 1.6, SHOW_SECS = 0.9, WHEEL_SECS = 3.4, PICKED_SECS = 1.6, END_SECS = 7, BONUS_AT = 2.4, LOOK_SECS = 3, BACK_SECS = 2.2;
/* the opening (the owner, 2026-12-14: "a title screen and then we zoom into the four cubos to explain the rules"): the title over the whole board, the camera
   glides down to the Cubos (each hops as its colour lights up), three rule cards, then everyone jumps at once and the highest die goes first */
export const MEET_GAP = 0.6, MEET_SECS = 1.2, RULE_SECS = 2.6, RULES = 3, FIRST_SHOW = 2.2;
const ZOOM_NEAR = 118, ZOOM_FAR = 58;
const OPENING = ['look', 'meet', 'rules'];

/* What waits while a game is played (module state: the board's round ends, the game's round runs, and the board comes back as a new round). */
const KEPT = { rules: null, result: null, resume: false, look: '25d' };
export const kept = KEPT;
/* V switches the look of the board being played (one listener for the page) */
let CURRENT = null, listening = false;
function listenOnce(){ if (listening || typeof addEventListener !== 'function') return; listening = true;
  addEventListener('keydown', (e) => {
    if (!CURRENT || CURRENT.over || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'v' || e.key === 'V') CURRENT.switchLook();
    /* the playtest keys (the owner, 2026-12-14): an arrow steps your Cubo to the next space that way, Space rolls the die */
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)){ CURRENT.keyQ.push(e.key); e.preventDefault(); }
  }); }

/* the 3D look is loaded only when it is asked for (three.js is big) */
let View3D = null, loading3D = null;
function load3D(){ if (!loading3D) loading3D = import('./view3d.js').then(m => { View3D = m.View3D; }).catch(() => { View3D = false; }); return loading3D; }

export function boardMeta(over = {}){
  return {
    id: 'cubo-board', name: "Cubo's Board Game", moods: ['versus', 'move'], unit: 'sunflowers', stars: 1, accent: color('touch.sunflower'), lab: true,
    theme: 'spring',   /* its theme: the Spring song plays */
    /* PLAYTEST for now (the owner, 2026-12-14: "Don't go into a mini game for now, I want to simply play around with the board"): no game times, the turns just go on.
       Set back to true to play the family's games between turns (decision 0171). */
    miniGames: false,
    endless: true, secs: 720, noHands: true, opensGames: true,
    moves: ['jump', 'lean'],
    /* the shell, after a game time's results: what each seat got and who won (decision 0171) */
    gameDone({ kids = [], winner = null } = {}){ const values = {}; for (const k of kids) values[k.seat] = k.value == null ? 0 : k.value; KEPT.result = { values, winner: winner == null || winner < 0 ? null : winner }; },
    /* the shell, on the way back to the board */
    comeBack(){ KEPT.resume = true; },
    create(n, opts){ return new CuboBoard(n, opts, over.look || null, this.miniGames); },
    ...over,
  };
}
export default boardMeta();

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

export class CuboBoard {
  constructor(players, opts = {}, look = null, miniGames = false){
    this.players = players; this.opts = opts || {};
    this.games = (this.opts.games || []).filter(g => g && g.id); this.miniGames = !!miniGames; this.keyQ = [];
    this.t = 0; this.pt = 0; this.idle = 0; this.over = false; this.next = null; this.hidePlayers = false; this.W = 1920; this.H = 1080;
    this.jw = new JumpWatch(HOP); this.lw = new LeanWatch(); this.clicks = pose.mouse.clicks || 0; this.j = new Juice(); this.fx = null; this.reduced = reducedMotion();
    this.board = KEPT.rules ? KEPT.rules.board : makeBoard();
    /* a new play opens in 2.5D, the main look (owner, 2026-12-14); the 3D entry opens in 3D. V switches, and a switch is kept when coming back from a game time */
    if (!(KEPT.resume && KEPT.rules)) KEPT.look = look || '25d';
    this.lookName = KEPT.look; this.view = null; this._makeView();
    CURRENT = this; listenOnce();
    this.dice = {}; this.rolled = {}; this.order = []; this.mover = -1; this.left = 0; this.hopFrom = null; this.fill = [0, 0]; this.got = null; this.wheel = null;
    if (KEPT.resume && KEPT.rules){
      /* back from a game time: the eggs it gave, then the next turn */
      this.r = KEPT.rules; KEPT.resume = false;
      const res = KEPT.result; KEPT.result = null;
      this.before = { ...this.r.eggs };
      this.r.gameDone(res ? res.values : {}, res ? res.winner : null);
      this._phase('back');
    } else {
      KEPT.rules = null; KEPT.result = null; KEPT.resume = false;
      this.r = new Rules(this._here().length ? this._here() : [0], Math.random, this.board);
      KEPT.rules = this.r;
      this._phase('look');
    }
    this.cam = { ...this._camFor('far') }; this.view.cam = { ...this.cam };
  }
  _makeView(){
    if (this.lookName === '3d'){
      if (View3D){ try { this.view = new View3D(this.board); return; } catch { View3D = false; } }
      if (View3D !== false){ load3D().then(() => { if (this.lookName === '3d' && View3D){ try { const v = new View3D(this.board); v.cam = this.view.cam; this.view = v; } catch {} } }); }
    }
    this.view = this.view && this.view instanceof View25D ? this.view : new View25D(this.board);
  }
  /* V: the other look (kept for the rest of the play, and the next) */
  switchLook(){ this.lookName = KEPT.look = this.lookName === '3d' ? '25d' : '3d'; const cam = this.view.cam; this.view = null; this._makeView(); this.view.cam = cam; }


  _here(){ const out = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){ const p = pose.players[i]; if (p && p.present) out.push(i); } return out; }
  get seats(){ return this.r.seats; }
  _phase(p){ this.phase = p; this.pt = 0; }
  _kick(n){ if (!this.reduced) this.j.kick(n); }

  /* ---------- the camera ---------- */
  _camFor(what){
    const sp = this.r.spaces;
    if (what === 'far') return this.board.far || { x: 0, z: -1.4, s: ZOOM_FAR };
    if (what === 'close'){ const ps = this.seats.map(s => this._kidXZ(s)); return this.view.look(ps.reduce((a, q) => a + q[0], 0) / ps.length, ps.reduce((a, q) => a + q[1], 0) / ps.length - 0.75, ZOOM_NEAR * 1.35); }
    const at = what === 'mover' && this.mover >= 0 ? this._kidXZ(this.mover) : (() => { const ps = this.seats.map(s => sp[this.r.at[s]]); return [ps.reduce((a, q) => a + q.X, 0) / ps.length, ps.reduce((a, q) => a + q.Z, 0) / ps.length]; })();
    const spread = what === 'all' ? Math.max(...this.seats.map(s => Math.hypot(sp[this.r.at[s]].X - at[0], sp[this.r.at[s]].Z - at[1]))) : 0;
    return this.view.look(at[0], at[1], clamp(ZOOM_NEAR - spread * 9, ZOOM_FAR, ZOOM_NEAR));
  }
  _kidXZ(s){
    const sp = this.r.spaces, here = sp[this.r.at[s]];
    if (s === this.mover && this.hopFrom != null && this.phase === 'hop'){ const a = sp[this.hopFrom], u = ease(this.pt / HOP_SECS); return [a.X + (here.X - a.X) * u, a.Z + (here.Z - a.Z) * u]; }
    /* Cubos sharing a tile stand apart on it (the owner, 2026-12-15: "cubos shouldn't overlap when on the same tile"): two side by side, three or four in a little square */
    const same = this.seats.filter(o => this.r.at[o] === this.r.at[s]); const k = same.indexOf(s), n = same.length;
    /* (on the wide START tile, one row; elsewhere a shallow V, the ones behind showing between the ones in front) */
    const [ox, oz] = n <= 1 ? [0, 0] : here.start ? [(k - (n - 1) / 2) * 0.9, -0.2] : n === 2 ? [k ? 0.46 : -0.46, 0] : n === 3 ? [[-0.64, 0.12], [0, -0.34], [0.64, 0.12]][k] : [[-0.78, 0.14], [-0.3, -0.34], [0.3, -0.34], [0.78, 0.14]][k] || [0, 0];
    return [here.X + ox, here.Z + oz];
  }

  /* ---------- the moves ---------- */
  _jumps(dt){
    if (pose.mouse.active){ const c = pose.mouse.clicks || 0, did = c > this.clicks; this.clicks = c; if (!did) return []; const s = this.seats.find(x => this.rolled[x] == null); return s == null ? [] : [s]; }
    return this.jw.step(dt, pose.players, Math.min(this.players, MAX_PLAYERS));
  }
  _lean(dt, who){
    if (pose.mouse.active) return clamp((pose.mouse.x - 0.5) * 2.5, -1, 1);
    const out = this.lw.step(dt, pose.players, Math.min(this.players, MAX_PLAYERS)), me = out[who];
    return me && me.ok ? me.lean : 0;
  }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt; this.pt += dt; this.j.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 41, reduced: this.reduced });
    this.fx.step(dt);
    for (const s of this._here()) this.r.join(s);
    const jumps = this._jumps(dt);
    this._keys(jumps);
    switch (this.phase){
      case 'look': if (this.pt >= LOOK_SECS) this._phase('meet'); break;
      case 'meet': { const k = Math.floor((this.pt - MEET_SECS) / MEET_GAP); if (k >= 0 && k < this.seats.length && k !== this.metAt){ this.metAt = k; this.mover = this.seats[k]; this.metT = this.t; sfx.boing?.(0.6); } if (this.pt >= MEET_SECS + MEET_GAP * this.seats.length + 0.6){ this.mover = -1; this._phase('rules'); } break; }
      case 'rules': if (this.pt >= RULE_SECS * RULES) this._beginFirst(); break;
      case 'first': this._first(jumps); break;
      case 'back': if (this.pt >= BACK_SECS) this._startTurn(); break;
      case 'roll': this._roll(jumps); break;
      case 'hop': if (this.pt >= HOP_SECS) this._arrive(); break;
      case 'fork': this._fork(dt); break;
      case 'sun': if (this.pt >= SUN_SECS) this._afterHop(); break;
      case 'land': if (this.pt >= LAND_SECS) this._nextMover(); break;
      case 'wheel': if (this.pt >= WHEEL_SECS){ this._phase('picked'); sfx.tada?.(); this._kick(3); } break;
      case 'picked': if (this.pt >= PICKED_SECS){ this.next = { id: this.wheel.pick.id, name: this.wheel.pick.name }; this.r.played.push(this.wheel.pick.id); this.over = true; } break;
      case 'end':
        /* the bonus: the most eggs get a golden sunflower each, just before the results */
        if (!this.bonusTo && this.pt >= BONUS_AT){ this.bonusTo = this.r.bonus(); if (this.bonusTo.length){ sfx.gold?.(); this._kick(4); } }
        if (this.pt >= END_SECS){ KEPT.rules = null; this.over = true; } break;
    }
    /* the camera glides */
    const want = this.phase === 'look' ? this._camFor('far') : this.phase === 'meet' || this.phase === 'rules' || this.phase === 'first' ? this._camFor('close') : this.phase === 'back' || this.phase === 'end' ? this._camFor('all')
      : this.phase === 'wheel' || this.phase === 'picked' ? this._camFor('far') : this._camFor('mover');
    const k = Math.min(1, dt * (this.phase === 'meet' ? 1.6 : 2.2)); for (const key of ['x', 'z', 's']) this.cam[key] += (want[key] - this.cam[key]) * k;
    this.view.cam = this.cam;
  }

  /* ---------- 1. everyone rolls ---------- */
  /* A TURN goes one child at a time (the owner, 2026-12-15: "flow very similar" to the classic party board games): the child whose go it is jumps to roll,
     hops, lands; then the next child. After everyone, game time (or, in the playtest, the next turn). */
  _startTurn(){ this.r.turns++; this.dice = {}; this.rolled = {}; const first = this.r.order || []; this.order = [...first.filter(s => this.seats.includes(s)), ...this.seats.filter(s => !first.includes(s))]; this.turnAt = 0; this._beginRoll(); }
  /* ---------- 0. who goes first: everyone jumps at once, the highest die goes first (ties: the lower seat) ---------- */
  _beginFirst(){ this.dice = {}; this.rolled = {}; this.mover = -1; this._phase('first'); this.cardUntil = this.t + 2.5; this.firstDone = null; }
  _first(jumps){
    for (const s of this.seats) if (this.rolled[s] == null && (jumps.includes(s) || (this.pt >= AUTO_AT && !(this.keysUsed && s === this.keySeat)))){ this.rolled[s] = this.r.roll(); this.rolledAt = this.t; (this.rolledT ||= {})[s] = this.t; sfx.pop?.(); this._kick(2); }
    if (this.firstDone == null && this.seats.every(s => this.rolled[s] != null)){ this.firstDone = this.t; this.r.order = this.seats.slice().sort((a, b) => this.rolled[b] - this.rolled[a] || a - b); sfx.tada?.(); }
    if (this.firstDone != null && this.t - this.firstDone >= FIRST_SHOW + 0.6) this._startTurn();
  }
  _beginRoll(){ this.mover = this.order[this.turnAt]; this.left = 0; this._phase('roll'); this.cardUntil = this.t + 2.5; }
  _roll(jumps){
    const s = this.mover;
    if (this.rolled[s] == null){
      if (jumps.includes(s) || (this.pt >= AUTO_AT && !(this.keysUsed && s === this.keySeat))){ this.rolled[s] = this.r.roll(); this.rolledAt = this.t; sfx.pop?.(); this._kick(2); }
      return;
    }
    if (this.t - this.rolledAt >= SHOW_SECS){ this.left = this.rolled[s]; this._phase('pause'); this._go(); }
  }
  /* ---------- 2. each Cubo hops ---------- */
  _nextMover(){
    this.turnAt++;
    if (this.turnAt >= this.order.length) return this._afterTurn();
    this._beginRoll();
  }
  _go(){
    if (this.free){ this.free = false; this.mover = this.freeBack; this.hopFrom = null; this.left = 0; this._phase('roll'); return; }
    if (this.left <= 0){ this.r.land(this.mover); this.got = { seat: this.mover, at: this.t }; sfx.chime?.(); this._phase('land'); return; }
    const here = this.r.at[this.mover];
    if (this.r.isFork(here)){ this.fill = [0, 0]; this._phase('fork'); this.cardUntil = this.t + 2.5; return; }
    this._hop(0);
  }
  _hop(w){ this.hopFrom = this.r.at[this.mover]; this.hopped = this.r.hop(this.mover, w); this.left--; this._phase('hop'); sfx.tick?.(); }
  _arrive(){
    if (this.hopped && this.hopped.sunflower){ this._phase('sun'); this.got = { seat: this.mover, at: this.t, sun: true }; sfx.hooray?.(); sfx.tada?.(); this._kick(5);
      if (this.fx){ const [x, y] = this._screenOf(this.mover); this.fx.confetti(x, y - this.H * 0.1, 30, 1.2); } return; }
    this._afterHop();
  }
  _afterHop(){ this.hopFrom = null; this._go(); }
  _fork(dt){
    const lean = this._lean(dt, this.mover), side = lean > 0.35 ? 1 : lean < -0.35 ? -1 : 0, helping = this.pt >= HELP_AT;
    const ways = this._ways(), best = this.r.bestWay(this.r.at[this.mover]);
    for (const k of [0, 1]){
      const s = ways[k].side, on = side === s || (helping && side === 0 && ways[k].w === best);
      this.fill[k] = on ? this.fill[k] + dt / (helping && side !== s ? HOLD * 2 : HOLD) : Math.max(0, this.fill[k] - dt * 2);
      if (this.fill[k] >= 1){ sfx.select?.(); this._hop(ways[k].w); return; }
    }
  }
  /* the two ways at a fork, by the side of the screen they go to: [{ w, side: -1 left / 1 right }] */
  _ways(){
    const sp = this.r.spaces, here = sp[this.r.at[this.mover]], [a, b] = here.next.map(i => sp[i]);
    const ang = (q) => Math.atan2(q.Z - here.Z, q.X - here.X);
    /* the way more to the right on screen is the right lean (compare the turn from straight on) */
    const sa = Math.cos(ang(a)), sb = Math.cos(ang(b));
    return sa >= sb ? [{ w: 1, side: -1 }, { w: 0, side: 1 }] : [{ w: 0, side: -1 }, { w: 1, side: 1 }];
  }
  /* ---------- the playtest keys ---------- */
  get keySeat(){ return this.seats[0]; }
  _keys(jumps){
    const ARROW = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    while (this.keyQ.length){
      const k = this.keyQ.shift(), s = this.keySeat; this.keysUsed = true;
      if (k === ' '){ if (this.phase === 'roll' && this.rolled[this.mover] == null) jumps.push(this.mover); else if (this.phase === 'first') jumps.push(...this.seats.filter(o => this.rolled[o] == null)); else if (OPENING.includes(this.phase)) this._beginFirst(); continue; }   /* (Space rolls for whoever's go it is; in the opening it skips to who goes first, then rolls for everyone) */
      const [dx, dz] = ARROW[k] || [0, 0];
      if (this.phase === 'fork' && this.mover === s){
        const sp = this.r.spaces, here = sp[this.r.at[s]];
        let best = null, bs = -2; for (const [w, i] of here.next.entries()){ const o = sp[i], vx = o.X - here.X, vz = o.Z - here.Z, d = (vx * dx + vz * dz) / (Math.hypot(vx, vz) || 1); if (d > bs){ bs = d; best = w; } }
        if (best != null){ sfx.select?.(); this._hop(best); }
        continue;
      }
      /* between rolls: step one space that way (forwards or back), no dice */
      if (this.phase === 'roll' || OPENING.includes(this.phase) || this.phase === 'first' || this.phase === 'back'){
        const to = this.r.toward(s, dx, dz); if (to == null){ sfx.boing?.(0.4); continue; }
        if (this.phase !== 'roll') this._startTurn();
        if (this.rolled[this.mover] != null) continue;   /* (not while a die is showing) */
        this.freeBack = this.mover; this.mover = s; this.free = true; this.hopFrom = this.r.at[s]; this.hopped = this.r.stepTo(s, to); this.left = 0; this._phase('hop'); sfx.tick?.();
      }
    }
  }

  /* ---------- 3. game time, or the end ---------- */
  _afterTurn(){
    this.mover = -1;
    if (!this.miniGames){ this._startTurn(); return; }   /* (playtest: no game times, the turns go on) */
    if (this.r.lastTurn){ this._phase('end'); sfx.hooray?.(); this._kick(6); if (this.fx) for (const [x, y] of [[0.2, 0.35], [0.5, 0.25], [0.8, 0.35]]) this.fx.confetti(this.W * x, this.H * y, 40, 1.3); return; }
    const pool = this.games.length ? this.games : [{ id: 'pop-party', name: 'Pop Party' }];
    const fresh = pool.filter(g => !this.r.played.includes(g.id)), from = fresh.length ? fresh : pool;
    const pick = from[Math.floor(Math.random() * from.length) % from.length];
    this.wheel = { list: pool, pick, at: pool.indexOf(pick) }; this._phase('wheel'); sfx.whoosh?.();
  }
  _screenOf(s){ const [X, Z] = this._kidXZ(s); return this.view.P(X, Z, elev(X, Z) + 1.6); }

  /* ---------- the shell ---------- */
  holdStep(dt, W, H){ dt = Math.min(dt, 0.1); this.t += dt; this.W = W; this.H = H; this.j.step(dt); this.fx && this.fx.step(dt); }
  startStep(dt){ this.idle += dt; }
  resultsView(on){ this.hidePlayers = !!on; }
  card(){ return this.t < (this.cardUntil || 0) ? (this.phase === 'fork' ? 'lean' : 'jump') : null; }
  howTo(){ return { move: 'jump', text: 'Jump to roll, lean to choose' }; }
  hud(){ return { score: null, showLives: false, words: null, hideClock: true }; }
  tally(){ return this.seats.map(s => ({ label: `Player ${s + 1}`, value: this.r.sunflowers[s], color: PLAYER_COLORS[s] })); }
  winner(){ if (this.seats.length < 2) return null; const w = this.r.winners(); return w.length === 1 ? w[0] : -1; }
  value(){ return this.seats.reduce((a, s) => a + this.r.sunflowers[s], 0); }
  /* for the playtest rig and the tests */
  asks(){
    if (this.phase === 'roll') return { phase: 'roll', move: 'jump', active: this.mover, waiting: this.rolled[this.mover] == null ? [this.mover] : [] };
    if (this.phase === 'fork'){ const best = this.r.bestWay(this.r.at[this.mover]), ways = this._ways(); return { phase: 'fork', move: 'lean', active: this.mover, side: ways.find(w => w.w === best).side }; }
    return { phase: this.phase, move: null, active: this.mover };
  }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    this.W = W; this.H = H;
    const t = this.t > 0 ? this.t : this.idle;
    const kids = this.seats.map(s => { const [X, Z] = this._kidXZ(s); const hopU = s === this.mover && this.phase === 'hop' ? this.pt / HOP_SECS : 0;
      const meetU = this.phase === 'meet' && s === this.mover ? (this.t - this.metT) / 0.5 : 0, firstU = this.phase === 'first' && this.rolled[s] != null ? (this.t - (this.rolledT?.[s] ?? -9)) / 0.45 : 0;
      return { seat: s, X, Z, air: hopU ? Math.sin(Math.PI * clamp(hopU, 0, 1)) * 0.7 : meetU > 0 && meetU < 1 ? Math.sin(Math.PI * meetU) * 0.9 : firstU > 0 && firstU < 1 ? Math.sin(Math.PI * firstU) * 0.7 : 0, pose: hopU || (this.phase === 'sun' && s === this.mover) || this.phase === 'end' && this.r.winners().includes(s) ? 'jump' : 'stand', look: crew.lookOf(s) }; });
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    this.view.draw(c, W, H, { kids, gold: this.phase === 'end' ? null : this.r.gold, t });
    if (!this.hidePlayers) this._drawFront(c, W, H, t);
    if (this.fx) this.fx.draw(c);
    this.j.draw(c, H);
    if (shook) c.restore();
  }
  _words(c, text, x, y, size, fill = color('earth.snow')){
    c.save(); c.font = `700 ${Math.round(size)}px Fredoka`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = size * 0.16; c.strokeStyle = color('shade.ink'); c.strokeText(text, x, y); c.fillStyle = fill; c.fillText(text, x, y); c.restore();
  }
  _drawFront(c, W, H, t){
    const u = H / 1080;
    this._corners(c, W, H);
    if (OPENING.includes(this.phase) || this.phase === 'first') this._drawOpening(c, W, H, t);
    if (this.phase === 'roll'){
      this._words(c, this.keysUsed ? 'Space to roll, arrows to move' : 'Jump to roll!', W / 2, H * 0.13, (this.keysUsed ? 72 : 92) * u);
      for (const s of [this.mover].filter(x => x >= 0)){ const [x, y] = this._screenOf(s), n = this.rolled[s] != null ? this.rolled[s] : 1 + Math.floor(t * 12 + s * 3) % 6; die(c, x, y - 60 * u, (this.rolled[s] != null ? 104 : 84) * u, n, PLAYER_COLORS[s], this.rolled[s] == null ? Math.sin(t * 9 + s) * 0.3 : -0.1); }
    }
    if ((this.phase === 'hop' || this.phase === 'fork' || this.phase === 'pause') && this.mover >= 0 && this.left > 0){ const [x, y] = this._screenOf(this.mover); die(c, x, y - 60 * u, 76 * u, this.left, PLAYER_COLORS[this.mover], -0.1); }
    if (this.phase === 'fork'){
      const [x, y] = this._screenOf(this.mover), ways = this._ways(), best = this.r.bestWay(this.r.at[this.mover]);
      this._words(c, 'Lean to choose!', W / 2, H * 0.14, 88 * u);
      for (const [k, wy] of ways.entries()) arrow(c, x + wy.side * 210 * u, y + 150 * u, wy.side, PLAYER_COLORS[this.mover], this.fill[k], u, wy.w === best && this.pt >= 3 ? 0.5 + 0.5 * Math.sin(t * 6) : 0);
    }
    if (this.got && t - this.got.at < 1.4){ const [x, y] = this._screenOf(this.got.seat), k = (t - this.got.at) / 1.4;
      c.save(); c.globalAlpha = 1 - ease(Math.max(0, k * 2 - 1)); if (this.got.sun) sunflower(c, x, y - 120 * u - k * 80 * u, 64 * u); else egg(c, x, y - 80 * u - k * 70 * u, 34 * u, 0); c.restore(); }
    if (this.phase === 'sun') this._words(c, 'A golden sunflower!', W / 2, H * 0.14, 88 * u, color('touch.sunflower'));
    if (this.phase === 'back') this._words(c, 'Eggs for everyone!', W / 2, H * 0.14, 88 * u);
    if (this.phase === 'end'){
      if (!this.bonusTo) this._words(c, 'The last turn is done!', W / 2, H * 0.14, 88 * u);
      else if (this.bonusTo.length){ this._words(c, 'Most eggs: a bonus sunflower!', W / 2, H * 0.14, 84 * u, color('touch.sunflower'));
        const k = clamp((this.pt - BONUS_AT) / 0.8, 0, 1); for (const s of this.bonusTo){ const [x, y] = this._screenOf(s); sunflower(c, x, y - 90 * u - 50 * u * ease(k), 60 * u * (0.4 + 0.6 * ease(k))); } }
    }
    if (this.phase === 'wheel' || this.phase === 'picked') this._drawWheel(c, W, H, t);
    if (this.phase === 'roll' && this.r.lastTurn) this._words(c, 'Last turn!', W / 2, H * 0.24, 60 * u, color('touch.sunflower'));
  }
  /* each child's corner: their face, their eggs (a basketful, no numbers, 0088) and their golden sunflowers */
  _corners(c, W, H){
    const u = H / 1080, pos = [[0.075, 0.1], [0.925, 0.1], [0.075, 0.9], [0.925, 0.9]];
    for (const s of this.seats){ const [px, py] = pos[s] || pos[0], x = W * px, y = H * py, w = W * 0.13, h = H * 0.13, left = px < 0.5;
      c.save(); c.fillStyle = alpha('earth.snow', 0.92); c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h * 0.3); c.fill();
      c.lineWidth = (s === this.mover ? 11 : 7) * u; c.strokeStyle = PLAYER_COLORS[s]; c.stroke(); c.restore();
      portrait(c, left ? x - w * 0.27 : x + w * 0.27, y, h * 0.72, crew.lookOf(s), 0.5);
      const nf = Math.min(12, this.r.eggs[s]);
      for (let k = 0; k < nf; k++){ const bx = (left ? x - w * 0.02 : x - w * 0.46) + (k % 4) * h * 0.18 + h * 0.05, by = y - h * 0.22 + Math.floor(k / 4) * h * 0.22;
        egg(c, bx, by, h * 0.1, k); }
      for (let k = 0; k < this.r.sunflowers[s]; k++) sunflower(c, (left ? x + w * 0.42 : x - w * 0.42) - (left ? 1 : -1) * k * h * 0.2, y - h * 0.5, h * 0.14, false);
    }
  }
  /* the opening: the title, the Cubos, three rule cards (a picture and a few words each), then who goes first */
  _drawOpening(c, W, H, t){
    const u = H / 1080;
    if (this.phase === 'look'){
      const k = ease(this.pt / 0.8), y = H * 0.4;
      c.save(); c.globalAlpha = k; c.fillStyle = alpha('earth.snow', 0.88); c.beginPath(); c.roundRect(W / 2 - 620 * u, y - 150 * u, 1240 * u, 300 * u, 90 * u); c.fill();
      c.lineWidth = 12 * u; c.strokeStyle = color('touch.sunflower'); c.stroke(); c.restore();
      sunflower(c, W / 2 - 560 * u, y - 140 * u, 70 * u * k, false); sunflower(c, W / 2 + 560 * u, y - 140 * u, 70 * u * k, false);
      c.save(); c.globalAlpha = k; this._words(c, "Cubo's Board Game", W / 2, y - 18 * u, 140 * u * (0.9 + 0.1 * k), color('touch.sunflower'));
      this._words(c, 'A Spring board game', W / 2, y + 92 * u, 52 * u); c.restore();
      return;
    }
    if (this.phase === 'meet'){ this._words(c, 'Here come the Cubos!', W / 2, H * 0.14, 96 * u); return; }
    if (this.phase === 'rules'){
      const i = Math.min(RULES - 1, Math.floor(this.pt / RULE_SECS)), lt = this.pt - i * RULE_SECS, k = ease(lt / 0.35), cw = 1100 * u, ch = 270 * u, cx = W / 2, cy = H * 0.8 + (1 - k) * 60 * u;
      c.save(); c.globalAlpha = k; c.fillStyle = alpha('earth.snow', 0.94); c.beginPath(); c.roundRect(cx - cw / 2, cy - ch / 2, cw, ch, 60 * u); c.fill();
      c.lineWidth = 9 * u; c.strokeStyle = color('touch.sunflower'); c.stroke();
      const px = cx - cw / 2 + 170 * u;
      if (i === 0){ const b = Math.abs(Math.sin(lt * 5)); die(c, px, cy - 20 * u - b * 34 * u, 120 * u, 1 + Math.floor(lt * 8) % 6, PLAYER_COLORS[this.seats[0]], Math.sin(lt * 9) * 0.25); }
      if (i === 1) for (let n = 0; n < 3; n++){ const on = Math.floor(lt * 2.4) % 4 > n; c.fillStyle = on ? color('meadow.leaf') : alpha('meadow.leaf', 0.35); c.beginPath(); c.ellipse(px - 90 * u + n * 90 * u, cy + 30 * u, 38 * u, 24 * u, 0, 0, 7); c.fill(); if (on && Math.floor(lt * 2.4) % 4 === n + 1) die(c, px - 90 * u + n * 90 * u, cy - 45 * u, 58 * u, 3 - n, PLAYER_COLORS[this.seats[0]], -0.1); }
      if (i === 2){ c.fillStyle = alpha('touch.sunflower', 0.45 + 0.2 * Math.sin(lt * 6)); c.beginPath(); c.ellipse(px, cy + 40 * u, 90 * u, 40 * u, 0, 0, 7); c.fill(); sunflower(c, px, cy - 30 * u - 10 * u * Math.sin(lt * 4), 60 * u); }
      const say = [['Jump!', 'Your die rolls'], ['Hop along', 'as many spaces as your die'], ['Reach the gold', 'for a golden sunflower!']][i];
      c.textAlign = 'left'; this._wordsL(c, say[0], cx - cw / 2 + 340 * u, cy - 40 * u, 92 * u, color('touch.sunflower')); this._wordsL(c, say[1], cx - cw / 2 + 340 * u, cy + 55 * u, 56 * u);
      for (let n = 0; n < RULES; n++){ c.fillStyle = n === i ? color('touch.sunflower') : alpha('shade.ink', 0.2); c.beginPath(); c.arc(cx - 30 * u + n * 30 * u, cy + ch / 2 - 26 * u, 9 * u, 0, 7); c.fill(); }
      c.restore();
      return;
    }
    /* who goes first */
    this._words(c, this.firstDone == null ? 'Everyone jump! Who goes first?' : 'The highest goes first!', W / 2, H * 0.14, 88 * u);
    for (const s of this.seats){ const [x, y] = this._screenOf(s), n = this.rolled[s] != null ? this.rolled[s] : 1 + Math.floor(t * 12 + s * 3) % 6;
      die(c, x, y - 70 * u, (this.rolled[s] != null ? 84 : 72) * u, n, PLAYER_COLORS[s], this.rolled[s] == null ? Math.sin(t * 9 + s) * 0.3 : -0.1);
      if (this.firstDone != null){ const place = this.r.order.indexOf(s), k = ease((this.t - this.firstDone - place * 0.25) / 0.4); if (k <= 0) continue;
        c.save(); c.translate(x, y - 162 * u); c.scale(k, k); c.fillStyle = PLAYER_COLORS[s]; c.beginPath(); c.arc(0, 0, 38 * u, 0, 7); c.fill(); c.lineWidth = 7 * u; c.strokeStyle = color('earth.snow'); c.stroke(); c.restore();
        this._words(c, ['1st', '2nd', '3rd', '4th'][place], x, y - 160 * u, 34 * u * k); }
    }
  }
  _wordsL(c, text, x, y, size, fill = color('shade.ink')){
    c.save(); c.font = `700 ${Math.round(size)}px Fredoka`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = fill;
    if (fill !== color('shade.ink')){ c.lineJoin = 'round'; c.lineWidth = size * 0.14; c.strokeStyle = color('shade.ink'); c.strokeText(text, x, y); }
    c.fillText(text, x, y); c.restore();
  }
  _drawWheel(c, W, H, t){
    const u = H / 1080, w = this.wheel, n = w.list.length;
    c.save(); c.fillStyle = alpha('shade.shadow', 0.5); c.fillRect(0, 0, W, H); c.restore();
    this._words(c, 'Game time!', W / 2, H * 0.17, 100 * u);
    /* the reel: the games slide past and slow down onto the one picked */
    const spins = 3, end = spins * n + w.at, k = this.phase === 'picked' ? 1 : 1 - Math.pow(1 - clamp(this.pt / WHEEL_SECS, 0, 1), 3), pos = end * k;
    if (this.phase === 'wheel' && Math.floor(pos) !== this.lastTick){ this.lastTick = Math.floor(pos); sfx.tick?.(); }
    for (let d = -2; d <= 2; d++){
      const i = Math.round(pos) + d, g = w.list[((i % n) + n) % n], off = i - pos, x = W / 2 + off * W * 0.27, mid = Math.abs(off) < 0.5;
      const cw = W * (mid ? 0.26 : 0.2), ch = cw * 0.6, y = H * 0.55;
      c.save(); c.globalAlpha = clamp(1.3 - Math.abs(off) * 0.45, 0, 1); c.translate(x, y);
      c.fillStyle = g.accent || color('touch.mint'); c.beginPath(); c.roundRect(-cw / 2, -ch / 2, cw, ch, 28 * u); c.fill();
      c.lineWidth = (mid && this.phase === 'picked' ? 14 : 6) * u; c.strokeStyle = mid && this.phase === 'picked' ? color('touch.sunflower') : color('earth.snow'); c.stroke(); c.restore();
      c.save(); c.globalAlpha = clamp(1.3 - Math.abs(off) * 0.45, 0, 1); this._words(c, g.name, x, y, (mid ? 62 : 44) * u); c.restore();
    }
  }
}

/* ---------- small pictures ---------- */
function die(c, x, y, s, n, col, rot = -0.12){
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.roundRect(-s / 2 + s * 0.05, -s / 2 + s * 0.09, s, s, s * 0.22); c.fill();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.roundRect(-s / 2, -s / 2, s, s, s * 0.22); c.fill();
  c.lineWidth = s * 0.07; c.strokeStyle = col; c.stroke();
  const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n] || [];
  c.fillStyle = col; for (const [a, b] of P){ c.beginPath(); c.arc(a * s * 0.24, b * s * 0.24, s * 0.09, 0, 7); c.fill(); }
  c.restore();
}
function arrow(c, x, y, dir, col, fill, u, glow){
  c.save(); c.translate(x, y); c.scale(dir * u, u);
  if (glow){ c.shadowColor = color('touch.sunflower'); c.shadowBlur = 30 * glow; }
  const shape = () => { c.beginPath(); c.moveTo(-50, -30); c.lineTo(10, -30); c.lineTo(10, -65); c.lineTo(75, 0); c.lineTo(10, 65); c.lineTo(10, 30); c.lineTo(-50, 30); c.closePath(); };
  shape(); c.fillStyle = color('earth.snow'); c.fill();
  if (fill > 0){ c.save(); shape(); c.clip(); c.fillStyle = col; c.fillRect(-50, -70, 125 * clamp(fill, 0, 1), 140); c.restore(); }
  shape(); c.shadowBlur = 0; c.lineWidth = 10; c.lineJoin = 'round'; c.strokeStyle = col; c.stroke(); c.restore();
}
/* an egg (the kit's painted egg; a plain one in code until it has loaded); k picks a Spring colour for the code one */
function egg(c, x, y, r, k = 0){
  if (drawPic(c, 'egg', x, y, r * 2)) return;
  c.save(); c.fillStyle = color(['touch.skyBlue', 'touch.bubblegum', 'touch.mint', 'touch.tangerine'][k % 4]);
  c.beginPath(); c.ellipse(x, y, r * 0.72, r, 0, 0, 7); c.fill();
  c.strokeStyle = color('earth.snow'); c.lineWidth = r * 0.16; c.beginPath(); c.moveTo(x - r * 0.62, y + r * 0.1); c.lineTo(x + r * 0.62, y + r * 0.1); c.stroke(); c.restore();
}
function sunflower(c, x, y, r, glow = true){
  c.save();
  if (glow){ c.fillStyle = alpha('touch.sunflower', 0.35); c.beginPath(); c.arc(x, y, r * 1.9, 0, 7); c.fill(); }
  c.fillStyle = color('touch.sunflower');
  for (let i = 0; i < 12; i++){ const a = i * Math.PI / 6; c.beginPath(); c.ellipse(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, r * 0.42, r * 0.2, a, 0, 7); c.fill(); }
  c.fillStyle = color('earth.bark'); c.beginPath(); c.arc(x, y, r * 0.48, 0, 7); c.fill(); c.restore();
}

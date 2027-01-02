/* Cubo's Board Game (LABS; the plan and mock-ups: docs/cubo-board/README.md). A Spring party board game for 1-4 children, played between their own Orlis games.
   A TURN: everyone JUMPS to roll their own die (1 to 6), then each Cubo hops round the board in seat order; at a fork, that child LEANS left or right to pick the way.
   THE PRIZE (board.js Rules): a rainbow crystal cube, a treasure from Cubo's homeland (the kit's, for any game; the owner, 2026-12-26; Golden, then Silver
   Cubos before). One waits over a glowing space, and the first Cubo to reach or pass it takes it; it floats over them on a string, a growing bunch, and a new
   one appears elsewhere. No eggs at all.
   GAME TIME after every turn: a wheel picks one of the family's games, it is played as a normal 90-second round (the shell opens it, and brings everyone back here after:
   game.opensGames, decision 0171), and its winner goes first next turn. TEN game times (nine with four children, board.js GAMES_PER_PLAY), then one last turn, the finale; the longest train wins.
   Nothing is lost: nobody is ever sent back, nothing is taken. Nothing can get stuck: the dice roll by themselves after AUTO_AT, a fork picks the main way
   after HELP_AT. THE LOOK: 2.5D (view25d.js) or 3D (view3d.js), the same board and rules (board.js); V switches between them while playing (the owner, 2026-12-14:
   "add a 2.5D and 3D switch, so I can play around with both versions"). THE MOVES: JumpWatch (HOP) and LeanWatch only (0116); a whole-body game (noHands, 0110).
   With the MOUSE: a click is a jump, the pointer's side is the lean. */
import { hearKeys, color, alpha, clamp, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, voice, portrait, createFx, JumpWatch, HOP, LeanWatch, Juice, crew, crystalCube } from '../../../kit/index.js';
import { makeBoard, Rules, elev, PIPS, SPRING_HOPS, WIND_HOPS } from './board.js';
import { fold, unfold } from './planet.js';
import { View25D } from './view25d.js';

/* (AUTO_AT 7 and HELP_AT 6 until the playtest, 2026-12-16: two minutes in, a family was still on "Jump to roll!") */
export const AUTO_AT = 4, HELP_AT = 4, HOLD = 1.0;                 /* seconds: the dice roll by themselves; a fork picks the way itself; holding a lean to choose */
/* a turn takes its time (the owner, 2026-12-26: turns felt "so rushed"; it was HOP 0.36, LAND 0.7, SHOW 0.9 and no intro): the camera finds whose go it is and their Cubo
   waves (INTRO), the number holds (SHOW), slower hops, the landing is watched (LAND), and a space that does something has its moment (SPACE) */
export const INTRO_SECS = 3.0, SPACE_SECS = 1.1, HOP_SECS = 0.5, LAND_SECS = 1.6, SHOW_SECS = 1.4, WHEEL_SECS = 3.4, PICKED_SECS = 1.6, BUDDY_SECS = 2.8, END_SECS = 4.5, LOOK_SECS = 1.2, BACK_SECS = 2.2;
/* the opening: the whole board, each Cubo hops in turn, then everyone jumps at once and the highest die goes first (no words in play, 0210: How to play
   has said it all by now; the title and three rule cards went on 2026-12-22) */
/* the handover (the owner, 2026-12-26: "the transition from one players turn to another was too quick, I thought we were going to announce whose turn it was"):
   the landing is watched, the camera pulls out to the whole board (PASS), travels to the next Cubo and says whose turn it is, on the screen in their colour
   and in Nova's recorded voice (0082: a recording, never the computer's), before their die comes */
/* a crystal is the big moment (the owner, 2026-12-26: "a big celebratory moment", then the new one shown, then "the movement happens after"): the Cubo stops on it
   and celebrates, the biggest moment in the game (BUDDY: the camera in close, the crystal held up high and shining, rainbow confetti, a fanfare, everyone
   cheering, the dice small to one side), the camera goes to the new one as it appears (REVEAL, popping in at POP_AT), comes back (RESUME), and the hops left go on; none left, the next turn */
export const REVEAL_SECS = 2.3, POP_AT = 1.0, RESUME_SECS = 1.0;
export const PASS_SECS = 1.2, SAY_AT = 0.8;   /* (SAY_AT: once the camera is with them) */
const COLOUR_WORD = { sky: 'Blue', green: 'Green', yellow: 'Yellow', pink: 'Pink', purple: 'Purple' };
export const turnLine = (s) => { const n = COLOUR_WORD[crew.colourNames()[s]]; return n ? `${n}'s turn!` : 'Your turn!'; };
export const MEET_GAP = 0.6, MEET_SECS = 0.4, FIRST_SHOW = 2.2;
const ZOOM_NEAR = 118, ZOOM_FAR = 58;
/* the roll is a moment (the owner, 2026-12-26): the die spins, fast then slower, for SPIN_SECS (SPINS faces), and lands on its number with a bounce and a drum;
   on a child's go the camera zooms in on their Cubo (NEAR times the whole board's zoom), a ring in their colour round its feet, and out again once they land */
const TALL = 150;   /* how many pixels (at 1080) a unit of height is on the screen in the usual view behind a Cubo */
export const SPIN_SECS = 1.1, SPINS = 12, NEAR = 2.05, PAIR_HOP = 0.75, PAIR_DX = 0.62;   /* (NEAR 1.8, then 2.3: the owner, 2026-12-26, "zoom in a bit more", then "the zoom is too much") */
/* the phases of a child's go: the others stand aside meanwhile */
const TURN = ['intro', 'roll', 'pause', 'hop', 'fork', 'space', 'land', 'buddy', 'reveal', 'resume'];
/* a spring's leap and a gust's float: how long each hop takes and how high it goes */
const HOPS = { spring: [0.42, 1.7], wind: [0.65, 0.3] };
const spinFace = (n, u) => { const k = Math.floor(SPINS * (1 - (1 - clamp(u / SPIN_SECS, 0, 1)) ** 2)); return ((n - 1 + (SPINS - k) * 5) % 6) + 1; };   /* (each face differs from the last; the last is n) */
const OPENING = ['look', 'meet'];

/* What waits while a game is played (module state: the board's round ends, the game's round runs, and the board comes back as a new round). */
const KEPT = { rules: null, result: null, resume: false, look: '3d' };
export const kept = KEPT;
/* V switches the look; the playtest keys (the owner, 2026-12-14): an arrow steps your Cubo to the next space that way, Space rolls the die */
const onKey = (g) => (e) => {
  if (g.over) return;
  if (e.key === 'v' || e.key === 'V') g.switchLook();
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)){ g.keyQ.push(e.key); e.preventDefault(); }
};

/* the 3D look is loaded only when it is asked for (three.js is big) */
let viewOf = null, loading3D = null;
function load3D(){ if (!loading3D) loading3D = import('./planet3d.js').then(m => { viewOf = m.viewOf; }).catch(() => { viewOf = false; }); return loading3D; }

export function boardMeta(over = {}){
  return {
    id: 'cubo-board', name: "Cubo's Board Game", moods: ['versus', 'move'], unit: 'crystals', stars: 1, accent: color('touch.skyBlue'), lab: true,
    previewFrom: g => g.phase === 'roll',
    theme: 'spring',   /* its theme: the Spring song plays */
    /* PLAYTEST for now (the owner, 2026-12-14: "Don't go into a mini game for now, I want to simply play around with the board"): no game times, the turns just go on.
       Set back to true to play the family's games between turns (decision 0171). */
    miniGames: false,
    endless: true, secs: 720, noHands: true, opensGames: true,
    moves: ['jump'],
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
    this.board = KEPT.rules ? KEPT.rules.board : makeBoard(this.opts.board);   /* (opts.board: 'square' for the square, while it is kept) */
    { const on = (this.board.flat || this.board).spaces.filter(q => !q.ground); this.mid = [0, 1].map(k => on.reduce((a, q) => a + (k ? q.Z : q.X), 0) / on.length); }   /* (a flat board's middle: which way is outside) */
    /* a new play opens in 3D, like Snowman Rescue (0216, 2026-12-22; for the flat look first, make this '25d'). V switches, and a switch is kept when coming back from a game time */
    if (!(KEPT.resume && KEPT.rules)) KEPT.look = look || '3d';
    this.lookName = KEPT.look; this._makeView();
    hearKeys(onKey(this));
    this.dice = []; this.rolled = {}; this.order = []; this.mover = -1; this.left = 0; this.hopFrom = null; this.fill = [0, 0]; this.wheel = null; this.goldenAt = 0;
    if (KEPT.resume && KEPT.rules){
      /* back from a game time: its winner goes first, then the next turn */
      this.r = KEPT.rules; KEPT.resume = false;
      const res = KEPT.result; KEPT.result = null;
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
  /* the 2.5D look at once; the 3D one is made beside it (it loads its code and models) and takes over when it is whole: see draw() */
  _makeView(){
    this.view = new View25D(this.board.flat || this.board); this.shown = {}; this.coming = null;
    if (this.lookName === '3d') load3D().then(() => { if (viewOf && this.lookName === '3d') this.coming = viewOf(this.board); });
  }
  /* V: the other look (kept for the rest of the play, and the next) */
  switchLook(){ this.lookName = KEPT.look = this.lookName === '3d' ? '25d' : '3d'; this.view.dispose?.(); this._makeView(); this._reframe(); }
  /* each look has its own camera for the whole board */
  _reframe(){ this.shown = {}; if (this.board.flat || this.board.far) this.cam = { ...this._camFor('far') }; this.view.cam = this.cam; }
  /* THE PLANET (planet.js): in 3D its spaces are on the sides of a cube; the 2.5D look draws them as a flat board. Everything below asks here where a space is */
  get round(){ return !!this.view.follow; }
  get spots(){ return this.round ? this.r.spaces : this.view.board.spaces; }
  /* where space i is, seen from space j (round an edge, as if j's side went on flat) */
  _spot(i, j){ return this.round ? unfold(this.spots[j], this.spots[i]) : this.spots[i]; }
  /* the way child s is going, along the board: into the space ahead; at a fork, on from the space behind */
  _way(s){
    const i = this.r.at[s], sp = this.spots, hop = s === this.mover && this.phase === 'hop' && this.hopFrom != null;
    const on = !this.r.isFork(i) || !sp[i].prev.length, from = hop ? this.hopFrom : on ? i : sp[i].prev[0], to = hop || !on ? i : sp[i].next[0];
    const near = hop ? Math.abs(this._kidXZ(s)[0] - sp[from].X) < 50 : on, a = near ? sp[from] : this._spot(from, to), b = near ? this._spot(to, from) : sp[to];   /* (on the map of the side they are on) */
    const l = Math.hypot(b.X - a.X, b.Z - a.Z) || 1; return [(b.X - a.X) / l, (b.Z - a.Z) / l];
  }
  /* right on the screen, along the board */
  _right(s){ if (!this.round) return [1, 0]; const [x, z] = this._way(s); return [-z, x]; }


  _here(){ const out = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){ const p = pose.players[i]; if (p && p.present) out.push(i); } return out; }
  get seats(){ return this.r.seats; }
  _phase(p){ this.phase = p; this.pt = 0; }
  _kick(n){ if (!this.reduced) this.j.kick(n); }

  /* ---------- the camera ---------- */
  _camFor(what){
    const sp = this.spots, far = this.view.far || this.view.board?.far;
    /* (the square: the whole board on the screen, the camera still, so everyone sees where they are; on a child's go, in close on their Cubo) */
    const ng = sp[this.r.gold[this.newG || 0]], gold = what === 'gold' && [ng.X, ng.Z];   /* (a new crystal as it appears) */
    /* round the planet: behind the one whose go it is, looking the way they go; the planet turns so they are upright. Between goes, the whole planet with the last one's side on top */
    if (this.round){
      const s = this.mover >= 0 ? this.mover : this.order[this.turnAt] ?? this.seats[0] ?? 0, here = sp[this.r.at[s] ?? this.r.board.start], one = what === 'all' && this.seats.length && this.seats.every(o => this.r.at[o] === this.r.at[s]);
      if (gold){ const [q] = ng.prev, p = this._spot(q, ng.i); return this.view.follow(ng.X, ng.Z, [(ng.X - p.X) / 8, (ng.Z - p.Z) / 8]); }
      if (one) return this.view.follow(here.X, here.Z, [0, -1], 1.5);
      return what === 'mover' && this.mover >= 0 ? this.view.follow(...this._kidXZ(s), this._way(s), this.phase === 'buddy' ? 0.8 : 1) : this.view.whole(here.X, here.Z);
    }
    if (far){ if (!gold && (what !== 'mover' || this.mover < 0)) return far; const [X, Z] = gold || this._kidXZ(this.mover); const party = !gold && this.phase === 'buddy'; return this.view.look(X + (far.x - X) * 0.35, Z - (party ? 1.1 : 0.7), far.s * NEAR * (party ? 1.3 : 1)); }   /* (a little towards the middle, more board and less grass; aimed a little above the Cubo, so its die shows) */
    if (what === 'far') return { x: 0, z: -1.4, s: ZOOM_FAR };
    const at = gold || what === 'mover' && this.mover >= 0 ? this._kidXZ(this.mover) : (() => { const ps = this.seats.map(s => sp[this.r.at[s]]); return [ps.reduce((a, q) => a + q.X, 0) / ps.length, ps.reduce((a, q) => a + q.Z, 0) / ps.length]; })();
    const spread = what === 'all' ? Math.max(...this.seats.map(s => Math.hypot(sp[this.r.at[s]].X - at[0], sp[this.r.at[s]].Z - at[1]))) : 0;
    return this.view.look(at[0], at[1], clamp(ZOOM_NEAR - spread * 9, ZOOM_FAR, ZOOM_NEAR));
  }
  /* where child s is on the road: their space's middle, or on the way to the next one in a hop */
  _pathXZ(s){
    const here = this.spots[this.r.at[s]];
    if (s === this.mover && this.hopFrom != null && this.phase === 'hop'){ const a = this.spots[this.hopFrom], b = this._spot(this.r.at[s], this.hopFrom), u = ease(this.pt / this._hopSecs()), p = [a.X + (b.X - a.X) * u, a.Z + (b.Z - a.Z) * u]; return this.round ? fold(...p) : p; }
    return [here.X, here.Z];
  }
  /* during someone's go: true for a child standing aside, false for the one whose go it is, null between goes */
  _aside(s){ return this.mover >= 0 && TURN.includes(this.phase) ? s !== this.mover : null; }
  /* the way out from the board's middle at child s's space (round the planet, the right of the path: the loop goes left) */
  _out(s){ if (this.round) return this._right(s); const q = this.spots[this.r.at[s]], dx = q.X - this.mid[0], dz = q.Z - this.mid[1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; }
  _kidXZ(s){
    const here = this.spots[this.r.at[s]];
    if (s === this.mover && this.hopFrom != null && this.phase === 'hop') return this._pathXZ(s);
    /* while a child has their go they stand in the middle of their space, and the rest step off theirs to the outside of the board, side by side,
       so the one moving has the road to themselves (the owner, 2026-12-26) */
    if (this._aside(s) === false) return [here.X, here.Z];
    if (this._aside(s)){
      const aside = this.seats.filter(o => o !== this.mover && this.r.at[o] === this.r.at[s]), j = aside.indexOf(s), o = (j - (aside.length - 1) / 2) * (this.round ? 1.1 : 0.75), d = 1.6 + (this.round ? j * 0.55 : 0), [ux, uz] = this._out(s);   /* (on the planet, where we look along the row, in a slant: every face shows) */
      return [here.X + ux * d - uz * o, here.Z + uz * d + ux * o];   /* (far enough out that the circling crystals pass inside them) */
    }
    /* Cubos sharing a tile stand apart on it (the owner, 2026-12-15: "cubos shouldn't overlap when on the same tile"): two side by side, three or four in a little square */
    const same = this.seats.filter(o => this.r.at[o] === this.r.at[s]); const k = same.indexOf(s), n = same.length;
    /* (on the wide START tile, one row; elsewhere a shallow V, the ones behind showing between the ones in front) */
    const [ox, oz] = here.start ? [this.view.wait[0] + (k - (n - 1) / 2) * 0.9, this.view.wait[1]] : n <= 1 ? [0, 0] : n === 2 ? [k ? 0.46 : -0.46, 0] : n === 3 ? [[-0.64, 0.12], [0, -0.34], [0.64, 0.12]][k] : [[-0.78, 0.14], [-0.3, -0.34], [0.3, -0.34], [0.78, 0.14]][k] || [0, 0];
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
    for (const d of this.dice || []) if (d.tumble > 0.3){ const [x, y] = this.view.P(d.X, d.Z, d.h); this.fx.trail(dt, x, y - d.lift * H / 1080); }   /* a rolling die leaves stars */
    for (const s of this._here()) this.r.join(s);
    /* where each Cubo is drawn walks to where it stands (stepping aside and back), except the one hopping */
    for (const s of this.seats){ const [X, Z] = this._kidXZ(s), p = (this.shown[s] ||= [X, Z]), k = s === this.mover && this.phase === 'hop' ? 1 : Math.min(1, dt * 7); p[0] += (X - p[0]) * k; p[1] += (Z - p[1]) * k; }
    const jumps = this._jumps(dt);
    this._keys(jumps);
    switch (this.phase){
      case 'look': if (this.pt >= LOOK_SECS) this._phase('meet'); break;
      case 'meet': { const k = Math.floor((this.pt - MEET_SECS) / MEET_GAP); if (k >= 0 && k < this.seats.length && k !== this.metAt){ this.metAt = k; this.mover = this.seats[k]; this.metT = this.t; sfx.boing?.(0.6); } if (this.pt >= MEET_SECS + MEET_GAP * this.seats.length) this._beginFirst(); break; }
      case 'first': this._first(jumps); break;
      case 'back': if (this.pt >= BACK_SECS) this._startTurn(); break;
      case 'roll': this._roll(jumps); break;
      case 'intro': if (this.pt >= SAY_AT && this.pt - dt < SAY_AT) voice.say(turnLine(this.mover), 'nova');
        if (this.pt >= INTRO_SECS){ this._phase('roll'); } break;
      case 'hop': if (this.pt >= this._hopSecs()) this._arrive(); if (this.boost === 'wind') this.fx.lines(dt, W, H, 0.7, 1); break;
      case 'space': if (this.pt >= SPACE_SECS) this._spaceGo(); break;
      case 'fork': this._fork(dt); break;
      case 'buddy': this._party(dt, W, H);
        if (this.pt >= BUDDY_SECS){ if (this.free){ this.goldenAt = this.t; this._phase('hop'); this._afterHop(); } else { this.goldenAt = this.t + POP_AT; this._phase('reveal'); sfx.whoosh?.(); } } break;
      case 'reveal': if (this.pt >= POP_AT && this.pt - dt < POP_AT){ sfx.chime?.(); const g = this.spots[this.r.gold[this.newG]], [x, y] = this.view.P(g.X, g.Z, 0.9); this.fx?.sparkle(x, y, 'touch.sunflower', 24); }
        if (this.pt >= REVEAL_SECS){ if (this.left > 0) this._phase('resume'); else { this.mover = -1; this._phase('pass'); } } break;
      case 'resume': if (this.pt >= RESUME_SECS){ this._phase('pause'); this._afterHop(); } break;
      case 'land': if (this.pt >= LAND_SECS){ this.mover = -1; this._phase('pass'); } break;
      case 'pass': if (this.pt >= PASS_SECS) this._nextMover(); break;
      case 'wheel': if (this.pt >= WHEEL_SECS){ this._phase('picked'); sfx.tada?.(); this._kick(3); } break;
      case 'picked': if (this.pt >= PICKED_SECS){ this.next = { id: this.wheel.pick.id, name: this.wheel.pick.name }; this.r.played.push(this.wheel.pick.id); this.over = true; } break;
      case 'end':
        if (this.pt >= END_SECS){ KEPT.rules = null; this.over = true; } break;
    }
    /* the camera glides */
    const want = this.phase === 'reveal' ? this._camFor('gold') : this.phase === 'look' ? this._camFor('far') : this.phase === 'meet' || this.phase === 'first' || this.phase === 'back' || this.phase === 'end' ? this._camFor('all')
      : this.phase === 'wheel' || this.phase === 'picked' ? this._camFor('far') : this._camFor('mover');
    const k = Math.min(1, dt * (this.phase === 'meet' ? 1.6 : this.round && this.phase === 'hop' ? 4 : 2.2)); for (const key in want) this.cam[key] += (want[key] - this.cam[key]) * k;
    this.view.cam = this.cam;
  }

  /* ---------- 1. everyone rolls ---------- */
  /* A TURN goes one child at a time (the owner, 2026-12-15: "flow very similar" to the classic party board games): the child whose go it is jumps to roll,
     hops, lands; then the next child. After everyone, game time (or, in the playtest, the next turn). */
  _startTurn(){ this.r.turns++; this.dice = []; this.rolled = {}; const first = this.r.order || []; this.order = [...first.filter(s => this.seats.includes(s)), ...this.seats.filter(s => !first.includes(s))]; this.turnAt = 0; this._beginRoll(); }
  /* ---------- 0. who goes first: everyone jumps at once, the highest die goes first (ties: the lower seat) ---------- */
  _beginFirst(){ this.dice = []; this.rolled = {}; this.mover = -1; this._phase('first'); this.firstDone = null; }
  _first(jumps){
    for (const s of this.seats) if (this.rolled[s] == null && (jumps.includes(s) || (this.pt >= AUTO_AT && !(this.keysUsed && s === this.keySeat)))){ this.rolled[s] = this.r.roll(); this.rolledAt = this.t; (this.rolledT ||= {})[s] = this.t; sfx.pop?.(); this._kick(2); }
    if (this.firstDone == null && this.seats.every(s => this.rolled[s] != null)){ this.firstDone = this.t; this.r.order = this.seats.slice().sort((a, b) => this.rolled[b] - this.rolled[a] || a - b); sfx.tada?.(); }
    if (this.firstDone != null && this.t - this.firstDone >= FIRST_SHOW + 0.6) this._startTurn();
  }
  _beginRoll(){ this.mover = this.order[this.turnAt]; this.left = 0; this.pair = null; this.boost = null; this._phase('intro'); sfx.pop?.(); }
  _roll(jumps){
    const s = this.mover;
    if (this.rolled[s] == null){
      if (jumps.includes(s) || (this.pt >= AUTO_AT && !(this.keysUsed && s === this.keySeat))){ this._throw(s); this.rolledAt = this.t; this.landed = false; sfx.whoosh?.(); this._kick(1); }
      return;
    }
    const u = this.t - this.rolledAt, f = spinFace(this.rolled[s], u);
    if (u < SPIN_SECS){ if (f !== this.face){ this.face = f; sfx.tick?.(); } return; }
    if (!this.landed){ this.landed = true; sfx.drum?.(true); sfx.chime?.(); this._kick(3); const [x, y] = this._screenOf(s); this.fx?.confetti(x, y - 60 * this.H / 1080, 18, 0.8); this.fx?.sparkle(x, y - 170 * this.H / 1080, 'touch.sunflower', 16); }
    if (u >= SPIN_SECS + SHOW_SECS){ this.left = this.rolled[s]; this._phase('pause'); this._go(); }
  }
  /* ---------- 2. each Cubo hops ---------- */
  _nextMover(){
    this.turnAt++;
    if (this.turnAt >= this.order.length) return this._afterTurn();
    this._beginRoll();
  }
  _go(){
    if (this.free){ this.free = false; this.mover = this.freeBack; this.hopFrom = null; this.left = 0; this._phase('roll'); return; }
    if (this.left <= 0){
      const k = !this.boost && this.r.spaces[this.r.at[this.mover]].kind;   /* (a space that does something, once a go: a spring onto a spring doesn't bounce again) */
      if (k){ this.boost = k; this._phase('space'); sfx.chime?.(); this._kick(2); return; }
      this._phase('land'); sfx.boing?.(0.6); return;
    }
    const here = this.r.at[this.mover];
    if (this.r.isFork(here)){ this.fill = [0, 0]; this._phase('fork'); return; }
    this._hop(0);
  }
  /* the space's moment is over: a gift is another roll; a spring or a gust carries the Cubo on */
  _spaceGo(){
    if (this.boost === 'gift'){ delete this.rolled[this.mover]; this._phase('roll'); sfx.tada?.(); const [x, y] = this._screenOf(this.mover); this.fx?.confetti(x, y, 30, 1); return; }
    this.left = this.boost === 'spring' ? SPRING_HOPS : WIND_HOPS; (this.boost === 'spring' ? sfx.boing : sfx.whoosh)?.(1); this._go();
  }
  _hopSecs(){ return (HOPS[this.boost] || [HOP_SECS * (this.pair ? PAIR_HOP : 1)])[0]; }
  /* a mini game's winner rolls two dice on their next go, once, and their hops are quicker (up to 12 of them) */
  _throw(s){ const two = this.r.two.includes(s); this.pair = two ? [this.r.roll(), this.r.roll()] : null; this.r.two = this.r.two.filter(x => x !== s);
    this.rolled[s] = two ? this.pair[0] + this.pair[1] : this.r.roll(); }
  _hop(w){ this.hopFrom = this.r.at[this.mover]; this.hopped = this.r.hop(this.mover, w, this.left - 1); this.left--; this._phase('hop'); sfx.tick?.(); }
  /* on a space: the crystal cube there floats up into this Cubo's bunch (a little party), then on */
  _arrive(){
    if (!this.hopped?.buddy) return this._afterHop();
    this.newG = this.hopped.g;   /* (which crystal was taken: its new one is shown appearing) */
    this._phase('buddy'); sfx.tada?.(); this._kick(3);
    const [x, y] = this._screenOf(this.mover); if (this.fx) this.fx.confetti(x, y, 30, 1);
  }
  _afterHop(){ this.hopFrom = null; this._go(); }
  /* the crystal party: bursts of confetti over the Cubo and from the top corners, sparkles round the crystal held up, the fanfare and a cheer */
  _party(dt, W, H){
    const at = (u) => this.pt >= u && this.pt - dt < u, u = H / 1080;
    if (at(0.25)) sfx.fanfare?.(); if (at(1.0)){ sfx.hooray?.(); this._kick(4); }
    for (const [k, when] of [0.2, 0.7, 1.2, 1.7].entries()) if (at(when)){ const [x, y] = this._screenOf(this.mover); this.fx?.confetti(x, y - 160 * u, 36, 1.6, 2.4); this.fx?.confetti(k % 2 ? W * 0.85 : W * 0.15, H * 0.2, 18, 1.4, 2.4);   /* (big pieces for the close camera) */ }
    const g = this._held; if (g && Math.floor(this.pt * 8) !== Math.floor((this.pt - dt) * 8)){ const [x, y] = this.view.P(g.X, g.Z, g.h); this.fx?.sparkle(x, y, 'earth.snow', 8); }
  }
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
    const i = this.r.at[this.mover], here = this.spots[i], [rx, rz] = this._right(this.mover);
    /* the way more to the right on screen is the right lean */
    const [sa, sb] = here.next.map(n => { const q = this._spot(n, i), dx = q.X - here.X, dz = q.Z - here.Z; return (dx * rx + dz * rz) / (Math.hypot(dx, dz) || 1); });
    return sa >= sb ? [{ w: 1, side: -1 }, { w: 0, side: 1 }] : [{ w: 0, side: -1 }, { w: 1, side: 1 }];
  }
  /* ---------- the playtest keys ---------- */
  get keySeat(){ return this.seats[0]; }
  _keys(jumps){
    const ARROW = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    while (this.keyQ.length){
      const k = this.keyQ.shift(), s = this.keySeat; this.keysUsed = true;
      if (k === ' '){ if (this.phase === 'roll' && this.rolled[this.mover] == null) jumps.push(this.mover); else if (this.phase === 'first') jumps.push(...this.seats.filter(o => this.rolled[o] == null)); else if (OPENING.includes(this.phase)) this._beginFirst(); continue; }   /* (Space rolls for whoever's go it is; in the opening it skips to who goes first, then rolls for everyone) */
      const [ax, az] = ARROW[k] || [0, 0], [rx, rz] = this._right(s), dx = ax * rx - az * rz, dz = ax * rz + az * rx, spot = (i) => this._spot(i, this.r.at[s]);   /* (as it goes on the screen) */
      if (this.phase === 'fork' && this.mover === s){
        const here = this.spots[this.r.at[s]];
        let best = null, bs = -2; for (const [w, i] of here.next.entries()){ const o = spot(i), vx = o.X - here.X, vz = o.Z - here.Z, d = (vx * dx + vz * dz) / (Math.hypot(vx, vz) || 1); if (d > bs){ bs = d; best = w; } }
        if (best != null){ sfx.select?.(); this._hop(best); }
        continue;
      }
      /* between rolls: step one space that way (forwards or back), no dice */
      if (this.phase === 'roll' || OPENING.includes(this.phase) || this.phase === 'first' || this.phase === 'back'){
        const to = this.r.toward(s, dx, dz, this.spots[this.r.at[s]], spot); if (to == null){ sfx.boing?.(0.4); continue; }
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
  /* how high child s is in their hop, and the point over their head */
  _air(s){ return s !== this.mover ? 0 : this.phase === 'hop' ? Math.sin(Math.PI * clamp(this.pt / this._hopSecs(), 0, 1)) * (HOPS[this.boost] || [0, 0.7])[1]
    : ['intro', 'land'].includes(this.phase) && this.pt < 0.4 ? Math.sin(Math.PI * this.pt / 0.4) * 0.45 : 0; }   /* (a little hop as the go begins and as they land) */
  _screenOf(s){ const [X, Z] = this._kidXZ(s); return this.view.P(X, Z, elev(X, Z) + 1.6 + this._air(s)); }

  /* ---------- the shell ---------- */
  holdStep(dt, W, H){ dt = Math.min(dt, 0.1); this.t += dt; this.W = W; this.H = H; this.j.step(dt); this.fx && this.fx.step(dt); }
  startStep(dt){ this.idle += dt; }
  resultsView(on){ this.hidePlayers = !!on; }
  howTo(){ return { move: 'jump', text: 'Jump to roll!', quiet: true }; }      /* (the square has no forks, so there is no way to choose) */
  needs(s){ return this.phase === 'fork' && s === this.mover ? 'lean' : (this.phase === 'first' || this.phase === 'roll' && s === this.mover) && this.rolled[s] == null ? 'jump' : null; }
  hud(){ return { score: Array.from({ length: MAX_PLAYERS }, (_, s) => this.r.buddies[s] || 0), scoreStyle: 'faces', showLives: false, words: null, hideClock: true }; }
  tally(){ return this.seats.map(s => ({ label: `Player ${s + 1}`, value: this.r.buddies[s], color: PLAYER_COLORS[s] })); }
  winner(){ if (this.seats.length < 2) return null; const w = this.r.winners(); return w.length === 1 ? w[0] : -1; }
  value(){ return this.seats.reduce((a, s) => a + this.r.buddies[s], 0); }
  /* for the playtest rig and the tests */
  asks(){
    if (this.phase === 'roll') return { phase: 'roll', move: 'jump', active: this.mover, waiting: this.rolled[this.mover] == null ? [this.mover] : [] };
    if (this.phase === 'fork'){ const best = this.r.bestWay(this.r.at[this.mover]), ways = this._ways(); return { phase: 'fork', move: 'lean', active: this.mover, side: ways.find(w => w.w === best).side }; }
    return { phase: this.phase, move: null, active: this.mover };
  }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    this.W = W; this.H = H;
    if (this.coming?.load(c, W, H)){ this.view = this.coming; this.coming = null; this._reframe(); }
    if (this.view.broken) this.switchLook();   /* (3D stopped working: the 2.5D look) */
    const t = this.t > 0 ? this.t : this.idle;
    const kids = this.seats.map(s => { const [X, Z] = this.shown[s] || this._kidXZ(s); const hopU = s === this.mover && this.phase === 'hop' ? this.pt / this._hopSecs() : 0, cheer = s === this.mover && ['intro', 'space', 'land'].includes(this.phase), fan = this.phase === 'buddy' && s !== this.mover;   /* (fan: the others cheer the crystal) */
      const meetU = this.phase === 'meet' && s === this.mover ? (this.t - this.metT) / 0.5 : 0, firstU = this.phase === 'first' && this.rolled[s] != null ? (this.t - (this.rolledT?.[s] ?? -9)) / 0.45 : 0;
      return { seat: s, X, Z, way: hopU && this.round ? this._way(s) : null, air: fan ? Math.abs(Math.sin(t * 7 + s * 1.3)) * 0.35 : hopU || cheer ? this._air(s) : meetU > 0 && meetU < 1 ? Math.sin(Math.PI * meetU) * 0.9 : firstU > 0 && firstU < 1 ? Math.sin(Math.PI * firstU) * 0.7 : 0, pose: hopU || (this.phase === 'buddy' && s === this.mover) || this.phase === 'end' && this.r.winners().includes(s) ? 'jump' : cheer || fan ? 'cheer' : 'stand', look: this._lookOf(s) }; });
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    const at = this.mover >= 0 && ['intro', 'roll', 'pause', 'hop', 'fork', 'space', 'buddy', 'reveal', 'resume'].includes(this.phase) ? this._kidXZ(this.mover) : null, ring = at && { X: at[0], Z: at[1], color: PLAYER_COLORS[this.mover] };   /* whose go it is */
    this.dice = this._dice(t);
    this.view.draw(c, W, H, { kids, t, ring, dice: this.dice, prizes: this._prizes(kids, t), pulse: this.phase === 'space' ? { i: this.r.at[this.mover], u: this.pt / SPACE_SECS } : null, glows: this._waiting().map(([i]) => i) });
    if (!this.hidePlayers) this._drawFront(c, W, H, t);
    this._drawPointer(c, W, H, t);
    if (this.fx) this.fx.draw(c);
    this.j.draw(c, H);
    if (shook) c.restore();
  }
  /* a closed or winking eye opens while it's their go and the die is about: they watch it (the owner, 2026-12-26: "I don't like cubo winking while rolling the dice") */
  _lookOf(s){ const l = crew.lookOf(s), shut = ['wink', 'happy', 'sleepy'].includes(l.face?.eyes);
    return shut && s === this.mover && ['intro', 'roll', 'pause'].includes(this.phase) ? { ...l, face: { ...l.face, eyes: 'dot' } } : l; }
  /* whose turn it is, as their go begins: their Cubo's face and "Pink's turn!" in their colour, popping in and out */
  _drawTurn(c, W, H){
    const u = H / 1080, k = Math.min(ease((this.pt - SAY_AT) / 0.35), ease((INTRO_SECS - this.pt) / 0.3)), size = 150 * u * (0.6 + 0.4 * k), text = turnLine(this.mover);
    c.save(); c.globalAlpha = clamp(k, 0, 1); c.font = `700 ${Math.round(size)}px Fredoka, Outfit, sans-serif`; const w = c.measureText(text).width, x = W / 2 + 100 * u * k, y = 260 * u;      /* (clear of the players' faces along the top) */
    portrait(c, x - w / 2 - 130 * u, y, 180 * u * k, this._lookOf(this.mover), this.t); this._words(c, text, x, y, size, PLAYER_COLORS[this.mover]); c.restore();
  }
  _words(c, text, x, y, size, fill = color('earth.snow')){
    c.save(); c.font = `700 ${Math.round(size)}px Fredoka, Outfit, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = size * 0.16; c.strokeStyle = color('shade.ink'); c.strokeText(text, x, y); c.fillStyle = fill; c.fillText(text, x, y); c.restore();
  }
  _drawFront(c, W, H, t){
    const u = H / 1080;
    this._sparkles(c, u, t);
    /* the dice: in 3D the view makes them real (view3d.js); the burst of a landing die is drawn here for both */
    for (const d of this.dice || []){ const [x, y0] = this.view.P(d.X, d.Z, d.h), y = y0 - d.lift * u, col = PLAYER_COLORS[d.s];
      if (d.burst != null){ c.save(); c.globalAlpha = 1 - d.burst; c.strokeStyle = col; c.lineWidth = 12 * u; c.beginPath(); c.arc(x, y, (70 + d.burst * 130) * u, 0, 7); c.stroke(); c.restore(); }
      if (!this.view.dice3D) die(c, x, y, d.size * 1.5 * u, d.n, d.rot); }
    if (this.phase === 'fork'){
      const ways = this._ways(), best = this.r.bestWay(this.r.at[this.mover]);
      /* each arrow points along its way (the one more to the left is the left lean), from the Cubo's feet */
      const at = this.r.at[this.mover], here = this.spots[at], [x0, y0] = this.view.P(here.X, here.Z, 0);
      for (const [k, wy] of ways.entries()){ const q = this._spot(here.next[wy.w], at), [qx, qy] = this.view.P(q.X, q.Z, 0), a = Math.atan2(qy - y0, qx - x0), on = this.round && this.view.P(...fold(here.X + (q.X - here.X) * 1.7, here.Z + (q.Z - here.Z) * 1.7));   /* (round the planet they lie on the path, past the die, which counts the steps left) */
        arrow(c, on ? clamp(on[0], 130 * u, W - 130 * u) : x0 + Math.cos(a) * 200 * u, on ? on[1] : y0 + Math.sin(a) * 150 * u, 1, PLAYER_COLORS[this.mover], this.fill[k], u, wy.w === best && this.pt >= 3 ? 0.5 + 0.5 * Math.sin(t * 6) : 0, a); }
    }
    if (this.phase === 'intro') this._drawTurn(c, W, H);
    if (this.phase === 'wheel' || this.phase === 'picked') this._drawWheel(c, W, H, t);
  }
  /* the crystal cubes (kit: crystalCube3D / crystalCube; the owner, 2026-12-26, in place of the Silver Cubos): the one waiting over its space (it pops up when it
     appears), and each child's: circling whose go it is, or in a row behind the others; the one just won grows into the ring.
     [{ X, Z, h: its middle's height, size: 1 for the waiting one, spin }] */
  /* the crystals waiting, [space, which]: a new one only once it has popped up (not while the one taken is being celebrated) */
  _waiting(){ return this.r.gold.map((i, k) => [i, k]).filter(([, k]) => k !== this.newG || (this.phase !== 'buddy' && this.t >= this.goldenAt)); }
  _prizes(kids, t){
    const out = [], sp = this.spots; this._held = null;
    for (const [i, k] of this._waiting()){ const g = sp[i]; out.push({ X: g.X, Z: g.Z, h: 0.9 + 0.08 * Math.sin(t * 2.4 + k), size: k === this.newG ? Math.max(0.01, ease((this.t - this.goldenAt) / 0.5)) : 1, spin: t * 0.8 + k }); }
    /* the active player's crystals circle them slowly on the ground, outside the turn ring, and go where they go (the owner, 2026-12-26: "Rainbow cubes should
       circle around the active player on the ground"); everyone else's sit still and small in a row behind them, so every count shows */
    for (const kd of kids){
      const n = this.r.buddies[kd.seat], on = this._aside(kd.seat) === false, [ux, uz] = this._out(kd.seat);
      for (let b = 0; b < n; b++){
        const a = t * 0.7 + b * Math.PI * 2 / n, o = (b - (n - 1) / 2) * 0.3;
        const p = on ? { X: kd.X + Math.cos(a) * 1.2, Z: kd.Z + Math.sin(a), h: 0.42 + (kd.air || 0) * 0.5 + 0.04 * Math.sin(t * 3 + b), size: 0.6, spin: t * 0.6 + b }
          : { X: kd.X + ux * 0.5 - uz * o, Z: kd.Z + uz * 0.5 + ux * o, h: 0.16, size: 0.24, spin: b };
        /* the new one, in the party: held up high over the Cubo, big and spinning, then down into the ring */
        if (this.phase === 'buddy' && kd.seat === this.mover && b === n - 1){ const q = this.pt / BUDDY_SECS, k = ease((q - 0.78) / 0.22), held = { X: kd.X, Z: kd.Z, h: 2.25 + 0.1 * Math.sin(t * 4), size: 0.8 * ease(q / 0.12), spin: t * 2.5 };
          for (const key of ['X', 'Z', 'h', 'size']) p[key] = held[key] + (p[key] - held[key]) * k; p.spin = held.spin; this._held = p; }
        out.push(p);
      }
    }
    return this.prizes = out;
  }
  /* a few twinkles round the waiting crystal */
  /* where the cube is (the owner, 2026-12-27: "a speech bubble looking thing that has a picture of a 2d version of the rainbow cube. Make it noticeable too"):
     on a child's go, when the nearest crystal is off the screen, a big white bubble at the screen's edge holds the 2D cube, its tail pointing the way,
     bobbing towards it with a soft gold glow */
  _drawPointer(c, W, H, t){
    if (this.mover < 0 || !['intro', 'roll', 'pause', 'hop', 'fork'].includes(this.phase)) return;
    const u = H / 1080, m = 175 * u, d = this.r.hops(this.r.at[this.mover]), i = this._waiting().map(([i]) => i).sort((a, b) => d[a] - d[b])[0];
    if (i == null) return; const g = this.spots[i], [x, y] = this.view.P(g.X, g.Z, 1), off = this.round ? this.view.away(g.X, g.Z) : x > 0 && x < W && y > 0 && y < H ? null : [x - W / 2, y - H / 2]; if (!off) return;
    const [dx, dy] = off, k = Math.min((W / 2 - m) / Math.abs(dx || 1), (H / 2 - m) / Math.abs(dy || 1)), a = Math.atan2(dy, dx), bob = Math.abs(Math.sin(t * 5)) * 16 * u, r = 96 * u;
    let bx = W / 2 + dx * k + Math.cos(a) * bob, by = H / 2 + dy * k + Math.sin(a) * bob;
    const [cx, cy] = this._screenOf(this.mover); if (Math.abs(bx - cx) < 300 * u && by > cy - 100 * u) bx = cx + (bx < cx ? -300 : 300) * u;   /* (beside the Cubo, never over them) */
    if (this.phase === 'fork' && Math.abs(bx - W / 2) > W * 0.3) by = Math.min(by, H * 0.4);   /* (over the arrow that goes there) */
    if (bx < W * 0.4) by = Math.max(by, 290 * u);   /* (under the players' faces) */
    c.save(); c.translate(bx, by);
    c.fillStyle = alpha('ui.gold', 0.35 + 0.2 * Math.sin(t * 6)); c.beginPath(); c.arc(0, 0, r * 1.35, 0, 7); c.fill();   /* (the glow) */
    c.beginPath(); c.arc(0, 0, r, a + 0.5, a - 0.5 + Math.PI * 2); c.lineTo(Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.6); c.closePath();   /* (a round bubble, its tail towards the cube) */
    c.fillStyle = color('earth.snow'); c.fill(); c.lineWidth = 9 * u; c.lineJoin = 'round'; c.strokeStyle = color('shade.ink'); c.stroke();
    crystalCube(c, 0, 4 * u, r * 1.25, t); c.restore();
  }
  _sparkles(c, u, t){
    const g = this.prizes?.[0]; if (!g || g.size < 1 && this.phase === 'buddy') return;
    const [x, y] = this.view.P(g.X, g.Z, g.h); c.save(); c.fillStyle = color('earth.snow');
    for (let k = 0; k < 3; k++){ const ph = t * 1.3 + k / 3, f = ph % 1, r = Math.sin(Math.PI * f) * 11 * u * g.size, a = k * 2.1 + Math.floor(ph) * 1.7;
      if (r < 1) continue; const sx = x + Math.cos(a) * 60 * u, sy = y + Math.sin(a) * 50 * u;
      c.beginPath(); for (let q = 0; q < 8; q++){ const ang = q * Math.PI / 4, rr = q % 2 ? r * 0.28 : r; c.lineTo(sx + Math.cos(ang) * rr, sy + Math.sin(ang) * rr); } c.closePath(); c.fill(); }
    c.restore();
  }
  /* the dice to show, one for each child who has one: over their head (lift and size in pixels at 1080), which face, its tilt in 2D and how much it tumbles in 3D.
     Who goes first: everyone's die, and once all have landed the highest grows and hops. A turn: the die waiting for the jump, spinning, landing; then the hops still to go */
  _dice(t){
    const out = [], add = (s, d, dx = 0) => { const [X, Z] = this._kidXZ(s), [rx, rz] = dx ? this._right(s) : [0, 0]; out.push({ s, X: X + rx * dx, Z: Z + rz * dx, h: elev(X, Z) + 1.6 + this._air(s), lift: 60, size: 84, rot: -0.1, tumble: 0, ...d }); }, idle = (s) => 1 + Math.floor(t * 12 + s * 3) % 6;
    if (this.phase === 'first') for (const s of this.seats){ const n = this.rolled[s], k = this.firstDone != null && this.r.order[0] === s ? ease((this.t - this.firstDone) / 0.4) : 0;
      add(s, { lift: 56 + 14 * k + 10 * k * Math.abs(Math.sin(t * 6)), size: n != null ? 84 + 36 * k : 72, n: n ?? idle(s), rot: n == null ? Math.sin(t * 9 + s) * 0.3 : -0.1, tumble: n == null ? 1 : 0 }); }
    const s = this.mover; if (s < 0) return out;
    if (this.phase === 'roll'){ const n = this.rolled[s];
      const two = this.r.two.includes(s) || this.pair, dxs = two ? [-PAIR_DX, PAIR_DX] : [0];
      if (n == null) dxs.forEach((dx, k) => add(s, { n: idle(s + k * 2), rot: Math.sin(t * 9 + s + k) * 0.3, tumble: 1 }, dx));
      else { const a = t - this.rolledAt, p = clamp(a / SPIN_SECS, 0, 1), v = a - SPIN_SECS;
        /* thrown up high, spinning hard, then slammed down with a squash */
        dxs.forEach((dx, k) => add(s, { lift: 70 + (p < 1 ? Math.sin(Math.PI * Math.sqrt(p)) * (this.pair ? 60 : 95) : 0), pop: v >= 0 ? v : null, size: 104 * (v < 0 ? 1 : 1 + 0.4 * Math.exp(-v * 6) * Math.cos(v * 16)), n: spinFace(this.pair ? this.pair[k] : n, a + k * 0.3),
          rot: p < 1 ? Math.sin(a * 21 + k) * 0.6 * (1 - p) : -0.1, tumble: 1 - p, burst: v >= 0 && v < 0.5 ? v / 0.5 : null }, dx)); }
    }
    /* the hops still to go, on the dice, and through a crystal's pickup too (it's not a new roll: the owner, 2026-12-26, "Why does pink do two dice in a row?");
       with two, the right one counts down first, then the left */
    if (['hop', 'fork', 'pause', 'buddy', 'reveal', 'resume'].includes(this.phase) && this.left > 0 && !HOPS[this.boost]){
      const p = this.pair, left = p ? [Math.min(this.left, p[0]), this.left - p[0]] : [this.left];
      const aside = this.phase === 'buddy' ? -1.3 : 0;   /* (in the crystal's party, small and to one side: the crystal is the star) */
      left.forEach((n, k) => n > 0 && add(s, { size: aside ? 50 : 76, lift: aside ? 20 : 60, n }, aside + (p ? (k ? PAIR_DX : -PAIR_DX) * (aside ? 0.55 : 0.8) : 0))); }
    /* looked at from above, a head hides more of the air over it: the die goes up as much higher */
    const px = 1080 / this.H; for (const d of out){ const tall = (this.view.P(d.X, d.Z, d.h)[1] - this.view.P(d.X, d.Z, d.h + 1)[1]) * px; d.lift += clamp(TALL - tall, 0, TALL) * 1.5; }
    return out;
  }
  _drawWheel(c, W, H, t){
    const u = H / 1080, w = this.wheel, n = w.list.length;
    c.save(); c.fillStyle = alpha('shade.shadow', 0.5); c.fillRect(0, 0, W, H); c.restore();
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
function die(c, x, y, s, n, rot = -0.12){
  const col = color('shade.ink');
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.roundRect(-s / 2 + s * 0.05, -s / 2 + s * 0.09, s, s, s * 0.22); c.fill();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.roundRect(-s / 2, -s / 2, s, s, s * 0.22); c.fill();
  c.lineWidth = s * 0.07; c.strokeStyle = col; c.stroke();
  c.fillStyle = col; for (const [a, b] of PIPS[n] || []){ c.beginPath(); c.arc(a * s * 0.2, b * s * 0.2, s * 0.09, 0, 7); c.fill(); }
  c.restore();
}
function arrow(c, x, y, dir, col, fill, u, glow, turn = 0){
  c.save(); c.translate(x, y); c.rotate(turn); c.scale(dir * u, u);
  if (glow){ c.shadowColor = color('touch.sunflower'); c.shadowBlur = 30 * glow; }
  const shape = () => { c.beginPath(); c.moveTo(-50, -30); c.lineTo(10, -30); c.lineTo(10, -65); c.lineTo(75, 0); c.lineTo(10, 65); c.lineTo(10, 30); c.lineTo(-50, 30); c.closePath(); };
  shape(); c.fillStyle = color('earth.snow'); c.fill();
  if (fill > 0){ c.save(); shape(); c.clip(); c.fillStyle = col; c.fillRect(-50, -70, 125 * clamp(fill, 0, 1), 140); c.restore(); }
  shape(); c.shadowBlur = 0; c.lineWidth = 10; c.lineJoin = 'round'; c.strokeStyle = col; c.stroke(); c.restore();
}

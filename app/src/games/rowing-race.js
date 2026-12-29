/* River Row (LABS, a race; its brief: docs/rowing-race/README.md): everybody paddles their own little boat down a sunny river, side to side like a canoe.

   Everybody has their own boat, in its own lane (player order, left to right). The river runs up the screen and slides past at the group's average push. Three
   things are the picture and never the score:
     THE PADDLE dips on the same side the child sweeps to, with a splash: the child's hands (their middle) swinging to their left puts the boat's left blade in the water.
     THE PLACE on the screen: a boat that is ahead of the group rides a little higher, one that is behind a little lower (never off the screen, never nearer than its lane).
     THE WAKE: the faster a boat goes, the longer its foam trail and bow wave.
   Metres (the score) come from the paddling. One race, four stages, one winner.

   The round (90 s, a short round, 0079; no song of its own, the Orlis music plays, like Bunny Blanket):
     0:00  CALM START   lily pads, a family of ducks (0:06), a frog hops over the pads (0:16)
     0:25  THE BRIDGE   "Under the bridge!" a wooden bridge to row under (0:27), a friendly whale surfaces and spouts (0:38)
     0:50  THE RAPIDS   "Rapids!" white water, the boats bob and spray; the waterfall's mist rolls in (0:50), a rainbow in it (1:02)
     1:15  SUNSET DASH  "Sunset dash!" (the finale) the sky goes gold, the dock with its bunting slides in; the leader glides to the dock first, the others after
     1:26  the celebration
   Every 4 s a WAKE GATE (the cue: a ring closes on each boat 2 s ahead): the boats that are paddling pop a big gold wake. It is only a flourish: it never changes a score.

   HOW A BOAT GOES. Each player's motion is read against THEIR OWN size (the width of their shoulders), so a small child paddling well beats a grown-up paddling gently.
   The camera faces the child, so depth is not trusted: the sweep is the hands' middle swinging LEFT and RIGHT of the body's middle (and the splash follows that same side).
   A STROKE is a sweep from one side across to the other, big enough (STROKE.min shoulder widths from one extreme to the other), at most one every STROKE.gap s. Each stroke
   gives the boat a kick that glides away (GLIDE decay); the kicks are capped so a grown-up cannot simply outrun a child. And ANY big arm motion still moves the boat a bit
   (the hands' sideways speed and the body's speed, FLOW_SHARE of the push), so a child who waves instead of paddles still goes. With the mouse the hand stands in.
   Nothing is ever lost and nobody stops: a slow current carries every boat (DRIFT m/s); a player who steps out of view coasts on their glide, then drifts.

   SCORE is metres, the length of the course (COURSE), counting up on each player's pill like an odometer. The scale is set so a family paddling well gets near the dock by the
   end of the rapids (SOFT keeps even a perfect paddler just short of it). In the finale the leader glides in to the dock and finishes at exactly COURSE; the others keep their
   own metres and arrive after them. Most metres wins. */
import { color, alpha } from './assets/palette.js';
import { Juice, clamp } from './common.js';
import { pose, PLAYER_COLORS, MAX_PLAYERS } from '../tracking/pose.js';
import { MomentSlot } from './moments.js';
import { sfx } from '../audio/sound.js';
import { createFx } from '../ui/juice.js';
import { crew } from '../ui/crew.js';
import { awaySign } from '../ui/avatar-art.js';
import { seatColour, unseen } from '../tracking/away.js';
import { FAVS } from '../ui/look.js';
import { flagPole } from '../kit2d/rocket.js';
import { riverWorld, boat, bladeAt, wake, bowWave, splash, ripple, duck, frog, whale, fishJump, bridge, dock, mist, rainbow, sunset, riverLine, finishMark, lilyPad } from '../kit2d/rowing.js';

export const ROUND = 90;
/* the stages: the calm start, the bridge, the rapids, the sunset dash (the finale) */
export const STAGES = [0, 25, 50, 75];
export const FINALE = STAGES[3];
export const ZONES = [
  { id: 'calm-start', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
  { id: 'the-bridge', t0: 25, t1: 50, kind: 'zone', energy: 'build' },
  { id: 'the-rapids', t0: 50, t1: FINALE, kind: 'zone', energy: 'peak' },
  { id: 'sunset-dash', t0: FINALE, t1: ROUND, kind: 'finale', energy: 'finale' }
];
/* the wake gates: a ring closes on every boat GATE.lead s before each (the cue), then the boats that are paddling pop a wake */
export const GATE = { first: 4, every: 4, lead: 2, last: 84 };
export const GATES = []; for (let t = GATE.first; t <= GATE.last; t += GATE.every) GATES.push(t);
/* the surprises (none of them asks for a move) */
export const SCHEDULE = [
  { at: 6, kind: 'ducks', len: 10 },
  { at: 16, kind: 'frog', len: 9 },
  { at: 27, kind: 'bridge', len: 16 },
  { at: 38, kind: 'whale', len: 8 },
  { at: 50, kind: 'rapids', len: 12 },
  { at: 62, kind: 'rainbow', len: 12 },
  { at: FINALE, kind: 'sunset', len: 15 },
  { at: ROUND - 5, kind: 'celebrate', len: 5 }
];
/* Big moments (0092), a second or two before the stage, and the hints in the small bubble */
export const WORDS = [
  { at: 0, text: 'Paddle side to side!', icon: '' },
  { at: 8, text: 'Say hi to the ducks!', icon: '' },
  { at: STAGES[1] - 1.5, text: 'Under the bridge!', moment: true },
  { at: 38, text: 'A friendly whale!', icon: '' },
  { at: STAGES[2] - 1.5, text: 'Rapids!', moment: true },
  { at: 62, text: 'Look, a rainbow!', icon: '' },
  { at: FINALE - 1.5, text: 'Sunset dash!', moment: true },
  { at: ROUND - 5, text: 'Hooray!', icon: '' }
];
export const SAY_MIN = 1.6;

/* ---------- metres ---------- */
/* the length of the course. A player's metres are their effort (RATE metres a second at full push) made soft near the top: up to SOFT_FROM of the way it is exactly the
   effort, then it eases toward SOFT_TO and never reaches it, so nobody finishes before the finale and nobody ties by hitting a ceiling. */
export const COURSE = 500;
export const RATE = 7.4, DRIFT = 0.4, SOFT_FROM = 0.8 * COURSE, SOFT_TO = 0.97 * COURSE;
export const metresOf = (raw) => raw <= SOFT_FROM ? raw : SOFT_FROM + (SOFT_TO - SOFT_FROM) * (1 - Math.exp(-(raw - SOFT_FROM) / (SOFT_TO - SOFT_FROM)));
/* the way down the river (drawing only: who is ahead, with no number): a slim river line up the right edge, the finish flag at its top, a boat marker for each player */
export const TRACK = { x: 0.955, y0: 0.22, y1: 0.84, w: 0.016, r: 0.09 };

/* ---------- movement ---------- */
/* Everything is in SHOULDER WIDTHS (each player's own size). The hands' middle is read against the middle of the shoulders: + is the screen's right. */
export const STROKE = { on: 0.3, min: 0.62, gap: 0.3, kick: 0.4, first: 0.6 };
/* a glide: the boat's push from strokes, 0..1, drops off at DRAG a second; the push is the glide plus the any-movement flow */
export const GLIDE = { drag: 1.1, cap: 1 };
export const FLOW_SHARE = 0.3;
export const SIDE = { lo: 0.8, full: 4 }, ANY = { lo: 0.5, full: 2.2 };
export const POINT_MAX = 8;
export const ramp = (v, r) => { const u = Math.max(0, Math.min(1, (v - r.lo) / (r.full - r.lo))); return u * u * (3 - 2 * u); };
const vis = (k) => !!k && (k.v ?? k.visibility ?? 1) > 0.4;
const POINTS = [0, 11, 12, 15, 16, 23, 24];
export function shoulders(lm){
  if (!lm || !vis(lm[11]) || !vis(lm[12])) return null;
  const w = Math.hypot(lm[11].x - lm[12].x, lm[11].y - lm[12].y);
  return w > 0.02 ? w : null;
}
/* the hands' middle, or null: the wrists seen, else the hands the tracker keeps */
export function handsMid(p){
  if (p.lm){ const a = vis(p.lm[15]) ? p.lm[15] : null, b = vis(p.lm[16]) ? p.lm[16] : null; if (a && b) return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; if (a || b){ const q = a || b; return { x: q.x, y: q.y }; } return null; }
  const h = p.hands; return h && h.left && h.right ? { x: (h.left.x + h.right.x) / 2, y: (h.left.y + h.right.y) / 2 } : null;
}
/* How far the hands' middle is to the side of the body's middle, in shoulder widths (+ to the screen's right). Without the shoulders (or a mouse) a fixed span stands in. */
export function swingOf(p, size){
  const m = handsMid(p); if (!m) return null;
  if (p.lm){ const sw = shoulders(p.lm); if (sw && vis(p.lm[11]) && vis(p.lm[12])) return (m.x - (p.lm[11].x + p.lm[12].x) / 2) / sw; return (m.x - p.centre.x) / size; }
  return (m.x - 0.5) / 0.18;       /* the mouse: its side of the screen, 0.18 of the width is about one shoulder width of travel */
}
/* How the body moved between two frames: { side: the hands' sideways speed, any: the two fastest points } in shoulder widths a second. `prev` is { pts, mid } of the last frame. */
export function readFlow(p, prev, dt, size){
  const none = { side: 0, any: 0 };
  if (!p || !p.present) return none;
  const d = Math.max(dt, 1 / 120), m = handsMid(p);
  if (!p.lm){
    const h = p.hands || {}, v = Math.min(POINT_MAX, Math.max((h.left && h.left.speed) || 0, (h.right && h.right.speed) || 0) / size);
    return { side: m && prev && prev.mid ? Math.min(POINT_MAX, Math.abs(m.x - prev.mid.x) / d / size) : v * 0.7, any: v };
  }
  if (!prev || !prev.pts) return none;
  const sp = [];
  for (const k of POINTS){ const a = p.lm[k], b = prev.pts[k]; if (vis(a) && b) sp.push(Math.min(POINT_MAX, Math.hypot(a.x - b.x, a.y - b.y) / d / size)); }
  sp.sort((a, b) => b - a);
  const any = sp.length ? (sp.slice(0, 2).reduce((a, b) => a + b, 0) / Math.min(2, sp.length)) : 0;
  return { side: m && prev.mid ? Math.min(POINT_MAX, Math.abs(m.x - prev.mid.x) / d / size) : 0, any };
}
/* A paddler's stroke counter: feed the swing each frame; it says how big a stroke just happened (0 for none). Pure, for the tests. */
export function newPaddler(){ return { side: 0, ext: 0, last: -9, t: 0 }; }
export function paddleStep(st, swing, dt){
  st.t += dt;
  if (swing == null) return 0;
  let out = 0;
  const s = swing >= STROKE.on ? 1 : swing <= -STROKE.on ? -1 : 0;
  if (s !== 0){
    if (s !== st.side){
      /* arriving on a side: from the other side it is a full stroke (if the sweep was big enough), from the middle a half one */
      const span = st.side !== 0 ? Math.abs(st.ext) + Math.abs(swing) : 0;
      if (st.t - st.last >= STROKE.gap){
        if (st.side !== 0 && span >= STROKE.min){ out = Math.min(1, 0.7 + 0.3 * span / 1.6); st.last = st.t; }
        else if (st.side === 0 && st.t - st.last > 0.9){ out = STROKE.first; st.last = st.t; }
      }
      st.side = s; st.ext = swing;
    } else if (Math.abs(swing) > Math.abs(st.ext)) st.ext = swing;
  } else if (Math.abs(swing) < STROKE.on * 0.5 && st.side !== 0 && st.t - st.last > 0.9){ st.side = 0; st.ext = 0; }      /* settled in the middle: the next side is a fresh start */
  return out;
}

/* ---------- the layout (screen shares) ---------- */
const TAU = Math.PI * 2;
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
export const LANE_GAP = 0.185;
export const laneX = (j, k) => 0.5 + (j - (k - 1) / 2) * LANE_GAP;
/* a boat's length (share of H); its middle's height: the group's middle at Y_MID, a boat 60 m ahead of the group at Y_MID - Y_SPAN (never higher than Y_MIN) */
export const SIZE = 0.33, Y_MID = 0.6, Y_SPAN = 0.17, AHEAD_M = 60, Y_MIN = 0.4, Y_MAX = 0.8, Y_START = 0.9, START_SECS = 2.2;
/* the world slides at SCROLL_V screens a second at everyone's full push, plus a slow SCROLL_0 */
export const SCROLL_V = 0.24, SCROLL_0 = 0.035;
/* the finale: the dock slides in over DOCK_SECS from FINALE; the leader glides to it from FLY_AT over GLIDE_SECS, the rest one after another from ARRIVE_FROM, ARRIVE_GAP apart */
export const DOCK_SECS = 4, DOCK_Y = 0.2, STOP_Y = 0.42;
export const FLY_AT = FINALE + 1.5, GLIDE_SECS = 3.4, ARRIVE_GAP = 0.9, ARRIVE_FROM = FINALE + 4.2;
export const LANDED = +(FLY_AT + GLIDE_SECS).toFixed(3);
const COLOUR_WORDS = { sky: 'Blue', orange: 'Orange', green: 'Green', purple: 'Purple', pink: 'Pink', yellow: 'Yellow', teal: 'Teal', red: 'Red' };
export function nameOf(i){
  let nm = null; try { nm = crew.nameOf(i); } catch (e){ nm = null; }
  if (nm) return nm;
  const fav = FAVS.find(f => color('fav.' + f) === PLAYER_COLORS[i]);
  return COLOUR_WORDS[fav] || `Player ${i + 1}`;
}
const fmt = (n) => Math.round(n).toLocaleString('en-US');

export default {
  id: 'rowing-race', moods: ['move', 'versus'], unit: 'metres', done: ['metres', 'rowed'], name: 'River Row', stars: 1, accent: color('touch.lagoon'),
  secs: ROUND, moves: ['sweep'],
  create(n){ return new RowingRace(n); },
  timeline(){ return timeline(); }
};

/* The pacing checker's timeline (src/games/pacing.js, the short-round profile of 0079), made from the schedule above. The main move is the paddle sweep (its move card is
   `sweep`, the closest of the cards: both arms swooshing from one side across to the other); every wake gate is an ask of it, cued GATE.lead s ahead by its closing ring;
   every scheduled surprise is a surprise; the dash runs to the end with the celebration. */
export function timeline(){
  const moments = [], cues = [];
  for (const t of GATES){ moments.push({ t, move: 'sweep', kind: 'action' }); cues.push({ t: +(t - GATE.lead).toFixed(3), move: 'sweep' }); }
  for (const s of SCHEDULE) moments.push({ t: s.at, move: s.kind, kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'sweep', extra: [] }, cues };
}

class RowingRace {
  constructor(players){
    this.players = players;
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.seen = each(() => false);                     /* has the camera seen them: only they have a boat, a lane and a pill */
    this.raw = each(() => 0);                          /* effort, in metres (never goes down) */
    this.metres = each(() => 0);                       /* what the score says (the leader's glide to the dock in the finale adds to it) */
    this.shown = each(() => 0);                        /* the odometer's number: counts up to metres */
    this.glide = each(() => 0);                        /* 0..1: the push of the strokes, fading */
    this.flow = each(() => 0);                         /* 0..1, smoothed: any-movement push */
    this.thrust = each(() => 0);                       /* 0..1, smoothed: how hard the boat is pushing */
    this.mv = each(() => ({ side: 0, any: 0 }));
    this.prev = each(() => null);
    this.size = each(() => 0.15);
    this.pad = each(() => newPaddler());
    this.sideOf = each(() => 0);
    this.swing = each(() => 0);                        /* the hands' middle, smoothed, in shoulder widths */
    this.ang = each(() => 0);                          /* -1..1: where the paddle is (follows the swing) */
    this.splashes = each(() => []);                    /* { k, side } blade splashes */
    this.boost = each(() => 0);                        /* 1 right at a gate's pop, easing to 0 */
    this.bob = each(() => 0);
    this.pos = each(() => ({ x: 0.5, y: Y_START, tilt: 0, dy: 0, landed: false }));
    this.t = 0; this.over = false; this.fired = new Set();
    this.leader = -1; this.order = []; this.from = null; this.landedAt = null; this.m0 = 0; this.bestPre = 0;
    this.scroll = 0; this.push = 0; this.say = null; this.pending = null; this.moment = new MomentSlot();
    this.j = new Juice(); this.fx = null; this.rand = rng(23); this.reduced = reducedMotion();
    this.sfxAt = -9; this.flash = 0; this.dockU = 0; this.sun = 0; this.rapids = 0; this.mistK = 0; this.rain = 0; this.pads = 1;
    this.anchor = {};                                  /* the world's height when each set piece began (they slide with the river) */
    this.avg = 0; this.hidePlayers = false; this.say = { icon: '', text: WORDS[0].text, t: 0 };
  }

  _seats(){ const s = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i]) s.push(i); return s; }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  stageAt(t = this.t){ return t < STAGES[1] ? 'calm' : t < STAGES[2] ? 'bridge' : t < FINALE ? 'rapids' : 'dash'; }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.dt = dt;
    this.t += dt; if (this.say) this.say.t += dt;
    this.moment.step(dt); this.j.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 9, reduced: this.reduced });
    this.fx.step(dt);
    if (this.t >= ROUND) this.over = true;
    this.stage = this.stageAt();
    const finale = this.t >= FINALE;

    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){
      const p = pose.players[i], here = this._here(i);
      if (here) this.seen[i] = true;
      const sh = here && p.lm ? shoulders(p.lm) : null;
      if (sh) this.size[i] += (clamp(sh, 0.05, 0.4) - this.size[i]) * (1 - Math.pow(0.85, dt * 60));      /* (0.15 a frame at 60 a second, the same pace at 30: frame-rate.js) */
      else if (here && !p.lm) this.size[i] = clamp(p.scale * 0.5, 0.05, 0.4);
      const m = readFlow(here ? p : null, this.prev[i], dt, this.size[i]);
      this.prev[i] = here ? { pts: p.lm ? p.lm.map(k => ({ x: k.x, y: k.y, v: k.v ?? k.visibility })) : null, mid: handsMid(p) } : null;
      const sw = here ? swingOf(p, this.size[i]) : null;
      /* the paddle follows the hands' side-to-side swing, smoothed; a stroke is a sweep across */
      this.swing[i] += ((sw == null ? 0 : sw) - this.swing[i]) * Math.min(1, dt * 14);
      const a = clamp(this.swing[i] / 0.9, -1, 1);
      this.ang[i] += (a - this.ang[i]) * Math.min(1, dt * 16);
      const stroke = here && !finale ? paddleStep(this.pad[i], this.swing[i], dt) : (this.pad[i].t += dt, 0);
      /* the blade goes in as the paddle crosses over: a splash on that side */
      const sideNow = this.ang[i] > 0.35 ? 1 : this.ang[i] < -0.35 ? -1 : 0;
      if (here && sideNow !== 0 && sideNow !== this.sideOf[i]) this._splash(i, sideNow, W, H, stroke);
      this.sideOf[i] = sideNow;
      if (stroke > 0){ this.glide[i] = Math.min(GLIDE.cap, this.glide[i] + STROKE.kick * stroke); }
      this.glide[i] *= Math.exp(-dt * GLIDE.drag);
      const sm = this.mv[i], k = Math.min(1, dt * 8);
      sm.side += (m.side - sm.side) * k; sm.any += (m.any - sm.any) * k;
      if (!here){ sm.side = 0; sm.any = 0; }
      const flowWant = here ? 0.55 * ramp(sm.side, SIDE) + 0.45 * ramp(sm.any, ANY) : 0;
      this.flow[i] += (flowWant - this.flow[i]) * Math.min(1, dt * 5);
      const want = clamp((1 - FLOW_SHARE) * this.glide[i] + FLOW_SHARE * this.flow[i], 0, 1);
      this.thrust[i] += (want - this.thrust[i]) * Math.min(1, dt * 5);
      /* the river never stops: a slow current, plus the paddling (a boat whose player stepped out coasts on its glide) */
      if (this.t < ROUND) this.raw[i] += (DRIFT + RATE * this.thrust[i]) * dt;
      this.boost[i] = Math.max(0, this.boost[i] - dt / 0.8);
      const sp = this.splashes[i]; for (const q of sp) q.k += dt / 0.55; this.splashes[i] = sp.filter(q => q.k < 1);
    }
    this._events(W, H);
    this._metres();
    this._world(dt);
    this._layout(dt, W, H);
    this._finale(dt, W, H);
    for (let i = 0; i < MAX_PLAYERS; i++) this.shown[i] += (this.metres[i] - this.shown[i]) * Math.min(1, dt * 7);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt / 0.55);
  }

  _splash(i, side, W, H, strength){
    if (!side) return;
    this.splashes[i].push({ k: 0, side });
    if (this.splashes[i].length > 4) this.splashes[i].shift();
    if (this.t - this.sfxAt > 0.3){ this.sfxAt = this.t; sfx.splash?.(); }
    const q = this.pos[i]; if (this.fx && !this.reduced){ const b = bladeAt(side), s = SIZE * H; this.fx.dust(q.x * W + b[side < 0 ? 'lx' : 'rx'] * s, q.y * H + b[side < 0 ? 'ly' : 'ry'] * s, side, 'earth.snow', 3); }
  }

  _say(text, icon = ''){
    if (!this.say || this.say.t >= SAY_MIN){ this.say = { icon, text, t: 0 }; this.pending = null; }
    else this.pending = { icon, text };
  }

  /* what happens at each time: banners, surprises, gates */
  _events(W, H){
    const t = this.t, fire = (key) => { if (this.fired.has(key)) return false; this.fired.add(key); return true; };
    for (let n = 1; n < WORDS.length; n++) if (t >= WORDS[n].at && fire('w' + n)){ const w = WORDS[n]; if (w.moment) this.moment.say(w.text); else this._say(w.text, w.icon); }
    if (this.pending && this.say && this.say.t >= SAY_MIN){ this.say = { ...this.pending, t: 0 }; this.pending = null; }
    for (let n = 0; n < SCHEDULE.length; n++){
      const s = SCHEDULE[n];
      if (t < s.at || !fire('s' + n)) continue;
      this.anchor[s.kind] = this.scroll;
      if (s.kind === 'ducks') sfx.quack?.();
      else if (s.kind === 'frog') sfx.plop?.();
      else if (s.kind === 'bridge') sfx.whoosh?.();
      else if (s.kind === 'whale'){ sfx.chime?.(1); this.whaleX = this.rand() < 0.5 ? 0.11 : 0.89; }
      else if (s.kind === 'rapids'){ sfx.whoosh?.(); this.j.kick(4); this.flash = 0.35; }
      else if (s.kind === 'rainbow') sfx.rainbow?.();
      else if (s.kind === 'sunset'){ sfx.chime?.(2); }
      else if (s.kind === 'celebrate') this._celebrate(W, H);
    }
    /* the gates: the boats that are paddling pop a big gold wake */
    for (let n = 0; n < GATES.length; n++) if (t >= GATES[n] && fire('g' + n)){
      let any = false;
      for (const i of this._seats()) if (this.thrust[i] > 0.2 && this.stage !== 'dash' || (this.thrust[i] > 0.2 && t < LANDED)){
        any = true; this.boost[i] = 1;
        const q = this.pos[i]; if (this.fx) this.fx.sparkle(q.x * W, (q.y - SIZE * 0.35) * H, 'ui.gold', 8);
      }
      if (any) sfx.handWhoosh?.(0.7);
    }
    /* the set pieces' eases: the rapids' white water and mist, the rainbow, the lily pads, the sunset */
    const lerpTo = (cur, want, rate, dt) => cur + (want - cur) * Math.min(1, rate * dt);
    const d = this.dt || 1 / 60;
    this.rapids = lerpTo(this.rapids, t >= STAGES[2] - 0.5 && t < FINALE + 2 ? 1 : 0, 2.2, d);
    this.mistK = lerpTo(this.mistK, t >= STAGES[2] && t < FINALE + 3 ? 1 : 0, 0.7, d);
    this.rain = lerpTo(this.rain, t >= 62 && t < 74 ? 1 : 0, 1.4, d);
    this.pads = lerpTo(this.pads, t < STAGES[1] + 3 ? 1 : 0, 1.2, d);
    this.sun = lerpTo(this.sun, t >= FINALE - 3 ? 1 : 0, 0.5, d);
  }
  _celebrate(W, H){
    if (this.celebrated != null) return;
    this.celebrated = this.t;
    for (const [x, y] of [[0.22, 0.45], [0.5, 0.35], [0.78, 0.45]]) this.fx.confetti(W * x, H * y, 50, 1.4);
    this.j.kick(8); sfx.hooray?.();
  }

  _metres(){
    for (let i = 0; i < MAX_PLAYERS; i++) if (!(this.leader === i && this.t >= FLY_AT)) this.metres[i] = metresOf(this.raw[i]);
  }

  /* the finale: who leads is settled as it starts (the most metres; a tie goes to the lower seat), the leader glides in to the dock and finishes at exactly the course's end, the others keep their own metres and arrive after them */
  _finale(dt, W, H){
    const t = this.t;
    if (t < FINALE) return;
    if (this.leader === -1 && !this.fired.has('settled')){
      this.fired.add('settled');
      const seats = this._seats();
      this.order = seats.slice().sort((a, b) => this.metres[b] - this.metres[a] || a - b);
      this.leader = this.order.length ? this.order[0] : -2;
      this.bestPre = this.order.length ? Math.round(this.metres[this.order[0]]) : 0;
      if (this.leader >= 0) this.m0 = this.metres[this.leader];
      this.from = this.pos.map(q => ({ x: q.x, y: q.y }));
    }
    if (this.leader < 0) return;
    const L = this.leader, u = clamp((t - FLY_AT) / GLIDE_SECS, 0, 1);
    if (t >= FLY_AT) this.metres[L] = u >= 1 ? COURSE : this.m0 + (COURSE - this.m0) * (1 - Math.pow(1 - u, 2));
    if (u >= 1 && !this.fired.has('landed')){
      this.fired.add('landed'); this.landedAt = t;
      this.moment.say(this.players > 1 ? `${nameOf(L)} is first!` : 'You made it!', { warn: false });
      sfx.hooray?.(); sfx.fanfare?.(); this.j.kick(9);
      for (const x of [0.25, 0.75]) this.fx.confetti(W * x, H * 0.3, 40, 1.2);
    }
  }

  /* the world: the river slides past as fast as the group pushes; in the finale the dock slides in and the river slows to a stop */
  _world(dt){
    const t = this.t;
    let sum = 0, n = 0;
    for (const i of this._seats()){ sum += this.thrust[i]; n++; }
    this.push += ((n ? sum / n : 0) - this.push) * Math.min(1, dt * 2.5);
    this.dockU = t >= FINALE ? ease((t - FINALE) / DOCK_SECS) : 0;
    const slow = t >= FINALE ? 1 - 0.85 * this.dockU : 1;
    this.scroll += (SCROLL_0 + SCROLL_V * this.push) * slow * dt;
  }

  /* where every boat is: in its lane, at the height its place in the race gives, bobbing; gliding to the dock in the finale */
  _layout(dt, W, H){
    const t = this.t, seats = this._seats(), k = seats.length, e = ease(t / START_SECS);
    let avg = 0; for (const i of seats) avg += this.metres[i]; avg = k ? avg / k : 0; this.avg = avg;
    const rap = this.rapids;
    seats.forEach((i, j) => {
      const q = this.pos[i], xT = laneX(j, k);
      const rel = clamp((this.metres[i] - avg) / AHEAD_M, -1, 1);
      const yT = clamp(Y_MID - rel * Y_SPAN - 0.035 * this.thrust[i], Y_MIN, Y_MAX);
      q.x = this.fired.has('placed' + i) ? q.x + (xT - q.x) * Math.min(1, dt * 5) : xT; this.fired.add('placed' + i);
      const base = Y_START + (yT - Y_START) * e;
      q.y = this.fired.has('settled' + i) ? q.y + (base - q.y) * Math.min(1, dt * 2.2) : base;
      if (t >= START_SECS) this.fired.add('settled' + i);
      /* a gentle bob, and a rock with the stroke (the boat leans to the dipped side), wilder in the rapids */
      this.bob[i] += dt * (2.2 + 4 * rap);
      q.dy = Math.sin(this.bob[i] + i * 1.7) * (0.003 + 0.007 * rap) + Math.sin(this.bob[i] * 1.9 + i) * 0.004 * rap;
      q.tilt = this.ang[i] * 0.05 + Math.sin(this.bob[i] * 0.9 + i * 2.3) * (0.015 + 0.04 * rap) + (this.whaleWave(i, t) * 0.08);
      q.landed = false;
      if (t >= FINALE && this.from && this.leader >= 0){
        const rank = this.order.includes(i) ? this.order.indexOf(i) : this.order.length, from = this.from[i];
        const t0 = rank === 0 ? FLY_AT : ARRIVE_FROM + (rank - 1) * ARRIVE_GAP, u = ease((t - t0) / GLIDE_SECS);
        const stop = STOP_Y + 0.0 * rank;
        q.y = from.y + (stop - from.y) * u; q.x = from.x; q.landed = u >= 1;
        if (u >= 1 && i !== this.leader && !this.fired.has('arr' + i)){ this.fired.add('arr' + i); sfx.pop?.(0.7); this.j.burst(q.x * W, q.y * H, color('earth.snow'), 8, 0.5); }
      }
    });
  }
  /* the whale's wave rocks the boats nearby, once */
  whaleWave(i, t){ const a = this.anchor.whale; if (a == null) return 0; const u = (t - SCHEDULE[3].at) / 3; return u > 0 && u < 1 ? Math.sin(u * TAU * 2 + i) * (1 - u) : 0; }

  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    const t = this.t, seats = this._seats(), k = seats.length;
    const lanes = []; for (let j = 0; j + 1 < k; j++) lanes.push((laneX(j, k) + laneX(j + 1, k)) / 2);
    riverWorld(c, W, H, this.scroll, { t, rapids: this.rapids, pads: this.pads, dusk: this.sun, lanes });
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    this._creatures(c, W, H);
    if (!this.hidePlayers) for (const i of seats) this._wake(c, i, W, H);
    if (!this.hidePlayers) for (const i of seats) this._boat(c, i, W, H);
    this._structures(c, W, H);
    this._flags(c, W, H);
    this.j.draw(c, H);
    if (this.fx) this.fx.draw(c);
    if (shook) c.restore();
    sunset(c, W, H, this.sun, t);
    rainbow(c, W, H, this.rain);
    mist(c, W, H, this.mistK * (t >= FINALE + 3 ? clamp(1 - (t - FINALE - 3) / 3, 0, 1) : 1), t);
    if (this.flash > 0){ c.save(); c.globalAlpha = this.flash * 0.3; c.fillStyle = color('earth.snow'); c.fillRect(0, 0, W, H); c.restore(); }
    if (!this.hidePlayers) this._track(c, W, H);
  }

  /* where a set piece is on the screen (share of H): it comes in from the top at its time and slides with the river */
  _slide(kind, from = -0.2){ const a = this.anchor[kind]; return a == null ? null : from + (this.scroll - a) * 1.0; }

  _creatures(c, W, H){
    const t = this.t;
    /* the ducks: a mother and three ducklings swim across, bobbing, in the calm start */
    const ys = this._slide('ducks', 0.1);
    if (ys != null && t < SCHEDULE[0].at + SCHEDULE[0].len + 12){
      const u = clamp((t - SCHEDULE[0].at) / SCHEDULE[0].len, 0, 1.2), y = Math.min(1.15, ys + 0.1);
      if (y > -0.1 && y < 1.15 && u <= 1.2) for (let m = 0; m < 4; m++){
        const x = W * (-0.1 + 1.2 * u - m * 0.045), yy = H * (y + Math.sin(u * 7 + m) * 0.012 + (m ? 0.01 * m : 0)), a = Math.cos(u * 7 + m) * 0.08;
        duck(c, x, yy, H * (m ? 0.06 : 0.1), a, t * 1 + m, m > 0);
        ripple(c, x, yy + H * 0.01, H * (m ? 0.035 : 0.06), 0.35, 2);
      }
    }
    /* the frog: it hops from lily pad to lily pad along the bank */
    const fy = this._slide('frog', 0.0);
    if (fy != null && t < SCHEDULE[1].at + 14){
      const u = (t - SCHEDULE[1].at) / 8, n = 4, seg = clamp(u, 0, 0.999) * n, i0 = Math.floor(seg), hop = ease(seg - i0) , hopK = seg - i0;
      const px = (m) => (m % 2 ? 0.145 : 0.1) , py = (m) => fy + m * 0.15;
      const x0 = px(i0), x1 = px(i0 + 1), y0 = py(i0), y1 = py(i0 + 1);
      for (let m = 0; m <= n; m++) if (py(m) > -0.1 && py(m) < 1.1) lilyPad(c, px(m) * W, py(m) * H, H * 0.05, m, m === 2, 1);
      if (u < 1.05){ const xx = (x0 + (x1 - x0) * hop) * W, yy = (y0 + (y1 - y0) * hop) * H; if (yy > -H * 0.1 && yy < H * 1.1) frog(c, xx, yy, H * 0.05, -Math.PI / 2 + 0.2, hopK > 0.2 && hopK < 0.8 ? (hopK - 0.2) / 0.6 : 0); }
    }
    /* the whale: it rises in the middle of the river, spouts, and sinks again */
    const wy = this._slide('whale', 0.05);
    if (wy != null && t >= SCHEDULE[3].at && t < SCHEDULE[3].at + SCHEDULE[3].len){
      const k = (t - SCHEDULE[3].at) / SCHEDULE[3].len;
      whale(c, W * (this.whaleX || 0.5), H * Math.min(0.52, 0.3 + Math.max(0, wy) * 0.4), H * 0.46, k, t, -Math.PI / 2);
    }
    /* a little fish that jumps in the rapids, now and then */
    if (this.rapids > 0.5 && t < FINALE) for (let m = 0; m < 3; m++){
      const k = ((t * 0.35 + m * 0.37) % 1);
      if (k < 0.5) fishJump(c, W * (0.12 + 0.3 * m + 0.05 * Math.sin(m * 3)) , H * (0.3 + 0.2 * m), H * 0.1, k * 2, m % 2 ? 1 : -1, 'beach.crab');
    }
  }
  _structures(c, W, H){
    const t = this.t;
    /* the bridge slides down the river and the boats go under it (drawn over them) */
    const by = this._slide('bridge', -0.12);
    if (by != null && by < 1.2) bridge(c, W, H, by * H, 1, t);
    /* the dock at the finish */
    if (this.dockU > 0.001){ const y = (-0.1 + (DOCK_Y + 0.1) * this.dockU) * H; dock(c, W, H, y, 1, t); }
  }
  _flags(c, W, H){
    if (this.leader < 0 || this.landedAt == null) return;
    const q = this.pos[this.leader], k = ease((this.t - this.landedAt) / 0.5);
    flagPole(c, (q.x + SIZE * 0.32 * (H / W)) * W, (q.y - SIZE * 0.05) * H, H * 0.2 * k, PLAYER_COLORS[this.leader], Math.sin(this.t * 4) * 0.5);
  }
  _wake(c, i, W, H){
    const q = this.pos[i], x = q.x * W, y = (q.y + (q.dy || 0)) * H, s = SIZE * H;
    const go = q.landed ? 0 : this.thrust[i];
    wake(c, x, y, s, go, this.t + i, this.boost[i]);
    bowWave(c, x, y, s, go, this.t + i);
  }
  _boat(c, i, W, H){
    const q = this.pos[i], x = q.x * W, y = (q.y + (q.dy || 0)) * H, s = SIZE * H, t = this.t;
    /* the ring that closes on the boat before a gate (the cue) */
    if (this._here(i) && t < GATES[GATES.length - 1] + 0.1) for (const g of GATES){
      const left = g - t;
      if (left > 0 && left <= GATE.lead){
        const u = 1 - left / GATE.lead, r = s * (0.78 - 0.4 * ease(u));
        c.save(); c.strokeStyle = alpha('earth.snow', 0.25 + 0.55 * u); c.lineWidth = Math.max(3, H * 0.006); c.beginPath(); c.ellipse(x, y, r * 0.7, r, 0, 0, TAU); c.stroke(); c.restore();
      }
    }
    boat(c, x, y, s, seatColour(i), { paddle: this.ang[i], tilt: q.tilt, t: t + i, lean: this.swing[i] > 0 ? 1 : -1 });
    if (unseen(i)) awaySign(c, x, y - s * 0.6, H * 0.075, PLAYER_COLORS[i]);
    for (const sp of this.splashes[i]){
      const b = bladeAt(sp.side), bx = sp.side < 0 ? b.lx : b.rx, by = sp.side < 0 ? b.ly : b.ry;
      splash(c, x + bx * s, y + by * s, s * 0.9, sp.k, sp.side);
    }
    /* a gold ring as a gate pops */
    if (this.boost[i] > 0.05){ c.save(); c.strokeStyle = alpha('ui.gold', this.boost[i] * 0.8); c.lineWidth = Math.max(3, H * 0.007); c.beginPath(); c.ellipse(x, y, s * 0.4 * (1 + 0.8 * (1 - this.boost[i])), s * 0.55 * (1 + 0.8 * (1 - this.boost[i])), 0, 0, TAU); c.stroke(); c.restore(); }
  }

  /* the river line: who is ahead, without a number. It fades in after the start and out as the dock comes in. */
  _track(c, W, H){
    const t = this.t, seats = this._seats();
    const a = clamp((t - 1) / 0.8, 0, 1) * (t >= FLY_AT ? clamp(1 - (t - FLY_AT) / 0.6, 0, 1) : 1);
    if (a <= 0.01 || !seats.length) return;
    const x = TRACK.x * W, y0 = TRACK.y0 * H, y1 = TRACK.y1 * H, w = TRACK.w * H, r = TRACK.r * H;
    c.save(); c.globalAlpha = a;
    riverLine(c, x, y0, y1, w, H, t);
    finishMark(c, x, y0 - r * 0.55, r * 0.8, t);
    c.fillStyle = color('meadow.fresh'); c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(2, H * 0.003); c.beginPath(); c.arc(x, y1 + r * 0.1, r * 0.3, 0, TAU); c.fill(); c.stroke();
    const order = seats.slice().sort((p, q) => this.shown[p] - this.shown[q]);
    order.forEach((i) => {
      const u = clamp(this.shown[i] / COURSE, 0, 1), y = y1 - (y1 - y0) * u, near = order.filter(o => Math.abs(this.shown[o] - this.shown[i]) / COURSE < 0.04);
      const dx = near.length > 1 ? (near.indexOf(i) - (near.length - 1) / 2) * r * 0.42 : 0;
      boat(c, x + dx, y, r * 1.45, PLAYER_COLORS[i], { mini: true });
    });
    c.restore();
  }

  /* ---------- the shell's side ---------- */
  holdStep(dt){ this.j.step(dt); this.fx && this.fx.step(dt); }
  /* How to play (0091): the move and its words */
  howTo(){ return { move: 'sweep', text: WORDS[0].text, icon: '' }; }
  /* the move card: at the start, as each stage that is a new place begins, and for the dash */
  card(){
    const t = this.t;
    return t < 9 || (t >= STAGES[1] - 2 && t < STAGES[1] + 4) || (t >= STAGES[2] - 2 && t < STAGES[2] + 4) || (t >= FINALE - 2 && t < FINALE + 4) ? 'sweep' : null;
  }
  hud(){
    const score = Array.from({ length: MAX_PLAYERS }, (_, i) => Math.round(this.shown[i]));
    return { score, scoreText: score.map(fmt), scoreStyle: 'face', showLives: false, words: this.say, moment: this.moment.spec };
  }
  pausable(){ return false; }
  tally(){
    const rows = [];
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i]) rows.push({ label: `Player ${i + 1}`, value: Math.round(this.metres[i]), color: PLAYER_COLORS[i] });
    return rows;
  }
  /* the most metres of the race (the leader's glide in to the dock is the finish, not a lead); a tie is -1; null with fewer than two players */
  winner(){
    const played = this._seats();
    if (played.length < 2) return null;
    const race = (i) => metresOf(this.raw[i]), top = Math.max(...played.map(race)), best = played.filter(i => race(i) === top);
    return best.length > 1 ? -1 : best[0];
  }
  summary(n, name = (i) => `Player ${i + 1}`){
    if (this.leader < 0 || this.landedAt == null) return null;
    return n > 1 ? `${name(this.leader)} reaches the dock first: ${fmt(COURSE)} metres!` : `You rowed ${fmt(COURSE)} metres to the dock!`;
  }
  value(){ return this.bestPre; }
}

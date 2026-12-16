/* Pip's Way Home (LABS, a choose-your-way story for the whole family; its brief: docs/pips-way-home/README.md; it replaced Treasure Trail, decision 0137).

   Pip, a baby penguin, floats away from the colony on a little iceberg. The children follow Pip's footprints across the ice to bring Pip home, making
   four choices with their bodies on the way: LEAN toward a way, or JUMP by the one they want. Every way leads home: the choices change where the family goes,
   who helps them and how they get there. At the end Pip hides in one of three igloos (a different one each game); a wrong igloo holds a silly surprise
   (a sleepy seal sneezes snow, two snowmen topple over) and the family picks again. It ends when Pip is home: no clock (decision 0137).

   THE STORY IS DATA (STORY below), a set of NODES, each one of:
     scene  a moment that plays by itself (secs long), with the narrator's lines, then `next`
     trek   the way between places, side-on, the ground scrolling by: one activity (ACT) after another, STRETCH seconds each, then `next`
     fork   a choice of two ways (move 'lean' or 'jump'), each way to another node
     find   the igloos (three ways; a wrong one is a surprise, then choose again), then `next`
     end    the last scene; the game is over when it has played
   More places: add nodes. A friend met on the way (Tumble the snow hare, Wally the walrus) comes along: a trek's lead 'friend' is whoever was met.

   THE NARRATOR (decision 0137): for now the narrator's lines are words on the screen (the shell's hint words), nothing spoken; the owner will add
   recorded narration (ElevenLabs, as recordings, 0082) after playtesting.

   THE ACTIVITIES (each with a detector the game already uses, body points only):
     hop    jump over cracks, snowdrifts and little waves          JumpWatch (HOP)
     duck   duck under icicle arches                               DuckWatch
     reach  reach up for leaping fish, splashes, crystals, stars   ArmsUpWatch
     run    run on the spot (waddle!) and pick up fish             RunWatch
     lean   lean round snowmen and icebergs (the side alternates)  leanOf (white-water.js)
   Each beat is shown by its move icon in a bubble over the thing coming up; a child who does the move at the beat gets a sparkle in their own colour;
   nothing happens to a child who doesn't: the trek is the same length either way, the story always moves on.

   CHOOSING: each child's colour pip shows under the way they are choosing; the way with the most children fills a gold ring over HOLD seconds, then
   everyone goes that way. Ties: on a lean the team's average lean decides; else the way already ahead keeps going. Nobody choosing for AUTO_PICK seconds:
   the story picks. The mouse: lean by where it is, click for a jump (and for the trek's moves). */
import {
  color, Juice, clamp, pose, PLAYER_COLORS, MAX_PLAYERS, PLAYER_FAVS, sfx, createFx, MomentSlot, JumpWatch, HOP, DuckWatch, ArmsUpWatch,
  armsUpOf, RunWatch, riderLeanOf as leanOf, crew, body, cuboFigure, PAGE_S
} from '../../../kit/index.js';
import * as A from './art.js';

/* ---------- the story ---------- */
export const STORY = {
  start: 'splash',
  nodes: {
    splash: { kind: 'scene', scene: 'colony', secs: 9, lines: [[0, 'Pip loves sliding on the ice'], [A.CRACK_AT, 'Crack! Pip is floating away!'], [6.6, "Let's bring Pip home!"]], next: 'waddle' },
    waddle: { kind: 'trek', theme: 'ice', lead: 'mum', acts: [['run', 'Waddle after Pip!'], ['hop', 'Hop over the cracks'], ['run', 'Grab the fish Pip dropped']], next: 'cross' },
    cross: { kind: 'fork', scene: 'crossroads', move: 'lean', line: 'Which way did Pip go?', ways: [{ to: 'hills', pic: 'hills' }, { to: 'shore', pic: 'shore' }] },
    hills: { kind: 'trek', theme: 'snow', lead: 'mum', acts: [['duck', 'Duck under the icicles'], ['hop', 'Jump the snowdrifts'], ['duck', 'Duck down low']], next: 'hare' },
    hare: { kind: 'scene', scene: 'hare', secs: 6, friend: 'hare', lines: [[0.6, 'Tumble the snow hare saw Pip!'], [3.4, 'Tumble will help us']], next: 'hilltop' },
    hilltop: { kind: 'fork', scene: 'hilltop', move: 'jump', line: 'Sled or snowball?', ways: [{ to: 'sled', pic: 'sled' }, { to: 'snowball', pic: 'snowball' }] },
    sled: { kind: 'trek', theme: 'snow', lead: 'sled', acts: [['lean', 'Lean round the snowmen'], ['duck', 'Duck under the icicles'], ['lean', 'Lean, lean, lean!']], next: 'bay' },
    snowball: { kind: 'trek', theme: 'snow', lead: 'snowball', acts: [['run', 'Roll the snowball bigger'], ['hop', 'Jump the snowdrifts'], ['run', 'Bigger and bigger!']], next: 'bay' },
    shore: { kind: 'trek', theme: 'ice', lead: 'mum', acts: [['hop', 'Hop over the cracks'], ['run', 'Run along the shore'], ['hop', 'Hop, hop, hop!']], next: 'walrus' },
    walrus: { kind: 'scene', scene: 'walrus', secs: 6, friend: 'walrus', lines: [[0.6, "Wally the walrus has Pip's fish!"], [3.4, 'Wally will help us']], next: 'floes' },
    floes: { kind: 'fork', scene: 'floes', move: 'jump', line: 'Ride with Wally or the whale?', ways: [{ to: 'wally', pic: 'wally' }, { to: 'whale', pic: 'whale' }] },
    wally: { kind: 'trek', theme: 'sea', lead: 'walrus', acts: [['lean', 'Lean round the icebergs'], ['hop', 'Jump the waves'], ['lean', 'Lean, lean, lean!']], next: 'bay' },
    whale: { kind: 'trek', theme: 'sea', lead: 'whale', acts: [['reach', 'Reach up for the splashes'], ['lean', 'Lean round the icebergs'], ['reach', 'Splash!']], next: 'bay' },
    bay: { kind: 'scene', scene: 'bay', secs: 5, lines: [[0.4, "Pip's footprints go two ways"]], next: 'lights' },
    lights: { kind: 'fork', scene: 'lights', move: 'lean', line: 'The ice cave or the lights?', ways: [{ to: 'cave', pic: 'cave' }, { to: 'aurora', pic: 'aurora' }] },
    cave: { kind: 'trek', theme: 'cave', lead: 'friend', acts: [['duck', 'Duck through the tunnel'], ['reach', 'Touch the glowing ice'], ['duck', 'Duck down low']], next: 'igloos' },
    aurora: { kind: 'trek', theme: 'night', lead: 'friend', acts: [['hop', 'Jump the glowing stones'], ['reach', 'Catch the falling stars'], ['hop', 'Hop, hop, hop!']], next: 'igloos' },
    igloos: { kind: 'find', scene: 'igloos', move: 'jump', line: 'Which igloo is Pip in?', next: 'home' },
    home: { kind: 'trek', theme: 'ice', lead: 'pip', acts: [['run', "Let's take Pip home!"]], next: 'party' },
    party: { kind: 'end', scene: 'party', secs: 7, lines: [[0, 'Pip is home!'], [A.HUG_AT + 0.6, 'Mum gives Pip a big hug']] }
  }
};
export const SURPRISES = ['seal', 'snowmen'];

/* ---------- the timings (seconds) ---------- */
export const SLIDE = PAGE_S * 2.3;    /* a place slides out and the next slides in, side by side (never a double exposure) */
export const STRETCH = 14;            /* one activity on the trail */
export const BEATS = [1.8, 3.8, 5.8, 7.8, 9.8, 11.8];   /* the things to do, seconds into an activity */
export const HOP_NEAR = 0.6;          /* a jump this close to a beat gets a sparkle */
export const PRE = 0.8, POST = 0.4;   /* ducking, reaching or leaning this far before or after the beat counts */
export const RUN_ON = 0.3;            /* RunWatch's run (0..1) past this is running */
export const RUN_SPARK = 1.0;         /* every this many seconds of running: a sparkle */
export const LEAN_ON = 0.3;           /* a lean past this toward the free side steers round */
export const SPEED = 520;             /* the trail scrolls by this fast (logical px a second) */
export const SETTLE = 0.8, HOLD = 1.8, PICKED = 1.2;
export const SURPRISE = 4.4;          /* a wrong igloo's silly surprise, then choose again */
export const FOUND = 4.0;             /* Pip waddles out of the igloo */
export const IDLE_HINT = 5, AUTO_PICK = 20;
export const VOTE_LEAN = 0.3;
export const JUMP_KEEP = 1.6;
export const STEP_X = 0.05, HALF_X = 0.1, THIRD = 0.12;
export const SAY_SECS = 4.5;          /* a narrator's line stays up this long */

/* ---------- the rules (pure, tested alone) ---------- */
export const trekSecs = (node) => node.acts.length * STRETCH + SLIDE;
/* the igloos' contents for one game: Pip in one, the surprises in the others, shuffled */
export function dealIgloos(rand = Math.random){ const a = ['pip', ...SURPRISES]; for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/* the way the team is choosing among `n` ways: votes (a way index or -1 per child), leans (for a lean tie), keep (the way ahead so far) */
export function leader(votes, { n = 2, leans = [], move = 'lean', keep = -1, open = null } = {}){
  const cnt = new Array(n).fill(0); for (const v of votes) if (v >= 0 && v < n && (!open || open[v])) cnt[v]++;
  const top = Math.max(...cnt); if (!top) return -1;
  const best = cnt.map((v, i) => v === top ? i : -1).filter(i => i >= 0);
  if (best.length === 1) return best[0];
  if (move === 'lean' && n === 2){ const s = leans.reduce((a, b) => a + b, 0); if (Math.abs(s) > 1e-6) return s < 0 ? 0 : 1; }
  return best.includes(keep) ? keep : -1;
}
/* a jump's way among two: by a step from where the child stood, else by the half of the picture they are in; -1 in the middle without a step */
export function sideOf(x, home){
  if (home != null && Math.abs(x - home) >= STEP_X) return x < home ? 0 : 1;
  if (Math.abs(x - 0.5) >= HALF_X) return x < 0.5 ? 0 : 1;
  return -1;
}
/* among three (the igloos): by where the child stands, left, middle or right */
export const thirdOf = (x) => x < 0.5 - THIRD ? 0 : x > 0.5 + THIRD ? 2 : 1;
/* every node the story can reach from `id` (for the tests) */
export function reachable(id = STORY.start, seen = new Set()){
  if (seen.has(id) || !STORY.nodes[id]) return seen; seen.add(id); const n = STORY.nodes[id];
  if (n.next) reachable(n.next, seen); if (n.ways) for (const w of n.ways) reachable(w.to, seen); return seen;
}

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const CARD = { hop: 'jump', duck: 'duck', reach: 'reach', run: 'run', lean: 'lean' };
const favOf = (i) => { const hex = PLAYER_COLORS[i]; const n = PLAYER_FAVS.find(f => color('fav.' + f) === hex); return 'fav.' + (n || 'sky'); };
const smooth = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const SURPRISE_LINE = { seal: 'Achoo! Just a sleepy seal', snowmen: 'Oops! Just two snowmen' };

/* the camera on the story scenes (the playtest, 2026-12-16: the characters were small in big empty scenes): [zoom, focus x, focus y] (shares of the
   picture; the focus stays put); the choice places keep their whole view, as their ways line up with the cards. LEADER: how much bigger the friend
   leading the trail is drawn. */
export const SCENE_ZOOM = { colony: [1.35, 0.42, 0.72], hare: [1.4, 0.5, 0.74], walrus: [1.4, 0.5, 0.76], party: [1.35, 0.5, 0.72] };
export const LEADER = 1.4;

export default {
  id: 'pips-way-home', name: "Pip's Way Home", moods: ['team'], unit: 'rescues', stars: 1, accent: color('fav.sky'),
  theme: 'winter',   /* its theme (ui/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  secs: 90, endless: true, noHands: true, moves: ['lean', 'jump', 'duck', 'run', 'reach'],
  create(n, opts = {}){ return new PipsWayHome(n, opts); }
};

class PipsWayHome {
  constructor(players, { seed = null } = {}){
    this.players = players;
    this.rand = seed != null ? rng(seed) : Math.random;
    this.inside = dealIgloos(this.rand);
    this.pipAt = this.inside.indexOf('pip');
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.seen = each(() => false); this.lean = each(() => 0); this.leanSt = each(() => ({}));
    this.vote = each(() => -1); this.jumpAt = each(() => -9); this.jumpSide = each(() => -1); this.jumpX = each(() => 0.5); this.home = each(() => null);
    this.kidX = each((_, i) => (i + 0.5) / Math.max(1, players));
    this.jw = new JumpWatch(HOP); this.clicks = pose.mouse.clicks || 0;
    this.dw = new DuckWatch(); this.aw = new ArmsUpWatch(); this.rw = new RunWatch();
    this.ducking = each(() => false); this.reaching = each(() => false); this.running = each(() => 0); this.didAt = each(() => -9); this.metAt = each(() => -9); this.ran = each(() => 0); this.puffAt = each(() => 0);
    this.t = 0; this.idle = 0; this.over = false; this.found = false; this.choices = 0; this.trail = []; this.met = 0; this.beamAt = -9;
    this.friend = null; this.opened = [false, false, false]; this.openAt = [-9, -9, -9];
    this.fill = [0, 0, 0]; this.lead = -1; this.lastVoteAt = 0; this.way = -1;
    this.say = null; this.said = new Set(); this.done = new Set(); this.prev = null; this.prevAt = -9;
    this.W = 1920; this.H = 1080; this.reduced = reducedMotion();
    this.j = new Juice(); this.fx = null; this.moment = new MomentSlot();
    this.node = null; this.phase = null; this.pt = 0;
    this._enter(STORY.start, false);
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  get present(){ const out = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this._here(i)) out.push(i); return out; }
  get here(){ return STORY.nodes[this.node]; }
  get hopsMet(){ return this.met; }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H;
    this.t += dt; this.pt += dt; if (this.say) this.say.t += dt;
    this.j.step(dt); this.moment.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 29, reduced: this.reduced });
    this.fx.step(dt);
    for (const i of this.present) this.seen[i] = true;
    this._read(dt);
    this._flow(dt);
    this._kids(dt);
  }

  /* ---------- reading the children ---------- */
  _read(dt){
    const n = Math.min(this.players, MAX_PLAYERS), pls = pose.players, mouse = pose.mouse.active;
    for (let i = 0; i < n; i++){
      const on = this._here(i);
      this.lean[i] += ((on ? leanOf(pls[i], this.leanSt[i], dt) : 0) - this.lean[i]) * Math.min(1, dt * (on ? 8 : 2));
    }
    let jumped = [];
    if (!mouse) jumped = this.jw.step(dt, pls, n);
    else { const k = pose.mouse.clicks || 0; if (k > this.clicks && this._here(0)) jumped = [0]; this.clicks = k; }
    for (const i of jumped) this._jumped(i, mouse ? pose.mouse.x : null);
    const dk = this.dw.step(dt, pls, n), au = this.aw.step(dt, pls, n), rn = this.rw.step(dt, pls, n);
    for (let i = 0; i < n; i++){
      const on = this._here(i) && !mouse, raw = on ? armsUpOf(pls[i]) : false;
      this.ducking[i] = on && !!(dk[i] && dk[i].down);
      this.reaching[i] = on && !!(raw || (au[i] && au[i].up));
      this.running[i] = on && rn[i] ? rn[i].run || 0 : 0;
    }
    if (mouse && jumped.length && this.phase === 'trek' && this.act && this.act.kind !== 'hop') this._did(0);
  }
  _did(i){ if (i >= 0 && i < this.players) this.didAt[i] = this.t; }
  _doing(i, kind, side = 0){
    const lately = this.t - this.didAt[i] < 0.5;
    if (kind === 'duck') return this.ducking[i] || lately;
    if (kind === 'reach') return this.reaching[i] || lately;
    if (kind === 'run') return this.running[i] >= RUN_ON || lately;
    if (kind === 'lean') return this.lean[i] * side >= LEAN_ON || lately;
    return false;
  }
  /* seat i jumped (x: where, 0..1, when known already: the tests and the mouse give it) */
  _jumped(i, x = null){
    if (i < 0 || i >= this.players) return;
    this.jumpAt[i] = this.t;
    const p = pose.players[i], px = x != null ? x : p && p.centre ? p.centre.x : 0.5;
    this.jumpX[i] = px; this.jumpSide[i] = sideOf(px, x != null ? null : this.home[i]);
    if (this.phase === 'trek' && this.act && this.act.kind === 'hop') BEATS.forEach((at, h) => { if (Math.abs(this.act.k - at) <= HOP_NEAR) this._meet(i, h); });
  }
  /* seat i met beat h of this activity (once each): a sparkle in their colour, a twinkle, and the friend beams */
  _meet(i, h){
    const id = this.node + ':' + (this.act ? this.act.n : 0) + ':' + h + ':' + i;
    if (this.done.has(id)) return false;
    this.done.add(id); this.met++; this.beamAt = this.t; this.metAt[i] = this.t; sfx.twinkle?.();
    if (this.fx && this.W){ const s = this._s(), kh = this._kidH(); this.fx.sparkle(this.kidX[i] * this.W, (A.FLOOR - kh - 40) * s, favOf(i), 10); this.fx.sparkle(this.kidX[i] * this.W, (A.FLOOR - kh - 40) * s, 'ui.gold', 4); }
    return true;
  }

  /* ---------- the story's flow ---------- */
  /* go to node `id`; slide: the place we are leaving slides out as the new one slides in */
  _enter(id, slide = true){
    if (slide && this.node) { this.prev = { ...this._sceneNow(), frozen: true }; this.prevAt = this.t; } else this.prev = null;
    this.node = id; this.pt = 0; this.act = null; this.way = -1;
    const n = this.here;
    if (n.friend) this.friend = n.friend;
    if (n.kind === 'scene' || n.kind === 'end') this.phase = n.kind;
    else if (n.kind === 'trek'){ this.phase = 'trek'; this.ran.fill(0); sfx.whoosh?.(); }
    else this._choose();
  }
  _say(text, key = text){ if (!text || this.said.has(key)) return; this.said.add(key); this.say = { icon: '', text, t: 0 }; }
  _lines(lines, k, key){ (lines || []).forEach(([at, text], q) => { if (k >= at) this._say(text, key + ':' + q); }); }
  _flow(dt){
    const n = this.here, P = this.phase, k = this.pt;
    if (P === 'scene' || P === 'end'){
      this._lines(n.lines, k, this.node);
      this._sceneSounds(k);
      if (k >= n.secs){ if (P === 'end') this.over = true; else this._enter(n.next); }
    }
    else if (P === 'trek') this._trekStep(dt);
    else if (P === 'choose') this._choosing(dt);
    else if (P === 'picked' && k >= PICKED) this._picked();
    else if (P === 'surprise' && k >= SURPRISE) this._choose(true);
    else if (P === 'found' && k >= FOUND) this._enter(n.next);
  }
  _sceneSounds(k){
    const once = (key, f) => { const id = this.node + ':' + key; if (!this.done.has(id)){ this.done.add(id); f(); } };
    if (this.node === 'splash'){ if (k >= A.CRACK_AT) once('crack', () => { sfx.boing?.(); this._kick(4); }); if (k >= A.DRIFT_AT) once('drift', () => sfx.splash?.()); }
    if (this.here.friend && k >= 0.6) once('pop', () => { sfx.pop?.(0.8); sfx.twinkle?.(); });
    if (this.phase === 'end'){ if (k >= 0.2) once('fanfare', () => { sfx.fanfare?.(); this.moment.say('Pip is home!'); this._kick(6); }); if (k >= A.HUG_AT + 0.6) once('hooray', () => sfx.hooray?.()); if (k >= 0.6) once('confetti', () => { if (this.fx) for (const [x, y] of [[0.3, 0.35], [0.5, 0.28], [0.7, 0.35]]) this.fx.confetti(this.W * x, this.H * y, 40, 1.3); }); }
  }
  /* the trail: the current activity (kind, n its number, k seconds into it) */
  _trekStep(dt){
    const n = this.here, q = this.pt - SLIDE, i = Math.floor(q / STRETCH);
    if (q < 0){ this.act = null; return; }
    if (q >= n.acts.length * STRETCH){ this.act = null; this._enter(n.next); return; }
    const [kind, line] = n.acts[i]; this.act = { kind, n: i, k: q - i * STRETCH };
    this._say(line, this.node + ':act' + i);
    const k = this.act.k;
    /* the friend's own beats: a boing for a hop, a whoosh under an arch, a pop as a fish is caught */
    BEATS.forEach((at, h) => { const id = this.node + ':lead:' + i + ':' + h; if (k >= at && !this.done.has(id)){ this.done.add(id); if (kind === 'hop') sfx.boing?.(); else if (kind === 'duck' || kind === 'lean') sfx.whoosh?.(); else if (kind === 'reach') sfx.pop?.(0.7); } });
    if (kind === 'run'){
      for (const p of this.present){
        if (!this._doing(p, 'run')) continue;
        this.ran[p] += dt;
        if (this.ran[p] >= RUN_SPARK){ this.ran[p] -= RUN_SPARK; this._meet(p, 'r' + Math.round(k * 10)); }
        if (this.t - this.puffAt[p] > 0.3 && this.fx && this.W){ this.puffAt[p] = this.t; this.fx.dust(this.kidX[p] * this.W, A.FLOOR * this._s(), 0, 'earth.snow', 3); }
      }
    } else if (kind !== 'hop'){
      BEATS.forEach((at, h) => { const side = h % 2 ? 1 : -1; for (const p of this.present) if (k >= at - PRE && k <= at + POST && this._doing(p, kind, side)) this._meet(p, h); });
    }
  }
  /* for the playtest rig: the move the trail wants now ('hop', 'duck', 'reach', 'run', 'lean-left', 'lean-right') or null */
  moveSoon(){
    if (this.phase !== 'trek' || !this.act) return null;
    const { kind, k } = this.act;
    if (kind === 'run') return k > 0.4 && k < STRETCH - 0.4 ? 'run' : null;
    if (kind === 'hop') return BEATS.some(at => k > at - 0.5 && k < at + 0.2) ? 'hop' : null;
    const lead = kind === 'reach' ? 0.3 : -0.1, h = BEATS.findIndex(at => k > at - PRE - lead && k < at + 0.2);
    if (h < 0) return null;
    return kind === 'lean' ? (h % 2 ? 'lean-right' : 'lean-left') : kind;
  }
  hopSoon(){ return this.moveSoon() === 'hop'; }

  /* ---------- choosing ---------- */
  get ways(){ const n = this.here; return n.kind === 'find' ? [0, 1, 2] : [0, 1]; }
  /* which ways can still be chosen (at the igloos, the opened ones are done) */
  get openWays(){ return this.here.kind === 'find' ? this.opened.map(o => !o) : [true, true]; }
  _choose(again = false){
    this.phase = 'choose'; this.pt = 0; this.way = -1; this.fill = [0, 0, 0]; this.lead = -1; this.lastVoteAt = this.t;
    for (let i = 0; i < MAX_PLAYERS; i++){ this.vote[i] = -1; this.jumpSide[i] = -1; this.jumpAt[i] = -9; const p = pose.players[i]; this.home[i] = p && p.centre ? p.centre.x : null; }
    if (!again) this._say(this.here.line, this.node + ':line');
    else this._say('Try another igloo', this.node + ':again' + this.choices);
    sfx.whoosh?.();
  }
  _choosing(dt){
    const n = this.here, here = this.present, three = n.kind === 'find', open = this.openWays;
    if (this.pt < SETTLE) return;
    const voteOf = (i) => {
      if (n.move === 'lean') return this.lean[i] <= -VOTE_LEAN ? 0 : this.lean[i] >= VOTE_LEAN ? 1 : -1;
      if (this.t - this.jumpAt[i] > JUMP_KEEP) return -1;
      return three ? thirdOf(this.jumpX[i]) : this.jumpSide[i];
    };
    for (let i = 0; i < MAX_PLAYERS; i++){
      this.vote[i] = here.includes(i) ? voteOf(i) : -1;
      const p = pose.players[i]; if (p && p.centre && this.home[i] != null && this.t - this.jumpAt[i] > JUMP_KEEP) this.home[i] += (p.centre.x - this.home[i]) * Math.min(1, dt * 0.25);
    }
    const votes = here.map(i => this.vote[i]);
    if (pose.mouse.active && !here.length) votes.push(voteOf(0));
    const m = three ? 3 : 2, ahead = this.fill.slice(0, m).reduce((b, v, i) => v > (this.fill[b] || 0) ? i : b, -1);
    const lead = leader(votes, { n: m, leans: here.map(i => this.lean[i]), move: n.move, keep: ahead >= 0 && this.fill[ahead] > 0 ? ahead : this.lead, open });
    if (lead >= 0) this.lastVoteAt = this.t;
    if (lead !== this.lead){ this.lead = lead; if (lead >= 0) sfx.tick?.(); }
    for (let k = 0; k < m; k++) this.fill[k] = clamp(this.fill[k] + (k === lead ? dt / HOLD : -dt * 1.5 / HOLD), 0, 1);
    if (lead >= 0 && this.fill[lead] >= 1) this._pick(lead);
    else if (this.pt >= AUTO_PICK && this.t - this.lastVoteAt >= IDLE_HINT){
      const can = [...Array(m).keys()].filter(k => open[k]);
      const best = can.reduce((b, k) => this.fill[k] > this.fill[b] ? k : b, can[0]);
      const s = here.reduce((a, i) => a + this.lean[i], 0);
      this._pick(this.fill[best] > 0 ? best : n.move === 'lean' && Math.abs(s) > 0.05 ? (s < 0 ? 0 : 1) : can[Math.floor(this.rand() * can.length) % can.length]);
    }
  }
  _pick(way){
    this.way = way; this.choices++; this.trail.push(way); this.phase = 'picked'; this.pt = 0;
    sfx.pick?.(); sfx.twinkle?.();
    if (this.fx && this.W){ const xs = this.here.kind === 'find' ? A.WAY3 : A.WAY2; this.fx.sparkle(xs[way] * this.W, (this.here.kind === 'find' ? A.H * 0.3 : A.CARD_Y) * this._s(), 'ui.gold', 10); }
  }
  _picked(){
    const n = this.here;
    if (n.kind !== 'find'){ this._enter(n.ways[this.way].to); return; }
    const what = this.inside[this.way];
    this.opened[this.way] = true; this.openAt[this.way] = this.t; this.pt = 0;
    if (what === 'pip'){ this.phase = 'found'; this.found = true; this._say('Pip! We found you!', 'found'); sfx.fanfare?.(); this._kick(5); if (this.fx) this.fx.confetti(this.W * A.WAY3[this.way], this.H * 0.5, 40, 1.2); }
    else { this.phase = 'surprise'; this._say(SURPRISE_LINE[what], 'surprise:' + what); if (what === 'seal') sfx.snore?.(); else sfx.boing?.(); this._kick(3); }
  }
  _kick(n){ if (!this.reduced) this.j.kick(n); }

  /* ---------- the children's characters ---------- */
  _kids(dt){
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){
      const p = pose.players[i], want = p && p.present && p.centre ? clamp(p.centre.x, 0.1, 0.9) : (i + 0.5) / Math.max(1, this.players);
      this.kidX[i] += (want - this.kidX[i]) * Math.min(1, dt * 4);
    }
  }

  /* ---------- drawing ---------- */
  _s(){ return this.H / 1080; }
  _lw(){ return this.W / this._s(); }
  /* what is on screen now, as a description the draw can replay (frozen: the picture held as it was when we left it) */
  _sceneNow(){ return { key: this.here.kind === 'trek' ? 'trail' : this.here.scene, node: this.node, phase: this.phase, pt: this.pt, act: this.act ? { ...this.act } : null, way: this.way }; }
  draw(c, W, H){
    this.W = W; this.H = H;
    const s = H / 1080, LW = W / s, t = this.t > 0 ? this.t : this.idle;
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    c.save(); c.scale(s, s); A.begin(c, LW);
    const now = this._sceneNow(), u = this.prev ? (this.t - this.prevAt) / SLIDE : 1;
    if (u >= 1 || !this.prev) this._drawScene(now, t, LW, c);
    else if (this.reduced){ this._drawScene(this.prev, t, LW, c); c.save(); c.globalAlpha *= clamp(u, 0, 1); this._drawScene(now, t, LW, c); c.restore(); }
    else { const e = smooth(u), at = (sc, ox) => { c.save(); c.translate(ox, 0); c.beginPath(); c.rect(0, 0, LW, A.H); c.clip(); this._drawScene(sc, t, LW, c); c.restore(); }; at(this.prev, -e * LW); at(now, (1 - e) * LW); }
    if (!this.hidePlayers) this._drawKids(c, t, LW);
    if (this.phase === 'choose' || this.phase === 'picked') this._cards(t, LW);
    c.restore();
    if (this.fx) this.fx.draw(c);
    this.j.draw(c, H);
    if (shook) c.restore();
  }
  _drawScene(sc, t, LW, c){
    const key = sc.key, z = SCENE_ZOOM[key];
    if (!z){ this._drawSceneRaw(sc, t, LW, c); return; }
    /* the story scenes come in close on the characters (the playtest, 2026-12-16: Pip was small in a big white scene) */
    const [k, fx, fy] = z, X = fx * LW, Y = fy * A.H;
    c.save(); c.translate(X, Y); c.scale(k, k); c.translate(-X, -Y);
    this._drawSceneRaw(sc, t, LW, c);
    c.restore();
  }
  _drawSceneRaw(sc, t, LW, c){
    const key = sc.key, k = sc.pt, n = STORY.nodes[sc.node];
    if (key === 'trail'){ this._drawTrail(sc, t, LW, c); return; }
    const picked = sc.phase === 'picked', lit = [0, 1, 2].map(w => picked && sc.way === w ? clamp(k / (PICKED * 0.8), 0, 1) : 0);
    if (key === 'colony') A.colony(t, sc.frozen ? n.secs : k);
    else if (key === 'hare') A.meetHare(t, sc.frozen ? n.secs : k);
    else if (key === 'walrus') A.meetWalrus(t, sc.frozen ? n.secs : k);
    else if (key === 'bay') A.bay(t, k);
    else if (key === 'crossroads') A.crossroads(t, { lit });
    else if (key === 'hilltop') A.hilltop(t, { lit });
    else if (key === 'floes') A.floes(t, { lit });
    else if (key === 'lights') A.lightsFork(t, { lit });
    else if (key === 'igloos'){
      const state = this.inside.map((what, i) => this.opened[i] ? { open: 1, what, k: Math.max(0, this.t - this.openAt[i]) } : {});
      A.igloos(t, { state, clue: !this.found && (sc.phase === 'choose' || sc.phase === 'picked') ? this.pipAt : -1, reveal: clamp(k / SETTLE, 0, 1) });
    }
    else if (key === 'party') A.party(t, k, { friend: this.friend || 'hare' });
  }
  /* the trail strip: the ground scrolls by; the friend (or Pip's footprints) leads, doing the move at each beat; the things come along at the beats */
  _drawTrail(sc, t, LW, c){
    const n = STORY.nodes[sc.node], theme = n.theme, q = Math.max(0, sc.pt - SLIDE), px = LW * 0.5, base = A.TRAIL_Y + 30;
    A.trail(t, sc.pt, { d: 1, speed: SPEED, theme });
    const lead = n.lead === 'friend' ? (this.friend || 'hare') : n.lead;
    const things = (part) => n.acts.forEach(([kind], i) => BEATS.forEach((at, h) => {
      const hk = i * STRETCH + at, x = px + (hk - q) * SPEED;
      if (x < -500 || x > LW + 500) return;
      const up = hk - q > 0.15 && hk - q < 1.6 && !sc.frozen, side = h % 2 ? 1 : -1, seed = i * 7 + h;
      if (kind === 'lean'){ const lx = x; if (part !== 'front') A.thing('lean', theme, lx, base + side * 40, t, { side, seed }); if (up && part !== 'back') A.hopHint(lx, base - 300, t, side < 0 ? 'lean-left' : 'lean-right'); return; }
      if (kind === 'run'){ if (part !== 'front') A.thing('run', theme, x, base, t, { got: q >= hk, seed }); return; }
      A.thing(kind, theme, x, base, t, { part: kind === 'duck' ? part : 'all', got: kind === 'reach' && q >= hk, seed });
      if (up && part !== 'back') A.hopHint(x, kind === 'duck' ? base - A.ARCH_LOW - 320 : kind === 'reach' ? base - A.HIGH - 140 : base - 250, t, kind === 'hop' ? 'jump' : kind);
    }));
    things('back');
    if (sc.frozen && sc.pt >= trekSecs(n)) return;
    const act = sc.act, beam = this.t - this.beamAt < 0.7;
    let lift = 0, squash = 0, reach = false, lean = 0;
    if (act) for (let h = 0; h < BEATS.length; h++){
      const u = act.k - BEATS[h];
      if (act.kind === 'hop' && Math.abs(u) < 0.35) lift = Math.sin(Math.PI * (u + 0.35) / 0.7) * 150;
      if (act.kind === 'duck' && Math.abs(u) < 0.55) squash = Math.max(squash, Math.min(1, smooth(1 - Math.abs(u) / 0.55) * 1.6));
      if (act.kind === 'reach' && Math.abs(u) < 0.5){ reach = true; lift = Math.max(lift, Math.sin(Math.PI * clamp((u + 0.35) / 0.7, 0, 1)) * 100); }
      if (act.kind === 'lean' && Math.abs(u) < 0.8) lean = (h % 2 ? 1 : -1) * smooth(1 - Math.abs(u) / 0.8);
    }
    const grow = 1 + (act && act.kind === 'run' ? (act.n + act.k / STRETCH) * 0.3 : 0);
    /* the friend leading the trail, bigger (LEADER), its feet where they were */
    c.save(); c.translate(px, base); c.scale(LEADER, LEADER); c.translate(-px, -base);
    A.leader(lead, px, base, t, { lift: lift / LEADER, squash, reach, lean, d: 1, beam, grow, friend: this.friend || 'hare' });
    c.restore();
    things('front');
  }
  /* the choice cards over the ways (at the igloos, over the ones not yet opened) */
  _cards(t, LW){
    const n = this.here, picked = this.phase === 'picked', pin = clamp(this.pt / SETTLE, 0, 1), idle = !picked && this.t - this.lastVoteAt >= IDLE_HINT;
    const three = n.kind === 'find', xs = three ? A.WAY3 : A.WAY2, open = this.openWays, ctx = this._ctx;
    xs.forEach((wx, k) => {
      if (!open[k]) return;
      const votes = []; if (!picked) for (const i of this.present) if (this.vote[i] === k) votes.push(PLAYER_COLORS[i]);
      const move = n.move === 'lean' ? (k ? 'lean-right' : 'lean-left') : 'jump', chosen = picked && this.way === k;
      const y = (three ? A.H * 0.3 : A.CARD_Y) - (1 - pin) * 60, r = three ? A.CARD_R * 0.72 : A.CARD_R;
      A.card(wx * LW, y, r, three ? 'igloo' : n.ways[k].pic, { votes, fill: picked ? (chosen ? 1 : 0) : this.fill[k], move, dim: (picked && !chosen) || (!picked && this.lead >= 0 && this.lead !== k), pop: chosen ? Math.min(1, this.pt * 4) : 0, bounce: idle ? 1 : 0, t });
    });
  }
  _kidH(){ return this.present.length > 2 ? 290 : 330; }
  _kidPose(i){
    if (this.phase === 'trek' && this.act){
      const want = this.act.kind, lately = this.t - Math.max(this.didAt[i], this.metAt[i]) < 0.5;
      if (want === 'duck' && (this.ducking[i] || lately)) return 'crouch';
      if (want === 'reach' && (this.reaching[i] || lately)) return 'reach';
      if (want === 'run' && (this.running[i] >= RUN_ON || lately)) return 'stomp';
      if (this.ducking[i]) return 'crouch';
      if (this.reaching[i]) return 'reach';
    }
    if (this.t - this.jumpAt[i] < 0.5) return 'jump';
    if (this.phase === 'trek' && this.running[i] >= RUN_ON) return 'stomp';
    return 'stand';
  }
  _drawKids(c, t, LW){
    const here = this.present, kh = this._kidH(), base = A.FLOOR, party = this.phase === 'end' || this.phase === 'found';
    here.forEach((i, q) => {
      let look = null; try { look = crew.lookOf(i); } catch (err){ look = null; }
      let x = this.kidX[i] * LW, y = base, rot = clamp(this.lean[i] * 0.22, -0.3, 0.3), pz = this._kidPose(i), mt = t + i * 0.7;
      if (pz === 'jump') mt = 0.4;
      else if (pz === 'crouch') mt = 0.65;
      else if (pz === 'reach'){ pz = 'cheer'; rot = 0; }
      else if (pz === 'stomp'){ mt = t * 1.1 + i * 0.13; rot *= 0.3; }
      if (party && pz === 'stand'){ rot = 0; pz = q % 2 ? 'jump' : 'cheer'; mt = q % 2 ? (Math.floor(t * 2.5 + q) % 2 ? 0.4 : 0) : 0; }
      c.save(); c.translate(x, y); c.rotate(rot); c.translate(-x, -y);
      if (look) body(c, x, y, kh, look, mt, pz, { still: pz !== 'stand' }); else cuboFigure(c, x, y, kh, pz, mt);
      c.restore();
    });
  }

  /* ---------- the shell's side ---------- */
  finish(){ this.fin = true; }
  holdStep(dt){ dt = Math.min(dt, 0.1); this.t += dt; this.j.step(dt); this.fx && this.fx.step(dt); }
  startStep(dt){ this.idle += dt; }
  resultsView(on){ this.hidePlayers = !!on; }
  card(){
    const m = this.moveSoon();
    if (m) return m.startsWith('lean') ? 'lean' : CARD[m];
    if (this.phase === 'trek' && this.act) return CARD[this.act.kind];
    return this.phase === 'choose' ? this.here.move : null;
  }
  howTo(){ return { move: 'lean', text: 'Help bring Pip home!' }; }
  hud(){ return { score: Array.from({ length: MAX_PLAYERS }, () => 0), scoreStyle: 'faces', showLives: false, hideClock: true, words: this.say && this.say.t < SAY_SECS ? { ...this.say, until: SAY_SECS } : null, moment: this.moment.spec }; }
  pausable(){ return true; }
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){ if (!this.seen[i]) continue; rows.push({ label: `Player ${i + 1}`, value: this.found ? 1 : 0, color: PLAYER_COLORS[i], quiet: true }); }
    return rows;
  }
  winner(){ return null; }
  /* a story ending: "We did it!" and the game's own line, no stand and no number (the playtest, 2026-12-16: the number meant nothing to the family) */
  ending(){ return 'story'; }
  teamTotal(){ return this.found ? 1 : 0; }
  value(){ return this.found ? 1 : 0; }
  summary(n){ return this.found ? `${n > 1 ? 'Together you' : 'You'} brought Pip home!` : null; }
  /* for the playtest rig and the tests: what is being asked now ({ move, ways, open, node }) or null */
  asks(){ return this.phase === 'choose' && this.pt >= SETTLE ? { move: this.here.move, ways: this.here.kind === 'find' ? 3 : 2, open: this.openWays, node: this.node, pip: this.here.kind === 'find' ? this.pipAt : -1 } : null; }
}

/* Ninja Course's endless trail, planned as the runners go and the same one every time, so it can be learnt (0269) (plain data and pure functions: no canvas, no body). Distances are in u (stages.js draws one as PXU pixels).

   THE PACE. The trail pulls everyone along at the same speed, which never stops growing: `placeAt(t)` is how far the front runner is after t seconds, so a thing planned for
   second t stands at placeAt(t). `gapAt(t)` is the time from one thing to the next: about 1.9 s at the start, 1.5 s in the first world, 1 s after a minute and a half, 0.7 s after three.

   THE THINGS IN THE WAY, each with its move: { move, k (what is drawn), x, s: [what became of it for each seat] }
     'jump'   a hole in the walkway from x to x1, leapt over in one big jump
     'duck'   a ninja star, thrown back by the ninja: it meets the front runner at x (game.js)
     'reach'  a gap from x to x1, crossed on a vine; on the ground a pond (k 'pond'), crossed on a rope: a miss there is only a splash
   A pair of walls is three jumps (k 'wall', n 0 to 2): on to the far wall, back to the near one, and over the top.
   Flags stand between them, further and further apart, and after each one a long slide: nothing to do but enjoy it.

   UP FROM THE GROUND (0270). It starts on the grass: ponds with a rope over each, to practise the swing. Then a ramp up to the first treehouse deck, and on through giant trees, higher and higher
   (level 0 is the grass): decks round the trunks, joined by rope bridges up and down, a vine's gap, a hole, a slide or a pair of walls. The rest is sights to run past.
   Seconds here are the trail's own: they pass slower uphill and between walls and faster downhill (`rateAt`). */
export const SPEED = { start: 1.4, gain: 0.8, tau: 90, creep: 0.001 };       /* u a second: 1.4 at GO, 1.7 as the first world ends, 2 after two minutes, 2.9 on the cube planet */
export const GAP = { least: 0.6, extra: 1.3, tau: 70 };                      /* seconds between two things */
const WORLD_SECS = [30, 60, 120, 210, 300];                                  /* how long each world lasts after the ponds (the last one has no end): it turns into the next at the first flag after that */
const EASY = 45, HARDER = 80;                                                /* the timing is forgiving for this long, then tightens with this time constant */
const SWING_SECS = 1.1, HOLE_SECS = 0.55;                                    /* how long a vine's gap and a hole take to cross */
const FLAG = { first: 14, more: 3, most: 45, clear: 0.9 };                             /* seconds from the ramp to the first flag; each one after takes `more` longer, up to `most`; the clear run on both sides of it */
const OPENING = ['jump', 'duck', 'reach', 'jump', 'duck', 'reach'];          /* each move once, then once more, before they mix */
export const SLIDE = { secs: 4, rate: 1.5, drop: 0.4 };                        /* how long the ride is, how much faster than running, levels down for each u */
export const WALL = { wide: 1.5, up: 5, pace: 0.5 };                         /* u from the edge to the far wall, levels up, u a second between the walls (1 s for each jump) */
export const HOLD = 2.6;                                                     /* u ahead of the front runner's place for it that the ninja takes out a star */
const PONDS = 4, RAMP = 2.6;                                                 /* how many ponds there are to practise on; u of ramp up to the first deck (two levels) */
const STEEP = 1.3, CLIMB = 0.35;                                             /* the steepest bridge (levels for each u), and how many levels the trail gains for each u on average */
export const HALF = 0.8;                                                     /* u: half a deck */
const AHEAD = 14, BEHIND = 14, TREE_STEP = 4;                    /* (u: how far ahead of the front runner it is planned, how long it is kept, from tree to tree) */
const HOUSES = [['squirrel-run', 110], ['bear-awake', 190], ['raven', 120], ['bear-peek', 190]];

export const speedAt = (t) => SPEED.start + SPEED.gain * (1 - Math.exp(-t / SPEED.tau)) + SPEED.creep * t;
export const placeAt = (t) => (SPEED.start + SPEED.gain) * t - SPEED.gain * SPEED.tau * (1 - Math.exp(-t / SPEED.tau)) + SPEED.creep * t * t / 2;
export const gapAt = (t) => GAP.least + GAP.extra * Math.exp(-t / GAP.tau);
/* how forgiving the timing is: 1 all through the first world, then slowly down to 0 */
export const easeAt = (t) => Math.exp(-Math.max(0, t - EASY) / HARDER);

/* the one trail everybody runs. A change to anything that moves a thing on it needs a new COURSE: how far people got is kept under it */
export const COURSE = 2;
const courseRng = (s = COURSE * 7) => () => (s = s * 16807 % 2147483647) / 2147483647;

export class Track {
  constructor(rng = courseRng()){
    this.rng = rng;
    this.obstacles = []; this.flags = []; this.trees = [-3, 1]; this.worlds = [];
    this.segs = [];
    this.houses = []; this.strings = []; this.owls = []; this.birds = []; this.leaves = [];
    this.end = 1.4; this.planned = 0; this.made = 0; this.last = []; this.flagT = FLAG.first; this.flagsMade = 0; this.wallIn = 1;
    this._ponds(); this.extend(0);
  }
  /* the start, on the grass: the ponds, then the ramp up */
  _ponds(){
    const seg = (x1, kind, l1 = 0) => { const p = this.segs[this.segs.length - 1]; this.segs.push({ x0: p ? p.x1 : -20, x1, kind, l0: p ? p.l1 : 0, l1 }); };
    for (let n = 0; n < PONDS; n++){
      const t = this.end + gapAt(this.end) + 0.3, o = { move: 'reach', k: 'pond', x: placeAt(t), x1: placeAt(t + SWING_SECS), first: !n, s: [0, 0, 0, 0] };
      seg(o.x, 'ground'); seg(o.x1, 'pond'); this.obstacles.push(o); this.end = t + SWING_SECS;
    }
    const foot = placeAt(this.end + 0.6);
    while (this.trees[this.trees.length - 1] < foot - 3) this.trees.push(this.trees[this.trees.length - 1] + TREE_STEP);
    seg(foot, 'ground'); seg(foot + RAMP, 'ramp', 2); seg(foot + RAMP + 2 * HALF, 'deck', 2);
    this.trees.push(foot + RAMP + HALF); this.low = { x: foot, l: 1 }; this._world(this.end); this.planned = foot; this.end += 1.8; this.flagT += this.end;
  }
  /* plan on to well ahead of x, and forget what is far behind it */
  extend(x){
    while (this.planned < x + AHEAD) this._next();
    const kept = (at) => at > x - BEHIND;
    for (const k of ['obstacles', 'flags', 'segs']) this[k] = this[k].filter(o => kept(o.x1 ?? o.x));
    for (const k of ['strings', 'houses', 'owls']) this[k] = this[k].filter(a => kept(a[0]));
    for (const k of ['trees', 'birds', 'leaves']) this[k] = this[k].filter(kept);
  }
  /* a new world from second t on */
  _world(t){ const n = this.worlds.push(placeAt(t)); this.worldT = t + (WORLD_SECS[n - 1] ?? Infinity); this.worldEnd = placeAt(this.worldT); }
  /* how far through the newest world x is (0 to 1) */
  through(x){ const a = this.worlds[this.worlds.length - 1]; return Math.min(1, Math.max(0, (x - a) / (this.worldEnd - a))); }
  /* which world x is in: 0 the ponds, 1 from the ramp, and so on; in between while one turns into the next (over `over` u) */
  worldAt(x, over = 0){ return this.worlds.reduce((n, at) => n + (over ? Math.min(1, Math.max(0, (x - at) / over + 0.5)) : x >= at), 0); }
  segAt(x){ return this.segs.find(q => x <= q.x1) || this.segs[this.segs.length - 1]; }
  /* how fast the trail's seconds pass with the front runner at x and the last one at `tail`, at speed v */
  rateAt(x, tail, v){
    if (this.segs.some(s => s.kind === 'wall' && x > s.x0 - 1 && tail < s.x1)) return WALL.pace / v;
    const s = this.segAt(x);
    return s.kind === 'slide' ? SLIDE.rate : 1 - 0.15 * (s.l1 - s.l0) / (s.x1 - s.x0);
  }
  levelAt(x){
    const s = this.segAt(x);
    return s.l0 + (s.l1 - s.l0) * Math.min(1, Math.max(0, (x - s.x0) / (s.x1 - s.x0)));
  }
  _pick(list){ return list[Math.floor(this.rng() * list.length)]; }
  _move(){
    if (this.made < OPENING.length) return OPENING[this.made];
    const [a, b] = this.last, r = this.rng(), move = r < 0.42 ? 'jump' : r < 0.77 ? 'duck' : 'reach';
    return move === a && (move === 'reach' || a === b) ? this._move() : move;      /* (never two vines or three of anything in a row) */
  }
  _next(){
    if (this.end >= this.flagT){
      const t = this.end + FLAG.clear;
      this.flags.push({ x: placeAt(t), met: false }); if (t >= this.worldT) this._world(t);
      const a = t + 0.8, b = a + SLIDE.secs * SLIDE.rate;
      this._edge(placeAt(a)); this._deck(placeAt(b) + HALF, 'slide'); this.leaves.push(placeAt(b) + 0.4);
      this.end = b + 0.5; this.flagsMade++; this.flagT = this.end + Math.min(FLAG.most, FLAG.first + FLAG.more * this.flagsMade);
    }
    if (this.flagsMade && --this.wallIn < 0) return this._walls();
    /* (a vine comes a little later: both arms take longer to go up than a hop) */
    const move = this._move(), t = this.end + gapAt(this.end) * (0.85 + 0.3 * this.rng()) + (move === 'reach' ? 0.3 : 0), x = placeAt(t);
    const o = { move, x, first: this.made < 3, s: [0, 0, 0, 0] };
    if (move === 'duck'){ o.k = 'star'; this.end = t; }
    else { o.k = move === 'jump' ? 'hole' : 'vine'; this.end = t + (move === 'jump' ? HOLE_SECS : SWING_SECS); o.x1 = placeAt(this.end); }
    this.obstacles.push(o); this.made++; this.last = [move, this.last[0]]; this.planned = x;
    this._ground(o);
  }
  /* two walls to bounce up between, a while after the first slide and every so often from then on */
  _walls(){
    const t = this.end + gapAt(this.end) + 0.5, x = placeAt(t), step = WALL.wide / 3;
    this._fill(x); this._edge(x); this._deck(x + WALL.wide + HALF, 'wall');
    for (let n = 0; n < 3; n++) this.obstacles.push({ move: 'jump', k: 'wall', n, x: x + n * step, s: [0, 0, 0, 0] });
    this.end = t + WALL.wide / speedAt(t) + 0.3; this.made++; this.last = ['wall', this.last[0]]; this.planned = x + WALL.wide; this.wallIn = 7 + Math.floor(this.rng() * 5);
  }
  /* the ground up to a little before a thing (everything on it is known by then), and a vine's gap with a deck on both sides */
  _ground(o){
    this._fill(o.x);
    if (!o.x1) return;
    this._edge(o.x);
    if (o.k === 'vine') return this._deck(o.x1 + HALF, 'vine');
    const l = this.segs[this.segs.length - 1].l1;
    this.segs.push({ x0: o.x, x1: o.x1, kind: 'hole', l0: l, l1: l }, { x0: o.x1, x1: o.x1 + HALF, kind: 'deck', l0: l, l1: l });
  }
  _fill(x){
    for (;;){
      const tree = Math.max(this.trees[this.trees.length - 1] + TREE_STEP, this.segs[this.segs.length - 1].x1 + 3 * HALF);
      if (tree + HALF >= x - 3.4) return;
      this._deck(tree, 'bridge');
    }
  }
  /* a deck that ends at x: a new one, or the last one made longer or shorter when there is no room for a bridge */
  _edge(x){
    const d = this.segs[this.segs.length - 1];
    if (x - 2 * HALF > d.x1 + 0.5) return this._deck(x - HALF, 'bridge');
    d.x1 = x; if (x - HALF > this.trees[this.trees.length - 1] + 3) this.trees.push(x - HALF);
  }
  _deck(tree, way){
    const from = this.segs[this.segs.length - 1], was = this.trees[this.trees.length - 1], len = tree - HALF - from.x1, most = STEEP * len;
    /* (up and down, but always back up to a slow climb, which starts again from the foot of each slide) */
    const hill = from.l1 < this.low.l + CLIMB * (from.x1 - this.low.x) ? this._pick([1, 2, 3]) : this._pick([-2, -1, -1, 1]);
    const level = from.l1 + (way === 'slide' ? -SLIDE.drop * len : way === 'wall' ? WALL.up : Math.max(-most, Math.min(most, hill)));
    if (way === 'slide') this.low = { x: tree, l: level };
    this.segs.push({ x0: from.x1, x1: tree - HALF, kind: way, l0: from.l1, l1: level }, { x0: tree - HALF, x1: tree + HALF, kind: 'deck', l0: level, l1: level });
    this.trees.push(tree);
    if (way !== 'bridge') return;
    const n = this.trees.length + this.made, r = this.rng();
    if (r < 0.6 && tree - was > 3) this.strings.push([was, tree]);
    if (r < 0.35) this.houses.push([tree, ...HOUSES[n % HOUSES.length]]); else if (r > 0.85) this.owls.push([tree]);
    if (this.rng() < 0.4) this.birds.push(tree - 1.8);
    if (this.rng() < 0.2) this.leaves.push(tree);
  }
}

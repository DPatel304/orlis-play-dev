/* Ninja Course's endless trail, made up as the runners go (plain data and pure functions: no canvas, no body). Distances are in u (stages.js draws one as PXU pixels).

   THE PACE. The trail pulls everyone along at the same speed, which never stops growing: `placeAt(t)` is how far the front runner is after t seconds, so a thing planned for
   second t stands at placeAt(t). `gapAt(t)` is the time from one thing to the next: about 2 s at the start, 1 s after a minute, and it keeps shrinking, so every run ends.

   THE THINGS IN THE WAY, each with its move: { move, k (what is drawn), x, s: [what became of it for each seat] }
     'jump'   a log, a stump, a hurdle or a cone, or a low arc of water
     'duck'   a padded bar on the rope, or a high spray of water
     'reach'  a gap from x to x1, crossed on a vine
   Flags stand between them, further and further apart.

   THE GROUND. Decks round trees, joined by rope bridges that go up and down a level, or by a vine's gap; `ropes` are the spans the bars hang from. The rest is sights to run past. */
export const SPEED = { start: 1.3, gain: 0.9, tau: 50, creep: 0.004 };       /* u a second: 1.3 at GO, about 2.2 after a minute, 2.6 after two */
export const GAP = { least: 0.6, extra: 1.5, tau: 45 };                      /* seconds between two things */
export const HEARTS = 3;                                                     /* a child's hearts at GO, and the most they can have */
const SWING_SECS = 1.1;
const FLAG = { first: 20, more: 5, clear: 0.9 };                             /* seconds to the first flag; each one after takes `more` longer; the clear run on both sides of it */
const OPENING = ['jump', 'duck', 'reach', 'jump', 'duck', 'reach'];          /* each move once, then once more, before they mix */
const AHEAD = 14, BEHIND = 14, TREE_STEP = 4, HALF = 0.8;                    /* (u: how far ahead of the front runner it is planned, how long it is kept, from tree to tree, half a deck) */
const HOUSES = [['squirrel-run', 110], ['bear-awake', 190], ['raven', 120], ['bear-peek', 190]];

export const speedAt = (t) => SPEED.start + SPEED.gain * (1 - Math.exp(-t / SPEED.tau)) + SPEED.creep * t;
export const placeAt = (t) => (SPEED.start + SPEED.gain) * t - SPEED.gain * SPEED.tau * (1 - Math.exp(-t / SPEED.tau)) + SPEED.creep * t * t / 2;
export const gapAt = (t) => GAP.least + GAP.extra * Math.exp(-t / GAP.tau);

export class Track {
  constructor(rng = Math.random){
    this.rng = rng;
    this.obstacles = []; this.flags = []; this.ropes = []; this.trees = [1];
    this.segs = [{ x0: -20, x1: 1 + HALF, kind: 'deck', l0: 0, l1: 0 }];
    this.houses = []; this.strings = []; this.owls = []; this.birds = []; this.leaves = [];
    this.end = 1.4; this.planned = 0; this.made = 0; this.last = []; this.flagT = FLAG.first; this.flagsMade = 0;
    this.extend(0);
  }
  /* plan on to well ahead of x, and forget what is far behind it */
  extend(x){
    while (this.planned < x + AHEAD) this._next();
    const kept = (at) => at > x - BEHIND;
    for (const k of ['obstacles', 'flags', 'segs']) this[k] = this[k].filter(o => kept(o.x1 ?? o.x));
    for (const k of ['ropes', 'strings', 'houses', 'owls']) this[k] = this[k].filter(a => kept(a[0]));
    for (const k of ['trees', 'birds', 'leaves']) this[k] = this[k].filter(kept);
  }
  levelAt(x){
    const s = this.segs.find(q => x <= q.x1) || this.segs[this.segs.length - 1];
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
      this.flags.push({ x: placeAt(t), met: false });
      this.end = t; this.flagsMade++; this.flagT = t + FLAG.first + FLAG.more * this.flagsMade;
    }
    /* (a vine comes a little later: both arms take longer to go up than a hop, and its deck needs the room) */
    const move = this._move(), t = this.end + gapAt(this.end) * (0.85 + 0.3 * this.rng()) + (move === 'reach' ? 0.3 : 0), x = placeAt(t), late = t > 30 && this.rng() < 0.3;
    const o = { move, x, s: [0, 0, 0, 0] };
    if (move === 'reach'){ o.k = 'vine'; o.x1 = placeAt(t + SWING_SECS); this.end = t + SWING_SECS; }
    else {
      this.end = t;
      if (move === 'jump'){ o.k = late ? 'arc' : 'hurdle'; o.variant = Math.floor(this.rng() * 5); }
      else { o.k = late ? 'spray' : 'noodle'; o.off = this.rng(); }
    }
    this.obstacles.push(o); this.made++; this.last = [move, this.last[0]]; this.planned = x;
    this._ground(o);
  }
  /* the ground up to a little before a thing (everything on it is known by then), and a vine's gap with a deck on both sides */
  _ground(o){
    const lastTree = () => this.trees[this.trees.length - 1];
    while (lastTree() + TREE_STEP + HALF < o.x - 3.4) this._deck(lastTree() + TREE_STEP, 'bridge');
    if (o.move === 'reach'){ this._deck(o.x - HALF, 'bridge'); this._deck(o.x1 + HALF, 'vine'); }
  }
  _deck(tree, way){
    const from = this.segs[this.segs.length - 1], was = this.trees[this.trees.length - 1], level = way === 'vine' ? from.l1 : Math.min(2, Math.max(0, from.l1 + this._pick([-1, 0, 1])));
    this.segs.push({ x0: from.x1, x1: tree - HALF, kind: way, l0: from.l1, l1: level }, { x0: tree - HALF, x1: tree + HALF, kind: 'deck', l0: level, l1: level });
    this.trees.push(tree);
    if (way === 'vine') return;
    const n = this.trees.length + this.made, r = this.rng();
    if (this.obstacles.some(o => o.k === 'noodle' && o.x > was && o.x < tree)) this.ropes.push([was, tree]);
    else if (r < 0.6 && tree - was > 3) this.strings.push([was, tree]);
    if (r < 0.35) this.houses.push([tree, ...HOUSES[n % HOUSES.length]]); else if (r > 0.85) this.owls.push([tree]);
    if (this.rng() < 0.4) this.birds.push(tree - 1.8);
    if (this.rng() < 0.2) this.leaves.push(tree);
  }
}

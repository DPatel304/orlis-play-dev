/* How the rope goes round: a new plan every round, made here. A TURN is one trip of the rope from under the feet, up behind, over the heads and down in front to the feet again (or all of that
   the other way round). Turns get quicker as the round goes on, and from TRICKS on some of them try to fool everybody:
     hang  the rope stops high over the heads, trembling, then drops in no time
     slow  it comes down, all but stops just before the feet, then flicks through
     back  it comes most of the way down, thinks better of it, and goes back over to come from the other side; the robots turn that way from then on */
export const ROUND = 90, FINALE = 75;
export const FIRST = 4, LAST = 87.5, TRICKS = [[18, 'hang'], [27, 'slow'], [36, 'back']];      /* (the first time each trick is met; after the last, any of them) */
export const GOLDEN = [26, 43, 65, LAST];
const TAU = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k;
const seeded = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/* at time t: seconds a plain turn takes (never under two: a jump, a landing and a breath, 0070), and how many of them are the way down, which gets quicker still */
const grown = (t) => Math.min(1, Math.max(0, t - 8) / 70);
export const pace = (t) => mix(3.3, 2.05, grown(t)), fall = (t) => mix(1.5, 0.6, grown(t));

/* The keys of a turn that starts at `from`: [seconds since then, how far round (0 .. TAU, the feet to the feet)]. `ease` keys are ones the rope comes to rest at. */
function keysOf(kind, p, down, rnd){
  const top = Math.PI;
  if (kind === 'hang'){ const wait = 0.8 + rnd() * 1.1; return [[0, 0], [p * 0.42, top, 'ease'], [p * 0.42 + wait, top + 0.04, 'ease'], [p * 0.42 + wait + mix(0.55, 0.42, rnd()), TAU]]; }
  if (kind === 'slow'){ const creep = 0.7 + rnd() * 0.6; return [[0, 0], [p * 0.72, TAU * 0.76], [p * 0.72 + creep, TAU * 0.83], [p * 0.72 + creep + 0.32, TAU]]; }
  if (kind === 'back') return [[0, 0], [p * 0.75, TAU * 0.78, 'ease'], [p * 0.75 + Math.max(1.05, p * 0.62), 0]];
  return [[0, 0], [down, top * 0.92], [p - down, top * 1.04], [p, TAU]];
}
/* the round's turns, in order: { from, t (when it is under the feet), kind, gold, dir (1: down in front), keys, drop (when it starts its last way down) } */
export function plan(seed){
  const rnd = seeded(seed), turns = [{ from: 0, t: FIRST, kind: 'plain', dir: 1, keys: [[0, Math.PI], [FIRST - 1.3, Math.PI, 'ease'], [FIRST, TAU]], drop: FIRST - 1.3 }], met = [...TRICKS];
  for (let last = turns[0], calm = 0; ;){
    let kind = 'plain'; const from = last.t, p = pace(from), down = fall(from);
    if (met.length && from >= met[0][0]) kind = met.shift()[1];
    else if (!met.length && (calm > 2 || rnd() < mix(0.4, 0.6, from / ROUND))){ const others = ['hang', 'slow', 'back'].filter(k => k !== last.kind); kind = others[Math.floor(rnd() * others.length)]; }
    calm = kind === 'plain' ? calm + 1 : 0;
    const keys = keysOf(kind, p, down, rnd), secs = keys.at(-1)[0]; if (from + secs > LAST) break;
    /* (a turn that goes back comes down on the side it went up) */
    turns.push(last = { from, t: from + secs, kind, dir: turns.at(-1).next || turns.at(-1).dir, keys, drop: from + keys.at(-2)[0] });
    if (kind === 'back') last.next = -last.dir;
  }
  for (const at of GOLDEN) turns.reduce((a, b) => Math.abs(b.t - at) < Math.abs(a.t - at) ? b : a).gold = true;
  return turns;
}
/* Where the rope is at time t: 0 under the feet, 0 to PI in front of everyone, 0 to -PI behind them, PI either way over their heads. */
export function ropeAt(turns, t){
  const turn = turns.find(o => t < o.t);
  if (!turn){ const last = turns.at(-1), k = Math.min(1, (t - last.t) / 0.9); return -(last.next || last.dir) * Math.PI * (1 - (1 - k) ** 2); }      /* (the last one done: up and over, to rest) */
  const s = t - turn.from, n = Math.max(1, turn.keys.findIndex(k => s < k[0])), [t0, a, rest0] = turn.keys[n - 1], [t1, b, rest1] = turn.keys[n], u = (s - t0) / (t1 - t0);
  const k = rest0 && rest1 ? u * u * (3 - 2 * u) : rest0 ? u ** 1.6 : rest1 ? 1 - (1 - u) ** 1.6 : u, round = mix(a, b, k);
  return turn.dir * (round > Math.PI ? TAU - round : -round);
}

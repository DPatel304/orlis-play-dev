/* Turn waits: how long each child waits between their turns in Big Swing and Tumble Town, with pretend players (not a test; it changes no game code).

     cd app && node --import ./test/harness/register.mjs tools/turn-waits.mjs            # 1 to 4 children, both games, eager and typical children
     node --import ./test/harness/register.mjs tools/turn-waits.mjs --games big-swing --kids 4 --seeds 1,2,3

   For each child: the wait before their first turn, and the longest wait between the end of one of their turns and the start of the next.
   "eager": a child who does every move at once (Big Swing: swings right on time). "typical": a child who takes a moment to start each move
   (Tumble Town: about 1.5 s late into each stage, crank and run at full once going) and whose swings are a bit early or late (Big Swing: +-0.45 s, some misses). */
import { pose } from '../src/tracking/pose.js';
import bigSwing from '../src/games/big-swing/game.js';
import tumble from '../src/games/tumble-town/game.js';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const GAMES = String(opt('games', 'big-swing,tumble-town')).split(',');
const KIDS = String(opt('kids', '1,2,3,4')).split(',').map(Number);
const SEEDS = String(opt('seeds', '1,2,3')).split(',').map(Number);
const KINDS = String(opt('kinds', 'eager,typical')).split(',');
const DT = 1 / 30, W = 1920, H = 1080, SW = 0.12;
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function lm(cx, { off = 0.8, up = false, l = null, r = null, lift = 0, lean = 0, hop = 0 } = {}){
  const m = Array.from({ length: 33 }, () => ({ x: cx, y: 0.5 - hop, v: 1 })), sx = cx + lean * SW, y = (v) => v - hop;
  m[0] = { x: sx, y: y(0.3), v: 1 };
  m[11] = { x: sx - SW / 2, y: y(0.4), v: 1 }; m[12] = { x: sx + SW / 2, y: y(0.4), v: 1 };
  m[23] = { x: cx - SW / 3, y: y(0.62), v: 1 }; m[24] = { x: cx + SW / 3, y: y(0.62), v: 1 };
  const ll = Math.max(0, -lift) * 0.07, rl = Math.max(0, lift) * 0.07;
  m[25] = { x: cx - SW / 3, y: y(0.78 - ll), v: 1 }; m[26] = { x: cx + SW / 3, y: y(0.78 - rl), v: 1 };
  m[27] = { x: cx - SW / 3, y: y(0.93 - ll * 1.4), v: 1 }; m[28] = { x: cx + SW / 3, y: y(0.93 - rl * 1.4), v: 1 };
  if (up){ m[15] = { x: sx - 0.05, y: y(0.15), v: 1 }; m[16] = { x: sx + 0.05, y: y(0.15), v: 1 }; }
  else if (l){ m[15] = { ...l, v: 1 }; m[16] = { ...r, v: 1 }; }
  else { m[15] = { x: cx + off * SW - 0.02, y: y(0.55), v: 1 }; m[16] = { x: cx + off * SW + 0.02, y: y(0.55), v: 1 }; }
  return m;
}
function seat(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.22;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3; p.lm = i < n ? lm(x) : null;
    p.hands.left = { x, y: 0.55, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x, y: 0.55, vx: 0, vy: 0, speed: 0 };
  });
}

/* each game: who is up now (or null), and how the pretend children move */
const PLAY = {
  'big-swing': {
    make: (n) => bigSwing.create(n),
    up: (g) => g.batter,
    move(g, i, kind, R){
      const p = pose.players[i], b = g.nextBall(i);
      if (b && b !== this.aim?.b){ this.aim = { b, off: kind === 'eager' ? 0 : (R() - 0.5) * 0.9 }; }
      const go = !!b && this.aim && g.t >= b.tA + this.aim.off - 0.15 && g.t < b.tA + this.aim.off + 0.15;
      p.lm = lm(p.centre.x, { off: go ? -0.9 : 0.8 });
    }
  },
  'tumble-town': {
    make: (n, seed) => tumble.create(n, { tier: 4, seed, steady: true }),
    up: (g) => g.upSeat(),
    move(g, i, kind){
      const p = pose.players[i], x = p.centre.x;
      let what = null;
      if (g.shot){      /* (everybody winds, 2026-12-24) */
        const late = kind === 'typical' ? 1.5 : 0, s = g.shot;
        if (s.pt >= late) what = { crank: 'crank', run: 'run', arms: 'up', fly: null, crash: null }[s.phase] || null;
      }
      if (what === 'crank'){
        const a = g.t * Math.PI * 2 * 1.6, l = { x: x + 0.035 * Math.cos(a), y: 0.5 + 0.06 * Math.sin(a) }, r = { x: x - 0.035 * Math.cos(a), y: 0.5 - 0.06 * Math.sin(a) };
        p.hands.left = { ...l, vx: 0, vy: 0, speed: 0.5 }; p.hands.right = { ...r, vx: 0, vy: 0, speed: 0.5 }; p.lm = lm(x, { l, r });
      } else {
        p.hands.left = { x: x - 0.05, y: 0.6, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + 0.05, y: 0.6, vx: 0, vy: 0, speed: 0 };
        p.lm = lm(x, { up: what === 'up', lift: what === 'run' ? Math.sin(g.t * Math.PI * 3.2) : 0 });
      }
    }
  }
};

function round(id, n, kind, seed){
  seat(n); const P = Object.create(PLAY[id]), g = P.make(n, seed), R = rng(seed * 101 + n);
  const spans = Array.from({ length: n }, () => []); let cur = null;
  while (!g.over && g.t < 1800){
    for (let i = 0; i < n; i++) P.move(g, i, kind, R);
    g.step(DT, W, H);
    const u = P.up(g);
    if (u !== (cur && cur.i)){ if (cur) cur.end = g.t; cur = u == null ? null : { i: u, start: g.t, end: null }; if (cur) spans[u].push(cur); }
  }
  if (cur) cur.end = g.t;
  const per = spans.map(s => ({ first: s.length ? s[0].start : null, longest: Math.max(0, ...s.slice(1).map((x, k) => x.start - s[k].end)), turns: s.length }));
  return { len: g.t, per, firstLast: Math.max(...per.map(p => p.first ?? 0)), longest: Math.max(...per.map(p => p.longest)) };
}

const f = (x) => Math.round(x);
console.log('game         kids kind     round s  last child\'s first turn s  longest wait between turns s   (mean over seeds, [min-max])');
for (const id of GAMES) for (const n of KIDS) for (const kind of KINDS){
  const rs = SEEDS.map(s => round(id, n, kind, s));
  const m = (k) => { const v = rs.map(r => r[k]); return `${f(v.reduce((a, b) => a + b, 0) / v.length)} [${f(Math.min(...v))}-${f(Math.max(...v))}]`; };
  console.log(`${id.padEnd(12)} ${n}    ${kind.padEnd(8)} ${m('len').padEnd(16)} ${m('firstLast').padEnd(27)} ${m('longest')}`);
}

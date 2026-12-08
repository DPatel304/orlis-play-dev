/* Tumble Town: a Labs versus game in a candy town. Each shot powers up in stages: cranking the arms fills the spin bar, running on the spot (from 0:15) fills the
   speed bar and rolls the crane forward, both arms up lets the jawbreaker go (from 30 s after the run came in; before that, and if nobody does, it goes by itself);
   every shot tumbles at least one building (a child who does nothing still gets a shot), more power makes a longer chain, golden cupcakes burst for a bonus, two
   or more children take even turns and only the child who is up is read, every child gets the finale's points, every lineup's round meets the pacing rules and
   every stage draws for one to four. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { timeline, ROUND, STAGES, FINALE, RUN_FROM, ARMS_GAP, shotsFor, shotPlan, wordsFor, POINTS, FIN } from '../src/games/tumble-town.js';
import { makeCity, FOOTPRINTS, LOOKS } from '../src/kit2d/tumble-town.js';
import { checkTimeline } from '../src/games/pacing.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, SW = 0.12;
/* a body: shoulders SW wide at x cx; hands wherever `l`, `r` put them; `up` raises both wrists over the head; `lift` -1..1 raises the left (-) or right (+) knee */
function lmFor(cx, { up = false, l = null, r = null, lift = 0 } = {}){
  const lm = Array.from({ length: 33 }, () => ({ x: cx, y: 0.5, v: 1 }));
  lm[0] = { x: cx, y: 0.3, v: 1 };
  lm[11] = { x: cx - SW / 2, y: 0.4, v: 1 }; lm[12] = { x: cx + SW / 2, y: 0.4, v: 1 };
  lm[23] = { x: cx - SW / 3, y: 0.62, v: 1 }; lm[24] = { x: cx + SW / 3, y: 0.62, v: 1 };
  const ll = Math.max(0, -lift) * 0.07, rl = Math.max(0, lift) * 0.07;
  lm[25] = { x: cx - SW / 3, y: 0.78 - ll, v: 1 }; lm[26] = { x: cx + SW / 3, y: 0.78 - rl, v: 1 };
  lm[27] = { x: cx - SW / 3, y: 0.93 - ll * 1.4, v: 1 }; lm[28] = { x: cx + SW / 3, y: 0.93 - rl * 1.4, v: 1 };
  lm[15] = up ? { x: cx - 0.05, y: 0.15, v: 1 } : { x: l ? l.x : cx - 0.05, y: l ? l.y : 0.6, v: 1 };
  lm[16] = up ? { x: cx + 0.05, y: 0.15, v: 1 } : { x: r ? r.x : cx + 0.05, y: r ? r.y : 0.6, v: 1 };
  return lm;
}
function players(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.22;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3; p.lm = i < n ? lmFor(x) : null;
    p.hands.left = { x: x - 0.05, y: 0.6, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + 0.05, y: 0.6, vx: 0, vy: 0, speed: 0 };
  });
}
/* run the round to `until`; does(i, g) says what seat i does now: 'crank', 'run', 'up' or nothing */
function run(g, until, does = () => null){
  while (g.t < until){
    pose.players.forEach((p, i) => {
      if (i >= g.players || !p.present) return;
      const what = does(i, g), x = p.centre.x;
      if (what === 'crank'){
        const a = g.t * Math.PI * 2 * 1.6, l = { x: x + 0.035 * Math.cos(a), y: 0.5 + 0.06 * Math.sin(a) }, r = { x: x - 0.035 * Math.cos(a), y: 0.5 - 0.06 * Math.sin(a) };
        p.hands.left = { ...l, vx: 0, vy: 0, speed: 0.5 }; p.hands.right = { ...r, vx: 0, vy: 0, speed: 0.5 }; p.lm = lmFor(x, { l, r });
      } else {
        p.hands.left = { x: x - 0.05, y: 0.6, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + 0.05, y: 0.6, vx: 0, vy: 0, speed: 0 };
        p.lm = lmFor(x, { up: what === 'up', lift: what === 'run' ? Math.sin(g.t * Math.PI * 3.2) : 0 });
      }
    });
    g.step(DT, W, H);
  }
}
/* the usual eager child: does whatever the shot's stage asks for while it is their shot (everybody's in the finale) */
const eager = (who = () => true) => (i, g) => {
  if (!who(i) || !(g.upSeat() === i || (g.shot && g.shot.finale))) return null;
  return { crank: 'crank', run: 'run', arms: 'up' }[g.phase()] || null;
};
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' || k === 'height' ? 10 : k === 'canvas' ? null : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };

test('it is a Labs game, not on Home, a 90 s versus round with no "!" in its name and no hand dots', () => {
  assert.ok(LABS.some(g => g.id === 'tumble-town')); assert.ok(!GAMES.some(g => g.id === 'tumble-town'));
  assert.equal(game.secs, 90); assert.equal(ROUND, 90); assert.deepEqual(game.moods, ['move', 'versus']);
  assert.ok(!/!/.test(game.name)); assert.equal(game.noHands, true); assert.deepEqual(game.moves, ['scrub', 'run', 'reach']);
});

test('every lineup\'s round meets the pacing rules: cranking first, running from 0:15, arms up 30 s later', () => {
  for (const n of [1, 2, 3, 4]){
    const tl = timeline(n), r = checkTimeline(tl);
    assert.ok(r.ok !== false && !(r.fails && r.fails.length), `${n}: ` + JSON.stringify(r.fails || r).slice(0, 400));
    assert.deepEqual(tl.moves, { main: 'scrub', extra: ['run', 'reach'] });
    const first = (m) => tl.moments.find(x => x.move === m && x.kind === 'action').t;
    assert.ok(first('scrub') < 15 && first('run') >= RUN_FROM && first('reach') >= first('run') + ARMS_GAP, `${n}: ${first('run')} ${first('reach')}`);
  }
  assert.equal(STAGES[3], FINALE);
});

test('the shots are shared evenly, the first is cranking only, the later ones crank then run, all let go before the finale', () => {
  assert.deepEqual([1, 2, 3, 4].map(shotsFor), [5, 6, 6, 4]);
  for (const n of [1, 2, 3, 4]){
    const { shots } = shotPlan(n); assert.equal(shots.length % n, 0);
    assert.ok(!shots[0].run && shots.slice(1).every(s => s.run && s.cEnd > s.T && s.rEnd > s.cEnd && s.go >= s.rEnd), `${n}`);
    assert.ok(shots[shots.length - 1].go <= FINALE - 4, `${n}: ${shots[shots.length - 1].go}`);
    /* the work of a shot is about ten seconds of all-out effort (more when four share the round) */
    for (const s of shots) assert.ok(s.go - s.T >= 7 && s.go - s.T <= 16, `${n}: ${s.go - s.T}`);
  }
  const w = wordsFor(shotPlan(1)).map(x => x.text); assert.ok(w.includes('Run on the spot!') && w.includes('Arms up!'));
});

test('standing still the jawbreaker still goes and every shot tumbles something (nothing is ever lost); cranking and running fill the bars', () => {
  players(1); const still = game.create(1); run(still, FINALE - 0.5);
  assert.equal(still.shots[0], 5); assert.ok(still.toppled[0] >= 5, `still: ${still.toppled[0]}`); assert.ok(still.score[0] > 0);
  players(1); const busy = game.create(1); run(busy, 8, eager());
  assert.ok(busy.spin() > 0.5, `spin ${busy.spin()}`);
  const s1 = shotPlan(1).shots[1]; run(busy, s1.rEnd - 0.1, eager());
  assert.ok(busy.speed() > 0.5, `speed ${busy.speed()}`); assert.ok(busy.dolly > 20, `dolly ${busy.dolly}`);
});

test('before the arms come in the jawbreaker goes by itself; after, arms up lets it go and waiting lets it go at the end', () => {
  const plan = shotPlan(1), k = plan.shots.findIndex(s => s.arms), s = plan.shots[k];
  players(1); const g = game.create(1); run(g, s.rEnd + 0.6, eager());
  assert.equal(g.shot.k, k); assert.equal(g.shot.how, 'arms'); assert.ok(g.shot.rollAt < s.go - 0.3);
  players(1); const h = game.create(1); run(h, s.go + 0.2, (i, gg) => (gg.phase() === 'arms' ? null : eager()(i, gg)));
  assert.equal(h.shot.k, k); assert.equal(h.shot.how, 'time');
  players(1); const e = game.create(1); run(e, plan.shots[1].go + 0.2, eager());
  assert.equal(e.shot.how, 'auto');
});

test('more power makes a longer chain', () => {
  players(1); const still = game.create(1), busy = game.create(1);
  run(still, ROUND - 0.1); run(busy, ROUND - 0.1, eager());
  assert.ok(busy.score[0] > still.score[0] * 1.2, `busy ${busy.score[0]} vs still ${still.score[0]}`);
  assert.ok(busy.toppled[0] > still.toppled[0], `${busy.toppled[0]} vs ${still.toppled[0]}`);
});

test('from 0:50 every block has a golden cupcake, the finale has the Candy Castle, and every building is a candy look', () => {
  const c0 = makeCity(3), c1 = makeCity(3, { gold: true }), c2 = makeCity(3, { tower: true });
  assert.ok(!c0.some(b => b.gold)); assert.equal(c1.filter(b => b.gold).length, 1); assert.ok(c2.some(b => b.tower && b.castle));
  for (let seed = 1; seed < 30; seed++) for (const b of makeCity(seed, { gold: seed % 2 === 0 })){ assert.ok(LOOKS[b.look], b.look); for (const t of b.tiers) assert.ok(!t[2] || LOOKS[t[2]], t[2]); }
  assert.ok(makeCity(5).length <= FOOTPRINTS.length && makeCity(5).every(b => b.h > 0));
  assert.ok(POINTS.gold > POINTS.building);
});

test('turns: the shots are even, the bench is not read, only the child who is up fills the bars', () => {
  for (const n of [2, 3, 4]){
    players(n); const g = game.create(n); run(g, FINALE - 0.5, eager());
    const shots = g.shots.slice(0, n); assert.ok(shots.every(x => x === shots[0]), `${n}: ${shots}`);
    assert.equal(shots[0] * n, shotsFor(n));
  }
  /* seat 1 cranks and runs all the time; while seat 0 is up (and does nothing) the bars do not fill */
  players(2); const g = game.create(2); let worst = 0;
  while (g.t < 26){ run(g, g.t + 0.1, (i, gg) => (i === 1 ? (gg.phase() === 'run' ? 'run' : 'crank') : null)); if (g.upSeat() === 0 && (g.phase() === 'crank' || g.phase() === 'run')) worst = Math.max(worst, g.spin(), g.shot.hasRun ? g.speed() : 0); }
  assert.equal(worst, 0);
});

test('the finale is everybody: cranking, running and arms up together, every child gets its points, and the round has a winner', () => {
  players(3); const g = game.create(3);
  run(g, FINALE - 0.2, eager((i) => i !== 2));
  const before = g.score.slice(0, 3);
  run(g, FIN.runTo - 0.2, eager()); assert.ok(g.shot.finale && g.spin() > 0.5 && g.speed() > 0.3, `${g.spin()} ${g.speed()}`);
  run(g, ROUND, eager());
  const gained = g.score.slice(0, 3).map((x, i) => x - before[i]);
  assert.ok(gained[0] > 0 && gained.every(x => x === gained[0]), `finale ${gained}`);
  assert.equal(g.tally().length, 3); const w = g.winner(); assert.ok(w === -1 || (w >= 0 && w < 3));
  assert.ok(g.over);
});

test('it draws in every stage for one to four children, and after the round as the results backdrop', () => {
  for (const n of [1, 2, 3, 4]){
    players(n); const g = game.create(n), c = canvas();
    g.draw(c, W, H);
    for (const t of [3, 8, 12, 17, 22, 27, 33, 40, 52, 56, 61, 70, 76, 80, 84, 86, 89]){ run(g, t, eager()); g.draw(c, W, H); g.card(); g.hud(); }
    run(g, ROUND + 0.1, eager()); g.finish(W, H); g.holdStep(DT, W, H); g.resultsView(true); g.draw(c, W, H); g.resultsView(false);
  }
});

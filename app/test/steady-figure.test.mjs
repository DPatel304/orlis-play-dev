import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, L } from '../src/tracking/pose.js';
import { figurePose } from '../src/toolbox/avatar-art.js';
import { standLandmarks } from '../src/games/results-stage.js';
import { mulberry32 } from '../tools/playtest/rig.mjs';
import { figure as synth } from './harness/synth-frames.mjs';

/* A Cubo that copies a child must not twitch when the camera only half sees them (the owner, 2026-12-29: "cubo acts jerky when he is tracking
   players", on a laptop): a joint half in view comes and goes many times a second, and what is drawn from it may not. Synthetic bodies through the real tracker. */
const W = 1920, H = 1080, LEGS = [25, 26, 27, 28];

/* The figure drawn 60 a second for 6 s: a child swaying, or (sway 0) still, whose joints `dim` are seen with a visibility that wanders about `v`. */
function drive({ dim = [], v = 0.32, sway = 0.05, wander = 0.15, arm = null } = {}){
  const r = mulberry32(3), p = pose.players[0], clock = pose.clock, out = [];
  Object.assign(p, { present: true, lostFor: 0, lm: null, filt: null, seg: null, steady: null, calm: null, clm: null, at: null, palm: null });
  let now = 0; pose.clock = () => now;
  try {
    for (let i = 0; i < 360; i++){
      const t = i / 60; now = t * 1000;
      if (i % 2 === 0){
        const x = 0.5 + sway * Math.sin(t * 2), lm = synth(x, 0.5, 0.2, { v: 0.95 });
        for (const k of LEGS) lm[k].x += (0.5 - x) * (k > 26 ? 1 : 0.5);                  /* (the feet stay where they are) */
        for (const k of dim) lm[k].v = v + (r() - 0.5) * 2 * wander;
        if (arm) arm(lm, t);
        pose._apply(p, lm, 1 / 30);
      }
      pose.at(now);
      if (t > 2) out.push(figurePose(standLandmarks(p.clm, W, H, 960, 1000, 400), W, H));
    }
  } finally { pose.clock = clock; p.present = false; p.lm = null; }
  return out;
}
/* the biggest change from one drawn frame to the next: of a limb's angle (degrees), and of the body's place or size (px) */
const limbs = (q) => [...q.legs, ...q.arms].flatMap(l => [l.a1, l.a2]);
const worst = (run) => run.slice(1).reduce((w, q, i) => ({
  turn: Math.max(w.turn, ...limbs(q).map((a, k) => { const d = Math.abs(a - limbs(run[i])[k]) % 360; return Math.min(d, 360 - d); })),
  move: Math.max(w.move, Math.abs(q.oy - run[i].oy), Math.abs(q.S - run[i].S)) }), { turn: 0, move: 0 });

test('legs half in view do not make the figure twitch', () => {
  const seen = worst(drive()), half = worst(drive({ dim: LEGS }));
  assert.ok(half.turn < seen.turn + 2, `a limb turns at most ${half.turn.toFixed(1)} degrees in a frame (${seen.turn.toFixed(1)} with the legs in full view)`);
  assert.ok(half.move < 4, `and the body moves or grows at most ${half.move.toFixed(1)} px in a frame`);
});

test('nor do hips, a head or arms half in view', () => {
  for (const dim of [[23, 24], [0, 2, 5], [13, 14, 15, 16]]){
    const w = worst(drive({ dim, sway: 0 }));
    assert.ok(w.turn < 6 && w.move < 6, `joints ${dim}: ${w.turn.toFixed(1)} degrees, ${w.move.toFixed(1)} px`);
  }
});

test('a body in full view is posed just as the camera sees it, and a quick arm is followed', () => {
  const run = drive({ sway: 0, arm: (lm, t) => { const s = lm[L.R_SHOULDER], a = Math.PI / 2 + Math.sin(t * 6); lm[L.R_ELBOW] = { x: s.x + Math.sin(a) * 0.06, y: s.y + Math.cos(a) * 0.1, z: 0, v: 0.95 }; } });
  const a = run.map(q => q.arms[1].a1);
  assert.ok(Math.max(...a) - Math.min(...a) > 80, 'the arm swings ' + (Math.max(...a) - Math.min(...a)).toFixed(0) + ' degrees');
});

test('joints nobody can see are drawn hanging straight, and a figure without shoulders is not drawn', () => {
  const lm = synth(0.5, 0.5, 0.2, { v: 0.95 });
  for (const k of [13, 14, 15, 16, ...LEGS]) lm[k] = { x: Math.random(), y: Math.random(), v: 0.05 };
  assert.ok(limbs(figurePose(lm, W, H)).every(a => Math.abs(a) < 1e-9));
  assert.equal(figurePose(null, W, H), null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, L, MAX_PLAYERS, PLAYER_COLORS } from '../src/tracking/pose.js';
import { GAMES } from '../src/games/index.js';
import lastKnownPosition, { story } from '../src/games/last-known-position/game.js';
/* The play itself, without the captain's scenes. */
story.on = false;
import popParty from '../src/games/pop-party/game.js';
import { RUN } from '../src/games/last-known-position/art.js';
import { standIn } from '../src/games/moon-art.js';

const W = 1920, H = 1080, DT = 1 / 60;
const run = (inst, secs, each) => { for (let i = 0; i < Math.round(secs / DT); i++){ if (each) each(i * DT); inst.step(DT, W, H); } };
const XS = [0.2, 0.4, 0.6, 0.8];

/* n children standing in a row across the room, hands at their sides. */
function row(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    p.present = i < n;
    const x = XS[i];
    p.lm = i < n ? standIn(x) : null;
    p.centre = { x, y: 0.6 }; p.scale = 0.25;
    p.hands.left = { x: x - 0.03, y: 0.6, vx: 0, vy: 0, speed: 0 };
    p.hands.right = { x: x + 0.03, y: 0.6, vx: 0, vy: 0, speed: 0 };
  });
}
test.afterEach(() => row(0));

test('there are four players, each in their own colour', () => {
  assert.equal(MAX_PLAYERS, 4);
  assert.equal(pose.players.length, 4);
  assert.equal(new Set(PLAYER_COLORS).size, 4);
});

test('every game runs a while with four children and draws them', () => {
  row(4);
  const c = new Proxy({}, { get: (_, k) => k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} }) : k === 'measureText' ? () => ({ width: 10 }) : k === 'getTransform' ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) : () => {}, set: () => true });
  for (const g of GAMES.filter(x => x.id !== 'tiny-dash')){   /* (Tiny Dash draws with Path2D, which this bare canvas lacks: tiny-dash*.test.mjs play it) */
    const inst = g.create(4);
    run(inst, 5);
    inst.draw(c, W, H);
    assert.ok(!inst.over, `${g.id} still going`);
  }
});

test('Last Known Position: four crew share the corridor, and each can lean round debris', () => {
  row(4);
  const inst = lastKnownPosition.create(4);
  inst.things = [];
  run(inst, 1);
  const xs = inst.crew.map(r => r.x);
  for (let k = 1; k < 4; k++) assert.ok(xs[k] > xs[k - 1] + 0.3, `spread out: ${xs.map(x => x.toFixed(2))}`);
  /* Debris right in front of the third; they lean away from it. */
  const home = inst._home(2);
  inst.things.push({ kind: 'blocker', d: inst.z + RUN + inst.speed * 0.8, a: home - 0.08, b: home + 0.08, seed: 1 });
  const lm = standIn(XS[2]);
  lm[L.L_SHOULDER] = { ...lm[L.L_SHOULDER], x: lm[L.L_SHOULDER].x + 0.03 }; lm[L.R_SHOULDER] = { ...lm[L.R_SHOULDER], x: lm[L.R_SHOULDER].x + 0.03 };
  pose.players[2].lm = lm;
  run(inst, 1.5);
  assert.equal(inst.crew[2].hp, inst.crew[2].max, 'missed it');
});



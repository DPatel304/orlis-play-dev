import test from 'node:test';
import assert from 'node:assert/strict';
import game, { story, ROBOTS } from '../src/games/last-known-position/game.js';
import { Captain, Scene, script, NAMES } from '../src/games/last-known-position/captain.js';
import { INTRO_BEATS, DARK, WAKE, WATCH, NOTICE, CALL, OUT_TIME, WIGGLE, PLAY, GO, MOVE_MAX, START } from '../src/games/last-known-position/intro.js';
import { RUN } from '../src/games/last-known-position/art.js';
import { REST_MAX, SPEED } from '../src/games/last-known-position/game.js';
import { pose } from '../src/tracking/pose.js';

const W = 1920, H = 1080, DT = 1 / 30;
const run = (inst, secs) => { for (let k = 0; k < Math.round(secs / DT); k++) inst.step(DT, W, H); };
function crew(n = 1){
  pose.mouse.active = true;
  pose.players.forEach((p, i) => {
    p.present = i < n;
    p.hands.right = { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 }; p.hands.left = { ...p.hands.right };
    p.centre = { x: 0.5, y: 0.6 }; p.scale = 0.3; p.lm = null;
  });
}
const fake = () => new Proxy({}, { get: (_, k) => k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} }) : k === 'measureText' ? () => ({ width: 10 }) : () => {}, set: () => true });

const hands = (i, x, y, speed = 0) => { pose.players[i].hands.right = { x, y, vx: 0, vy: 0, speed }; };

test('the opening: eyes open on a hopshell, following it to the ship; Nova calls; out to the crew sat in the grass; a wiggle springs each child\'s own Cubo up; and off', () => {
  story.on = true; crew(2);
  const inst = game.create(2), intro = inst.scene;
  assert.equal(intro.kind, 'intro');
  assert.deepEqual(INTRO_BEATS.map(b => b.id), ['dark', 'wake', 'watch', 'notice', 'call', 'out', 'move', 'go']);
  assert.ok(DARK + WAKE + WATCH + NOTICE + CALL + OUT_TIME <= 20, 'children moving within twenty seconds');
  const z = inst.z;
  /* nothing asked till they're out of the helmet: each beat by itself, in turn */
  for (const [stage, secs] of [['dark', DARK], ['wake', WAKE], ['watch', WATCH], ['notice', NOTICE], ['call', CALL], ['out', OUT_TIME]]){
    assert.equal(intro.stage, stage);
    run(inst, secs / 2); inst.draw(fake(), W, H);
    if (stage === 'out') assert.ok(intro.radio.busy && intro.radio.visible, 'Nova: give me a wiggle!');
    run(inst, secs / 2 + 0.05);
  }
  /* a wiggle each: whoever does, up they spring - the others still sat there */
  assert.equal(intro.stage, 'move');
  assert.ok(inst.here.every(i => intro.upAt[i] == null), 'all sat down');
  run(inst, 1.3);
  for (let k = 0; k < (WIGGLE + 0.5) / DT; k++){ hands(0, 0.5, 0.5, 2); inst.step(DT, W, H); }
  hands(0, 0.5, 0.5);
  assert.ok(intro.upAt[0] != null && intro.upAt[1] == null, 'the one who wiggled is up');
  inst.draw(fake(), W, H);
  run(inst, PLAY);
  assert.equal(intro.stage, 'move', 'waiting for the other');
  for (let k = 0; k < (WIGGLE + 0.5) / DT; k++){ hands(1, 0.5, 0.5, 2); inst.step(DT, W, H); }
  hands(1, 0.5, 0.5);
  assert.ok(intro.upAt[1] != null);
  assert.equal(intro.stage, 'move', 'a moment to play');
  for (let k = 0; k < (PLAY + 1) / DT && intro.stage === 'move'; k++) inst.step(DT, W, H);
  assert.equal(intro.stage, 'go');
  for (let k = 0; k < 10 / DT && inst.scene; k++){ inst.step(DT, W, H); assert.equal(inst.z, z, 'nothing moves till it\'s done'); if (k % 10 === 0) inst.draw(fake(), W, H); }
  assert.equal(inst.scene, null);
  assert.equal(inst.introCrew, null, 'in their places');
  /* and off they go: up the mountain first (lkp-summit.test.mjs) */
  assert.ok(inst.summit, 'up the mountain');
  story.on = false;
});

test('nobody wiggling never holds it up for ever', () => {
  story.on = true; crew(1);
  const inst = game.create(1);
  for (let k = 0; k < (20 + MOVE_MAX + GO + 4) / DT && inst.scene; k++) inst.step(DT, W, H);
  assert.equal(inst.scene, null);
  story.on = false;
});

test('nobody can lose: a bump is a boing and a moment\'s slowing down - no hurt, no level ups, no health on show', async () => {
  const { sfx } = await import('../src/audio/sound.js');
  const was = sfx.boing; let boings = 0; sfx.boing = () => { boings++; };
  try {
    assert.equal(ROBOTS.on, false, 'the robots\' chapter is not played yet');
    crew(1);
    const inst = game.create(1); inst.things = [];
    run(inst, 0.2);
    inst.things.push({ kind: 'beam', d: inst.z + RUN + SPEED * 0.4 });
    for (let k = 0; k < 1 / DT && !boings; k++) inst.step(DT, W, H);
    assert.equal(boings, 1);
    assert.equal(inst.crew[0].hp, inst.crew[0].max);
    assert.ok(inst.slow > 0 && !inst.redFlash);
    assert.ok(!inst.bits.some(b => b.kind === 'num'), 'no number');
    inst.gain(500); run(inst, 2);
    assert.equal(inst.lvl, 1); assert.equal(inst.crystals, 500);
    assert.equal(inst.hud().left, undefined);
    assert.deepEqual(inst.hud().top.badges.map(b => b.value), [500], 'just the crystals');
  } finally { sfx.boing = was; }
});

test('the first corridor: calm, and the healing pond is a stop that heals everyone', () => {
  story.on = true; crew(2);
  const inst = game.create(2);
  inst.scene = null;
  inst.leanOf = () => 0; inst.duckOf = () => false; inst.jumps = { step: () => [] };
  for (const rn of inst.crew) rn.hp = rn.max * START;
  const said = [];
  const sayFn = inst.captain.say.bind(inst.captain);
  inst.captain.say = (text, words, o) => { const ok = sayFn(text, words, o); if (ok) said.push(text); return ok; };
  const pond = inst.things.find(t => t.kind === 'pond' && t.rest);
  assert.ok(pond, 'a pond stop');
  for (let k = 0; k < 200 / DT && !inst.rest; k++){ if (inst.levelup) inst.levelup.t = 1e9; inst.step(DT, W, H); }
  assert.ok(inst.rest, 'stopped at the pond');
  assert.ok(inst.captain.stay, 'her window up all through the start');
  assert.equal(inst.mood, -2, 'no music for now, the calm start');
  for (let k = 0; k < 15; k++) inst.step(DT, W, H);
  const z = inst.z;
  for (let k = 0; k < 30; k++) inst.step(DT, W, H);
  assert.ok(inst.z - z < 0.005, 'standing in it');
  assert.ok(Math.abs(pond.d - inst.z - RUN) < 0.05, 'in the middle of it');
  assert.ok(inst.crew[0].hp > inst.crew[0].max * START, 'healing');
  for (let k = 0; k < (REST_MAX + 1) / DT && inst.rest; k++)inst.step(DT, W, H);
  assert.equal(inst.rest, null);
  assert.equal(inst.crew[0].hp, inst.crew[0].max, 'full');
  assert.ok(inst.lookT != null, 'and far off, one deep rumble: they look round');
  assert.ok(said.includes(inst.level.lines.thump[0][1]), 'What was that?');
  assert.ok(!inst.captain.stay, 'her window down again');
  run(inst, 1);
  assert.ok(inst.z > z + SPEED * 0.5, 'and on they go');
  /* into the next run: off the trail after it - and the calm start over */
  for (let k = 0; k < 40 / DT && !said.includes(inst.level.lines.offTrail[0][1]); k++){ if (inst.levelup) inst.levelup.t = 1e9; inst.step(DT, W, H); }
  assert.ok(said.includes(inst.level.lines.offTrail[0][1]), 'off the trail');
  assert.ok(inst.mood > -1, 'the calm start over');
  story.on = false;
});

test('a wave skips a scene', () => {
  story.on = true; crew(1);
  const inst = game.create(1);
  inst.scene = new Scene('opening', inst);
  for (let k = 0; k < 120 && inst.scene; k++){
    pose.players[0].hands.right = { x: 0.5 + (Math.floor(k / 4) % 2 ? 0.08 : -0.08), y: 0.3, vx: 0, vy: 0, speed: 0 };
    inst.step(DT, W, H);
  }
  assert.equal(inst.scene, null);
  story.on = false;
});

test('the captain gives each tip once, as it comes', () => {
  story.on = false; crew(1);
  const inst = game.create(1);
  const said = [];
  const say = inst.captain.say.bind(inst.captain);
  inst.captain.say = (text, words, o) => { const ok = say(text, words, o); if (ok) said.push(text); return ok; };
  for (let k = 0; k < 120 / DT && inst.step_ === 0; k++){ if (inst.levelup) inst.levelup.t = 1e9; inst.step(DT, W, H); }
  const { crystal, ravine } = inst.level.tips, n = (t) => said.filter(s => s === t[0]).length;
  assert.equal(n(crystal), 1, said.join(', '));
  /* in the next, up to the gorge */
  for (let k = 0; k < 90 / DT && !n(ravine); k++) inst.step(DT, W, H);
  assert.equal(n(crystal), 1); assert.equal(n(ravine), 1, said.join(', '));
  assert.ok(said.indexOf(crystal[0]) < said.indexOf(ravine[0]));
  /* And then straight on running: no fighting in level 1. */
  assert.equal(inst.phase, 'corridor');
  assert.ok(!inst.fight);
});

test('her window comes up while she talks and goes again', () => {
  const cap = new Captain();
  cap.say('Hello there crew.', 'HI');
  for (let k = 0; k < 30; k++) cap.step(DT);
  assert.ok(cap.show > 0.9 && cap.talking);
  for (let k = 0; k < 120; k++) cap.step(DT);
  assert.ok(cap.show < 0.1 && !cap.busy);
  cap.draw(fake(), W, H);
});

test('the boss shows itself before its fight, and the ending names the crew', () => {
  story.on = true; crew(2);
  const inst = game.create(2);
  inst.scene = null; inst.things = [];
  inst.step_ = inst.level.plan.indexOf('boss') - 1; inst._next();
  assert.equal(inst.scene.kind, 'boss');
  assert.equal(inst.scene.lines[0][0], 'robot');
  inst.draw(fake(), W, H);
  const won = script('won', inst).map(l => l[1]).join(' ');
  assert.ok(won.includes(NAMES[0]) && won.includes(NAMES[1]));
  inst.boss.fight.bots.forEach(b => { if (b.part) b.hp = 0; }); inst.scene = null;
  for (let k = 0; k < 400 && !inst.over; k++){ if (inst.levelup) inst.levelup.t = 1e9; inst.step(DT, W, H); }
  assert.ok(inst.over);
  let k = 0; while (!inst.outro(DT, W, H) && k++ < 2000) if (k % 50 === 0) inst.draw(fake(), W, H);
  assert.ok(k < 2000);
  assert.equal(inst.out.scene.kind, 'won');
  story.on = false;
});

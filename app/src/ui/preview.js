/* The game playing itself in the loading screen's window (decision 0230): the real round, with pretend players in place of the family. They are the playtest's own (tools/playtest/rig.mjs), which
   already know how to play every game, so nothing is recorded and nothing is downloaded but their small script. It is silent, and the real children do not reach into it: while it steps and draws,
   the game sees only the pretend ones.

     preview(game, inst) -> { step(dt, W, H): true once it is worth showing, draw(c, W, H) } or null (a story, a game nobody has taught them) */
import { makeWorld, Feeder, resetPose, BRAINS } from '../../tools/playtest/rig.mjs';
import { pose, sizeOf, seated, CLOSE, WATCH_AFTER, headOf } from '../tracking/pose.js';
import { sandbox, fakePlayers } from './trailer.js';
import { color as pal } from '../games/assets/palette.js';

const lib = { sizeOf, seated, CLOSE, WATCH_AFTER, headOf };
/* the round is this many seconds in when it is first seen, so there is something going on (a game's own good moment, else AHEAD)... */
const AHEAD = 12, FROM = { 'pop-party': 20, 'lost-alien-ship': 30, 'pips-way-home': 17, 'tumble-town': 18 };
const SLICE = 9;             /* ...and gets there this many milliseconds a frame, behind the cover */
const DT = 1 / 30;

export function preview(game, inst){
  const brain = BRAINS[game.id]; if (!brain || game.passive) return null;
  const fake = Object.assign(Object.create(pose), { players: fakePlayers(), mouse: { active: false, x: 0.5, y: 0.5, clicks: 0 }, admit: null });
  resetPose(fake);
  const world = makeWorld('4c', 1), feeder = new Feeder(fake, lib, { assist: true }), ctx = { inst, world, game };
  world.noLapse = true;
  for (let i = 0; i < 40; i++){ world.step(DT, null, null); feeder.step(world, DT); }      /* (they are let in, as anyone is) */
  let t = 0, ok = true;
  const once = (dt, W, H) => { world.step(dt, brain, ctx); feeder.step(world, dt); sandbox(fake, () => inst.step(dt, W, H)); t += dt; };
  return {
    step(dt, W, H){
      try {
        if (!ok || inst.over) return false;
        const from = FROM[game.id] || AHEAD;
        if (t >= from){ once(dt, W, H); return true; }
        for (const end = performance.now() + SLICE; t < from && performance.now() < end;) once(DT, W, H);
      } catch { ok = false; }                       /* (the cover stays in the window) */
      return false;
    },
    draw(c, W, H){
      sandbox(fake, () => inst.draw(c, W, H));
      if (game.noHands) return;
      for (const p of fake.players) if (p.present) for (const h of [p.hands.left, p.hands.right]){
        const r = H * 0.036; c.save(); c.beginPath(); c.arc(h.x * W, h.y * H, r, 0, 7);
        c.fillStyle = p.color; c.globalAlpha = 0.45; c.fill(); c.globalAlpha = 1;
        c.lineWidth = H * 0.011; c.strokeStyle = pal('earth.snow'); c.stroke(); c.lineWidth = H * 0.006; c.strokeStyle = p.color; c.stroke(); c.restore();
      }
    }
  };
}

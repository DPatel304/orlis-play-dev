/* The game playing itself in the loading screen's window (decision 0230): the real round, with pretend players in place of the family. They are the playtest's own (tools/playtest/rig.mjs), which
   already know how to play every game, so nothing is recorded and nothing is downloaded but their small script. It is silent, and the real children do not reach into it: while it steps and draws,
   the game sees only the pretend ones.

     preview(game, inst) -> { step(dt, W, H): true once it is worth showing, draw(c, W, H) } or null (a story, a game nobody has taught them) */
import { makeWorld, Feeder, resetPose, BRAINS } from '../../tools/playtest/rig.mjs';
import { pose, sizeOf, seated, CLOSE, WATCH_AFTER, headOf } from '../tracking/pose.js';
import { sandbox, fakePlayers } from './trailer.js';
import { fxState } from '../games/common.js';
import { color as pal } from '../games/assets/palette.js';

const lib = { sizeOf, seated, CLOSE, WATCH_AFTER, headOf };
/* the round is this many seconds in when it is first seen, so there is something going on (a game's own good moment, else AHEAD)... */
const AHEAD = 12, FROM = { 'pop-party': 20, 'pips-way-home': 17, 'sandcastle-guard': 18, 'robot-rope': 2,
  /* (as a turn begins, so the move is seen; and with more than one rule, each is played as it is named: roll then lean, dance then copy) */
  'tumble-town': g => g.shot?.phase === 'crank', 'mirror-me': 9, 'telephone-dance': 2.5, 'turbo-cubo': g => g.count < 3.3, 'turbo-cubo-painted': g => g.count < 3.3, 'museum-heist': g => g.phase === 'run' && g.z > 20, 'cubo-board': g => g.phase === 'roll', 'snowman-rescue': g => g.phase === 'roll' && g.turn > 0 && g.pt > 0.8 };
const SLICE = 9;             /* ...and gets there this many milliseconds a frame, behind the cover */
const DT = 1 / 30;

/* (split screens: two halves in the window, so what each driver does is big enough to see, and half the drawing) */
const TWO = ['turbo-cubo', 'turbo-cubo-painted', 'big-sticky'];
export function preview(game, inst){
  const brain = BRAINS[game.id]; if (!brain || game.passive) return null;
  const fake = Object.assign(Object.create(pose), { players: fakePlayers(), mouse: { active: false, x: 0.5, y: 0.5, clicks: 0 }, admit: null, door: null });
  resetPose(fake);
  inst.teaching = true;      /* (a game that draws its own move cards leaves them out: How to play is showing the moves, the owner, 2026-12-30) */
  const world = makeWorld(TWO.includes(game.id) ? '2m' : '4c', 1), feeder = new Feeder(fake, lib, { assist: true }), ctx = { inst, world, game };
  world.noLapse = true;
  for (let i = 0; i < 40; i++){ world.step(DT, null, null); feeder.step(world, DT); }      /* (they are let in, as anyone is) */
  const from = FROM[game.id] || AHEAD, there = () => (typeof from === 'function' ? from(inst) : t >= from);
  let t = 0, ok = true, on = false;
  const once = (dt, W, H) => { world.step(dt, brain, ctx); feeder.step(world, dt); sandbox(fake, () => inst.step(dt, W, H)); t += dt; };
  return {
    /* cue: the move How to play is naming, in a game with more than one rule (pretend players who can choose do that one) */
    step(dt, W, H, cue = null){
      try {
        if (!ok || inst.over) return false;
        on = on || there(); ctx.cue = on ? cue : null;
        if (on){ once(dt, W, H); return true; }
        for (const end = performance.now() + SLICE; !there() && performance.now() < end;) once(DT, W, H);
      } catch { ok = false; }                       /* (the cover stays in the window) */
      return false;
    },
    draw(c, W, H){
      const hid = fxState.noHands; fxState.noHands = !!game.noHands;       /* (the shell hides the real children's hand orbs until GO; these are to be seen) */
      try { sandbox(fake, () => inst.draw(c, W, H)); } finally { fxState.noHands = hid; }
      if (game.noHands) return;
      for (const p of fake.players) if (p.present) for (const h of [p.hands.left, p.hands.right]){
        const r = H * 0.036; c.save(); c.beginPath(); c.arc(h.x * W, h.y * H, r, 0, 7);
        c.fillStyle = p.color; c.globalAlpha = 0.45; c.fill(); c.globalAlpha = 1;
        c.lineWidth = H * 0.011; c.strokeStyle = pal('earth.snow'); c.stroke(); c.lineWidth = H * 0.006; c.strokeStyle = p.color; c.stroke(); c.restore();
      }
    }
  };
}

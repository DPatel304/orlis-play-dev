/* The 3D check's scene: what a Run game in 3D would really draw, so the Speed check (ui/profiles/speedcheck3d.js) can tell the owner whether the TV's PC runs the 3D kit smoothly.
   It is the real thing, not a stand-in: the Run engine on a short stretch of rug, four players played perfectly by `auto` (no body, no camera), in the playroom rug zone (the rug, the toys beside it, balls to jump,
   sweets and stars to run through), drawn by the kit's own Run art (run-art.js) onto a 2D canvas exactly as a game does. Nothing here measures; the caller times the frames it gets.
     const b = createBench({ W: 1920, H: 1080 });      each animation frame:  b.frame(ctx2d, dtSeconds);      b.info() -> { gl, tier, calls, triangles, ... } | null;      b.dispose() */
import { createRunGame } from '../games/types/run.js';
import { makeRoute, M } from '../games/types/run-route.js';
import { color } from '../games/assets/palette.js';
import { createArt } from './run-art.js';
import { LOOK } from './look.js';

/* thirty seconds of rug, balls to jump and lines of sweets and stars (Tiny Dash's rug race, its own copy so the check never depends on a game) */
const line = { n: 3, gap: 0.65 };
const ZONES = [{ id: 'rug', name: 'Rug', t0: 0, t1: 30, world: 'floor1', run: true, dist: 337.5, base: 242, kind: 'zone', energy: 'build', hint: ['soccerball', 'Run and jump!'] }];
const route = makeRoute({ round: 30, short: true, zones: ZONES, moves: { main: 'run' }, surprises: [], celebrate: null,
  moments: [{ zone: 'rug', list: [2, 6, 10, 14, 18, 22, 26].flatMap((t, i) => [M('ball', t), M(i % 2 ? 'star' : 'sweet', t + 1.7, 'each', line)]) }] });

export const BENCH = { zone: 'rug', players: 4, lead: 2 };

export function createBench({ W = 1920, H = 1080, players = BENCH.players, look = LOOK } = {}){
  const art = createArt(look), zone = ZONES.find(z => z.id === BENCH.zone);
  const def = createRunGame({ id: 'kit3d-bench', unit: 'points', name: 'Playroom 3D check', stars: 1, accent: color('touch.tangerine'), moves: ['run', 'jump', 'duck', 'lean'], fitsLineup: true, route, art });
  let game = null;
  const make = () => { game = def.create(players); game.auto = true; game.W = W; game.H = H; game.warp(zone.t0 + BENCH.lead); return game; };
  make();
  const me = {
    art, W, H,
    get game(){ return game; },
    /* one frame: the world moves on dt seconds (the round starts over in the rug when it runs out), then the picture is drawn onto the 2D context */
    frame(c, dt){
      if (game.t > zone.t1 - 2) make();
      game.step(Math.max(0.001, Math.min(dt, 0.05)), W, H);
      c.setTransform(1, 0, 0, 1, 0, 0);
      game.draw(c, W, H);
    },
    /* what the last frame cost: draw calls, triangles, tier, whether WebGL is there (null before the first frame) */
    info(){ return art.info(); },
    dispose(){ art.dispose(); game = null; }
  };
  return me;
}

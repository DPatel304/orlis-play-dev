/* The 3D kit's mapping (first made for the look-off, removed in 0119): the Run engine's world (runner heights, "RH") to the 3D scene, and the camera. Pure maths, no three.js, no canvas: the tests load it in plain Node.

   THE ENGINE'S WORLD. X across (0 the middle; a runner's lane is `lanesFor(n)[i] * LANE`), Y up, Z ahead of the runners (the runners stand at Z = 0). A thing that comes at runner i is `rel` RH ahead of
   them, with rel = game._dtA(o, i) * speedOf(zone): it reaches the runner (rel = 0) at the very frame the engine judges it (run.js `_obstacles`: d <= 0). The scenery stands at world distances S (the
   game's `z` is how far the world has gone), so it is `S - z` ahead.
   THE SCENE. three.js looks down -Z: scene (x, y, z) = (X, Y, -Z). The camera does not move through the scene; the world comes to the camera (as in the flat look), so the runners stay put at z = 0 and
   everything else is placed at its `rel`. Static scenery lives in a group that is moved by `z`.
   THE CAMERA. A pinhole looking straight ahead (no pitch), `dist` RH behind the runners at height `height`, vertical field of view `fov`; the picture is shifted down by `shiftY` of its height and right by `dx`
   pixels (four runners: Cubo's card). FLAT is exactly the flat look's camera (toolbox/playroom.js `camera`: 8 RH back, 1.8085 up, the horizon in the middle) so a 3D scene can be laid over it point for point. */
import { lanesFor, LANE, speedOf } from '../games/types/run-route.js';

export const RH_FRAC = 0.235;                      /* a runner's height, in screen heights, at the runners' own depth (WORLD.RH) */
export const FEET_FRAC = 0.925;                    /* where the flat look puts the runners' feet (screen heights from the top) */
const DEG = 180 / Math.PI;

/* a camera that shows a runner RH_FRAC of the screen high at the runners' depth, with their feet at `feet` of the screen height */
export function makeCam({ fov, height, feet = FEET_FRAC, dx = 0 }){
  const half = Math.tan(fov / DEG / 2);
  const dist = 1 / (RH_FRAC * 2 * half);                            /* so that 1 RH at depth `dist` is RH_FRAC of the picture */
  const f = 1 / (2 * half);                                         /* focal length in picture heights */
  const shiftY = feet - 0.5 - height * f / dist;                    /* the picture moves down by this share so the feet land at `feet` */
  return { fov, height, dist, shiftY, dx, feet };
}
/* the flat look's own camera as a 3D one */
export const FLAT = makeCam({ fov: 2 * Math.atan(0.5 / (RH_FRAC * 8)) * DEG, height: (FEET_FRAC - 0.5) / RH_FRAC, feet: FEET_FRAC });

/* the pixel (sx, sy) of a world point (X across, Y up, rel ahead of the runners) on a W x H picture seen by `cam` (the same arithmetic as the 3D camera does) */
export function project(cam, W, H, X, Y, rel){
  const half = Math.tan(cam.fov / DEG / 2), f = H / (2 * half), depth = cam.dist + rel;
  return { x: W / 2 + (cam.dx || 0) + X * f / depth, y: H / 2 + cam.shiftY * H + (cam.height - Y) * f / depth, depth };
}
/* the scene's position of a world point */
export const toScene = (X, Y, Z) => [X, Y, -Z];

/* ---------- what is where, this frame (from the engine's own obstacle list) ---------- */
const SHOW = { from: -3.5, to: 92 };               /* rel range worth placing (behind the runners it is gone: it would be on the lens) */

/* The things of this zone to draw, each at its engine position:
     things   [{ k, id, i, X, rel, width, state, ghost }]   the balls, crayons, fallen blocks, socks, towers, overhead things (bridge ...): one for each runner (or pair, or the whole row)
     treats   [{ k, id, i, j, X, rel, n }]                  sweets and stars (not yet collected), one for each
   `arrive` is the rel at which a thing is under the runner (0). Pure: reads game.obs, game._dtA, game.zone, game.players and game._ghost only. */
export function layoutOf(game){
  const z = game.zone, n = game.players, v = speedOf(z), things = [], treats = [];
  for (const o of game.obs){
    if (o.zone !== z.id) continue;
    if (o.handle === 'collect') continue;                            /* (the train's and the float's stars: those zones' own) */
    if (o.handle === 'treat'){
      for (const i of o.who){
        if (i >= n || o.s[i] >= 4) continue;
        for (let j = 0; j < o.n; j++){
          if (o.got && o.got[i] && o.got[i][j]) continue;
          const rel = (game._dtA(o, i) + j * o.gap) * v;
          if (rel > SHOW.to || rel < SHOW.from) continue;
          treats.push({ k: o.k, id: o.id, i, j, n: o.n, X: o.x, rel, ghost: game._ghost(i), at: o.at });
        }
      }
      continue;
    }
    if (o.k === 'gap') continue;
    if (o.handle === 'duck'){
      const i0 = o.who[0], rel = game._dtA(o, i0) * v;
      if (rel > SHOW.to || rel < SHOW.from - 4) continue;            /* (an overhead thing is long: it stays a little longer) */
      things.push({ k: o.k, id: o.id, i: i0, X: 0, rel, width: o.width, state: o.s[i0], ghost: false });
      continue;
    }
    /* (a pair's thing, one across two lanes, is drawn once) */
    for (const i of o.who.length > 1 ? [o.who[0]] : o.who){
      if (i >= n) continue;
      const s = o.s[i]; if (s === 4 || s === 5) continue;
      const rel = game._dtA(o, i) * v;
      if (rel > SHOW.to || rel < SHOW.from) continue;
      things.push({ k: o.k, id: o.id, i, X: o.x, rel, width: o.width, state: s, ghost: game._ghost(i) });
    }
  }
  return { z: game.z, v, things, treats };
}

/* where runner i stands (X across) and how it is placed: lane, and the lean/step shift the engine keeps */
export const laneX = (game, i) => game._x(i);
export const lanesOf = (n) => lanesFor(n).map(l => l * LANE);

/* Style A: flat 2D. Tiny Dash's playroom art as it is (tiny-dash-stages.js over playroom-art.js and playroom-zones.js), imported and not forked, for the slice's four zones. What this file adds:
     - the slice's clock for the toy train over the bridge (Tiny Dash's is at 55 s; the slice's is at 24.5 s): the engine's picture of the clock is shifted for the stage drawer, nothing else;
     - the bridge coming into view in the last seconds of the rug (the slice's rug and bridge are a cut apart in the floor world, so the stage would otherwise not show it until the cut);
     - the juice's squash and stretch on the runner (RUN_FX), made so that the paper-cut cache still works (a squashed canvas would cost 10 ms a runner: the figure is copied from the cache onto
       a scratch picture, and that is scaled).
   The art is Tiny Dash's, flat fills, a thin ink edge on characters and touchables only; the juice toolkit (look-off.js) is what is added to it. */
import * as A from '../games/playroom-art.js';
import { stages as tdStages, art as tdArt } from '../games/tiny-dash-stages.js';
import { dxFor } from '../games/playroom-zones.js';
import { BRIDGE } from '../games/tiny-dash-route.js';
import { body } from '../ui/avatar-art.js';
import { ZONE_IDS, BRIDGE_AT, RUN_FX, bridgeAhead } from './slice.js';

const shims = new WeakMap();
/* the game as the Tiny Dash stage drawers should see it: the same, with the world's clock moved so the train is over the bridge at the slice's second (BRIDGE_AT) */
function viaShim(g){
  let s = shims.get(g);
  if (!s){ s = Object.create(g); s._S = () => { const S = g._S(); S.tau += BRIDGE.over - BRIDGE_AT; return S; }; shims.set(g, s); }
  return s;
}

/* the bridge, drawn after the rug (it is a long way ahead, up in the picture, away from the runners): 62 RH ahead it begins to show, as in the bridge zone */
function lateBridge(g, c, W, H){
  const S = g._S(), ahead = bridgeAhead(S.tau);
  if (ahead >= 62 || ahead <= 0) return;
  const P = A.camera(W, H, { dx: dxFor(g.players, W) }), a = 1 - A.smooth(ahead, 50, 60), Zp = A.passZ(ahead);
  A.bridge(c, P, Zp, a);
  const tx = -BRIDGE.speed * (S.tau - BRIDGE_AT), ay = Math.abs(tx) <= 9 ? BRIDGE.deck : Math.max(0, BRIDGE.deck * (1 - (Math.abs(tx) - 9) / 6.5));
  if (Math.abs(tx) < 26) A.put(c, P, 'train', tx, Zp, { s: 0.6, flip: true, y: ay + 0.3, alpha: a });
}

const floor = (id) => (g, c, W, H) => { tdStages[id](viaShim(g), c, W, H); if (id === 'rug') lateBridge(g, c, W, H); };
export const stages = Object.fromEntries(ZONE_IDS.map(id => [id, floor(id)]));

/* a runner: Tiny Dash's, or (squashed by the juice) the same picture copied through a scratch canvas and scaled about the feet */
let scratch = null;
function runner(c2, P, X, Z, look, t, pose, air, scale){
  const sx = RUN_FX.sx, sy = RUN_FX.sy;
  if ((sx === 1 && sy === 1) || typeof document === 'undefined') return A.runner(c2, P, X, Z, look, t, pose, air, scale);
  const k = P.k(Z), rp = P.rp * k, x = A.sxP(P, X, k), y = A.syP(P, air, k), S0 = P.rp * scale / 0.875, size = Math.ceil(S0 * 1.4);
  A.groundShadow(c2, P, X, Z, 1, scale);
  if (!scratch) scratch = document.createElement('canvas');
  if (scratch.width < size || scratch.height < size){ scratch.width = Math.max(scratch.width, size); scratch.height = Math.max(scratch.height, size); }
  const g = scratch.getContext('2d');
  if (!g) return body(c2, x, y, rp * scale / 0.875, look, t, pose === 'run' ? 'stomp' : pose, { back: true });
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, size, size);
  body(g, size / 2, size * 0.9, S0, look, t, pose === 'run' ? 'stomp' : pose, { back: true });
  c2.save(); c2.translate(x, y); c2.scale(sx * k, sy * k);
  c2.drawImage(scratch, 0, 0, size, size, -size / 2, -size * 0.9, size, size);
  c2.restore();
}

/* the strip the camera life leaves bare: from the edge rows of the baked wall and floor pictures (the same keys playroom-zones.js bakes them under) */
const noop = () => {};
function edge(c, W, H, x, y, g){
  const dx = dxFor(g.players, W), P = A.camera(W, H, { dx }), wy = Math.round(P.hz + P.cam * P.rp * P.k(70)), kind = g.zone.id === 'finish' ? 'dash' : 'rug';
  const kw = `flat|wall:${kind}|${W}x${H}|${dx}`, kf = `flat|floor:${kind}|${W}x${H}|${dx}`;
  if (!A.isBaked(kw) || !A.isBaked(kf)) return;
  const wall = A.bake(kw, W, wy, noop), floor = A.bake(kf, W, H - wy, noop);
  if (y > 0) c.drawImage(wall, 0, 0, W, 1, 0, 0, W, y); else if (y < 0) c.drawImage(floor, 0, H - wy - 1, W, 1, 0, H + y, W, -y);
  if (x > 0){ c.drawImage(wall, 0, 0, 1, wy, 0, 0, x, wy); c.drawImage(floor, 0, 0, 1, H - wy, 0, wy, x, H - wy); }
  else if (x < 0){ c.drawImage(wall, W - 1, 0, 1, wy, W + x, 0, -x, wy); c.drawImage(floor, W - 1, 0, 1, H - wy, W + x, wy, -x, H - wy); }
}

export const art = {
  id: 'A', name: 'Flat 2D',
  stages, runner, dxFor, edge,
  warmPoses: tdArt.warmPoses, warm: tdArt.warm, roomsWarm: tdArt.roomsWarm, zoneStep: tdArt.zoneStep
};
export default art;

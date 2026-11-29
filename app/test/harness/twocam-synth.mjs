/* A tiny two-camera world for the Two cameras tests: people as 33 points in 3D, seen by two pinhole cameras (stereo.js) a metre apart. Points only.
   Camera A at the origin looking along z, camera B at `cal.t` turned by `cal.rot`; x right, y down (as the pictures), metres. */
import { projectA, projectB, rotMat, defaultCalibration } from '../../src/tracking/stereo.js';

export function lcg(seed = 1){ let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
export function gauss(r){ let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }

/* the true cameras of the tests: a little different from the layout the owner is asked for */
export const TRUE = { ...defaultCalibration(1), fl: 1.2, t: [1.02, 0.03, -0.04], rot: [-0.006, 0.02, 0.004], baseline: 1 };

const J = (up, side = 0) => ({ up, side });
/* joints as [height above the floor as a share of the person's height, sideways in shares of the height] (the mirrored picture: the left of the body is at the screen's left) */
const SHAPE = {
  0: J(0.93), 1: J(0.94, -0.01), 2: J(0.94, -0.015), 3: J(0.94, -0.02), 4: J(0.94, 0.01), 5: J(0.94, 0.015), 6: J(0.94, 0.02), 7: J(0.935, -0.04), 8: J(0.935, 0.04), 9: J(0.9, -0.01), 10: J(0.9, 0.01),
  11: J(0.82, -0.1), 12: J(0.82, 0.1), 13: J(0.65, -0.12), 14: J(0.65, 0.12), 15: J(0.5, -0.13), 16: J(0.5, 0.13),
  17: J(0.48, -0.135), 18: J(0.48, 0.135), 19: J(0.47, -0.135), 20: J(0.47, 0.135), 21: J(0.48, -0.13), 22: J(0.48, 0.13),
  23: J(0.53, -0.06), 24: J(0.53, 0.06), 25: J(0.29, -0.065), 26: J(0.29, 0.065), 27: J(0.05, -0.07), 28: J(0.05, 0.07), 29: J(0.03, -0.07), 30: J(0.03, 0.07), 31: J(0.01, -0.06), 32: J(0.01, 0.06)
};
/* one person: where they stand (X across, Z away from the cameras, metres), how tall, the camera's height above the floor; raise: a hand up (0..1) */
export function person({ X, Z, h = 1.75, camH = 1.0, raise = 0, wave = 0, tag = 0 }){
  const pts = [];
  for (let i = 0; i < 33; i++){
    const s = SHAPE[i];
    let up = s.up, side = s.side, dz = 0;
    if ((i === 16 || i === 18 || i === 20 || i === 22) && raise){ up = 0.5 + raise * 0.5; side = 0.13 + wave * 0.1; dz = -0.15 * raise; }
    if (i === 14 && raise){ up = 0.65 + raise * 0.2; }
    pts.push([X + side * h, camH - up * h, Z + dz]);
  }
  pts.tag = tag; pts.height = h;
  return pts;
}
/* the points as one camera's picture: clean; the model's noise (sigma, picture heights), points that are hidden (their indices: low confidence, wide noise) */
export function seen(pts, cam, cal = TRUE, { sigma = 0, rng = lcg(7), hidden = null, absent = false } = {}){
  const R = rotMat(cal.rot);
  const lm = pts.map((P, i) => {
    const q = (cam === 'A' ? projectA(P, cal.fl) : projectB(P, cal, R)) || { x: 0.5, y: -1 };
    const hid = hidden && hidden.has(i);
    const n = hid ? 0.012 : sigma;
    const v = hid ? 0.25 + rng() * 0.1 : 0.94 + (rng() - 0.5) * 0.06;
    return { x: q.x + (n ? gauss(rng) * n : 0), y: q.y + (n ? gauss(rng) * n : 0), z: 0, v, visibility: v };
  });
  lm.tag = pts.tag;
  return lm;
}
/* all of a body's thirteen main joints hidden (and the rest) */
export const ALL = new Set(Array.from({ length: 33 }, (_, i) => i));

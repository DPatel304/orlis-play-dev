/* The two-camera synthetic harness (docs/two-cameras.md): the playtest rig's simulated people (rig.mjs) stood in 3D and seen by two virtual cameras
   about 1 m apart, under the TV, facing the room - with the noise, the dropouts and the occlusion of a pose model: a person in front hides what is
   behind them, per camera, so a child behind a grown-up is hidden in one view and not in the other.

   HOW THE PEOPLE ARE STOOD IN 3D. The rig draws every person in a plain picture (a level camera at the person's own distance). Each point of that
   picture is read back to metres in the person's own plane (across, and up from the floor) exactly as rig.cameraProject does, and the plane is put
   at the depth the plain picture implies (the person's apparent size against their real height: about 3 m), plus a depth of its own (`dz`, metres,
   for a child standing behind a grown-up). Hands held up are brought a little forward of the body. Then two pinhole cameras (stereo.js, with the
   focal length this harness uses, which is NOT the layout's: the layout and the truth differ, as in a house) project the points to each picture.

   WHAT IS TRUE AND WHAT IS NOT. The geometry, the noise (the rig's own jitter, independent for the two cameras), the hiding of what is behind
   someone and the model's habit of not reporting a body that is mostly hidden are modelled. Not modelled: a real model's habits with a back view
   or a bad pose (it does not hallucinate a skeleton on a coat), lens distortion, rolling shutter, lighting, the two cameras' clocks drifting. The
   cameras capture at 30 a second, B half a frame later than A; the model's answer is of the picture at the moment of the look.                   */
import { L } from '../../src/tracking/pose-shared.js';
import { A, projectA, projectB, rotMat, defaultCalibration } from '../../src/tracking/stereo.js';
import { makeWorld, mulberry32 } from './rig.mjs';

const gauss = (r) => { let u = 0; while (!u) u = r(); const v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

/* the truth of the cameras: B is not exactly where the layout says (a centimetre or two, a degree) */
export const TRUTH = { fov: 45, baseline: 1.02, drop: 0.03, back: -0.05, yaw: 0.025, pitch: -0.008, roll: 0.006, height: 1.0 };

export function makeTruthCal({ fov = TRUTH.fov, baseline = TRUTH.baseline, drop = TRUTH.drop, back = TRUTH.back, yaw = TRUTH.yaw, pitch = TRUTH.pitch, roll = TRUTH.roll } = {}){
  const cal = defaultCalibration(1);
  cal.fl = 0.5 / Math.tan(fov * Math.PI / 360);
  cal.t = [baseline, drop, back]; cal.rot = [pitch, yaw, roll];
  return cal;
}

export class TwoView {
  /* lineup: a rig line-up; extra: per-person spec patches by index ({ dz }) */
  constructor(lineup, seed, { jitter = 0.0018, cal = makeTruthCal(), camH = TRUTH.height, dropP = 0.004, hiddenV = 0.3, minSeen = 0.3, extra = {}, rig = {} } = {}){
    this.world = makeWorld(lineup, seed, { jitter, ...rig });
    this.cal = cal; this.R = rotMat(cal.rot); this.camH = camH; this.jitter = jitter; this.dropP = dropP; this.minSeen = minSeen;
    this.rng = mulberry32(seed * 6151 + 29);
    this.t = 0;
    this.world.everyone.forEach((p, i) => { p.dz = (extra[p.idx] && extra[p.idx].dz) || 0; p.dzGoal = p.dz; });
    this.bOn = true;                                   /* false: camera B unplugged */
  }
  get persons(){ return this.world.persons; }
  step(dt, brain, ctx){
    this.t += dt;
    this.world.step(dt, brain, ctx || {});
    for (const p of this.world.everyone){ const d = p.dzGoal - p.dz; p.dz += Math.sign(d) * Math.min(Math.abs(d), 0.5 * dt); }
  }
  /* a person's points in 3D (A's frame, metres: x right, y down, z forward) */
  points3D(p, lm = p.landmarks()){
    const ppm = p.ppm, z0 = this.cal.fl / ppm, out = [];
    lm.forEach((k, i) => {
      let dz = p.dz || 0;
      const wrist = i === L.L_WRIST || i === L.R_WRIST || (i >= 17 && i <= 22);
      if (wrist && p.J){ const sh = (p.J.lSh.y + p.J.rSh.y) / 2; dz -= 0.18 * Math.max(0, Math.min(1, (sh - k.y) / 0.1)); }      /* a raised hand is a little forward of the body (smoothly, from the shoulders up) */
      out.push([(k.x - 0.5) * A / ppm, this.camH - (p.feetY - k.y) / ppm, z0 + dz]);
    });
    return out;
  }
  /* the person's points in each camera's picture, clean */
  project(P3, cam){ return P3.map(P => (cam === 'A' ? projectA(P, this.cal.fl) : projectB(P, this.cal, this.R)) || { x: 0.5, y: -1 }); }

  /* what a pose model reports for camera `cam` at this moment: [{ person, lm }] (mirrored, as the tracker gets them) */
  capture(cam){
    const people = this.world.everyone.filter(p => p.inScene);
    const clean = people.map(p => { const lm = p.landmarks(), P3 = this.points3D(p, lm), pic = this.project(P3, cam), z = P3.map(P => cam === 'A' ? P[2] : (P[2] - this.cal.t[2])); return { p, P3, pic, z, depth: z[L.L_HIP] }; });
    const out = [];
    for (const c of clean){
      const { p, pic } = c;
      const lm = pic.map((q, i) => ({ x: q.x, y: q.y, z: 0, v: 0.95 }));
      /* who is in front of this person in this camera: nearer by a quarter of a metre or more, and over this point */
      const front = clean.filter(o => o !== c && o.depth < c.depth - 0.25);
      const sil = front.map(o => {
        const pc = o.pic, xs = [L.L_SHOULDER, L.R_SHOULDER, L.L_HIP, L.R_HIP].map(i => pc[i].x), sw = Math.abs(pc[L.L_SHOULDER].x - pc[L.R_SHOULDER].x);
        return { x0: Math.min(...xs) - 0.25 * sw, x1: Math.max(...xs) + 0.25 * sw, y0: pc[L.NOSE].y - 0.04, y1: (pc[L.L_HIP].y + pc[L.L_KNEE].y) / 2 };
      });
      let hidden = 0, keys = 0;
      const KEYS = new Set([0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]);
      lm.forEach((k, i) => {
        k.x += gauss(this.rng) * this.jitter; k.y += gauss(this.rng) * this.jitter;
        let v = 0.94 + (this.rng() - 0.6) * 0.08;
        if (k.x < 0 || k.x > 1 || k.y < 0 || k.y > 1) v = 0.08 + this.rng() * 0.1;
        else if (sil.some(s => k.x > s.x0 && k.x < s.x1 && k.y > s.y0 && k.y < s.y1)){ v = 0.25 + this.rng() * 0.15; k.x += gauss(this.rng) * 0.012; k.y += gauss(this.rng) * 0.012; if (KEYS.has(i)) hidden++; }
        else if (this.rng() < this.dropP){ v = 0.3 + this.rng() * 0.15; }
        if (KEYS.has(i)) keys++;
        k.v = v; k.visibility = v;
      });
      /* a body that is mostly hidden is usually not reported at all (the model finds no person) */
      if (hidden / keys > 0.6 && this.rng() < 0.85) continue;
      /* hidden and off the picture: not there */
      if (lm[L.L_HIP].y < 0 || lm[L.L_HIP].y > 1.2) continue;
      lm.tag = p.idx;
      out.push({ person: p, lm });
    }
    return out;
  }
  /* where a person really is in A's picture: their hips, and each wrist */
  truthA(p){
    const P3 = this.points3D(p), pic = this.project(P3, 'A');
    return { hip: { x: (pic[L.L_HIP].x + pic[L.R_HIP].x) / 2, y: (pic[L.L_HIP].y + pic[L.R_HIP].y) / 2 }, lw: pic[L.L_WRIST], rw: pic[L.R_WRIST], size: Math.hypot(((pic[L.L_HIP].x + pic[L.R_HIP].x) - (pic[L.L_SHOULDER].x + pic[L.R_SHOULDER].x)) / 2 * A, ((pic[L.L_HIP].y + pic[L.R_HIP].y) - (pic[L.L_SHOULDER].y + pic[L.R_SHOULDER].y)) / 2) };
  }
}

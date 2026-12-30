/* Placing camera 2 (Two cameras, Settings > Testing > Two cameras > Place camera 2; the screen is ui/loading/place-two.js). The guided setup of the
   two-camera plan: a second camera can go almost anywhere round the play area, but not where it sees backs, half the room, a bright window,
   or the same view as the main camera. Worked out from the body points both cameras find (never the picture), one plain tip at a time.

   What a good spot is (docs/two-cameras.md, "Placing camera 2"):
     angle      45 to 90 degrees round the side from the main camera (stereo.js viewAngle, once the walk-around step has worked out where B is).
                Under ANGLE_NEAR it adds little ("too close to the main camera"); over ANGLE_BEHIND it is behind the players.
     height     about a grown-up's chest: the same foreshortening score as the one-camera tips (placement.js measureBody S), on B's bodies.
     coverage   everyone A sees, head to feet, raised hands in, not on B's edges.
     distance   bodies neither too big nor too small in B's picture.
     faces      not backs (no face points, or the shoulders the wrong way round, in most of B's bodies).
     light      not facing a bright window or lamp (lighting.js on B's picture, when the screen asks for it).

   placeTwoTips(info) gives the tip ids that apply, most important first. info: {
     A: bodies in A's picture, B: bodies in B's picture, fitted: the layout has been worked out (walk-around step), angle: viewAngle (null
     before), backs: share of B's bodies that show their back (null: none), backlit: B faces a bright light, bumped: the views stopped agreeing
     after a good calibration }.
   new PlaceTwoWatch(): .step(dt, info), .tip ({ id, text } or null): a tip shows at least TIP_MIN seconds and a new one must hold TIP_SETTLE
   seconds before it replaces it.                                                                                                                 */
import { measureBody, PLACE } from './placement.js';

export const PLACE2 = {
  ANGLE_NEAR: 30, ANGLE_GOOD_LO: 45, ANGLE_GOOD_HI: 90, ANGLE_BEHIND: 120,
  HIGH: 0.12, LOW: -0.12,                     /* the foreshortening score S (placement.js) of B's bodies: a camera well above or below chest height */
  BIG: 0.9, SMALL: 0.28,                      /* body height as a share of B's picture */
  BACKS: 0.6, HOLD_A: 1,                      /* A must see someone for this long before "camera 2 cannot see you" */
  TIP_MIN: 2, TIP_SETTLE: 0.8
};
export const PLACE2_TIPS = {
  nobody: 'Stand in front of the TV so the main camera can see you.',
  bumped: 'Camera 2 has moved since it was set up. Put it back, or press Calibrate again.',
  blind: 'Camera 2 cannot see you: turn it toward the players.',
  backs: 'Camera 2 sees backs: move it in front of the players.',
  behind: 'Camera 2 is behind the players: move it round to the front or the side.',
  near: 'Too close to the main camera: move camera 2 further round the side.',
  window: 'Camera 2 faces a bright window or lamp: turn it away from the light.',
  feet: 'Feet are cut off: tilt camera 2 down, or move it back.',
  head: 'Heads or raised hands are cut off: tilt camera 2 up, or move it back.',
  edge: 'Players are at the edge of camera 2\'s view: turn it toward the middle.',
  high: 'Too high: lower camera 2 to about chest height.',
  low: 'Too low: raise camera 2 to about chest height.',
  close: 'Too close: move camera 2 further from the players.',
  far: 'Too far: move camera 2 closer to the players.',
  calibrate: 'Good spot. Now press Calibrate, then walk around and wave.',
  great: 'Looks great: camera 2 is in a good spot.'
};
export const PLACE2_ORDER = Object.keys(PLACE2_TIPS);

const median = (a) => { const b = a.filter(Number.isFinite).sort((x, y) => x - y); if (!b.length) return null; const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };

/* the tip ids that apply now, most important first (always at least one) */
export function placeTwoTips(info = {}){
  const out = [], A = (info.A || []).map(measureBody).filter(Boolean), B = (info.B || []).map(measureBody).filter(Boolean);
  if (info.bumped) out.push('bumped');
  if (!A.length && !B.length){ out.push('nobody'); return out; }
  if (A.length && !B.length && !(info.aFor < PLACE2.HOLD_A)) out.push('blind');
  if (info.backs != null && info.backs >= PLACE2.BACKS) out.push('backs');
  if (info.angle != null){
    if (info.angle > PLACE2.ANGLE_BEHIND) out.push('behind');
    else if (info.angle < PLACE2.ANGLE_NEAR) out.push('near');
  }
  if (info.backlit) out.push('window');
  if (B.length){
    if (B.some(m => m.feetCut)) out.push('feet');
    if (B.some(m => m.headCut || m.handsCut)) out.push('head');
    if (B.some(m => m.left || m.right)) out.push('edge');
    const S = median(B.filter(m => m.S != null).map(m => m.S));
    if (S != null && S > PLACE2.HIGH) out.push('high');
    else if (S != null && S < PLACE2.LOW) out.push('low');
    const hs = B.map(m => m.height);
    if (Math.max(...hs) > PLACE2.BIG) out.push('close');
    else if (Math.min(...hs) < PLACE2.SMALL) out.push('far');
    /* (fewer bodies in B than in A: someone is out of B's view) */
    if (A.length > B.length && !out.includes('edge')) out.push('edge');
  }
  if (!out.length) out.push(info.fitted ? 'great' : 'calibrate');
  return out.sort((a, b) => PLACE2_ORDER.indexOf(a) - PLACE2_ORDER.indexOf(b));
}

/* where the angle sits, in words, for the screen */
export function angleWords(angle){
  if (angle == null) return 'Angle from the main camera: not known until you calibrate';
  const a = Math.round(angle);
  const verdict = angle > PLACE2.ANGLE_BEHIND ? 'behind the players' : angle < PLACE2.ANGLE_NEAR ? 'too close to the main camera'
    : angle < PLACE2.ANGLE_GOOD_LO ? 'all right, more round the side is better' : angle <= PLACE2.ANGLE_GOOD_HI ? 'good' : 'all right';
  return `Angle from the main camera: ${a}° (${verdict}; best is ${PLACE2.ANGLE_GOOD_LO} to ${PLACE2.ANGLE_GOOD_HI}°)`;
}

export class PlaceTwoWatch {
  constructor(){ this.reset(); }
  reset(){ this.cur = null; this.shown = 0; this.cand = null; this.candFor = 0; this.aFor = 0; }
  step(dt, info = {}){
    this.aFor = (info.A && info.A.length) ? this.aFor + dt : 0;
    const want = placeTwoTips({ ...info, aFor: this.aFor })[0];
    this.shown += dt;
    if (want === this.cur){ this.cand = null; this.candFor = 0; return this.tip(); }
    if (this.cur == null){ this.cur = want; this.shown = 0; return this.tip(); }
    if (want !== this.cand){ this.cand = want; this.candFor = 0; }
    this.candFor += dt;
    if (this.candFor >= PLACE2.TIP_SETTLE && this.shown >= PLACE2.TIP_MIN){ this.cur = want; this.shown = 0; this.cand = null; this.candFor = 0; }
    return this.tip();
  }
  tip(){ return this.cur ? { id: this.cur, text: PLACE2_TIPS[this.cur] } : null; }
}

/* (the one-camera edges, for the screen's dashed "keep everyone inside" frame) */
export const SAFE = { side: PLACE.SIDE, top: PLACE.TOP, bottom: 1 - PLACE.FEET };

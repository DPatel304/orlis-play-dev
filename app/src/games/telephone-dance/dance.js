/* Telephone Dance: the numbers. The plan of a round, Cubo's dances, a dance as it is kept (a track), reading one from the camera, and how alike two are. No drawing, so every
   part is tested alone (test/telephone-dance.test.mjs).

   A FRAME is a body at one moment: { armL, armR, legL, legR, lean } in the cube kid's angles (toolbox/cube-kid.js: degrees, only directions, so a small child and a grown-up dance the
   same dance), and where the hips are, in the dancer's own torso lengths from where they stood: x to the side, up (a jump is plus, a crouch minus: the camera sees a crouch from the
   front only as low hips). A TRACK is a dance: RATE frames a second. It is all that is kept of a child's dance, in memory, until the round ends; never a picture. */
import { angleDiff, clamp, lerp, CubeKid } from '../../../kit/index.js';
const { STAND, MATCH, bodyAngles } = CubeKid;

/* ---------- the round (s; the song is 120 bpm, so every time here is on a beat) ---------- */
/* PASSES turns of TURN seconds. In a turn: the next child is called and turns round, watches from WATCH, gets ready at READY and dances from GO. Then the reveal: everybody's
   version in a row, danced twice (ROW); the funniest change close up (PAIR); and everyone dances what is left of it (PARTY). */
export const ROUND = 90, PASSES = 5, TURN = 12, WATCH = 3, READY = 7, GO = 8, DANCE = 4, REVEAL = PASSES * TURN, ROW = REVEAL + 1, CROWN = ROW + DANCE, PAIR = 70, PARTY = 75, CELEBRATE = 87;
/* somebody strolls past in front of the dance just as it is being learnt, once a turn */
export const PASSERS = ['butterfly', 'crab', 'ball', 'gull', 'crab'], PASS_AT = 5;

export function timeline(){
  const acts = [...Array.from({ length: PASSES }, (_, k) => [WATCH, GO, GO + 3].map(s => k * TURN + s)).flat(), 75, 78, 81, 84].map(t => ({ t, move: 'dance', kind: 'action' }));
  const surprises = [...PASSERS.map((p, k) => [k * TURN + PASS_AT, p]), [CROWN, 'crown'], [PARTY, 'party'], [CELEBRATE, 'celebrate']].map(([t, move]) => ({ t, move, kind: 'surprise' }));
  return {
    secs: ROUND, short: true,
    zones: [['first-calls', 0, 30, 'zone', 'warm'], ['down-the-line', 30, REVEAL, 'zone', 'build'], ['reveal', REVEAL, PAIR, 'setpiece', 'peak'], ['funniest', PAIR, PARTY, 'setpiece', 'peak'], ['party', PARTY, ROUND, 'finale', 'finale']]
      .map(([id, t0, t1, kind, energy]) => ({ id, t0, t1, kind, energy })),
    moments: [...acts, ...surprises].sort((a, b) => a.t - b.t), moves: { main: 'dance', extra: [] }, cues: acts.map(({ t, move }) => ({ t: t - 2, move }))
  };
}

/* ---------- frames and tracks ---------- */
export const RATE = 20, FRAMES = DANCE * RATE + 1;
export const frame = (o = {}) => ({ ...STAND, x: 0, up: 0, ...o });
const LIMBS = ['armL', 'armR', 'legL', 'legR'];
const turn = (a, b, k) => a + (((b - a + 180) % 360 + 360) % 360 - 180) * k;      /* (the short way round) */
export function mix(a, b, k){
  const f = { lean: lerp(a.lean, b.lean, k), x: lerp(a.x, b.x, k), up: lerp(a.up, b.up, k) };
  for (const l of LIMBS) f[l] = a[l].map((v, i) => turn(v, b[l][i], k));
  return f;
}
/* the dance t seconds in (its ends are held) */
export function at(track, t){
  const n = clamp(t * RATE, 0, FRAMES - 1), i = Math.min(Math.floor(n), FRAMES - 2);
  return mix(track[i], track[i + 1], n - i);
}

/* ---------- Cubo's dances ---------- */
/* A move is two shapes, a beat each (the second is the first mirrored when none is given). Only shapes the camera reads well: arms out to the sides or up, a leg out, a lean, a
   step, a jump and a crouch; nothing that needs hands, a face, or an arm pointed at the TV. A dance is one move of each kind, four in all. */
const flip = (p) => frame({ armL: p.armR.map(a => -a), armR: p.armL.map(a => -a), legL: p.legR.map(a => -a), legR: p.legL.map(a => -a), lean: -p.lean, x: -p.x, up: p.up });
const move = (a, b) => [frame(a), b ? frame(b) : flip(frame(a))];
export const MOVES = [
  { disco: move({ armL: [-40, -40], armR: [140, 140], lean: 7 }), robot: move({ armL: [-90, 180], armR: [90, 0] }), sway: move({ armL: [-150, -170], armR: [150, 130], lean: 14, x: 0.3 }) },
  { chicken: move({ armL: [-100, 10], armR: [100, -10] }, { armL: [-40, 50], armR: [40, -50], up: -0.25 }), muscles: move({ armL: [-90, 180], armR: [90, 180] }, { armL: [-90, -90], armR: [90, 90] }), teapot: move({ armL: [-45, 45], armR: [120, 160], lean: 14 }) },
  { kicks: move({ armL: [-90, -90], armR: [90, 90], legL: [-45, -45] }), slide: move({ armL: [-90, -90], armR: [-30, -60], x: -0.7, lean: -8 }), march: move({ armL: [-150, -170], armR: [30, 40], legL: [-50, 20] }) },
  { star: move({ up: -0.45, armL: [-20, 10], armR: [20, -10] }, { armL: [-135, -135], armR: [135, 135], legL: [-32, -32], legR: [32, 32], up: 0.4 }), frog: move({ armL: [-90, 180], armR: [90, 180], up: -0.5 }, { armL: [-160, -170], armR: [160, 170] }) }
];
const smooth = (u) => u * u * (3 - 2 * u);
/* a new dance: a track. rnd: 0..1 (seeded in tests) */
export function newDance(rnd = Math.random){
  const shapes = MOVES.flatMap(set => { const all = Object.values(set); return all[Math.floor(rnd() * all.length) % all.length]; });
  return Array.from({ length: FRAMES }, (_, i) => {
    const n = i / RATE * 2, beat = Math.min(Math.floor(n), shapes.length - 1);
    return mix(shapes[beat - 1] || frame(), shapes[beat], smooth(Math.min(1, (n - beat) * 1.7)));
  });
}

/* ---------- reading a child ---------- */
/* where a child stands: { x, y (the hips), T (a torso) } in picture heights */
export function hipsOf(lm){
  const mid = (a, b) => ({ x: (lm[a].x + lm[b].x) / 2 * 16 / 9, y: (lm[a].y + lm[b].y) / 2 }), h = mid(23, 24), s = mid(11, 12);
  return { ...h, T: Math.max(0.03, Math.hypot(h.x - s.x, h.y - s.y)) };
}
/* a child's frame from their body points, `home` where they stood before they danced; a limb the camera can't see stays as it was */
export function read(lm, home, was = frame()){
  const b = bodyAngles(lm), h = hipsOf(lm), f = { ...was };
  for (const l of LIMBS) if (b[l]) f[l] = b[l];
  if (b.lean != null) f.lean = clamp(b.lean, -35, 35);
  f.x = clamp((h.x - home.x) / home.T, -1.2, 1.2); f.up = clamp((home.y - h.y) / home.T, -1, 1);
  return f;
}

/* ---------- how alike two dances are ---------- */
/* Kind, as in the kit's own match: an arm within TOL degrees is right, and it falls away over SPAN more. Legs, steps, jumps and crouches count only while one of the two does them. */
const pct = (err, tol, span) => clamp(1 - (err - tol) / span, 0, 1);
export const LOW = 0.15, STEP = 0.35, SLACK = 0.7;      /* (torsos) from here it is a jump or a crouch, a step; (s) a dance this much early or late is the same dance */
export function alike(a, b){
  const out = [], off = (l) => (angleDiff(a[l][0], b[l][0]) + angleDiff(a[l][1], b[l][1])) / 2, used = (l) => [a, b].some(f => angleDiff(f[l][0], STAND[l][0]) > 20);
  for (const l of ['armL', 'armR']) out.push(pct(off(l), MATCH.TOL, MATCH.SPAN));
  for (const l of ['legL', 'legR']) if (used(l)) out.push(pct(off(l), MATCH.LEG_TOL, MATCH.LEG_SPAN));
  if (Math.max(Math.abs(a.up), Math.abs(b.up)) > LOW) out.push(pct(Math.abs(a.up - b.up), 0.12, 0.4));
  if (Math.max(Math.abs(a.x), Math.abs(b.x)) > STEP) out.push(pct(Math.abs(a.x - b.x), 0.2, 0.6));
  return out.reduce((s, v) => s + v, 0) / out.length;
}
function overlap(a, b){
  let best = 0;
  for (let lag = -SLACK * RATE; lag <= SLACK * RATE; lag += 2){
    let sum = 0; for (let i = 0; i < FRAMES; i++) sum += alike(a[i], b[clamp(i + lag, 0, FRAMES - 1)]);
    best = Math.max(best, sum / FRAMES);
  }
  return best;
}
const STILL = Array.from({ length: FRAMES }, () => frame());
/* how much of dance a is still there in b, 0..1 (standing still is 0) */
export function survived(a, b){ const base = overlap(a, STILL); return clamp((overlap(a, b) - base) / (1 - base), 0, 1); }

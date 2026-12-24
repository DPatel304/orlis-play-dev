/* Strike a Pose (LABS): the numbers. The shapes, how well a child's body matches one, where a body is drawn in a lane, and the round's plan (the walls, the
   surprises, the rests) with the pacing checker's timeline made from it. No drawing and no browser, so every part is tested alone (test/strike-a-pose.test.mjs).

   Angles follow mirror-cubo-math.js: degrees, 0 pointing straight down, +90 toward the screen's right, 180 straight up, -90 toward the screen's left; an arm is
   [upper, fore], a leg [thigh, shin]; "L" is the limb on the screen's left (the player's own left: the picture is mirrored). Only directions are compared, never
   lengths or where the child stands, so a small child and a grown-up fit the same hole, anywhere in their lane. */
import { CubeKid } from '../../../kit/index.js';

/* The shapes, the matching and the cube kid's body are shared art (ui/cube-kid.js, the kit's CubeKid; 0140): named here as before. */
export const { seededRandom, STAND, POSES, POSE_IDS, posesFor, anglesOf, MATCH, bodyAngles, matchShape, BODY, kidBody, REACH, drawnAngles } = CubeKid;


/* ---------------------------------------------------------------------------------------------------------------------------------------------- the round */
/* A 1:30 round (0115: every game is 90 s, on the short-round profile of 0079: the first 15 s teach the main move, the finale is the last 15 s,
   new moves at least 30 s apart, no rests needed). Planned, not rolled: the zones, the walls on a steady beat, the surprises at their times; only WHICH shape
   of a family comes is random. Two moves join the main one (reach), so each gets 30 s to settle: lean, then the leg-out shapes. (The squat shapes stay in
   POSES and are judged the same way, but a 90 s round has no room to teach a third move.)
     0:00  Warm-up: reach shapes (Y, T, goal posts, one arm up); lean (banana shapes) joins at 0:21
     0:30  Side: star and kick shapes join (new move at 0:53)
     1:05  Golden walls (a set piece: every wall is gold and worth two)
     1:15  Last bit! Walls come faster, every shape
     1:22  The toys come out and dance with the children, to the end
   A wall takes APPROACH seconds from the far end of the path to the child; its cue (the hole lights up, a whoosh) is CUE seconds before it arrives. */
/* the last DANCE seconds have no tests: the finished toys come down the belt and dance with the children (the owner, 2026-12-24, 0246) */
export const DANCE = 8;
export const ROUND = 90, APPROACH = 3.4, CUE = 2, EVERY = 4, FAST = 3;
export const ZONES = [
  { id: 'warm',   t0: 0,  t1: 30, kind: 'zone',     energy: 'warm' ,  moves: ['reach', 'lean'] },
  { id: 'side',   t0: 30, t1: 65, kind: 'zone',     energy: 'peak',   moves: ['side', 'reach', 'lean'] },
  { id: 'gold',   t0: 65, t1: 75, kind: 'setpiece', energy: 'peak',   moves: ['reach', 'lean', 'side'], gold: true, main: true },
  { id: 'finale', t0: 75, t1: 90, kind: 'finale',   energy: 'finale', moves: ['reach', 'lean', 'side'] }
];
export const zoneAt = (t) => ZONES.find(z => t >= z.t0 && t < z.t1) || ZONES[ZONES.length - 1];
/* the first wall of each new family: the new move comes in on it (its card, a big moment); only families already taught are picked */
export const NEW_MOVE_AT = { lean: 21, side: 53 };
/* when the walls arrive: on a steady beat of EVERY seconds, the set piece's two, then every FAST seconds in the finale */
export const BEATS = [];
for (let t = 5; t < 65; t += EVERY) BEATS.push(t);
BEATS.push(66, 70);
for (let t = 75; t < ROUND - DANCE; t += FAST) BEATS.push(t);
/* the surprises, about every 12 s: on a wall (peek: a friendly animal peeks through the hole as it comes; golden: worth two, sparkling; wobble: a jelly
   wall). The new moves and the set piece are surprises too. */
export const SURPRISES = [
  { t: 9, kind: 'peek' }, { t: 30, kind: 'golden' }, { t: 41, kind: 'wobble' },
  { t: 65, kind: 'goldrush' }, { t: 75, kind: 'lastbit' }, { t: ROUND - DANCE, kind: 'dance' }
];
export const WALL_SURPRISES = new Set(['peek', 'golden', 'wobble']);
export const PEEKERS = ['duck', 'bunny', 'frog', 'penguin', 'cat'];

/* The walls of a round: { t (arrival), id (shape), move, gold, peek, wobble, cue }. rnd: a 0..1 random source (Math.random in play, seeded in tests). */
export function planWalls(rnd = Math.random){
  const walls = [];
  let last = null; const seen = new Set(['reach']);
  const pick = (moves, want) => {
    const fam = want || moves[Math.floor(rnd() * moves.length)];
    const ids = posesFor(fam).filter(id => id !== last);
    const id = ids[Math.floor(rnd() * ids.length)];
    last = id; return id;
  };
  for (const t of BEATS){
    const z = zoneAt(t);
    /* only families already taught, plus a new one from its first wall on */
    const fresh = Object.entries(NEW_MOVE_AT).find(([, at]) => Math.abs(at - t) < 1e-6);
    const allowed = z.moves.filter(m => seen.has(m));
    const want = fresh ? fresh[0] : null;
    const id = pick(allowed.length ? allowed : ['reach'], want);
    seen.add(POSES[id].move);
    walls.push({ t, id, move: POSES[id].move, gold: !!z.gold, peek: null, wobble: false, fresh: !!want, surprise: want ? 'newshape' : null, cue: Math.round((t - CUE) * 100) / 100 });
  }
  /* the wall surprises go on the wall nearest their time + the time it takes to see it coming */
  for (const s of SURPRISES){
    if (!WALL_SURPRISES.has(s.kind)) continue;
    let best = null;
    for (const w of walls) if (!w.gold && !w.peek && !w.wobble && !w.fresh && !w.surprise && (!best || Math.abs(w.t - CUE - s.t) < Math.abs(best.t - CUE - s.t))) best = w;
    if (!best) continue;
    if (s.kind === 'golden') best.gold = true;
    else if (s.kind === 'wobble') best.wobble = true;
    else best.peek = PEEKERS[Math.floor(rnd() * PEEKERS.length)];
    best.surprise = s.kind;
  }
  return walls;
}

/* The pacing checker's timeline (src/games/pacing.js; `node tools/pacing-check.mjs strike-a-pose`), made from the same plan the game runs.
   Fitting a hole IS the main move's ask, so every wall is an 'action' for its family's move with its cue CUE seconds ahead; the wall surprises count when the
   wall can be seen coming (CUE before it arrives); the round has no rests (a short round needs none, 0079). */
export function timeline(walls = planWalls(seededRandom(7))){
  const moments = [], cues = [];
  for (const w of walls){ moments.push({ t: w.t, move: w.move, kind: 'action' }); cues.push({ t: w.cue, move: w.move }); if (w.surprise) moments.push({ t: Math.round((w.t - CUE) * 100) / 100, move: w.surprise, kind: 'surprise' }); }
  for (const s of SURPRISES) if (!WALL_SURPRISES.has(s.kind)) moments.push({ t: s.t, move: s.kind, kind: 'surprise' });
  moments.push({ t: ROUND - DANCE + 2, move: 'reach', kind: 'action' }); cues.push({ t: ROUND - DANCE, move: 'reach' });      /* (the dance with the toys: arms and legs, any way they like) */
  moments.push({ t: ROUND - 2, move: 'celebrate', kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(({ id, t0, t1, kind, energy, main }) => ({ id, t0, t1, kind, energy, ...(main != null ? { main } : {}) })), moments, moves: { main: 'reach', extra: ['lean', 'side'] }, cues };
}

/* a small seeded random source (for the timeline and the tests: the same plan every time) */

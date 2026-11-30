/* The Run game type's route: what every Run game (a route seen from behind, run in place, a few moves, no-fail) has in common, as plain data and pure functions (no canvas, no pose).
   A game gives `makeRoute` its own description (its zones with times, its moments, its scenery); the engine (run.js) walks the result, and `runTimeline` (run.js) turns it into the pacing
   checker's timeline (src/games/pacing.js, decision 0070). Tiny Dash is the first Run game: tiny-dash-route.js.

   WHAT A ROUTE DESCRIPTION IS (the argument of makeRoute):
     round      seconds in all (the last zone's t1)
     zones      [{ id, name, t0, t1, world, run, dist, base, hint, lag?, go?, ramp?,     the timing (see ZONES in tiny-dash-route.js)
                   kind, energy,                          for the pacing checker: 'zone' | 'setpiece' | 'rest' | 'finale'; 'warm' | 'build' | 'peak' | 'rest' | 'finale'
                   steer?: 'free' | 'ride' }]             'free': a lean steers the runner a step to each side (block city). 'ride': the riders stay in a wagon, steer inside it, can whistle for a turbo
                                                          and hop out at the end (the Run rest zone)
     moments    [{ zone, list: [M(kind, at, group, extra)] }]   templates: each becomes one thing for every runner (or pair, or the whole row) of 1 to 4 players
     surprises  [{ t, what, busy?, dur? }]                  the twists that are not asks (a teddy waves, a block tower wobbles): for the pacing checker. busy: true is something that keeps the players busy
                                                          but asks for no move (a line of stars that drifts into every lane by itself, the run into the toy box): for the dead-air rule only, `dur` seconds long
     celebrate  seconds                                    when the celebration starts (everyone has landed in the toy box)
     moves      { main }                                   the main move's card name
   The moment kinds (`HANDLE`, `WIDTH`, `ZONE`, `DUCK_WINDOW` below) belong to the engine: ball crayon fallen sock gap (jump), paint (step), bridge fringe slat mobile (duck), tower (lean),
   sweet star (a treat: collected by running or leaning through it, in your lane: no move to make, no card), tstar (a line of stars on a ride: lean to collect, or with off 0 they come into your lane by themselves),
   turbo (both arms up: only in a zone that says `whistle`). A game picks from them; adding a kind means changing the engine, its detector and its art together. */
/* the lanes: one lane unit in RH, and where each of 1 to 4 runners stands (in lane units from the middle) */
export const LANE = 2.6;
export const lanesFor = (n) => n <= 1 ? [0] : n === 2 ? [-0.3, 0.3] : n === 3 ? [-0.55, 0, 0.55] : [-0.75, -0.25, 0.25, 0.75];
export const WORLD = {
  RH: 0.235,          /* a runner's height, in screen heights (at the runners' depth) */
  HALF: 0.5,          /* a runner's footprint is 1 RH wide (arms and dust included): +-HALF round the lane's middle */
  SIDE: 3.6,          /* a floor prop's inner edge is never nearer the middle than this: 4 runners' outer lane ends at 2.45, and a runner who steps aside (1.15 RH) from the outer lane ends at 3.6 */
  STEP: 1.15,         /* a runner's step aside, RH (a puddle is 1.1 across, a runner 1.0: this clears it by 0.1) */
  SPEED: 9            /* how fast the world goes by at a good run, RH a second */
};
export const SIDE = WORLD.SIDE, STEP = WORLD.STEP;
/* the strip across the way a runner in that lane covers, RH from the middle: [x0, x1] */
export const laneSpan = (lane, off = 0) => [lane * LANE + off - WORLD.HALF, lane * LANE + off + WORLD.HALF];

/* how far the zones' world is behind the clock at most (seconds), and how long before a zone's end it is eased to nothing */
export const LAG_MAX = 0.9, LAG_EASE = 3.5;
/* the walking floor: a player who is not running at all still moves at this share of the top speed (nobody is stuck) */
export const WALK = 0.55;
/* how early Cubo calls a move (seconds before it arrives) */
export const CUE_AHEAD = 1.5;
/* the card goes up a little before that: when the move is CUE_AHEAD + CUE_EARLY seconds away (run.js: _cue) */
export const CUE_EARLY = 0.3;
/* a zone bonus for everyone present, at each transition */
export const ZONE_BONUS = 5;
/* the whistle's turbo (a zone with `whistle: true` only; Tiny Dash has none): how long it lasts, and how long before it can start again */
export const TURBO = { secs: 1.5, cool: 3 };

/* ---------- the zones: the world's speed and place ---------- */
export const speedOf = (z) => z.dist / (z.t1 - z.t0);
/* how far the world has gone u seconds into a zone (RH from the zone's `base`). The start sits still until the dash begins, then speeds up smoothly (smoothstep over `ramp`
   seconds) to a steady pace that covers `dist` by the zone's end; every other zone goes at one steady pace. */
export function zoneDist(z, u){
  if (z.go == null) return speedOf(z) * u;
  const T = z.t1 - z.t0, vmax = z.dist / (T - z.go - z.ramp / 2);          /* (the ramp's area is half of ramp * vmax) */
  if (u <= z.go) return 0;
  const a = Math.min(u - z.go, z.ramp);
  const ramp = (x) => vmax * z.ramp * (x * x * x / (z.ramp ** 3) * (1 - x / (2 * z.ramp)));
  const r = a >= z.ramp ? vmax * z.ramp / 2 : ramp(a);
  return r + (u > z.go + z.ramp ? vmax * (u - z.go - z.ramp) : 0);
}

/* ---------- how a move is done: the jump, the zones of the obstacles ---------- */
/* a hop (a jump detected, or scheduled to meet an obstacle): HOP.dur seconds in the air, as high as HOP.peak RH at HOP.lead seconds in. */
export const HOP = { dur: 0.8, peak: 2.1, lead: 0.4 };
export const hopAir = (u) => u > 0 && u < 1 ? HOP.peak * Math.sin(Math.PI * u) : 0;
/* the jump threshold while running (JumpWatch): stricter than the hop for standing (HOP: rise 0.04, speed 0.3) because a runner's bounce rises too. docs/tiny-dash.md first said rise 0.08, speed 0.5; on the
   playtest rig that missed half of a grown-up's jumps while running (72 of 138 in 3 minutes). 0.06 / 0.4 sees all of them (adult and child), and it is 3 times the rig's bounce: a 7 cm bounce (a heavy-footed
   child, twice the rig's) trips the hop 3 times in 3 minutes and this none; it takes 10 cm. A real child's bounce is the open question (docs/tiny-dash.md). */
export const RUN_JUMP = { rise: 0.06, speed: 0.4, feet: true };
/* a jump counts for an obstacle if it comes this long before the obstacle reaches the runner, up to this long before (the hop is then timed to be over it) */
export const JUMP_WINDOW = [1.0, 0.3];
/* what each obstacle covers along the way (RH, rel = how far ahead of the runner: from lo (past) to hi (still ahead)) and the height the hop must clear (RH) */
export const ZONE = {
  ball: { lo: -0.9, hi: 0.9, h: 1.4 }, crayon: { lo: -0.8, hi: 0.8, h: 0.9 }, fallen: { lo: -0.8, hi: 0.8, h: 1.0 }, sock: { lo: -0.9, hi: 1.4, h: 0.5 },
  gap: { lo: -1.3, hi: 1.3, h: 0.45 },
  paint: { lo: -0.8, hi: 1.6, h: 0 }, tower: { lo: -0.9, hi: 0.9, h: 0 }
};
/* widths across the way (RH) of the things in a lane: a ball is 1.5 across (so one for every runner never reaches a neighbour's lane, four players 1.3 apart), a puddle 1.1 (one runner's lane), a tower 1.1,
   a crayon, a fallen block and a sock lie across a pair of lanes (WIDTH.min, widened to the pair) */
export const WIDTH = { ball: 1.5, crayon: 1.6, fallen: 1.6, sock: 1.6, paint: 1.1, tower: 1.1, sweet: 0.6, star: 0.6, tstar: 0.6 };
/* the tower sits this far off its runner's lane centre, on the side AWAY from the way it must be passed: a lean of the right way (a little over half the step) clears it, the wrong way cannot */
export const TOWER_OFF = 0.55;
/* a lean value (-1..1) is a sideways move of up to STEP RH (the runner slides a little: run.js); this much lean (1.4 times) fills it */
export const LEAN_GAIN = 1.4;
/* the train: each rider can tilt this far to each side of their place in the wagon (the lane's spacing minus a rider's width, halved) */
export const RIDER_W = 0.7;
export const steerRange = (n) => n <= 1 ? 1.1 : (Math.abs(lanesFor(n)[1] - lanesFor(n)[0]) * LANE * 0.85 - RIDER_W) / 2;
/* the wagon is 4.7 RH wide inside; the riders stand at 0.85 of their lane */
export const WAGON = { hw: 2.35, lane: 0.85 };
/* a duck is held through this window (seconds each side of the thing's arrival) for at least this long; the bridge is a longer thing, so a longer duck */
export const DUCK_WINDOW = { bridge: { win: 0.5, need: 0.45 } };
export const duckWindow = (k) => DUCK_WINDOW[k] || { win: 0.3, need: 0.2 };

/* ---------- the moments ---------- */
/* k, at (nominal second), grp: 'each' (one for every runner), 'pairs' (one for each two neighbours; a single left over has its own), 'all' (one across the whole row),
   'wave' (one for every runner, all of them passed the same way: dir), dir: the way (-1 left, 1 right) for a wave; n: how many things in a line; off: where in the lane (-1, 0, 1 times the steer range) */
export const M = (k, at, grp = 'each', extra = {}) => ({ k, at, grp, ...extra });
export const HANDLE = { ball: 'jump', crayon: 'jump', fallen: 'jump', sock: 'jump', gap: 'jump', paint: 'step', bridge: 'duck', fringe: 'duck', slat: 'duck', mobile: 'duck', tower: 'lean', sweet: 'treat', star: 'treat', tstar: 'collect', turbo: 'turbo' };
/* a line of treats: how far apart in time the sweets or stars of one moment come (seconds), and how far a runner may be from one, across the way (RH), to collect it by passing through */
export const TREAT = { gap: 0.4, reach: 0.62, air: 1.0 };
/* the move card Cubo shows for each, and his words */
export const CUE = {
  jump: ['jump', 'Jump!'], step: ['side', 'Step!'], duck: ['duck', 'Duck!'], lean: ['lean', 'Lean!'], turbo: ['reach', 'Arms up!'], collect: ['lean', 'Lean!'], run: ['stomp', 'Run, run, run!']
};
/* the move each handle is, by name, for the pacing checker (the names of the move cards in docs/game-recipe.md) */
export const MOVE_OF = { jump: 'jump', step: 'side', duck: 'duck', lean: 'lean', collect: 'lean', turbo: 'arms up' };
/* a little different time for each runner, so it does not look drilled (seconds) */
export const JITTER = [0, 0.14, -0.1, 0.2];

/* the thing's footprint a runner meets, across the way: its x (RH from the middle) and width, for a runner in lane x0 */
function place(k, grp, lanesX, who, dir){
  const x0 = lanesX[who[0]], x1 = lanesX[who[who.length - 1]], mid = (x0 + x1) / 2;
  if (k === 'tower') return { x: x0 - dir * TOWER_OFF, width: WIDTH.tower };
  if (grp === 'pairs') return { x: mid, width: who.length > 1 ? Math.max(WIDTH[k], x1 - x0 + 1.0) : WIDTH[k] };
  return { x: mid, width: WIDTH[k] || 1.0 };
}
/* the obstacles for n runners (1..4), in time order, from the moment templates (MOMENTS: [{ zone, list }]) */
export function momentsOf(MOMENTS, n){
  const lanes = lanesFor(n).map(l => l * LANE), out = [];
  for (const { zone, list } of MOMENTS) for (const m of list){
    const handle = HANDLE[m.k], base = { zone, k: m.k, handle, n: m.n || 1, off: m.off || 0, gap: m.gap || TREAT.gap };
    const groups = m.grp === 'all' ? [[...Array(n).keys()]]
      : m.grp === 'pairs' ? Array.from({ length: Math.ceil(n / 2) }, (_, g) => [2 * g, 2 * g + 1].filter(i => i < n))
      : Array.from({ length: n }, (_, i) => [i]);
    groups.forEach((who, gi) => {
      const dir = m.k === 'tower' || m.grp === 'wave' ? m.dir : m.k === 'paint' ? (lanes[who[0]] < 0 || (lanes[who[0]] === 0 && who[0] % 2 === 0) ? -1 : 1) : 0;
      if (m.k === 'tower'){
        /* a wave: one tower in front of each runner, each off to the side away from the way they pass it */
        for (const i of who){ const p = place(m.k, m.grp, lanes, [i], m.dir); out.push({ ...base, id: `${m.k}@${m.at}#${i}`, at: m.at + JITTER[i] * 0.5, who: [i], dir, ...p }); }
        return;
      }
      const p = place(m.k, m.grp, lanes, who, dir), jit = JITTER[gi % 4] * (m.grp === 'all' ? 0 : 1);
      if (handle === 'treat') p.x += (m.off || 0) * STEP;                       /* a treat to lean into (block city): off -1, 0, 1 times a lean's step from the lane's middle */
      out.push({ ...base, id: `${m.k}@${m.at}#${gi}`, at: m.at + jit, who, dir, ...p });
    });
  }
  return out.sort((a, b) => a.at - b.at);
}
/* the moments that count as "moments cleared" (one point each): everything except the treats (they count as treats) and the turbo and stars on the train (they have their own scoring) */
export const isMoment = (o) => o.handle === 'jump' || o.handle === 'step' || o.handle === 'duck' || o.handle === 'lean' || o.handle === 'turbo';

/* ---------- a route from its description ---------- */
/* the zones always come in the same order, each starting at its own second; the functions that read them */
export function makeRoute(desc){
  const { zones: ZONES, moments: MOMENTS } = desc;
  const ROUND = desc.round ?? ZONES[ZONES.length - 1].t1;
  const zoneIndexAt = (t) => { for (let i = ZONES.length - 1; i >= 0; i--) if (t >= ZONES[i].t0) return i; return 0; };
  const zoneAt = (t) => ZONES[zoneIndexAt(t)];
  /* the world's place (RH from the world's origin) at nominal time tau (seconds into the round) */
  const routeZ = (tau) => { const z = zoneAt(tau); return z.base + zoneDist(z, Math.min(tau, z.t1) - z.t0); };
  return {
    ...desc, ROUND, ZONES, MOMENTS,
    ZONE_IDS: ZONES.map(z => z.id),
    zoneIndexAt, zoneAt, zoneById: (id) => ZONES.find(z => z.id === id), routeZ,
    momentsFor: (n) => momentsOf(MOMENTS, n),
    /* the nominal arrival second of an obstacle, and where the world is then (RH) */
    arrivalZ: (o) => routeZ(o.at)
  };
}

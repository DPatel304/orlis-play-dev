/* The Course game type's model, as plain data and pure functions (no canvas, no pose, no storage): what every Course game (a fixed side-on obstacle course raced against your own
   ghost, decision 0103; Ninja Course is the first) has in common. The engine (course.js) walks it; `courseTimeline` turns a course into the pacing checker's timeline (src/games/pacing.js,
   decision 0070). A Course game gives `makeCourse` its own description:

     id        the course's own id ('backyard'); a ghost and a record board are kept for it
     cap       seconds: the round ends at the latest then (a runner who is not at the finish by then is carried the rest of the way: nobody fails)
     zones     [{ id, t0, t1, x0, x1, kind, energy, hint: [icon, words] }]    t: the seconds the pacing checker reads (the pace of a walk); x: where it lies along the course
     obstacles [{ k, handle, x, at, ... }]   in the order they come: k the kind (for the art), handle what the body does:
                  'jump'   a hop over it (cushion hurdles, a sprinkler's low arc)
                  'duck'   held while it passes over (the laundry line's noodle, a sprinkler's high spray)
                  'climb'  hands reaching up in turn (the wall: `rows`, `pulls` per row; the runner stops at it until the top, crosses it to `topX` and slides down to `slideTo`)
                  'pool'   the last jump, into the paddling pool (the finish: `finish` is where the splash lands)
                  'balance' a beam from x to `x1`: arms held out to the sides while on it keeps the pace (arms down: a slow wobble, never a fall)
                  'swing'  a gap from x to `x1` crossed on a vine: both arms up as the edge comes grabs it (no grab: the runner waits at the edge and is helped across)
               `at` is the second the checker reads for it (a number, or one for each pull of a climb)
     flags     [{ id, x }]   checkpoints: the split shows there
     surprises [{ t, what, x? }]   things that happen in the scenery (the cat stretches): t for the checker, x where the runner sees them
     celebrate seconds (the checker's) when the celebration starts
     ground    (optional, the art's) the walkway's shape: its levels, stairs and slopes; the engine never reads it
     newMoves  (optional) an owner-approved exception to the new-move rule (pacing.js): { extraMax, gap, decision, reason }
     stars     [two, three]  finish times (seconds) for 2 and 3 stars; a finish is always 1 star

   WORLD UNITS. A distance is in "u": how far a runner at the WALKING pace goes in a second, so a course's x is also the second the walk reaches it, and the timeline of the checker (which
   is what a steady course takes) is the same numbers. Running faster is up to MAX (a cap: big legs cannot beat clean obstacles), standing still is a walk, never a stop. */

export const SPEED = {
  walk: 1.0,          /* u a second: the pace of a child who is not running at all (so everyone finishes) */
  max: 1.35,          /* the cap: running faster than this earns nothing (1.2 until 2026-12-08; the owner found the course slow, so running hard now earns a clearly faster run) */
  full: 0.8,          /* the run-in-place level (RunWatch.run, 0..1) that is full speed */
  tau: 0.35           /* seconds a runner takes to speed up or slow down to the pace the legs ask for */
};
/* the pace the legs ask for (u a second) from the run-in-place level (0..1) */
export const paceOf = (run) => SPEED.walk + (SPEED.max - SPEED.walk) * Math.min(1, Math.max(0, run) / SPEED.full);

/* how a miss and a late one cost: a runner is slowed to `k` of their pace for `secs` seconds (the comic stumble: about a second lost; a late one: a little) */
export const COST = {
  stumble: { secs: 1.0, k: 0.12 },
  late: { secs: 0.35, k: 0.3 },
  poolMiss: 0.7,      /* seconds added to the time of a belly flop into the pool (a miss on the last jump) */
  poolLate: 0.25
};
/* Cubo's card goes up when the next thing is this many seconds away (the checker wants 1.5 to 2.5 s ahead of every action) */
export const CUE_LEAD = 2.0;
/* the jump: how long a hop takes, and where in it the top is (seconds from its start); a jump seen d seconds before the thing is met is
   clean (the hop is timed to be over it), late (clipped: a small loss) or nothing (too early or too late: the thing is a miss) */
export const HOP = { dur: 0.8, top: 0.4 };
export const JUMP = { clean: [0.3, 0.95], late: [0, 1.2] };       /* d (seconds ahead) windows */
/* the duck: held for `need` seconds within `win` seconds of the thing passing is clean; at least `part` is late */
export const DUCK = { win: 0.35, need: 0.2, part: 0.08 };
/* the climb: a pull moves the runner up half a row; a runner who makes none is helped up a pull every AUTO seconds (the first after AUTO_FIRST), at the walking pace of the checker; at the top the
   cat cheers for TOP seconds, then the slide takes SLIDE seconds */
export const CLIMB = { auto: 1.5, autoFirst: 2.0, top: 0.7, slide: 1.3 };
/* a finished runner's celebration is this long before the round is over (the splash, the cheer, the time on the flag) */
export const TAIL = 2.2;
/* a ghost is kept as a sample ten times a second: [x, lift, pose code] */
export const GHOST_HZ = 10;
export const POSE_CODE = { run: 0, jump: 1, duck: 2, climb: 3, stumble: 4, walk: 5, slide: 6, cheer: 7, balance: 8, swing: 9 };
/* the beam: the share of the time on it with the arms out that is clean (or late); arms down, the runner wobbles along at `wobble` of the pace */
export const BALANCE = { clean: 0.6, late: 0.25, wobble: 0.6 };
/* the vine: arms up seen up to `grab` seconds before the edge takes it in stride; at the edge a runner waits for arms up, and is helped across after `auto` seconds;
   the swing itself takes `dur` seconds whatever the gap (a little quicker than a run) */
export const SWING = { grab: 1.6, auto: 1.5, dur: 1.7 };
/* the shared lane (2026-12-08, decision 0127): every runner in one picture. A runner who drops more than PACK.span u behind the front one is carried along by a breeze
   (so nobody leaves the picture); a run that was carried is never kept as a best */
export const PACK = { span: 4.6 };
export const CODE_POSE = Object.fromEntries(Object.entries(POSE_CODE).map(([k, v]) => [v, k]));
/* THE PICTURE (decision 0127, 2026-12-08: it replaced 0103's stacked lanes): one picture that every runner shares, as wide as the screen, the camera following the pack.
   k is the world scale against 0103's one-player picture: half of it (the owner asked to see twice as much), a little less again when two to four share it (they spread out);
   gy is where the walkway runs at the camera's own level (the levels go up and down from there); top is the shell's band (the clock's and the faces' row). */
export const TOP_GAP = 0.111;
/* (0178, the playtest 2026-12-16: the runners were too small to follow on a TV from the sofa, so the camera comes in again: 0.5 and 0.42 until then; 0211: one runner a little nearer again, 0.6 until then; a pack stays, or its last runner leaves the picture) */
export const ZOOM = { one: 0.68, pack: 0.55 };
export function sceneOf(n, W, H){
  n = Math.max(1, Math.min(4, n | 0 || 1));
  return { x: 0, y: 0, w: W, h: H, k: n === 1 ? ZOOM.one : ZOOM.pack, gy: Math.round(H * 0.72), top: Math.round(H * TOP_GAP), index: 0, count: n };
}

/* ---------- a course from its description ---------- */
export function makeCourse(d){
  const obstacles = d.obstacles.map((o, i) => ({ ...o, i, ats: Array.isArray(o.at) ? o.at : [o.at] }));
  const zoneAt = (x) => { for (let i = d.zones.length - 1; i >= 0; i--) if (x >= d.zones[i].x0) return d.zones[i]; return d.zones[0]; };
  const finishX = obstacles.find(o => o.handle === 'pool').finish;
  return { ...d, obstacles, finishX, zoneAt, flags: d.flags || [], surprises: d.surprises || [], stars: d.stars || [Infinity, Infinity], length: finishX };
}

/* The pacing checker's timeline of a course (src/games/pacing.js, the format of docs/game-recipe.md): the zones, an action for every ask (a hop, a duck, each pull of a climb, the
   jump into the pool), the surprises, the celebration, the moves it teaches, and a cue CUE_LEAD seconds ahead of each action (and of the celebration). */
export function courseTimeline(course){
  const zones = course.zones.map(z => ({ id: z.id, t0: z.t0, t1: z.t1, kind: z.kind, energy: z.energy }));
  const moments = [], cues = [], extra = [];
  const MOVE = { jump: 'jump', duck: 'duck', climb: 'climb', pool: 'jump', balance: 'balance', swing: 'swing' };
  for (const o of course.obstacles) for (const t of o.ats){ moments.push({ t, move: MOVE[o.handle], kind: 'action' }); cues.push({ t: t - CUE_LEAD, move: MOVE[o.handle] }); }
  if (course.celebrate != null){ moments.push({ t: course.celebrate, move: 'celebrate', kind: 'action' }); cues.push({ t: course.celebrate - CUE_LEAD, move: 'celebrate' }); }
  for (const s of course.surprises) moments.push({ t: s.t, move: 'none', kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t || (a.kind === b.kind ? 0 : a.kind === 'action' ? -1 : 1)); cues.sort((a, b) => a.t - b.t);
  for (const m of moments) if (m.kind === 'action' && m.move !== 'celebrate' && !extra.includes(m.move)) extra.push(m.move);
  const tl = { secs: course.cap, short: true, zones, moments, moves: { main: 'run', extra }, cues };
  if (course.newMoves) tl.newMoveRule = { ...course.newMoves };
  return tl;
}

/* ---------- the ghost: positions over time only ---------- */
/* A ghost is { v: 1, time, hz, s: [[x, lift, code], ...] }: the runner's place along the course, how high off the ground and what they were doing, ten times a second. Never a picture. */
export function recordSample(rec, t, x, lift, code){
  const k = Math.floor(t * GHOST_HZ + 1e-9);
  while (rec.s.length <= k) rec.s.push([Math.round(x * 100) / 100, Math.round(lift * 100) / 100, code]);
}
/* the ghost at time t (seconds since GO), interpolated: { x, lift, code }; after its last sample it stays at the end */
export function ghostAt(g, t){
  const s = g.s, f = Math.max(0, t) * (g.hz || GHOST_HZ), k = Math.floor(f);
  if (!s.length) return { x: 0, lift: 0, code: 0 };
  if (k >= s.length - 1){ const e = s[s.length - 1]; return { x: e[0], lift: e[1], code: e[2] }; }
  const a = s[k], b = s[k + 1], u = f - k;
  return { x: a[0] + (b[0] - a[0]) * u, lift: a[1] + (b[1] - a[1]) * u, code: u < 0.5 ? a[2] : b[2] };
}
/* the second the ghost was at x (the first time it reached it), or null when it never did */
export function ghostTimeAt(g, x){
  const s = g.s, hz = g.hz || GHOST_HZ;
  for (let k = 1; k < s.length; k++) if (s[k][0] >= x && s[k - 1][0] < x){ const a = s[k - 1][0], b = s[k][0]; return (k - 1 + (b > a ? (x - a) / (b - a) : 0)) / hz; }
  if (s.length && s[0][0] >= x) return 0;
  return null;
}
/* the split at a flag: how far ahead (positive) or behind (negative) the runner is of the ghost, seconds, or null with no ghost */
export function splitAgainst(g, flagX, t){
  if (!g) return null;
  const gt = ghostTimeAt(g, flagX);
  return gt == null ? null : Math.round((gt - t) * 10) / 10;
}
/* the sign's words: "0.8 behind", "0.3 ahead", "Level!" (inside a twentieth of a second), or the time itself when there is no ghost */
export function splitText(delta, t){
  if (delta == null) return clock(t);
  if (Math.abs(delta) < 0.05) return 'Level!';
  return `${Math.abs(delta).toFixed(1)} ${delta > 0 ? 'ahead' : 'behind'}`;
}
/* a time the way the game writes it: 72.4 -> "1:12.4" (the results stage's own is the same) */
export function clock(secs){
  const tenths = Math.max(0, Math.round((Number(secs) || 0) * 10)), m = Math.floor(tenths / 600), s = (tenths % 600) / 10;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}
/* 1 to 3 stars for a finish time against the course's targets */
export function starsFor(course, time){ return time <= course.stars[1] ? 3 : time <= course.stars[0] ? 2 : 1; }

/* ---------- the ghost store: on this PC, per profile and per course; the family's best, and a record board ---------- */
const GHOST_KEY = (course, who) => `orlis_ghost_${course}_${who}`;
const BOARD_KEY = (course) => `orlis_course_board_${course}`;
export const FAMILY = 'family', BOARD_MAX = 5;
/* the browser's storage, or a stand-in in memory (a test, a page with none); every call is safe */
export function memoryStorage(){ const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, _m: m }; }
const defaultStorage = () => { try { return typeof localStorage !== 'undefined' && localStorage ? localStorage : null; } catch { return null; } };
export function makeGhostStore(storage = null){
  const st = () => storage || defaultStorage();
  const read = (key) => { try { const s = st(); const v = s && s.getItem(key); return v ? JSON.parse(v) : null; } catch { return null; } };
  const write = (key, v) => { try { const s = st(); if (s) s.setItem(key, JSON.stringify(v)); return !!s; } catch { return false; } };
  const valid = (g) => g && g.v === 1 && Number.isFinite(g.time) && Array.isArray(g.s) && g.s.length > 1 && g.s.every(a => Array.isArray(a) && a.length === 3) ? g : null;
  return {
    /* a profile's best run of the course (who: the profile's id), or null */
    load(course, who){ return valid(read(GHOST_KEY(course, who))); },
    /* the ghost a runner races: their own best, else the family's best (a guest, or a profile's first run), else none */
    raceOf(course, who){ return (who != null ? this.load(course, who) : null) || this.load(course, FAMILY); },
    /* a finished run: kept as the profile's best if it beats theirs, and as the family's if it beats that. Returns { own, family } (true where it became the best) */
    save(course, who, rec){
      const out = { own: false, family: false };
      const run = { v: 1, time: Math.round(rec.time * 10) / 10, hz: GHOST_HZ, s: rec.s };
      if (who != null){ const old = this.load(course, who); if (!old || run.time < old.time){ out.own = write(GHOST_KEY(course, who), run); } }
      const fam = this.load(course, FAMILY); if (!fam || run.time < fam.time){ out.family = write(GHOST_KEY(course, FAMILY), run); }
      return out;
    },
    /* the family's record board: the best few times, fastest first, each { time, who } (the nickname or "Guest") */
    board(course){ const b = read(BOARD_KEY(course)); return Array.isArray(b) ? b.filter(r => r && Number.isFinite(r.time)).slice(0, BOARD_MAX) : []; },
    addBoard(course, time, who){
      const b = this.board(course); b.push({ time: Math.round(time * 10) / 10, who: String(who || 'Guest').slice(0, 24) });
      b.sort((x, y) => x.time - y.time); b.length = Math.min(b.length, BOARD_MAX);
      write(BOARD_KEY(course), b); return b;
    },
    clear(course){ try { const s = st(); if (s){ s.removeItem(BOARD_KEY(course)); s.removeItem(GHOST_KEY(course, FAMILY)); } } catch {} }
  };
}

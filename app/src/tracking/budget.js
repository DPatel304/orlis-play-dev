/* How much work the camera is allowed to cost. Small decisions, kept apart
   from the tracker so they can be tested and tuned in one place.

   - CAM / HD: what the camera is asked for. The body tracker shrinks every
     picture to a small square anyway, so a big one costs capture and upload
     time for nothing; 640 wide is plenty (Settings can ask for the sharp one).
   - posesWanted: how many people to look for - the players, plus one
     watcher's worth of room - not always the most it can.
   - nextSkip: when one look takes longer than a frame, look at every 2nd
     (or 3rd) frame instead of stuttering; back to every frame when it's easy.
   - idle: nobody in view for a few seconds - look only now and then until
     someone steps in.
   - renderScale: the game's picture isn't drawn at more pixels than a TV can
     use (a 4K screen would be four times the drawing for little to see).      */
export const CAM = { width: 640, height: 360, frameRate: 30 };
export const HD = { width: 1280, height: 720, frameRate: 30 };
/* Home and its pages (the owner, 2026-12-21): the camera stays on but nearly idle - a small picture, a few a second, and no tracker looking at it */
export const STANDBY = { width: 320, height: 180, frameRate: 5 };

export const posesWanted = (players, max = 4) => Math.max(1, Math.min(max, Math.round(players || 1) + 1));

export const SLOW_MS = 32, EASY_MS = 12, MAX_SKIP = 3;
export function nextSkip(skip, inferMs){
  if (inferMs > SLOW_MS && skip < MAX_SKIP) return skip + 1;
  if (inferMs < EASY_MS && skip > 1) return skip - 1;
  return skip;
}

export const IDLE_AFTER = 3;        /* seconds with nobody in view before slowing down */
export const IDLE_EVERY_MS = 250;   /* ...to a look this often */
export const isIdle = (emptyForSeconds) => emptyForSeconds > IDLE_AFTER;

/* Looking closer at small players (zoom.js, off unless the owner turns it on): how many cut-out looks may follow the full-frame look.
   None while looks are already being skipped (the machine is struggling), none when the full look plus one crop would run past
   ZOOM_MAX_MS (a bit under SLOW_MS, where nextSkip starts skipping), else as many as fit, up to MAX_CROPS. A crop costs about what a
   full look does (the tracker shrinks both to the same small square), so until one has been timed, cropMs is taken as the full look's. */
export const ZOOM_MAX_MS = 24, MAX_CROPS = 2;
export function zoomBudget({ skip = 1, fullMs = 0, cropMs = 0 } = {}){
  if (skip > 1) return 0;
  const one = cropMs > 0 ? cropMs : fullMs;
  if (!(fullMs > 0) || !(one > 0)) return 0;                       /* (nothing timed yet: no guessing) */
  return Math.max(0, Math.min(MAX_CROPS, Math.floor((ZOOM_MAX_MS - fullMs) / one)));
}

/* Exact hands (hands.js, off unless the owner turns it on) shares those rules: no hand crops while looks are being skipped, and the full look, any
   zoom crops already taken and the hand crops stay under ZOOM_MAX_MS; at most HAND_MAX_CROPS (2) a look. A hand crop costs what it was timed at
   (handMs), until then what a full look does. */
export const HAND_MAX_CROPS = 2;
export function handBudget({ skip = 1, fullMs = 0, spentMs = 0, handMs = 0 } = {}){
  if (skip > 1) return 0;
  const one = handMs > 0 ? handMs : fullMs;
  if (!(fullMs > 0) || !(one > 0)) return 0;
  return Math.max(0, Math.min(HAND_MAX_CROPS, Math.floor((ZOOM_MAX_MS - fullMs - spentMs) / one)));
}

export const MAX_PIXELS = 2.6e6;   /* about a 1080p screen and a bit */
/* a 2D game that runs slow is drawn at fewer pixels: about 1600x900, then 1280x720 (governor.js) */
export const SOFTER = [{ most: MAX_PIXELS }, { most: 1.44e6 }, { most: 0.93e6 }];
export const LAPTOP_PIXELS = 1.44e6, LAPTOP_3D = 0.75;   /* on a laptop: about 1600x900 for 2D games; 3D games' picture at 3/4 of its usual pixel ratio */

/* Is this a laptop? It has a real battery: a desktop or TV PC reports none, or the stand-in (charging, full, nothing to charge). The owner can force it
   either way (localStorage 'orlis_laptop' = '1' / '0'); a battery seen once counts from then on. Not a laptop until the check (startup, async) has answered, so CI pictures stay as they are. */
export const isLaptopBattery = (b) => !!b && !(b.charging === true && b.level === 1 && !b.chargingTime);
let laptop = false;
export const isLaptop = () => laptop;
export async function detectLaptop(nav = globalThis.navigator, store = globalThis.localStorage){
  let o = null; try { o = store.getItem('orlis_laptop'); } catch {}
  if (o === '1' || o === '0') laptop = o === '1';
  else {
    /* (a laptop plugged in and full looks like a desktop, so a battery seen once is remembered) */
    try { laptop = isLaptopBattery(await nav.getBattery()); } catch { laptop = false; }
    try { if (laptop) store.setItem('orlis_laptop_seen', '1'); else laptop = store.getItem('orlis_laptop_seen') === '1'; } catch {}
  }
  return laptop;
}
export function renderScale(cssW, cssH, dpr = 1, maxDpr = 2, maxPixels = isLaptop() ? LAPTOP_PIXELS : MAX_PIXELS){
  let d = Math.min(maxDpr, dpr || 1);
  const px = cssW * cssH * d * d;
  if (px > maxPixels) d *= Math.sqrt(maxPixels / px);
  return Math.max(0.5, d);
}

/* The spare look (measured 2026-12-17, tools/tracking-cost-bench.mjs). The body tracker follows the people it already has from one picture to
   the next, and runs its "find people" pass (the detector) only while it has fewer than it was asked for. posesWanted asks for the players
   and ONE MORE, so with everyone in and nobody else about it never has enough and finds people afresh on every look: about a third of what a
   look costs (one player: 31 ms a look against 49 on a plain CPU). In a round, once every player is followed and the camera has seen nobody
   else for SPARE_SETTLE_MS, the spare is dropped and the tracker only follows. It comes back at once when a player goes missing or (it can
   only be seen while the spare is on) anybody else is in view, and if a player goes missing within SPARE_GUARD_MS of dropping it, it stays
   on for the rest of the round. Outside a round (joining, How to play, results) nothing changes: the spare is how newcomers are found.
   Changing it restarts the tracker's graph (about 12 ms, once), so it changes rarely: off only after the settle, back on at most once a gap.
   state: { spare, okSince, offAt, stuck }, or null to start; gives the new state.                                                         */
export const SPARE_SETTLE_MS = 1500, SPARE_GUARD_MS = 1500;
export function spareStep(state, { now = 0, round = false, need = 0, seen = 0, missing = 0 } = {}){
  const st = state ? { ...state } : { spare: true, okSince: null, offAt: -1e9, stuck: false };
  if (!round || !(need > 0)) return { spare: true, okSince: null, offAt: -1e9, stuck: false };
  if (missing > 0){
    if (!st.spare){ st.spare = true; if (now - st.offAt < SPARE_GUARD_MS) st.stuck = true; }
    st.okSince = null;
  } else if (st.spare && seen > need){
    st.okSince = null;                               /* (somebody else is in view: keep looking for them) */
  } else if (st.spare && !st.stuck){
    if (st.okSince == null) st.okSince = now;
    if (now - st.okSince >= SPARE_SETTLE_MS){ st.spare = false; st.offAt = now; st.okSince = null; }
  }
  return st;
}
/* how many people to ask the tracker for: the usual number (posesWanted), or just the players while the spare is dropped */
export const posesNow = (wanted, need, st) => st && !st.spare && need > 0 ? Math.min(wanted, need) : wanted;

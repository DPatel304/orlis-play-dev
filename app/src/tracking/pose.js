import { CAM, HD, STANDBY, posesWanted, nextSkip, isIdle, IDLE_EVERY_MS, zoomBudget, ZOOM_MAX_MS, handBudget, spareStep, posesNow } from './budget.js';
import { switchOn, twoCamIds, setTwoCamIds, swapTwoCams } from './switches.js';
import { TwoCam } from './crossview.js';
import { invertCalibration, loadCalibration, saveCalibration, resetCalibration } from './stereo.js';
import { twoPlacement } from './placement.js';
import { isSlow } from './schedule.js';
import { tune, onTune } from './tuning.js';
import { sampleSignature, sigDistance, appearanceCost, blendSignature, CONTEST, REMEMBER_MS, REJOIN_MAX, SAMPLE_EVERY_MS, LEARN_EVERY_MS } from './appearance.js';
import { pickTargets, mapLandmarksFromCrop, squareRegion, BODY_PER_TORSO } from './zoom.js';
import { ARMS, BAND_PX, MAX_BAND_CROPS, wristWindow, bodyBlobs, bandsSeen, bandCost, refineWrist, sampleBand, BandLearner, torsoShare, bandWeight, drift, packRange, BAND_MIN_CONF, BAND_MAX_MS } from './bands.js';
import { handRegion, fitHand, takeRun, newFit, ease, palmFrom, gripNow, pickHands, HAND_PX, NEAR } from './hands.js';
import { Recorder } from './recorder.js';
import { steadyFilter, led } from './steady.js';
import { sureness, quieted } from './unseen.js';
import { newCalm, calmSample, calmPalm, calmHeld, calmDraw, calmPoint, calmInfo, palmWeight } from './calm.js';
import { frameRateIdeal, describeTrack, fpsPlan, exposurePlan, MIN_LOOK_GAP_MS } from './camera.js';
import { meanLuminance, estimateLight, verdict as lightVerdict } from './lighting.js';
import { shapeOf, learnShape, shapeDistance, shapeCost, bestAssignment, Hold, SHAPE_REJOIN, SHAPE_MIN_N, SHAPE_FAST_MS, SHAPE_SLOW_MS, MEMORY_MS, HOLD_ON, HOLD_OFF, HOLD_MAX_S, HOLD_OVER, HOLD_TOUCH, HOLD_MARGIN } from './shape.js';

/* (the names of the body's points, the skeleton, and the players' colours:
   in pose-shared.js, which games can carry without the camera engine) */
import { handUp } from './arms-up.js';
import { L, BONES, MAX_PLAYERS, PLAYING, PLAYER_COLORS, headOf, sizeOf } from './pose-shared.js';
export { L, BONES, MAX_PLAYERS, PLAYING, PLAYER_COLORS, headOf, sizeOf };

/* The tracker's code (MediaPipe): loaded the first time the tracker starts, so Home starts without it. `_files` is set once it is here. */
let FilesetResolver, PoseLandmarker, HandLandmarker;

/* Steadying the landmarks: a One Euro filter on each - smoothing hard
   while a point is nearly still, where the camera's jitter shows, and less
   and less the faster it moves, so a quick reach isn't left behind. At rest
   it filters at MIN_CUTOFF Hz; each screen-width a second of speed lifts
   that by BETA Hz. */
export const MIN_CUTOFF = 0.7, BETA = 6, D_CUTOFF = 0.4;
/* ...as the owner's tuning sliders have them (Settings > Tuning; the same numbers unless moved): one copy, refreshed when a slider moves, never looked up per frame */
const smoothing = { min: tune('hands.smoothMin'), beta: tune('hands.smoothBeta') };
onTune(() => { smoothing.min = tune('hands.smoothMin'); smoothing.beta = tune('hands.smoothBeta'); });
const alpha = (cutoff, dt) => { const tau = 1 / (2 * Math.PI * cutoff); return 1 / (1 + tau / Math.max(dt, 1e-3)); };
/* One coordinate through the filter: f holds { x, dx } between frames. */
export function oneEuro(f, x, dt, minCutoff = smoothing.min, beta = smoothing.beta){
  if (f.x == null){ f.x = x; f.dx = 0; return x; }
  const dx = (x - f.x) / Math.max(dt, 1e-3);
  f.dx += (dx - f.dx) * alpha(D_CUTOFF, dt);
  f.x += (x - f.x) * alpha(minCutoff + beta * Math.abs(f.dx), dt);
  return f.x;
}
/* Drawing between samples. The camera gives a new picture of the body 10 to 30 times a second but the screen draws at up to 165,
   so a hand drawn straight from the last sample holds still, then jumps. Instead each landmark keeps its last two filtered samples
   and is drawn on the line between them, one sample interval behind the newest, so the motion is continuous. When a sample is
   late it carries on at the same speed, but never for more than LEAD_MAX seconds, and when the next one comes the drawing
   continues from where it was and eases to it (it never steps back to the older sample). */
export const LEAD_MAX = 0.03, IV_MIN = 0.008, IV_MAX = 0.25;
/* One coordinate drawn: the stretch from a (where it was drawn when the sample came) to b takes iv seconds; after that it goes on
   at b's own speed, (b - before) / iv, for at most LEAD_MAX. */
export function between(a, b, before, iv, since){
  const u = since / iv;
  if (u <= 1) return a + (b - a) * Math.max(0, u);
  return b + (b - before) / iv * Math.min(since - iv, LEAD_MAX);
}
/* The hand that drives the cursor only changes when the other one is
   clearly better seen - not back and forth every frame. */
const HAND_SWAP = 0.2;
/* the raised hand points: a hand this much higher (picture heights) than the other takes over, however well each is seen */
const HAND_RAISED = 0.1;
let LEAD_OFF = false;                 /* (a test turns the drawn lead off, to show hits and scores do not depend on it) */
export const setLead = (on) => { LEAD_OFF = !on; };
const calmReduced = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };   /* (Calm hands' lead stays off then: no motion that is not the hand's) */
const LOST_AFTER = 0.6;     /* seconds without a detection before a player counts as gone */

/* Players and watchers. Everyone the camera can see is looked at, but only
   someone standing up, and about as close to the TV as the nearest person,
   joins in: a grown-up on the sofa is sitting, and further back. Once in, a
   player is followed by where they are rather than by their place in the
   line, so a squat in Animal Copycat doesn't drop them; sitting down or
   stepping back for WATCH_AFTER seconds does.

   What tells a player from a watcher (three things, none of them clever):
   1. SIZE, as a share of the biggest body in view (torso, shoulders to hips).
      A 6 to 8 year old beside a parent is 49 to 60% of them, so the bar is
      low: JOIN_CLOSE 0.46 to take a place, and, once in, only STAY_CLOSE 0.38
      to keep it (a child who bends, squats or leans in toward the screen
      comes and goes through the 50s; someone on the sofa or at the back of
      the room is 35 to 45%). Size is never decided in one frame - a player
      has to be under STAY_CLOSE for WATCH_AFTER seconds to be dropped.
   2. STANDING. A seated body has its knees level with its hips (seated()).
      A body whose knees are in the picture but can't be seen is behind
      someone or something in front of it, so it doesn't join (legs below the
      bottom of the picture are fine: a child up close).
   3. STILL FOR A MOMENT. To join you stand still for JOIN_AFTER seconds: a
      body that keeps moving more than STEADY torso lengths across the picture
      is walking through, not joining.
   Position in the frame is not used: a grown-up's hips are higher than a
   child's however far back each stands. And once in, a player is followed by
   body, not just hips (SIZE_COST, SAT_COST, UPPER_COST below), so someone
   walking by behind them can't take their place when they cross. */
export const SEEN_MAX = 4;          /* people the camera looks for at once */
export const JOIN_CLOSE = 0.46;     /* body size, as a share of the biggest in view, to take a place */
export const STAY_CLOSE = 0.38;     /* ...and to keep it */
export const CLOSE = JOIN_CLOSE;    /* (the old name: what it takes to count as close) */
export const SEATED = 0.45;         /* knee drop below the hips, in torso lengths, under which you're sitting */
const STEADY = 0.4;                 /* torso lengths a joiner may wander while they wait the JOIN_AFTER seconds */
export const WATCH_AFTER = 4;       /* seconds sitting or back before a player becomes a watcher */
const BACK_MS = 10000;              /* in a round, a player lost this lately has their place back the moment they are seen again near it */
const REFIND_SIZE = 1.8;            /* a body picked up again by its head is within this factor of the player's own size */
/* Following a player from frame to frame is nearest hips, but with costs added (picture heights of distance) so that a body walking past
   behind them, or sitting behind them, doesn't take over their place when it crosses their hips: */
const SIZE_COST = 0.3;              /* ...per unit of log size ratio (a doubling in size is worth 0.2) */
const SAT_COST = 0.3;               /* ...a seated body, for a player who isn't sitting */
const DEPTH_COST = 0.5;             /* ...(two cameras only) per unit of log depth ratio: a body at another depth, as the two views measure it, than the player's last */
const UPPER_COST = 0.5;             /* ...the shoulders and head not being where this player's were (mean distance, after the hips' own move) */
const upper = (lm) => ({ sh: { x: (lm[L.L_SHOULDER].x + lm[L.R_SHOULDER].x) / 2, y: (lm[L.L_SHOULDER].y + lm[L.R_SHOULDER].y) / 2 }, hd: headOf(lm) });
const MATCH = 0.25;                 /* how far a player can move between detections and still be them */
const SAME = 0.5;                   /* torso lengths apart under which two skeletons are one person */
/* One head, one person. Two skeletons whose heads are within HEAD_SAME
   torso lengths are the same person, however their hips disagree; a
   newcomer whose head is within HEAD_TAKEN of a player's is that player,
   not someone new; and a player lost for a moment picks their body up again
   by its head, within REFIND of where it was. */
export const HEAD_SAME = 0.4, HEAD_TAKEN = 0.6, REFIND = 0.35;
/* Joining takes a face and a moment. Phantoms - a coat on a chair, a
   shadow, a reflection, a glitch for a few frames - rarely show a clear
   face and rarely last; a child does both. Once in, a player stays in
   whichever way they face. */
export const JOIN_AFTER = 0.5;      /* seconds seen steadily, face and all, before joining */
const FACE_SEEN = 0.7;              /* landmark confidence that counts as clearly seen */

const apart = (a, b) => Math.hypot((a.x - b.x) * 16 / 9, a.y - b.y);

/* The model sometimes reports one person twice, two skeletons nearly on top
   of each other - or sharing a head with the hips somewhere else. Keep the
   clearer of any pair whose shoulders and hips both sit within half a torso
   of each other, or whose heads are within HEAD_SAME. */
export function onePerPerson(people){
  const mid = (lm, a, b) => ({ x: (lm[a].x + lm[b].x) / 2, y: (lm[a].y + lm[b].y) / 2 });
  const vis = (lm) => lm.reduce((s, k) => s + (k.v ?? k.visibility ?? 1), 0);
  const kept = [];
  for (const lm of [...people].sort((a, b) => vis(b) - vis(a))){
    const sh = mid(lm, L.L_SHOULDER, L.R_SHOULDER), hp = mid(lm, L.L_HIP, L.R_HIP), size = sizeOf(lm);
    const twin = kept.some(o => {
      const osh = mid(o, L.L_SHOULDER, L.R_SHOULDER), ohp = mid(o, L.L_HIP, L.R_HIP), s = Math.max(size, sizeOf(o)) * SAME;
      if (Math.hypot((sh.x - osh.x) * 16 / 9, sh.y - osh.y) < s && Math.hypot((hp.x - ohp.x) * 16 / 9, hp.y - ohp.y) < s) return true;
      return apart(headOf(lm), headOf(o)) < Math.max(size, sizeOf(o)) * HEAD_SAME;
    });
    if (!twin) kept.push(lm);
  }
  return kept;
}

/* Looking closer (zoom.js): the full-frame bodies plus what the cut-out looks found, one entry per person. A cut-out body counts only if
   it is plausibly the person it was cut out for (its hips well inside the square, its torso within a factor of two of what was
   expected); it then competes with any full-frame body of the same person like any twin does (onePerPerson keeps the clearer one), and
   is simply added where the full frame missed them. `crops`: [{ lm (full-frame, as the tracker gives them), target }]. */
export const ZOOM_SIZE_RATIO = 2;
export function mergeZoomed(full, crops){
  const kept = [];
  for (const { lm, target } of crops){
    if (!lm || lm.length < 29) continue;
    const r = target.region, hx = (lm[L.L_HIP].x + lm[L.R_HIP].x) / 2, hy = (lm[L.L_HIP].y + lm[L.R_HIP].y) / 2;
    if (hx < r.x0 + r.w * 0.05 || hx > r.x0 + r.w * 0.95 || hy < r.y0 + r.h * 0.05 || hy > r.y0 + r.h * 0.95) continue;
    const sz = sizeOf(lm);
    if (!(sz > 0) || (target.expect && (sz > target.expect * ZOOM_SIZE_RATIO || sz * ZOOM_SIZE_RATIO < target.expect))) continue;
    kept.push(lm);
  }
  return kept.length ? onePerPerson([...full, ...kept]) : full;
}

/* A face the camera can clearly see: the nose and at least one eye, with
   the head above the shoulders. */
export function faceSeen(lm){
  const vis = (k) => (lm[k].v ?? lm[k].visibility ?? 1) > FACE_SEEN;
  const shY = (lm[L.L_SHOULDER].y + lm[L.R_SHOULDER].y) / 2;
  return vis(L.NOSE) && (vis(L.L_EYE) || vis(L.R_EYE)) && lm[L.NOSE].y < shY;
}

/* Sitting: the knees are nearly level with the hips, because the thighs
   point at the camera. With no knee in sight there's no telling, and it
   counts as standing - a child up close often has their legs out of frame. */
export function seated(lm){
  const vis = (k) => (lm[k].v ?? lm[k].visibility ?? 1) > 0.5;
  const knees = [L.L_KNEE, L.R_KNEE].filter(k => vis(k) && lm[k].y < 1);      /* (below the picture is a guess, however sure) */
  if (!knees.length) return false;
  const hipY = (lm[L.L_HIP].y + lm[L.R_HIP].y) / 2;
  const drop = knees.reduce((a, k) => a + lm[k].y, 0) / knees.length - hipY;
  return drop < SEATED * sizeOf(lm);
}

/* Legs that are in the picture but can't be seen: both knees low in confidence while their place is inside the frame, so something
   - a person, a table - is in front. (Knees below the bottom of the picture aren't hidden, just not there.) Such a body doesn't join. */
export function legsHidden(lm){
  const vis = (k) => (lm[k].v ?? lm[k].visibility ?? 1) > 0.5;
  const kn = [L.L_KNEE, L.R_KNEE];
  if (kn.some(vis)) return false;
  return kn.every(k => lm[k].y < 0.97);
}


function blank(i){
  return {
    id:i, color:PLAYER_COLORS[i], present:false, lostFor:99, watching:0, at:null,
    lm:null, raw:null,
    hands:{ left:{x:.5,y:.5,vx:0,vy:0,speed:0}, right:{x:.5,y:.5,vx:0,vy:0,speed:0} },
    centre:{x:.5,y:.5}, scale:0.3
  };
}

function withTimeout(promise, ms){
  return Promise.race([
    promise,
    new Promise((_, rej) => setTimeout(() => rej(new Error('timed out after ' + (ms/1000) + 's')), ms))
  ]);
}

/* the camera is started over (quietly) if no new picture comes for this long, and not more often than this */
export const FROZEN_MS = 4000, HEAL_EVERY_MS = 30000;

export const pose = {
  ready:false, usingCamera:false, reason:'', detail:'', activeId:'',
  players:Array.from({ length: MAX_PLAYERS }, (_, i) => blank(i)),
  cap:PLAYING,               /* how many places can fill (see PLAYING) */
  admit:null,                /* null: any free place may fill. A Set of places (seats) once a round has begun: only those may fill (the children who were there at GO; a later arrival waits for the next round, 0091) */
  door:null,                 /* (0285) hands up to play: while a number, the places start empty, only somebody with a hand up takes one, and this many can */
  /* everyone is let go, and the tracker looks for a few more people than can play: the ones with their hands up may stand among many */
  openDoor(room){
    for (const p of this.players){ p.present = false; p.lm = p.at = p.head = p.goneAt = null; p.lostFor = 99; }
    this._cands = []; this._hold = []; this.admit = null; this.door = Math.min(room, this.cap);
    this.wanted = SEEN_MAX + 2; this._setPoses(this.wanted);
  },
  /* who has joined: somebody the camera loses keeps their place for `grace` seconds */
  joined(grace = 3){ return new Set(this.players.flatMap((p, i) => p.present || p.goneAt != null && this.clock() - p.goneAt < grace * 1000 ? [i] : [])); },
  /* seats: who plays (nobody else can come in), or null: whoever is in view, as without a door */
  closeDoor(seats = null){ this.door = null; this.admit = seats && new Set(seats); this.look(this.cap); },
  personCount:0,             /* players: people in the game */
  seenCount:0,               /* everyone the camera can see, watchers too */
  /* Measured, not declared. "Will it run on a Pi" is a question about these
     three numbers and nothing else, so the app has to be able to answer it on
     whatever machine it is sitting on. */
  fps:0, inferMs:0, _hits:0, _since:0,
  /* What the camera costs (see budget.js): look at every Nth frame when a look
     is slow; look only now and then when nobody is there; not at all while the
     pause screen is up. `wanted` is how many people to look for. */
  skip:1, paused:false, wanted:SEEN_MAX, _n:0, _acc:0, _emptyFor:0, _idleAt:0,
  clock:() => performance.now(),   /* (ms; a test can set its own) */
  worker:null, _wbusy:false, _wres:null,
  look(players){
    const n = players == null ? SEEN_MAX : posesWanted(players, SEEN_MAX);
    this._spare = null;
    if (n === this.wanted && n === this._numPoses) return;
    this.wanted = n;
    this._setPoses(n);
  },
  /* what the tracker is asked for right now (`wanted`, or fewer while the spare look is dropped: budget.js spareStep) */
  _numPoses:SEEN_MAX, _spare:null,
  _setPoses(n){
    if (n === this._numPoses) return;
    this._numPoses = n;
    const options = { numPoses:n };
    try { if (this.lm) this.lm.setOptions(options); } catch (e){}
    try { if (this.worker) this.worker.postMessage({ t:'opts', options }); } catch (e){}
  },
  /* After each look (one camera): in a round, drop the spare look once every player is followed and nobody else is about (budget.js spareStep) */
  _spareCheck(){
    const round = this.admit instanceof Set && this.admit.size > 0 && !this._two;
    let missing = 0;
    if (round) for (const i of this.admit){ const p = this.players[i]; if (!p || !p.present || p.lostFor > 0.1) missing++; }
    this._spare = spareStep(this._spare, { now: this.clock(), round, need: round ? this.admit.size : 0, seen: this.seenCount, missing });
    this._setPoses(posesNow(this.wanted, round ? this.admit.size : 0, this._spare));
  },

  /* Mouse stands in for a body when there is no camera: the whole interface is
     hover-driven, so a pointer can reach everything a hand can. Without it the
     app is untestable on any machine that cannot see a person. */
  mouse:{ active:false, x:.5, y:.5, clicks:0 },     /* clicks: how many presses so far (a game that wants a click for "pick up, put down" compares it with what it saw) */

  /* The camera is on only while it's wanted - in a game, or the camera
     check - in standby on Home and its pages (standby(): small, slow, no
     tracker), and off everywhere else, so the laptop isn't watching anyone,
     or working, for nothing. on() turns it
     on (the first time, loading the body tracker as well) and off() turns it
     off; the tracker stays loaded, so the next on() takes a moment, not
     seconds. Each on() tries the camera afresh: one that was missing or
     refused last time may be there now. */
  on:false,
  setVideo(video, { forceMouse = false } = {}){
    this.video = video;
    if (forceMouse){ this.reason = 'debug'; this.enableMouse(); }
  },
  async wake(){
    this._goal = 'on';
    if (this.reason === 'debug') return false;
    if (this.on && this.ready) return true;
    if (this._waking) return this._waking;
    this._waking = this._wake().finally(() => { this._waking = null; });
    return this._waking;
  },
  async _wake(){
    try {
      if (this._pend) await this._pend;
      /* (from Home's standby: the same camera back to full size, no new getUserMedia) */
      const t = this._keep();
      if (t){ this._want = true; await t.applyConstraints(this._ask(this._size())).catch(() => {}); if (switchOn('camera')) this._sharpen(t); }
      else await this._open(this.preferred(), false);
    } catch (e){
      if (e && e.name === 'Off') return false;
      this.reason = (e && e.name) === 'NotAllowedError' ? 'denied' : 'nocamera';
      this.enableMouse();
      return false;
    }
    if (!this.lm && !this.worker){
      /* Local copies if `npm run offline` has been run, otherwise the CDN. A
         living-room box should not need the internet, but nobody should have to
         download 40MB before they can try it either.

         Opened straight off the filesystem there is nothing to probe: a fetch of
         a sibling file from a file:// page is refused by CORS, which logs an
         error and tells us nothing. Skip to the CDN. */
      /* (The Windows app always carries them, and says so.) */
      const local = typeof window !== 'undefined' && window.ORLIS_LOCAL ? true
        : location.protocol === 'file:' ? false
        : await fetch('/wasm/vision_wasm_internal.js', { method:'HEAD' })
                .then(r => r.ok).catch(() => false);
      const wasmDir = local ? '/wasm'
        : 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.1.0/wasm';
      const model = local ? '/models/pose_landmarker_lite.task'
        : 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/' +
          'pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
      /* The runtime is tens of megabytes over somebody else's CDN. If it is slow,
         blocked or offline, the app used to sit on "Starting the camera…"
         forever with the camera light on and nothing to show for it. Give it a
         deadline and say what went wrong instead. */
      /* (the opt-in smoother way first; if it can't start, the usual way) */
      if (this.smoother() && !this.worker && typeof Worker !== 'undefined' && await this._startWorker(wasmDir, model)){
        this.reason = ''; this.mouse.active = false;
        this.ready = true; this.usingCamera = true; this.on = true;
        return this._want ? true : (this._close(), false);
      }
      try {
        ({ FilesetResolver, PoseLandmarker, HandLandmarker } = await import('@mediapipe/tasks-vision'));
        const files = await withTimeout(FilesetResolver.forVisionTasks(wasmDir), 25000);
        this._files = files; this._model = model; this._local = local;      /* (kept: the zoom's own tracker, and the hand model, are made from the same) */
        this.lm = await withTimeout(PoseLandmarker.createFromOptions(files, {
          baseOptions:{ modelAssetPath: model, delegate:'GPU' },
          runningMode:'VIDEO', numPoses:this.wanted,
          minPoseDetectionConfidence:0.5, minPosePresenceConfidence:0.5, minTrackingConfidence:0.5
        }), 40000);
        this._numPoses = this.wanted;
      } catch (e){
        this.reason = local ? 'badassets' : 'nonetwork';
        this.detail = (e && e.message) || String(e);
        this._close();
        this.usingCamera = false;
        this.enableMouse();
        return false;
      }
    }
    /* (turned off again while it was starting) */
    if (!this._want){ this._close(); return false; }
    this.reason = ''; this.mouse.active = false;
    this.ready = true; this.usingCamera = true; this.on = true;
    /* Two cameras (Settings > Testing, off unless on): the second camera and its model open in the background; until they are ready this is one camera */
    if (switchOn('twocam')) this._twoOpen().catch(() => {});
    return true;
  },
  /* the camera off: the light goes out, and nobody's tracked */
  sleep(){
    this._goal = 'off'; this._want = false;
    this._close();
    this._forget();
  },
  /* Home and its pages (the owner, 2026-12-21): the camera stays on, but costs next to nothing - STANDBY's small, slow picture and no
     tracker (pose.update is not called there). A game's wake() takes the same camera back to full size, with no wait and no new light. */
  standby(){
    this._goal = 'standby';
    if (this.reason === 'debug') return;
    const busy = this._waking || this._pend;          /* (still starting: standby once it has, unless a game or sleep() came since) */
    if (busy) return busy.then(() => this._goal === 'standby' && this.standby());
    this._forget();
    const t = this._keep();
    return this._pend = (t ? t.applyConstraints(this._ask(STANDBY)) : this._open(this.preferred(), false, STANDBY))
      .catch(() => {}).finally(() => { this._pend = null; });
  },
  /* the live camera track, if it is the camera wanted (a camera picked in Settings since is opened afresh) */
  _keep(){
    try {
      const t = this.video && this.video.srcObject && this.video.srcObject.getVideoTracks()[0], id = this.preferred();
      return t && t.readyState === 'live' && (!id || t.getSettings().deviceId === id) ? t : null;
    } catch (e){ return null; }
  },
  _size(){ return this.sharp() ? HD : CAM; },
  _ask(c){ return { width:{ideal:c.width}, height:{ideal:c.height}, frameRate:(c !== STANDBY && switchOn('camera') && frameRateIdeal(true)) || {ideal:c.frameRate} }; },
  /* nobody's tracked */
  _forget(){
    this.on = false;
    for (const p of this.players){ p.lm = null; p.present = false; p.lostFor = 99; }
    this.personCount = 0; this.seenCount = 0; this.fps = 0;
    this.skip = 1; this._n = 0; this._acc = 0; this._emptyFor = 0; this._wbusy = false;
    for (const p of this.players){ p.app = null; p.goneAt = null; p.zoomAt = 0; p.shape = null; p.band = null; p.bandL = null; p.palm = null; p.wr = null; }
    this._zoomInfo = null; this._hold = []; this._bandLearning = false; this._bandEv = null; this._spare = null;
  },
  /* Settings can ask for the sharper (and costlier) picture, or for the
     tracker to work off the main thread. Kept as plain flags so nothing here
     breaks when storage is unavailable. */
  sharp(){ try { return localStorage.getItem('orlis_camsharp') === '1'; } catch (e){ return false; } },
  smoother(){ try { return localStorage.getItem('orlis_trackworker') === '1'; } catch (e){ return false; } },
  /* The owner's two tracking switches (Settings > Testing; off unless turned on): recognise players by their clothes
     (appearance.js) and look closer at small players (zoom.js). A test sets these directly. */
  appearanceOn(){ return switchOn('appearance'); },
  zoomOn(){ return switchOn('zoom'); },
  infoOn(){ return switchOn('info'); },
  bandsOn(){ return switchOn('bands'); },
  palms: false,      /* (a game that follows the palms, `palms: true` in its metadata, has exact hands while it is played, whatever the switch: main.js) */
  handsOn(){ return this.palms || switchOn('hands'); },
  async _open(deviceId, exact, size = this._size()){
    this._want = true;
    const stream = await navigator.mediaDevices.getUserMedia({
      video: Object.assign(this._ask(size),
        /* Ask for the remembered camera by id. The moment a second one exists -
           a phone running Camo, a USB webcam beside the laptop's built-in -
           whatever Windows calls default is as likely to be the wrong one, and
           without this there is no way to say otherwise. An id that has gone
           away is `ideal`, not `exact`, so an unplugged camera degrades to the
           default instead of refusing to start. */
        deviceId ? { deviceId: exact ? { exact: deviceId } : { ideal: deviceId } } : {}),
      audio:false
    });
    if (!this._want){ stream.getTracks().forEach(t => t.stop()); throw Object.assign(new Error('off'), { name:'Off' }); }
    this.activeId = stream.getVideoTracks()[0].getSettings().deviceId || deviceId || '';
    this._close(true);                                  /* (a standby camera being swapped for another: its light goes out) */
    this.video.srcObject = stream;
    await this.video.play();
    /* Sharper camera (camera.js; Settings > Testing, off unless on): never holds up the start, never throws */
    if (switchOn('camera') && size !== STANDBY) this._sharpen(stream.getVideoTracks()[0]);
  },
  /* Ask for 60 fps once more if the camera can and isn't, and start watching the light for a shorter exposure. */
  async _sharpen(track){
    try {
      this._camTrack = track; this._camState = null; this._camLum = null; this._lumAt = 0;
      let d = describeTrack(track);
      const plan = fpsPlan(d);
      if (plan){ try { await track.applyConstraints(plan); } catch (e){ /* (it stays as it is) */ } d = describeTrack(track); }
      this.camInfo = d;
    } catch (e){ this._camTrack = null; }
  },
  /* every look, when Sharper camera is on and the camera was opened with it: the smoothed brightness (twice a second, from the tracker's
     small picture copy), and the exposure plan from it */
  _camTick(wall){
    try {
      const track = this._camTrack;
      if (!track) return;
      if (!switchOn('camera')){
        if (this._camState && this._camState.mode === 'short'){ this._camState = null; track.applyConstraints({ advanced: [{ exposureMode: 'continuous' }] }).catch(() => {}); }
        this._camTrack = null; return;
      }
      if (wall - this._lumAt < 500) return;
      this._lumAt = wall;
      const pic = this._grab(), l = pic ? meanLuminance(pic, 2) : null;
      if (l == null) return;
      this._camLum = this._camLum == null ? l : this._camLum + (l - this._camLum) * 0.15;
      const d = describeTrack(track), r = exposurePlan(d, this._camLum, this._camState, wall);
      this.camInfo = d; this._camState = r.state;
      if (r.constraints) track.applyConstraints(r.constraints).catch(() => { this._camState = { mode: 'auto', at: wall + 60000 }; });
    } catch (e){ this._camTrack = null; }
  },
  /* Quietly starting the camera over, with no screen and nothing to press (there's no Re-calibrate button to ask
     for it): when its pictures stop coming (a frozen or unplugged-and-back camera), or when nobody's been seen for
     a long while in a game. Players are started over, as for a new camera; the tracker stays loaded. At most once
     every half minute. Gives back whether it tried. */
  async heal(){
    if (!this.on || this.mouse.active || this._healing || !this.video) return false;
    const now = performance.now();
    if (this._healedAt && now - this._healedAt < HEAL_EVERY_MS) return false;
    this._healedAt = now; this._healing = true;
    try {
      this._close(true);
      await this._open(this.preferred(), false);
      for (const p of this.players){ p.lm = null; p.present = false; p.lostFor = 99; }
      this._frameAt = performance.now(); this._emptyFor = 0;
      if (switchOn('twocam')) this._twoOpen().catch(() => {});
    } catch (e){ /* (it'll try again later) */ }
    this._healing = false;
    return true;
  },
  _close(keepB){
    if (this._two && !keepB) this._twoClose();
    this._camTrack = null;
    try { this.video.srcObject && this.video.srcObject.getTracks().forEach(t => t.stop()); } catch (e){}
    try { this.video.srcObject = null; } catch (e){}
    this._lastT = undefined;
  },

  /* (the old way in: the camera on, from the start) */
  async start(video, opts = {}){
    this.setVideo(video, opts);
    return this.wake();
  },

  /* Labels only come back once permission has been granted, which is why the
     picker lives in Settings rather than in front of the first run. */
  async cameras(){
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      return all.filter(d => d.kind === 'videoinput')
                .map((d, i) => ({ id:d.deviceId, label:d.label || ('Camera ' + (i + 1)) }));
    } catch (e){ return []; }
  },

  preferred(){
    /* Two cameras: camera A is the one the owner (or the swap) said, by id */
    if (switchOn('twocam')){ const a = twoCamIds().a; if (a) return a; }
    try { return localStorage.getItem('orlis_camera') || ''; } catch (e){ return ''; }
  },

  /* Settings' camera picker: remembered, and switched to now if it's on. */
  async use(deviceId){
    try { localStorage.setItem('orlis_camera', deviceId); } catch (e){}
    this.activeId = deviceId;
    if (switchOn('twocam')) setTwoCamIds({ ...twoCamIds(), a: deviceId });
    if (!this.on){ if (this._goal === 'standby' && !this._keep()) await this.standby(); return; }      /* (on Home: the standby camera becomes the new one) */
    this._close();
    await this._open(deviceId, true);
    if (switchOn('twocam')) this._twoOpen().catch(() => {});
    /* The new camera sees a different room: everything learned about the old
       one is wrong, so start the players over. */
    for (const p of this.players){ p.lm = null; p.present = false; p.lostFor = 99; }
  },

  enableMouse(){
    if (this.mouse.active) return;
    this.mouse.active = true;
    addEventListener('pointermove', (e) => {
      this.mouse.x = e.clientX / innerWidth;
      this.mouse.y = e.clientY / innerHeight;
    });
    addEventListener('pointerdown', () => { this.mouse.clicks++; });
  },

  /* Called once per animation frame. Detection runs only when the video has a
     new frame, so games keep their own smooth cadence even if pose dips. */
  update(nowMs, dt){
    const r = this._update(nowMs, dt);
    this.at();
    return r;
  },
  _update(nowMs, dt){
    if (this.mouse.active) return this._mouseUpdate(dt);
    if (!this.ready || !this.on) return;
    /* Two cameras (off unless on, and only once the second camera and its model are up): its own flow below (it copes with A having no picture) */
    if (this._two){ if (this._two.ready && switchOn('twocam') && !this.worker) return this._updateTwo(nowMs, dt); if (!switchOn('twocam')) this._twoClose(); }
    const v = this.video;
    if (v.readyState < 2) return;
    /* Wall clock, not dt: the loop clamps dt to 50ms so a frame that really
       took 600ms is reported as 50, which inflated this rate elevenfold and
       had the readout claiming 20fps next to a 570ms inference. */
    const wall = performance.now();
    if (!this._since) this._since = wall;
    if (wall - this._since > 500){
      this.fps = this._hits * 1000 / (wall - this._since);
      this._hits = 0; this._since = wall;
    }
    if (v.currentTime === this._lastT){
      /* no new picture: if that goes on, the camera is stuck (or was unplugged and back) - start it over */
      if (!this._frameAt) this._frameAt = wall;
      const tr = v.srcObject && v.srcObject.getVideoTracks && v.srcObject.getVideoTracks()[0];
      if (!this.paused && (wall - this._frameAt > FROZEN_MS || (tr && tr.readyState === 'ended' && wall - this._frameAt > 1000))) this.heal();
      this._decay(dt); return;
    }
    this._lastT = v.currentTime; this._frameAt = wall;

    /* The pause screen has no use for bodies. */
    if (this.paused){ this._decay(dt); return; }
    /* Sharper camera: a 60 fps camera is looked at about 38 times a second at most (more pictures, a fresher one each look, not more work) */
    if (this._camTrack && wall - (this._lookAt || 0) < MIN_LOOK_GAP_MS) return;
    this._lookAt = wall;
    /* Nobody there for a few seconds: look a few times a second, not thirty. */
    this._acc += dt;
    if (isIdle(this._emptyFor)){
      if (wall - this._idleAt < IDLE_EVERY_MS){ return; }
      this._idleAt = wall;
    } else if (this.skip > 1 && (++this._n % this.skip) !== 0){
      return;
    }
    const step = this._acc; this._acc = 0;

    if (this.worker) return this._viaWorker(v, nowMs, step);

    let res;
    const t0 = performance.now();
    try { res = this.lm.detectForVideo(v, nowMs); }
    catch (e){ return; }
    let ms = performance.now() - t0;
    const fullMs = ms;
    let spent = 0;
    /* Looking closer (off unless the owner switched it on): any failure here leaves res as the full-frame look gave it. */
    if (this.zoomOn()){
      try { const z = this._zoom(v, res, ms, wall); if (z){ res = z.res; ms += z.ms; spent = z.ms; } } catch (e){ this._zoomFailed(wall); }
    }
    /* Exact hands (hands.js; off unless the owner switched it on): hand-model looks at a couple of wrists; any failure leaves the hands as they were. */
    if (this.handsOn()){
      try { ms += this._hands(v, fullMs, wall, spent); } catch (e){ this._handsFailed(wall); }
    }
    this._took(ms, res, step);
  },
  /* ---------- Two cameras (schedule.js, stereo.js, crossview.js; Settings > Testing > Two cameras, off unless on) ----------
     Camera A is the one the games have always had; B is a second webcam of the same kind, found by deviceId (identical webcams share a label) and
     remembered. Both capture at the usual size and 30 a second (capture is nearly free); each has its own pose model (B's in a second PoseLandmarker),
     and the schedule says which picture the model looks at on each call (one look at most): usually every A, every other B. The people B finds are
     brought into A's picture (matched, filled in where A cannot see, bodies only B sees added) before the ordinary tracker below sees them, so the games,
     the filters and every other switch work on A's coordinates as ever. Only this file reads the pictures (never shown, kept or sent: decision 0044).
     Anything failing leaves one camera. */
  async _twoOpen(){
    if (this._two || this._twoMaking) return;
    this._twoMaking = true;
    try {
      if (!this._files || this.worker){ this.twoNote = this.worker ? 'not with the tracking worker' : 'tracker not ready'; return; }
      const list = await this.cameras(), saved = twoCamIds(), a = this.activeId || saved.a;
      const b = saved.b && saved.b !== a && list.some(c => c.id === saved.b) ? saved.b : ((list.find(c => c.id && c.id !== a) || {}).id || '');
      if (!b){ this.twoNote = 'only one camera found'; return; }
      setTwoCamIds({ a, b });
      const c = this.sharp() ? HD : CAM;
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: c.width }, height: { ideal: c.height }, frameRate: { ideal: c.frameRate }, deviceId: { exact: b } }, audio: false });
      if (!this._want || !switchOn('twocam')){ stream.getTracks().forEach(t => t.stop()); return; }
      const video = document.createElement('video');            /* (never put on the page) */
      video.muted = true; video.playsInline = true; video.srcObject = stream;
      await video.play();
      const make = (delegate) => PoseLandmarker.createFromOptions(this._files, {
        baseOptions: { modelAssetPath: this._model, delegate }, runningMode: 'VIDEO', numPoses: this.wanted,
        minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5 });
      let lm; try { lm = await withTimeout(make('GPU'), 40000); } catch (e){ lm = await withTimeout(make('CPU'), 40000); }
      if (!this._want || !switchOn('twocam')){ try { lm.close(); } catch (e){} stream.getTracks().forEach(t => t.stop()); return; }
      this._two = { video, stream, lm, ready: true, id: b, seenT: -1, lastT: -1, frameAt: performance.now(), fails: 0, healedAt: 0, bandEv: null };
      this.twocam = new TwoCam();
      this.twoNote = '';
    } catch (e){ this.twoNote = 'second camera not available'; }
    finally { this._twoMaking = false; }
  },
  _twoClose(){
    const t = this._two; this._two = null;
    if (t){
      try { t.stream && t.stream.getTracks().forEach(x => x.stop()); } catch (e){}
      try { if (t.video) t.video.srcObject = null; } catch (e){}
      try { t.lm && t.lm.close && t.lm.close(); } catch (e){}
    }
    this.twocam = null; this._bandPre = null;
  },
  /* B's pictures stopped: closed and opened again, at most once in HEAL_EVERY_MS */
  _healTwo(wall){
    const t = this._two;
    if (!t || wall - t.healedAt < HEAL_EVERY_MS) return;
    this._twoClose();
    this._twoOpen().then(() => { if (this._two) this._two.healedAt = wall; }).catch(() => {});
  },
  /* the filters' own speed for the body nearest this one (picture heights a second): B's look is brought forward to A's moment with it */
  _velocityOf(lm, k){
    try {
      const hx = (lm[L.L_HIP].x + lm[L.R_HIP].x) / 2, hy = (lm[L.L_HIP].y + lm[L.R_HIP].y) / 2;
      let best = null, bd = 0.2;
      for (const p of this.players){ if (!p.present || !p.at) continue; const d = Math.hypot(p.at.x - hx, p.at.y - hy); if (d < bd){ bd = d; best = p; } }
      const f = best && best.filt && best.filt[k];
      return f && Number.isFinite(f.x.dx) && Number.isFinite(f.y.dx) ? { x: f.x.dx, y: f.y.dx } : null;
    } catch (e){ return null; }
  },
  /* called every animation frame in place of the one-camera flow while two cameras are in use */
  _updateTwo(nowMs, dt){
    const v = this.video, tw = this._two, vb = tw.video, tc = this.twocam, wall = performance.now();
    if (!this._since) this._since = wall;
    if (wall - this._since > 500){ this.fps = this._hits * 1000 / (wall - this._since); this._hits = 0; this._since = wall; }
    /* a new picture from each camera (looked at or not) */
    if (v.readyState >= 2 && v.currentTime !== this._seenT){ this._seenT = v.currentTime; this._frameAt = wall; tc.frame('A', wall); }
    if (vb.readyState >= 2 && vb.currentTime !== tw.seenT){ tw.seenT = vb.currentTime; tw.frameAt = wall; tc.frame('B', wall); }
    if (!this._frameAt) this._frameAt = wall;
    const track = (x) => x && x.srcObject && x.srcObject.getVideoTracks && x.srcObject.getVideoTracks()[0];
    /* a camera whose pictures stop (frozen, or unplugged): A is started over as for one camera (B meanwhile is the main camera); B is noted and tried again now and then */
    if (!this.paused){
      const ta = track(v), tb = track(vb);
      if (wall - this._frameAt > 1000 && !tc.failed.A) tc.fail('A', wall, 'no pictures');
      if (wall - tw.frameAt > 1000 && !tc.failed.B) tc.fail('B', wall, 'no pictures');
      if (wall - this._frameAt > FROZEN_MS || (ta && ta.readyState === 'ended' && wall - this._frameAt > 1000)) this.heal();
      if (wall - tw.frameAt > FROZEN_MS || (tb && tb.readyState === 'ended' && wall - tw.frameAt > 1000)){ this._healTwo(wall); return this._decayMaybe(tc, wall, dt); }
    }
    if (this.paused){ this._decay(dt); return; }
    const idle = isIdle(this._emptyFor), main = tc.main(wall);
    const aAvail = v.readyState >= 2 && this._seenT !== this._lastT, bAvail = vb.readyState >= 2 && tw.seenT !== tw.lastT;
    if (main === 'B' ? bAvail : aAvail) this._acc += dt;          /* (as one camera: the step a look is given is counted over the calls that have a new picture) */
    let cam = null;
    if (main === 'B') cam = bAvail && (!idle || wall - (tw.idleAt || 0) >= IDLE_EVERY_MS) ? 'B' : null;     /* (A failed: B is the main camera, looked at as one camera is) */
    else {
      tc.sched.setRate(30 / Math.max(1, this.skip));
      tc.sched.update(wall, { slow: isSlow({ skip: this.skip, inferMs: this.inferMs, fps: this.fps / Math.max(1, tc.sched.cost()), wasSlow: tc.sched.mode === 'slow' }), scene: tc.scene || null });
      cam = tc.plan(wall, { A: aAvail, B: bAvail }, { idle });
    }
    /* Wristbands (bands.js) are not the model: on every new picture, both cameras are searched (B's from the bodies it last found) */
    if (switchOn('bands') && main !== 'B' && bAvail && cam !== 'B'){ try { this._bandsB(tc, wall); } catch (e){ tw.bandEv = null; } }
    if (!cam) return this._decayMaybe(tc, wall, dt, aAvail || bAvail);
    if (main === 'B') tw.idleAt = wall;
    this._lookTwo(cam, nowMs, wall, main);
  },
  /* no look this call: if neither camera is giving pictures the players age as in one camera */
  _decayMaybe(tc, wall, dt, alive){ if (!alive && tc.lost('A', wall) && tc.lost('B', wall)) this._decay(dt); },
  _bandsB(tc, wall){
    const tw = this._two, L2 = tc.latest.B;
    const src = this._bandSource();
    if (!src || !L2){ tw.bandEv = null; return; }
    const srcB = tw.src || (tw.src = { crop: (r) => this._cropVideo(r, tw.video), picture: () => null, get vw(){ return tw.video.videoWidth; }, get vh(){ return tw.video.videoHeight; } });
    tw.bandEv = this._bandsLook(L2.people, 1 / 30, srcB);
  },
  /* One look at camera `cam`'s newest picture. A look at B (while A is the main camera) only gives tc the people; a look at A, or at B when A has failed,
     goes through the tracker, A's with B's people brought into its picture. */
  _lookTwo(cam, nowMs, wall, main){
    const tc = this.twocam, tw = this._two, isA = cam === 'A', v = this.video;
    const vid = isA ? v : tw.video, model = isA ? this.lm : tw.lm;
    let res;
    const t0 = performance.now();
    try { res = model.detectForVideo(vid, isA ? nowMs : wall); }
    catch (e){ if (isA) tc.fail('A', wall, 'model'); else { tc.fail('B', wall, 'model'); if (++tw.fails >= 3) this._twoClose(); } return; }
    if (isA) this._lastT = this._seenT; else tw.lastT = tw.seenT;
    let ms = performance.now() - t0;
    const fullMs = ms;
    let spent = 0;
    if (isA){
      /* closer looks and exact hands work on A's picture as they do for one camera */
      if (this.zoomOn()){
        try { const z = this._zoom(v, res, ms, wall); if (z){ res = z.res; ms += z.ms; spent = z.ms; } } catch (e){ this._zoomFailed(wall); }
      }
      if (this.handsOn()){
        try { ms += this._hands(v, fullMs, wall, spent); } catch (e){ this._handsFailed(wall); }
      }
    }
    this.inferMs += (ms - this.inferMs) * 0.1;
    this._hits++;
    this.skip = nextSkip(this.skip, this.inferMs);
    const found = (res && res.landmarks) ? res.landmarks : [];
    const people = found.map(lm => lm.map(k => ({ x: 1 - k.x, y: k.y, z: k.z, v: k.visibility })));
    if (!isA && main !== 'B'){
      tw.fails = 0; tc.onLook('B', people, wall);
      if (this._recRound && this.recorder){ try { this.recorder.addB(this.clock(), people); } catch (e){ /* (not kept) */ } }
      this.twoMsB = this.twoMsB ? this.twoMsB + (ms - this.twoMsB) * 0.1 : ms;
      return;
    }
    const step = this._acc; this._acc = 0;
    this._emptyFor = found.length ? 0 : this._emptyFor + step;
    if (this._camTrack) this._camTick(performance.now());
    if (this._recRound) this._record(people, step);
    let list = people, ev = null, mapped = null;
    const bandSrc = isA ? this._bandSource() : undefined;
    if (isA){
      tc.onLook('A', people, wall);
      if (bandSrc && switchOn('bands')){ try { ev = this._bandsLook(people, step, bandSrc); } catch (e){ ev = null; } }
      const setOf = (e) => { const s = new Set(); if (e) for (const b of e.blobs || []) s.add(b.k); return s; };
      const r = tc.combine(wall, {
        expected: this.players.filter(p => p.present).length, calm: switchOn('calm'),
        velocity: (lm, k) => this._velocityOf(lm, k),
        bandsOf: bandSrc && ev ? (side, i) => setOf(side === 'A' ? ev.get(people[i]) : tw.bandEv && tw.bandEv.get(tc.latest.B.people[i])) : undefined
      });
      list = r.people;
      /* the bands found on A's bodies stay with them through the combining (the combined list's entries are A's, in A's order) */
      if (ev){ mapped = new Map(); people.forEach((lm, i) => { if (list[i] && ev.get(lm)) mapped.set(list[i], ev.get(lm)); }); }
    } else { tc.onLook('B', people, wall); list = tc.combine(wall, {}).people; }
    this._bandPre = mapped ? { src: bandSrc, ev: mapped } : null;
    this._assign(list, step, isA && this.appearanceOn() ? () => this._grab() : undefined, bandSrc);
    this._bandPre = null;
    /* the optional depth field: how far from the cameras, and how far forward the hands are (not used by games yet) */
    if (this.lastAssign) for (const [i, d] of this.lastAssign) this.players[i].depth = d.lm.depthInfo || null;
    if (this._recRound && this.recorder && this._bandEv){ try { this.recorder.bandsOfLast(list.map(lm => this._bandEv.get(lm) || null)); } catch (e){ /* (not kept) */ } }
  },
  /* the little report the tracking details and the Speed check show (null when the switch is off) */
  twoCamInfo(){
    if (!switchOn('twocam')) return null;
    const tc = this.twocam, wall = performance.now();
    if (!tc) return { status: 'waiting', note: this.twoNote || 'starting the second camera', mode: null, looksA: 0, looksB: 0, cost: 1, lines: ['two cameras: ' + (this.twoNote || 'starting the second camera')], depth: [] };
    const r = tc.readout(wall);
    const depth = this.players.map((p, i) => p.present && p.depth ? { slot: i + 1, z: p.depth.z, hands: p.depth.hands } : null).filter(Boolean);
    /* where B is, from what both see (placement.js): warnings once they have held a couple of seconds */
    const dtp = Math.min(0.5, (wall - (this._twoPlaceAt || wall)) / 1000); this._twoPlaceAt = wall;
    twoPlacement.step(dtp, { blind: tc.status === 'blind', heightM: tc.cal.fitted ? tc.cal.t[1] : null, baselineM: tc.baselineEstimate(), backs: tc.backsFraction() });
    return { ...r, lines: tc.line(wall), depth, tips: twoPlacement.read(), id: this._two ? this._two.id : '', msB: this.twoMsB || 0 };
  },
  /* Settings > Testing > Two cameras: Swap A and B (the roles of the two cameras; the layout is turned round to match), the walk-around step, forget the calibration */
  async twoCamSwap(){
    const was = this.twocam ? this.twocam.cal : loadCalibration();
    swapTwoCams();
    if (was){ const inv = invertCalibration(was); if (this.twocam) { this.twocam.cal = inv; } saveCalibration(inv); }
    if (this.on && this.video){ this._close(); await this._open(twoCamIds().a, true); this._twoOpen().catch(() => {}); }
    return twoCamIds();
  },
  twoCamCalibrate(secs){ if (!this.twocam) return false; this.twocam.startCalibration(performance.now(), secs); return true; },
  /* Place camera 2 (ui/loading/place-two.js): is camera 2 facing a bright window or lamp? A small copy of B's picture (64 px wide) is read into a few
     brightness numbers and dropped at once - never shown, sent or kept (decisions 0011, 0044). 'backlit', 'dark', 'ok', or null when it can't. */
  twoCamLight(){
    const t = this._two, tc = this.twocam;
    if (!t || !t.video || !t.video.videoWidth || !tc) return null;
    try {
      const W = 64, H = Math.max(1, Math.round(W * t.video.videoHeight / t.video.videoWidth));
      if (!this._lightB || this._lightB.width !== W || this._lightB.height !== H){
        const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
        this._lightB = cv; this._lightBCx = cv.getContext('2d', { willReadFrequently: true });
      }
      this._lightBCx.drawImage(t.video, 0, 0, W, H);
      const pic = this._lightBCx.getImageData(0, 0, W, H);
      return lightVerdict(estimateLight(pic, tc.latest.B ? tc.latest.B.people : []));
    } catch (e){ return null; }
  },
  twoCamReset(){ if (this.twocam) this.twocam.resetCal(performance.now()); else resetCalibration(); },
  /* One look finished (here or in the worker): the timing, the pacing, the people. */
  _took(ms, res, step){
    /* Smoothed, because a single inference tells you nothing useful. */
    this.inferMs += (ms - this.inferMs) * 0.1;
    this._hits++;
    this.skip = nextSkip(this.skip, this.inferMs);

    const found = (res && res.landmarks) ? res.landmarks : [];
    this._emptyFor = found.length ? 0 : this._emptyFor + step;
    /* Clothes (off unless the owner switched it on): the picture, shrunk, is read only if the tracker asks (when two bodies are close) or
       at the few-a-second sampling; `_grab` never throws. */
    if (this._camTrack) this._camTick(performance.now());
    const people = found.map(lm => lm.map(k => ({ x: 1 - k.x, y: k.y, z: k.z, v: k.visibility })));
    if (this._recRound) this._record(people, step);
    this._assign(people, step, this.appearanceOn() ? () => this._grab() : undefined, this._bandSource());
    this._spareCheck();
    if (this._recRound && this.recorder && this._bandEv){ try { this.recorder.bandsOfLast(people.map(lm => this._bandEv.get(lm) || null)); } catch (e){ /* (not kept) */ } }
  },
  /* Recording tracking (recorder.js; Settings > Testing, off unless on): main.js says each frame whether a round is playing
     (recordRound), and each look's people list - points only, as _assign gets it - is kept in memory. Never throws. */
  recordRound(info){
    try {
      if (!info || !(info.auto || switchOn('record'))){ this._recRound = false; return; }
      if (!this.recorder) this.recorder = new Recorder();
      if (!this._recRound){ this._recRound = true; this.recorder.begin({ ...info, bands: this._bandKit(), twocam: this.twocam && switchOn('twocam') ? this.twocam.cal : null }); }
    } catch (e){ this._recRound = false; }
  },
  _record(people, step){
    try {
      let sigs = null;
      if (this.appearanceOn() && people.length > 1){
        const pic = this._grab();
        if (pic) sigs = people.map(lm => { try { return sampleSignature(pic, lm); } catch (e){ return null; } });
      }
      const v = this.video;
      this.recorder.add(this.clock(), step, people, sigs, v && v.videoWidth ? { w: v.videoWidth, h: v.videoHeight } : null);
    } catch (e){ /* (this look is not kept) */ }
  },
  recordingInfo(){ const r = this.recorder; return { on: switchOn('record'), recording: !!this._recRound, seconds: r ? r.seconds : 0, count: r ? r.count : 0 }; },
  /* How bright the room looks (Settings > Testing > Lighting tips, and Brighten the screen in dark rooms): numbers from the small picture copy
     (see lighting.js), a couple of times a second, or null when neither switch is on or the picture cannot be read. */
  lightLook(){
    try {
      if (!this.on || !this.ready || (!switchOn('light') && !switchOn('screenlight'))) return null;
      const wall = performance.now();
      if (this._light !== undefined && wall - (this._lightAt || 0) < 400) return this._light;
      this._lightAt = wall;
      const pic = this._grab();
      this._light = pic ? estimateLight(pic, this.players.filter(p => p.present && p.lm).map(p => p.lm)) : null;
      return this._light;
    } catch (e){ return null; }
  },
  /* A small copy of the video's picture (80 px wide), for reading clothes' colours: the same picture is not copied twice. It is read
     into a handful of colour counts straight away and dropped - never shown, sent or kept (decisions 0007, 0011). Never throws;
     gives null when it can't (and after three failures in a row, stops trying). */
  _grab(){
    const video = this.video;
    if (this._got && this._gotAt === this._lastT) return this._got;
    if ((this._grabFails || 0) >= 3 || !video || !video.videoWidth) return null;
    try {
      const W = 80, H = Math.max(1, Math.round(W * video.videoHeight / video.videoWidth));
      if (!this._small || this._small.width !== W || this._small.height !== H){
        const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
        this._small = cv; this._smallCx = cv.getContext('2d', { willReadFrequently: true });
      }
      this._smallCx.drawImage(video, 0, 0, W, H);
      this._got = this._smallCx.getImageData(0, 0, W, H); this._gotAt = this._lastT; this._grabFails = 0;
      return this._got;
    } catch (e){ this._grabFails = (this._grabFails || 0) + 1; return null; }
  },

  /* Looking closer at small players (zoom.js). After the full-frame look: the (at most MAX_CROPS) players who are small, or who have
     just gone missing, are cut out of the video (padded, square), the tracker is run on each, and the answers are mapped back into the
     full-frame look's coordinates and merged with it (mergeZoomed). The cut-outs are looked at by a SECOND tracker, in IMAGE mode:
     the one that watches the video (VIDEO mode) follows bodies from one picture to the next and needs its timestamps to climb, so
     feeding it crops of other places between pictures would confuse that following. Gives { res, ms } to use instead of the full look
     (ms: what the crops cost), or null for no change: no zoom this time (no one to look at, no time to spare, looks being skipped,
     the second tracker still loading) - never an error; the caller treats a throw as "use the full look". The worker path has no zoom
     (its tracker lives in the worker, a frame behind, and a second one on the main thread would undo what the worker is for). */
  _zoom(v, res, fullMs, wall){
    this.fullMs = this.fullMs ? this.fullMs + (fullMs - this.fullMs) * 0.1 : fullMs;
    if (this.worker || this._zoomDead || wall < (this._zoomOffUntil || 0) || !this._zoomerReady()) return null;
    const n = zoomBudget({ skip: this.skip, fullMs: this.fullMs, cropMs: this.cropMs || 0 });
    const vw = v.videoWidth, vh = v.videoHeight;
    if (!n || !vw || !vh) return null;
    const raw = (res && res.landmarks) || [];
    const now = this.clock();
    const dets = raw.filter(lm => lm && lm.length >= 29).map(lm => ({ x: 1 - (lm[L.L_HIP].x + lm[L.R_HIP].x) / 2, y: (lm[L.L_HIP].y + lm[L.R_HIP].y) / 2, size: sizeOf(lm) }));
    let targets = pickTargets(this.players, dets, { vw, vh, now, max: n });
    /* small players are looked at on every other look; someone gone missing, on every one */
    if ((this._zn = (this._zn || 0) + 1) % 2) targets = targets.filter(t => t.kind === 'missing');
    if (!targets.length) return null;
    const crops = [], info = this._zoomInfo || (this._zoomInfo = {});
    let spent = 0;
    for (const t of targets){
      const c0 = performance.now();
      const out = this.zoomer.detect(v, t.region);
      const took = performance.now() - c0; spent += took;
      this.cropMs = this.cropMs ? this.cropMs + (took - this.cropMs) * 0.2 : took;
      const lm = out && out.landmarks && out.landmarks[0];
      if (lm && lm.length >= 29) crops.push({ lm: mapLandmarksFromCrop(lm.map(k => ({ x: k.x, y: k.y, z: k.z, visibility: k.visibility })), t.region), target: t });
      this.players[t.slot].zoomAt = now;
      info[t.slot] = { at: now, hit: false };
    }
    this._zoomFails = 0;
    if (spent > ZOOM_MAX_MS) this._zoomOffUntil = wall + 3000;        /* too slow here: leave it alone for a while */
    const merged = mergeZoomed(raw, crops);
    for (const c of crops) if (merged.includes(c.lm)) info[c.target.slot].hit = true;
    return { res: { landmarks: merged }, ms: spent };
  },
  _zoomFailed(wall){
    if ((this._zoomFails = (this._zoomFails || 0) + 1) >= 3){ this._zoomOffUntil = wall + 30000; this._zoomFails = 0; }
  },
  /* The second tracker (IMAGE mode, one body), made once, in the background, from the files the first one was made from. A test (or
     anything else) can set pose.zoomer = { detect(video, region) -> { landmarks: [[...]] } } instead. */
  _zoomerReady(){
    if (this.zoomer) return true;
    if (this._zoomMaking || this._zoomDead || !this._files) return false;
    this._zoomMaking = true;
    const make = (delegate) => PoseLandmarker.createFromOptions(this._files, {
      baseOptions: { modelAssetPath: this._model, delegate }, runningMode: 'IMAGE', numPoses: 1,
      minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5 });
    (async () => {
      try {
        let lm2; try { lm2 = await withTimeout(make('GPU'), 40000); } catch (e){ lm2 = await withTimeout(make('CPU'), 40000); }
        const S = 256, cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(S, S) : Object.assign(document.createElement('canvas'), { width: S, height: S });
        const cx = cv.getContext('2d');
        this.zoomer = { lm: lm2, detect(video, r){ cx.drawImage(video, r.px.x, r.px.y, r.px.size, r.px.size, 0, 0, S, S); return lm2.detect(cv); } };
      } catch (e){ this._zoomDead = true; }
      this._zoomMaking = false;
    })();
    return false;
  },

  /* ---------- Exact hands (hands.js) ---------- */
  /* After the full-frame look (and any closer looks): the hand model on square cut-outs around a couple of wrists (at most HAND_MAX_CROPS, by
     budget.js handBudget: none while looks are skipped, and the full look, the zoom's cut-outs and these stay under ZOOM_MAX_MS), the hands that
     move or are near a target first, the rest in turn. What is found is mapped back to the picture exactly and kept as an offset from the wrist
     (hands.js), carried forward between runs. Gives the ms spent; 0 for no looks this time (never an error: the caller treats a throw as
     "carry on as before"). The worker path has none (its tracker is a frame behind the video: a cut-out would be of another moment). */
  _hands(v, fullMs, wall, spent){
    this.fullMs2 = this.fullMs2 ? this.fullMs2 + (fullMs - this.fullMs2) * 0.1 : fullMs;
    if (this.worker || this._handsDead || wall < (this._handsOffUntil || 0) || !this._handerReady()) return 0;
    const n = handBudget({ skip: this.skip, fullMs: this.fullMs2, spentMs: spent, handMs: this.handMs || 0 });
    const vw = v.videoWidth, vh = v.videoHeight;
    if (!n || !vw || !vh) return 0;
    const now = this.clock(), cands = [];
    let targets = null;
    try { targets = typeof this.handTargets === 'function' ? this.handTargets() : null; } catch (e){ targets = null; }
    this.players.forEach((p, slot) => {
      if (!p.present || !p.lm) return;
      for (const side of [0, 1]){
        const hr = handRegion(p.lm, side, vw, vh);
        if (!hr) continue;
        const h = side ? p.hands.right : p.hands.left, fit = this._palmFit(p, side), w = p.lm[side ? L.R_WRIST : L.L_WRIST];
        const nearTarget = !!targets && targets.some(t => Math.hypot((t.x - w.x) * 16 / 9, t.y - w.y) < (t.r || NEAR));
        cands.push({ key: slot * 2 + side, slot, side, speed: h.speed || 0, nearTarget, last: fit.runs ? fit.t : -Infinity, hr });
      }
    });
    let took = 0;
    for (const c of pickHands(cands, { now, max: n })){
      const p = this.players[c.slot], w = p.lm[c.side ? L.R_WRIST : L.L_WRIST];
      const c0 = performance.now();
      const out = this.hander.detect(v, c.hr.region);
      const ms = performance.now() - c0; took += ms;
      this.handMs = this.handMs ? this.handMs + (ms - this.handMs) * 0.2 : ms;
      const hand = out && out.landmarks && out.landmarks[0], score = out && out.handedness && out.handedness[0] && out.handedness[0][0] ? out.handedness[0][0].score : out && out.handednesses && out.handednesses[0] && out.handednesses[0][0] ? out.handednesses[0][0].score : 1;
      const run = fitHand({ hand: hand && hand.map(k => ({ x: k.x, y: k.y })), score, region: c.hr.region, wrist: { x: w.x, y: w.y }, F: c.hr.F, u: c.hr.u });
      const fit = this._palmFit(p, c.side), ok = takeRun(fit, run, now);
      this.handRuns = (this.handRuns || 0) + 1;
      (this._handInfo || (this._handInfo = {}))[c.key] = { at: now, ok };
    }
    this._handsFails = 0;
    if (took > ZOOM_MAX_MS) this._handsOffUntil = wall + 3000;
    return took;
  },
  _handsFailed(wall){
    if ((this._handsFails = (this._handsFails || 0) + 1) >= 3){ this._handsOffUntil = wall + 30000; this._handsFails = 0; }
  },
  _palmFit(p, side){ const a = p.palm || (p.palm = [newFit(), newFit()]); return a[side]; },
  /* The hand model (IMAGE mode, one hand), made once in the background from the files the pose model was made from: from /models/ when the app has
     its own files (the local copy; see docs/tracking-trial.md for how to add it), else from the CDN, and from the CDN if the local one is missing.
     A test (or anything else) can set pose.hander = { detect(video, region) -> { landmarks: [[21 points]], handedness } } instead. */
  _handerReady(){
    if (this.hander) return true;
    if (this._handMaking || this._handsDead || !this._files) return false;
    this._handMaking = true;
    const REMOTE = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
    const make = (modelAssetPath, delegate) => HandLandmarker.createFromOptions(this._files, {
      baseOptions: { modelAssetPath, delegate }, runningMode: 'IMAGE', numHands: 1,
      minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5 });
    (async () => {
      try {
        const urls = this._local ? ['/models/hand_landmarker.task', REMOTE] : [REMOTE];
        let hl = null;
        for (const url of urls){
          for (const delegate of ['GPU', 'CPU']){ try { hl = await withTimeout(make(url, delegate), 40000); break; } catch (e){ hl = null; } }
          if (hl) break;
        }
        if (!hl) throw new Error('no hand model');
        const S = HAND_PX, cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(S, S) : Object.assign(document.createElement('canvas'), { width: S, height: S });
        const cx = cv.getContext('2d');
        this.hander = { hl, detect(video, r){ cx.drawImage(video, r.px.x, r.px.y, r.px.size, r.px.size, 0, 0, S, S); return hl.detect(cv); } };
      } catch (e){ this._handsDead = true; }
      this._handMaking = false;
    })();
    return false;
  },

  /* What the on-screen tracking details show (Settings > Testing > Show tracking details): per player in the game the slot, body size (as a
     share of the picture's height), whether the zoom looked at them lately (and whether it found them), and how well their clothes
     match the ones learned (1 = the same). */
  trackInfo(){
    const now = this.clock(), z = this._zoomInfo || {};
    const zoom = !this.zoomOn() ? 'off' : this.worker ? 'off (worker)' : this._zoomDead ? 'unavailable' : this.skip > 1 ? 'paused (slow)' : this.zoomer ? 'on' : 'loading';
    const rows = [];
    this.players.forEach((p, i) => {
      if (!p.present) return;
      const zi = z[i];
      rows.push({ slot: i + 1, body: p.at && p.at.size ? Math.min(1, p.at.size * BODY_PER_TORSO) : null,
        zoom: !!zi && now - zi.at < 1000, found: !!zi && zi.hit, match: p.app && p.app.score != null ? p.app.score : null,
        shape: p.shape && p.shape.score != null ? p.shape.score : null, holding: !!this._holdOf(i),
        band: !this.bandsOn() ? null : !p.band || p.band.state === 'none' ? 'none' : p.band.state === 'ok' ? (p.band.seen ? 'yes' : 'no') : 'learning',
        hands: !this.handsOn() ? null : [0, 1].map(side => { const f = p.palm && p.palm[side]; return f && f.runs ? { grip: gripNow(f, now), conf: f.conf, ago: now - f.t } : null; }),
        /* Calm hands: the noise the camera shows on the hand that drives the cursor (thousandths of a picture height) and whether its drawn point is held still */
        calm: !p.calm ? null : calmInfo(p.calm, p.cursorSide === 'left' ? L.L_WRIST : L.R_WRIST) });
    });
    const rec = this.recordingInfo(), cam = this.camInfo, ex = this._camState;
    const bands = !this.bandsOn() ? 'off' : this.worker ? 'off (worker)' : this.skip > 1 ? 'paused (slow)' : performance.now() < (this._bandOffUntil || 0) ? 'paused (slow)' : 'on';
    const hands = !this.handsOn() ? 'off' : this.worker ? 'off (worker)' : this._handsDead ? 'unavailable' : this.skip > 1 ? 'paused (slow)' : this.hander ? 'on' : 'loading';
    const out = { zoom, clothes: this.appearanceOn(), apart: switchOn('apart'), steady: switchOn('steady'), calm: switchOn('calm'), cropMs: this.cropMs || 0, rows,
      bands, bandMs: this.bandMs || 0, hands, handMs: this.handMs || 0,
      record: rec.on ? { recording: rec.recording, seconds: rec.seconds } : null,
      camera: switchOn('camera') ? { fps: cam && cam.fpsNow != null ? Math.round(cam.fpsNow) : null, exposure: ex && ex.mode === 'short' ? 'short' : 'auto', controls: !!(cam && cam.exposureTime) } : null,
      light: switchOn('light') || switchOn('screenlight') ? this._light || null : null };
    /* Two cameras (only a key when the switch is on) */
    const two = this.twoCamInfo(); if (two) out.twocam = two;
    return out;
  },

  /* The off-the-main-thread way: hand over a bitmap of this frame, and take
     whatever came back from the last one (a frame behind - fine for a body). */
  _viaWorker(v, nowMs, step){
    if (this._wres){
      const r = this._wres; this._wres = null;
      this._took(r.ms, { landmarks:r.landmarks }, step);
    }
    if (this._wbusy) return;
    this._wbusy = true;
    createImageBitmap(v).then(bmp => {
      if (!this.worker){ try { bmp.close(); } catch (e){} this._wbusy = false; return; }
      this.worker.postMessage({ t:'frame', bmp, ts:nowMs }, [bmp]);
    }).catch(() => { this._wbusy = false; });
  },
  /* Start the worker, or say why not; the caller falls back to the main thread. */
  _startWorker(wasmDir, model){
    return new Promise(resolve => {
      let w;
      try { w = new Worker(new URL('pose-worker.js', location.href)); }
      catch (e){ resolve(false); return; }
      const fail = () => { try { w.terminate(); } catch (e){} resolve(false); };
      const timer = setTimeout(fail, 15000);
      w.onerror = () => { clearTimeout(timer); fail(); };
      w.onmessage = (e) => {
        const m = e.data;
        if (m.t === 'ready'){ clearTimeout(timer); this.worker = w; resolve(true); }
        else if (m.t === 'error' && m.on === 'init'){ clearTimeout(timer); fail(); }
        else if (m.t === 'result'){ this._wbusy = false; this._wres = m; }
        else if (m.t === 'error'){ this._wbusy = false; }
      };
      w.postMessage({ t:'init', bundle:new URL(wasmDir.replace(/\/wasm$/, '') + (wasmDir === '/wasm' ? '/wasm/vision_bundle.js' : '/vision_bundle.js'), location.href).href,
                      wasmDir:new URL(wasmDir, location.href).href.replace(/\/$/, ''),
                      model:new URL(model, location.href).href, numPoses:this.wanted });
      this._numPoses = this.wanted;
    });
  },

  /* Who's who. Landmarks arrive mirrored, so screen left is the player's own
     left as they face the TV. */
  /* `frame` (only when the owner has Recognise players by clothes on): the picture to read clothes from - { data, width, height } or a
     function that gives one (or null) - used to tell two close bodies apart, to learn each player's clothes now and then, and to give a
     returning player their own place back. Absent, nothing about clothes happens. */
  /* `bandSrc` (only when the owner has Track coloured wristbands on, and not while looks are skipped): where the wrist cut-outs come from -
     { crop(region) -> a crop of the video, picture() -> the small whole-picture copy, vw, vh } (pose.js `_bandSource`, or a test's/rig's),
     or { blobsFor(lm) -> the band blobs recorded for a body } for a replay. Absent, nothing about bands happens. */
  _assign(people, dt, frame, bandSrc){
    people = onePerPerson(people);
    const clothes = frame != null, now = this.clock();
    const apartOn = switchOn('apart');      /* Tell players apart better (shape.js): the best whole pairing, shape, the overlap hold, a longer memory */
    let pic;   /* (the picture, fetched at most once a look, and only when something asks) */
    const picture = () => { if (pic === undefined){ try { pic = (typeof frame === 'function' ? frame() : frame) || null; } catch (e){ pic = null; } } return pic; };
    const sigOf = (d) => { if (d.sig === undefined){ try { const f = picture(); d.sig = f ? (f.sigFor ? f.sigFor(d.lm) : sampleSignature(f, d.lm)) : null; } catch (e){ d.sig = null; } } return d.sig; };
    this.seenCount = people.length;
    /* Coloured wristbands (bands.js): the band blobs near each body's wrists; none when the switch is off, nobody has a band, or anything fails */
    let ev = null;
    if (bandSrc && switchOn('bands')){
      try { const pre = this._bandPre; ev = pre && pre.src === bandSrc ? pre.ev : this._bandsLook(people, dt, bandSrc); } catch (e){ ev = null; this._bandFails = (this._bandFails || 0) + 1; }
    }
    this._bandEv = ev; this._bandNow = ev;
    const biggest = Math.max(0, ...people.map(sizeOf));
    const dets = people.map(lm => ({
      lm, taken: false,
      x: (lm[L.L_HIP].x + lm[L.R_HIP].x) / 2, y: (lm[L.L_HIP].y + lm[L.R_HIP].y) / 2,
      playing: !seated(lm) && sizeOf(lm) >= STAY_CLOSE * biggest,
      close: sizeOf(lm) >= STAY_CLOSE * biggest,
      joinable: !seated(lm) && (this.door ? handUp(lm) : !legsHidden(lm)) && sizeOf(lm) >= JOIN_CLOSE * biggest,
      face: faceSeen(lm), head: headOf(lm), size: sizeOf(lm), up: upper(lm), sat: seated(lm)
    }));

    /* Players already in keep following their own body: whoever is nearest
       to where they were heading. Heading matters when two children cross. */
    const pairs = [];
    this.players.forEach((p, i) => {
      if (!p.present || !p.at) return;
      const k = Math.min(p.lostFor + dt, 0.5);
      const px = p.at.x + p.at.vx * k, py = p.at.y + p.at.vy * k;
      /* nearest hips win - but the shoulders and head have to agree too, and the size: someone walking past at the back crosses a
         player's hips without taking their place (a smaller body, its head and shoulders somewhere else) */
      const sz = p.at.size, dx = px - p.at.x, dy = py - p.at.y, ps = p.lm && upper(p.lm), psat = !!p.lm && seated(p.lm);
      const pz = p.depth && p.depth.z > 0 ? p.depth.z : 0;          /* (only with two cameras: the depth the last look measured) */
      dets.forEach((d, j) => {
        const dist = Math.hypot(d.x - px, d.y - py);
        if (dist >= MATCH) return;
        let cost = dist;
        if (d.sat && !psat) cost += SAT_COST;      /* someone sitting is not a standing player who has bent down beside them */
        if (sz) cost += SIZE_COST * Math.abs(Math.log(d.size / sz));
        if (pz && d.lm.depthInfo && d.lm.depthInfo.z > 0) cost += DEPTH_COST * Math.abs(Math.log(d.lm.depthInfo.z / pz));
        if (ps){ const du = d.up; cost += UPPER_COST * (apart({ x: du.sh.x - dx, y: du.sh.y - dy }, ps.sh) + apart({ x: du.hd.x - dx, y: du.hd.y - dy }, ps.hd)) / 2; }
        pairs.push({ i, j, dist: cost });
      });
    });
    if (clothes) this._byClothes(pairs, dets, sigOf);
    if (ev && ev.size) this._byBands(pairs, dets, ev);
    let chosen = pairs;
    if (apartOn){
      try {
        this._byShape(pairs, dets);
        chosen = this._holdsAndBest(pairs, dets, dt, clothes ? sigOf : null);
      } catch (e){ chosen = pairs; this._hold = []; }
    }
    chosen.sort((a, b) => a.dist - b.dist);
    const matched = new Set(), got = new Map();
    for (const { i, j } of chosen){
      if (matched.has(i) || dets[j].taken) continue;
      matched.add(i); dets[j].taken = true; got.set(i, dets[j]);
      const p = this.players[i], d = dets[j];
      p.head = d.head;
      const useLm = ev && ev.size ? this._bandWrists(i, d, ev) : d.lm;
      this._apply(p, useLm, dt);
      if (ev && p.band && p.band.state === 'ok') this._wristTrack(p, useLm, dt);
      this._track(p, d, dt + p.lostFor);
      p.lostFor = 0;
      /* In a game that says so (squats are a move in Tower Defense), a
         player who sits or crouches stays in; stepping back still counts. */
      p.watching = d.playing || (this.keepSitters && d.close) ? 0 : p.watching + dt;
      if (p.watching > WATCH_AFTER){ p.present = false; p.lm = null; p.watching = 0; p.goneAt = now; }
    }
    /* A player not found where their hips were heading - they moved fast,
       or the hips were misread - picks up a body left over by its head. In a round so does one just lost, without the newcomer's
       wait or the look at their legs: close to a laptop's camera a desk hides them, and that player could never come back. */
    const back = (p, i) => (!!this.door || !!this.admit && this.admit.has(i)) && p.goneAt != null && now - p.goneAt <= BACK_MS;
    this.players.forEach((p, i) => {
      if (matched.has(i) || !p.head || !(p.present || back(p, i))) return;
      let best = null, bd = REFIND;
      for (const d of dets){
        if (d.taken || (!p.present && !d.playing)) continue;
        if (p.at && p.at.size && (d.size > p.at.size * REFIND_SIZE || d.size * REFIND_SIZE < p.at.size)) continue;   /* (not someone twice or half their size) */
        const dist = apart(d.head, p.head);
        if (!p.present && this.players.some((q, k) => k !== i && !matched.has(k) && q.head && (q.present || back(q, k)) && apart(d.head, q.head) < dist)) continue;      /* (another missing player was nearer) */
        if (dist < bd){ bd = dist; best = d; }
      }
      if (!best) return;
      matched.add(i); best.taken = true; p.head = best.head; got.set(i, best);
      if (!p.present){ p.present = true; p.lm = null; p.watching = 0; p.goneAt = null; }
      this._apply(p, best.lm, dt); p.at = null; this._track(p, best, dt);
      p.lostFor = 0;
    });
    /* Everyone in the game who wasn't seen this time ages toward gone. */
    this.players.forEach((p, i) => {
      if (matched.has(i) || !p.present) return;
      if (apartOn && this._holdOf(i)) return;       /* (overlapping someone: kept, not aged toward gone, for a few seconds) */
      p.lostFor += dt;
      if (p.lostFor > LOST_AFTER){ p.present = false; p.goneAt = now; }
    });
    /* Clothes: each player clearly seen and clear of everyone else is read a few times a second when new, then now and then. */
    if (clothes) for (const [i, d] of got) this._learn(this.players[i], d, dets, now, picture, sigOf);
    if (bandSrc && this._bandLearning && switchOn('bands')) this._bandLearnStep(got, bandSrc);
    if (ev) this._bandSeen(got, ev);
    if (apartOn) for (const [i, d] of got) this._learnShape(this.players[i], d, dets, now);
    /* Newcomers: someone standing up front with their face in view is a
       candidate, followed from frame to frame; one seen steadily for
       JOIN_AFTER takes an empty place, left to right. A candidate who
       flickers out for more than a moment starts again. */
    const cands = this._cands || (this._cands = []);
    for (const c of cands) c.hit = null;
    /* A body whose head is a player's - even one lost for a moment - is
       that player, never a newcomer. */
    const heads = this.players.filter(p => p.present && p.head).map(p => p.head);
    for (const d of dets){
      if (d.taken || !d.joinable || !d.face) continue;
      if (heads.some(h => apart(h, d.head) < d.size * HEAD_TAKEN)) continue;
      let best = null, bd = MATCH;
      for (const c of cands){ const dist = Math.hypot(d.x - c.x, d.y - c.y); if (!c.hit && dist < bd){ bd = dist; best = c; } }
      if (!best){ best = { x: d.x, y: d.y, ax: d.x, ay: d.y, seen: 0, miss: 0 }; cands.push(best); }
      /* walking through: moved on from where the wait began, so the wait starts again */
      if (Math.hypot((d.x - best.ax) * 16 / 9, d.y - best.ay) > STEADY * d.size){ best.ax = d.x; best.ay = d.y; best.seen = 0; }
      best.hit = d; best.x = d.x; best.y = d.y; best.seen += dt; best.miss = 0;
    }
    for (const c of cands) if (!c.hit) c.miss += dt;
    this._cands = cands.filter(c => c.miss < 0.25);
    /* (late joiners wait, 0091: once a round's GO has happened `admit` names the places that may fill; a stranger who walks in takes none and is not a player until the next round) */
    const free = this.players.filter((p, i) => !p.present && i < (this.door || this.cap) && (!this.admit || this.admit.has(i)));
    const joiners = this._cands.filter(c => c.hit && c.seen >= JOIN_AFTER).map(c => c.hit).sort((a, b) => a.x - b.x);
    for (const d of joiners) this._cands = this._cands.filter(c => c.hit !== d);
    /* Someone who left a moment ago and is back (their clothes the same) gets their own place, and colour, back. With Tell players apart
       better: for up to MEMORY_MS, by clothes and/or the shape of their body. */
    const memMs = apartOn ? MEMORY_MS : REMEMBER_MS;
    const known = (p) => p.goneAt != null && now - p.goneAt <= memMs && ((clothes && p.app && p.app.sig) || (apartOn && p.shape && p.shape.looks >= SHAPE_MIN_N));
    const slots = new Map();
    if ((clothes || apartOn) && joiners.length && free.some(known)){
      try {
        const all = [];
        for (const p of free){
          if (!known(p)) continue;
          for (const d of joiners){
            let score = 0, any = false, bad = false;
            if (clothes && p.app && p.app.sig){
              const s = sigOf(d); if (s){ const dist = sigDistance(p.app.sig, s); any = true; if (dist > REJOIN_MAX) bad = true; score += dist / REJOIN_MAX; }
            }
            if (apartOn && p.shape && p.shape.looks >= SHAPE_MIN_N){
              const sd = shapeDistance(p.shape, this._shapeOfDet(d)); if (sd != null){ any = true; if (sd > SHAPE_REJOIN) bad = true; score += sd / SHAPE_REJOIN; }
            }
            if (any && !bad) all.push({ p, d, dist: score });
          }
        }
        all.sort((a, b) => a.dist - b.dist);
        for (const { p, d } of all) if (!slots.has(p) && ![...slots.values()].includes(d)) slots.set(p, d);
      } catch (e){ slots.clear(); }
    }
    const rest = joiners.filter(d => ![...slots.values()].includes(d));
    /* the others take the other free places, left to right - those kept for someone who left a moment ago last */
    const kept = (p) => known(p) || !!this.door && p.goneAt != null;
    const order = [...slots.keys(), ...free.filter(p => !slots.has(p) && !kept(p)), ...free.filter(p => !slots.has(p) && kept(p))];
    for (const p of order){
      const d = slots.get(p) || rest.shift();
      if (!d) break;
      p.lm = null; this._apply(p, d.lm, dt); p.head = d.head;
      p.at = null; this._track(p, d, dt);
      p.present = true; p.lostFor = 0; p.watching = 0; p.goneAt = null;
      if (!slots.has(p)){ p.band = null; p.bandL = null; p.palm = null; p.wr = null; }       /* (a newcomer is not whoever had this place: their band, their hands' offsets start over) */
      if (clothes){ if (!slots.has(p)) p.app = null; this._learn(p, d, dets, now, picture, sigOf); }
      if (apartOn){ if (!slots.has(p)) p.shape = null; this._learnShape(p, d, dets, now); }
    }
    this.personCount = this.players.filter(p => p.present).length;
    this.lastAssign = got;      /* (who got which body this look: the replay tool and the rig's measures read it) */
  },

  /* ---------- Coloured wristbands (bands.js) ---------- */
  /* Where the wrist cut-outs come from, or undefined when bands are not to be looked at this look: the switch is off, the tracker is in its
     worker (its answer is a frame behind the video, so a cut-out would be of another moment), looks are being skipped (the machine is
     struggling), the video has no size yet, or bands cost too much lately (left alone for 3 s). */
  _bandSource(){
    try {
      if (!switchOn('bands') || this.worker) return undefined;
      const v = this.video;
      if (!v || !v.videoWidth || this.skip > 1 || performance.now() < (this._bandOffUntil || 0)) return undefined;
      return this._bandSrc || (this._bandSrc = { crop: (r) => this._cropVideo(r), picture: () => this._grab(), get vw(){ return pose.video.videoWidth; }, get vh(){ return pose.video.videoHeight; } });
    } catch (e){ return undefined; }
  },
  /* A square cut out of the video (BAND_PX pixels a side, from the full picture, never the 80 px copy) for one look at a wrist. Read into a pixel
     array and dropped by the caller: never shown, kept or sent. Null when it cannot be had (and after three failures in a row, stops trying). */
  _cropVideo(r, vid){
    const video = vid || this.video;
    if ((this._cropFails || 0) >= 3 || !video || !video.videoWidth) return null;
    try {
      const S = BAND_PX;
      if (!this._bandCv){
        const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(S, S) : Object.assign(document.createElement('canvas'), { width: S, height: S });
        this._bandCv = cv; this._bandCx = cv.getContext('2d', { willReadFrequently: true });
      }
      this._bandCx.drawImage(video, r.px.x, r.px.y, r.px.size, r.px.size, 0, 0, S, S);
      const id = this._bandCx.getImageData(0, 0, S, S); this._cropFails = 0;
      return { data: id.data, width: S, height: S, x0: r.x0, y0: r.y0, w: r.w, h: r.h, mirrored: true };
    } catch (e){ this._cropFails = (this._cropFails || 0) + 1; return null; }
  },
  /* The learnt bands, one per place, for a recording's header: { h, hw, smin, vmin } or null (no band / not learnt) */
  _bandKit(){ try { return this.players.map(p => (p.band && p.band.state === 'ok' ? { ...packRange(p.band.range), weight: p.band.weight } : null)); } catch (e){ return null; } },
  /* The band blobs near every body's wrists this look: Map(body's landmarks -> [{ k (whose band), side, x, y, size, conf }]). Only players in the game
     with a learnt band are looked for (nobody: nothing is cut out at all). At most 4 bodies, the biggest first, 2 wrists each: MAX_BAND_CROPS cut-outs. */
  _bandsLook(people, dt, src){
    const ranges = [];
    this.players.forEach((p, i) => { if (p.present && p.band && p.band.state === 'ok') ranges.push({ k: i, range: p.band.range }); });
    const ev = new Map();
    if (!ranges.length || !people.length) return ev;
    const t0 = performance.now();
    if (src.blobsFor){ for (const lm of people) ev.set(lm, src.blobsFor(lm) || { blobs: [], clear: 0 }); return ev; }
    if (!src.crop) return ev;
    const vw = src.vw, vh = src.vh;
    if (!vw || !vh) return ev;
    const bodies = people.map(lm => ({ lm, size: sizeOf(lm) })).sort((a, b) => b.size - a.size).slice(0, 4);
    let used = 0;
    for (const { lm } of bodies){
      const hip = { x: (lm[L.L_HIP].x + lm[L.R_HIP].x) / 2, y: (lm[L.L_HIP].y + lm[L.R_HIP].y) / 2 };
      /* the player this body most likely is (nearest hips, as `_assign` will say): where their hand was heading, for a wrist the tracker has lost */
      let who = null, bd = MATCH;
      this.players.forEach((p) => { if (!p.present || !p.at || !p.lm) return; const dd = Math.hypot(p.at.x - hip.x, p.at.y - hip.y); if (dd < bd){ bd = dd; who = p; } });
      const wins = [0, 1].map(side => {
        if (used >= MAX_BAND_CROPS) return null;
        let pred = null;
        if (who){
          /* where the wrist was heading: the last wrist that went into the filters (not the filtered one, which lags a fast swing), carried on at its speed */
          const r = who.wr && who.wr[side], w = who.lm[ARMS[side].w];
          if (r) pred = { x: r.x + r.vx * dt, y: r.y + r.vy * dt, speed: Math.hypot(r.vx, r.vy) };
          else if (w) pred = { x: w.x, y: w.y, speed: 0 };
        }
        return wristWindow(lm, side, { pred, dt });
      });
      const crops = wins.map(win => {
        if (!win || used >= MAX_BAND_CROPS) return null;
        const c = src.crop(squareRegion(1 - win.cx, win.cy, win.side, vw, vh));
        if (c) used++;
        return c;
      });
      const r = bodyBlobs(wins, crops, ranges);
      for (const b of r.blobs){ const pl = this.players[b.k]; b.conf *= pl.band.weight ?? 1; }
      ev.set(lm, { blobs: r.blobs.filter(b => b.conf >= BAND_MIN_CONF), clear: r.clear });
    }
    const ms = performance.now() - t0;
    this.bandMs = this.bandMs ? this.bandMs + (ms - this.bandMs) * 0.1 : ms; this.bandCrops = used;
    if (this.bandMs > BAND_MAX_MS) this._bandOffUntil = performance.now() + 3000;
    return ev;
  },
  /* Who is who by their bands: a body that shows another player's band and not this one's costs BAND_COST more to give to this player. Only pairs
     the ordinary gating already made are touched, so it can never bring a far body into a match. */
  _byBands(pairs, dets, ev){
    try {
      for (const q of pairs){
        const e = ev.get(dets[q.j].lm);
        if (!e) continue;
        const c = this._bandPrice(dets[q.j], e, q.i);
        if (c > 0){ q.dist += c; q.bandD = c; }
      }
    } catch (e){ /* (as it was) */ }
  },
  _bandPrice(d, e, i){
    const b = this.players[i].band;
    return bandCost(d.bandBy || (d.bandBy = bandsSeen(e.blobs)), i, { has: !!b && b.state === 'ok' && this.players[i].present, clear: e.clear });
  },
  /* The body's landmarks with the player's own band used on the wrists: a lost wrist put on the band, a visible one pulled toward it. A copy: the
     caller's (and the recording's) landmarks are never touched. Failure: the landmarks as they were. */
  _bandWrists(i, d, ev){
    try {
      const mine = ((ev.get(d.lm) || {}).blobs || []).filter(b => b.k === i);
      if (!mine.length) return d.lm;
      const lm = d.lm.map(k => ({ ...k })), band = this.players[i].band;
      for (const b of mine){
        const wi = ARMS[b.side].w, r = refineWrist(lm[wi], b);
        if (!r) continue;
        /* (Calm hands blends the body's wrist and the band's by confidence, smoothly: it is told both) */
        if (switchOn('calm')) (lm.calmIn || (lm.calmIn = [null, null]))[b.side] = { body: r.recovered ? { x: r.x, y: r.y } : { x: lm[wi].x, y: lm[wi].y }, band: { x: r.x, y: r.y }, w: 1, rec: !!r.recovered };
        lm[wi].x = r.x; lm[wi].y = r.y; lm[wi].v = r.v; lm[wi].visibility = r.v;
        if (band && band.range && b.hue != null) drift(band.range, b.hue);
        this.bandsUsed = (this.bandsUsed || 0) + 1; if (r.recovered) this.bandsRecovered = (this.bandsRecovered || 0) + 1;
      }
      return lm;
    } catch (e){ return d.lm; }
  },
  /* the wrists as they went into the filters, with a speed (and, through a lost look, carried on at it): where a lost wrist is looked for next */
  _wristTrack(p, lm, dt){
    try {
      const wr = p.wr || (p.wr = [null, null]), k = 0.6, t = Math.max(dt, 1 / 120);
      for (const side of [0, 1]){
        const w = lm[ARMS[side].w], r = wr[side];
        if (!r){ wr[side] = { x: w.x, y: w.y, vx: 0, vy: 0 }; continue; }
        if ((w.v ?? w.visibility ?? 1) >= 0.3){ r.vx += ((w.x - r.x) / t - r.vx) * k; r.vy += ((w.y - r.y) / t - r.vy) * k; r.x = w.x; r.y = w.y; }
        else { r.x += r.vx * t; r.y += r.vy * t; }
      }
    } catch (e){ p.wr = null; }
  },
  /* each matched player: was their band seen on their body this look (for the readout) */
  _bandSeen(got, ev){
    for (const [i, d] of got){ const p = this.players[i]; if (p.band && p.band.state === 'ok') p.band.seen = ((ev.get(d.lm) || {}).blobs || []).some(b => b.k === i); }
  },
  /* Learning (the camera check): while on, each player in the game with both hands raised is cut out at the wrists; after LEARN_LOOKS good looks a band
     is learnt, or the player is marked "none". bandsLearn(false) settles whoever is still learning with what there is. */
  bandsLearn(on){
    if (on){ this._bandLearning = true; for (const p of this.players){ p.band = null; p.bandL = null; } return; }
    this._bandLearning = false;
    for (const p of this.players){
      if (!p.bandL || (p.band && p.band.state !== 'learning')) continue;
      this._bandDecide(p, p.bandL.result(true), null, null);
    }
  },
  bandsState(){ return this.players.map((p, i) => ({ slot: i, present: p.present, state: p.band ? p.band.state : null, progress: p.band && p.band.progress || 0 })); },
  _bandDecide(p, res, pic, lm){
    if (res.state === 'ok'){
      let share = null;
      try { share = pic && lm ? torsoShare(pic, lm, res.range) : null; } catch (e){ share = null; }
      p.band = { state: 'ok', range: res.range, weight: bandWeight(share), share, seen: false };
    } else if (res.state === 'none') p.band = { state: 'none' };
    else p.band = { state: 'learning', progress: res.progress };
  },
  _bandLearnStep(got, src){
    try {
      if (!src.crop || !src.vw || !src.vh) return;
      for (const [i, d] of got){
        const p = this.players[i];
        if (p.band && p.band.state !== 'learning') continue;
        const lm = d.lm, shY = (lm[L.L_SHOULDER].y + lm[L.R_SHOULDER].y) / 2;
        if (![0, 1].every(s => { const w = lm[ARMS[s].w]; return w && (w.v ?? w.visibility ?? 1) >= 0.5 && w.y < shY; })) continue;       /* both hands raised */
        const samples = [0, 1].map(side => {
          const win = wristWindow(lm, side, {});
          const c = win ? src.crop(squareRegion(1 - win.cx, win.cy, win.side, src.vw, src.vh)) : null;
          return c ? sampleBand(c, win) : null;
        });
        const bl = p.bandL || (p.bandL = new BandLearner());
        bl.add(samples);
        const res = bl.result(false);
        let pic = null; try { pic = res.state === 'ok' && src.picture ? src.picture() : null; } catch (e){ pic = null; }
        this._bandDecide(p, res, pic, lm);
      }
    } catch (e){ /* (nobody learnt this look) */ }
  },

  /* Clothes in the choice of who is who. Only where it is close: a player whose two best bodies cost within CONTEST of each other, or a
     body that two players want about equally - crossing, or standing side by side - gets appearanceCost (0 to APPEAR_COST picture
     heights, by how different the clothes are) added for each body, against the colours learned for that player. Everywhere else
     the costs are as they were, and the picture isn't even read. A player with no learned colours, or a body that can't be read, adds
     nothing; any failure leaves the costs as they are. */
  _byClothes(pairs, dets, sigOf){
    try {
      const byI = new Map(), byJ = new Map();
      for (const q of pairs){ (byI.get(q.i) || byI.set(q.i, []).get(q.i)).push(q); (byJ.get(q.j) || byJ.set(q.j, []).get(q.j)).push(q); }
      const close = (l) => { if (l.length < 2) return false; const c = l.map(q => q.dist).sort((a, b) => a - b); return c[1] - c[0] < CONTEST; };
      const adds = [];
      for (const q of pairs){
        if (!close(byI.get(q.i)) && !close(byJ.get(q.j))) continue;
        const a = this.players[q.i].app;
        if (!a || !a.sig) continue;
        const s = sigOf(dets[q.j]);
        if (s) adds.push([q, sigDistance(a.sig, s)]);
      }
      for (const [q, dist] of adds){ q.dist += appearanceCost(dist); q.look = dist; }
    } catch (e){ /* (as it was) */ }
  },
  /* Tell players apart better (shape.js). A body's proportions, once a look. */
  _shapeOfDet(d){ if (d.shp === undefined){ try { d.shp = shapeOf(d.lm); } catch (e){ d.shp = null; } } return d.shp; },
  /* Shape in the choice of who is who: like clothes, only where it is close (a player whose two best bodies cost within CONTEST of each other,
     or a body two players want about equally): SHAPE_COST at most added for a body built differently from the one learned for that player. */
  _byShape(pairs, dets){
    const byI = new Map(), byJ = new Map();
    for (const q of pairs){ (byI.get(q.i) || byI.set(q.i, []).get(q.i)).push(q); (byJ.get(q.j) || byJ.set(q.j, []).get(q.j)).push(q); }
    const close = (l) => { if (l.length < 2) return false; const c = l.map(q => q.dist).sort((a, b) => a - b); return c[1] - c[0] < CONTEST; };
    const adds = [];
    for (const q of pairs){
      if (!close(byI.get(q.i)) && !close(byJ.get(q.j))) continue;
      const sd = shapeDistance(this.players[q.i].shape, this._shapeOfDet(dets[q.j]));
      if (sd != null) adds.push([q, sd]);
    }
    for (const [q, sd] of adds){ q.dist += shapeCost(sd); q.shapeD = sd; }
  },
  _learnShape(p, d, dets, now){
    try {
      const s = p.shape;
      if (s && now - s.t < (s.looks < 8 ? SHAPE_FAST_MS : SHAPE_SLOW_MS)) return;
      if (dets.some(o => o !== d && apart(o, d) < Math.max(o.size, d.size) * 0.9)) return;
      const v = this._shapeOfDet(d);
      if (!v) return;
      if (s && s.looks >= SHAPE_MIN_N){ const dist = shapeDistance(s, v); s.score = dist == null ? s.score : 1 - dist; if (dist != null && dist > 0.3) return; }
      p.shape = learnShape(s || null, v, now);
    } catch (e){ /* (nothing learned this time) */ }
  },
  /* The overlap hold of a player, if any */
  _holdOf(i){ const hs = this._hold; if (!hs) return null; for (const h of hs) if (h.a === i || h.b === i) return h; return null; },
  /* Holds begin when two players' bodies overlap heavily (hips close and their boxes overlapping) and are decided once when two bodies come clear
     of each other: "same" or "swapped", the cheaper by where each was heading, clothes and shape. Then the best whole pairing of what is left.
     Gives the pairs to apply. */
  _holdsAndBest(pairs, dets, dt, sigOf){
    const now = this.clock(), hs = this._hold || (this._hold = []);
    /* where each player has been over the last second (for how fast they were walking when an overlap began) */
    for (const p of this.players){ if (!p.present || !p.at){ p.trail = null; continue; } const tr = p.trail || (p.trail = []); tr.push({ t: now, x: p.at.x }); while (tr.length && now - tr[0].t > 1000) tr.shift(); }
    for (const h of hs) h.age += dt;
    this._hold = hs.filter(h => h.age <= HOLD_MAX_S && this.players[h.a].present && this.players[h.b].present);
    const box = (lm) => { const xs = lm.map(k => k.x); return [Math.min(...xs), Math.max(...xs)]; };
    const idx = this.players.map((p, i) => (p.present && p.at && p.lm ? i : -1)).filter(i => i >= 0);
    for (let x = 0; x < idx.length; x++) for (let y = x + 1; y < idx.length; y++){
      const a = idx[x], b = idx[y], pa = this.players[a], pb = this.players[b];
      if (this._hold.some(h => h.a === a && h.b === b)) continue;
      const sz = Math.max(pa.at.size || 0.1, pb.at.size || 0.1);
      if (apart(pa.at, pb.at) >= HOLD_ON * sz) continue;
      const [a0, a1] = box(pa.lm), [b0, b1] = box(pb.lm), over = Math.min(a1, b1) - Math.max(a0, b0);
      if (over <= HOLD_OVER * Math.min(a1 - a0, b1 - b0)) continue;
      const vel = (p) => { const tr = p.trail || [], o = tr.find(q => now - q.t <= 600); return o && now - o.t >= 250 ? { ...p.at, vx: (p.at.x - o.x) / ((now - o.t) / 1000), vy: 0 } : { ...p.at }; };
      this._hold.push(new Hold(a, b, vel(pa), vel(pb)));
    }
    let list = pairs;
    for (const h of [...this._hold]){
      const ea = h.expect(h.a), eb = h.expect(h.b), pool = dets.filter(d => Math.min(apart(d, ea), apart(d, eb)) < MATCH);
      if (pool.length < 2){ h.merged = true; continue; }
      { let md = Infinity; for (let u = 0; u < pool.length; u++) for (let v = u + 1; v < pool.length; v++) md = Math.min(md, apart(pool[u], pool[v]) / Math.max(pool[u].size, pool[v].size)); h.minD = Math.min(h.minD, md); }
      /* the two bodies that fit the two players best (sizes within REFIND_SIZE of each player's own, nearest where each was heading), if they are
         clear of each other; no such pair: the hold goes on */
      const extra = (who, d) => {
        let c = 0;
        const at = this.players[who].at;
        if (at && at.size){
          if (d.size > at.size * REFIND_SIZE || d.size * REFIND_SIZE < at.size) return Infinity;      /* (not someone twice or half their size) */
          c += SIZE_COST * Math.abs(Math.log(d.size / at.size));          /* (a child is not a grown-up, as in the ordinary costs) */
        }
        const a = this.players[who].app;
        if (sigOf && a && a.sig){ const sg = sigOf(d); if (sg) c += appearanceCost(sigDistance(a.sig, sg)); }
        c += shapeCost(shapeDistance(this.players[who].shape, this._shapeOfDet(d)));
        const bev = this._bandNow && this._bandNow.get(d.lm);
        if (bev) c += this._bandPrice(d, bev, who);
        const pz = this.players[who].depth && this.players[who].depth.z;        /* (two cameras: the depth the two views measure) */
        if (pz > 0 && d.lm.depthInfo && d.lm.depthInfo.z > 0) c += DEPTH_COST * Math.abs(Math.log(d.lm.depthInfo.z / pz));
        return c;
      };
      let r = null;
      for (let u = 0; u < pool.length; u++) for (let v = u + 1; v < pool.length; v++){
        if (apart(pool[u], pool[v]) < HOLD_OFF * Math.max(pool[u].size, pool[v].size)) continue;
        const q = h.decide(pool[u], pool[v], extra), c = Math.min(q.same, q.swap);
        if (Number.isFinite(c) && (!r || c < r.c)) r = { ...q, c };
      }
      if (!r) continue;
      /* nothing was ambiguous (the two stayed two clear bodies): the hold ends and the ordinary pairing stands; and no clear winner, the same */
      if (!h.merged && h.minD >= HOLD_TOUCH){ this._hold = this._hold.filter(x => x !== h); continue; }
      if (Math.abs(r.same - r.swap) < HOLD_MARGIN){ this._hold = this._hold.filter(x => x !== h); continue; }
      this._hold = this._hold.filter(x => x !== h);
      this.holdLog = (this.holdLog || 0) + 1; if (r.swapped) this.swapLog = (this.swapLog || 0) + 1;
      const ju = dets.indexOf(r.give[h.a]), jv = dets.indexOf(r.give[h.b]);
      list = list.filter(q => q.i !== h.a && q.i !== h.b && q.j !== ju && q.j !== jv);
      list.push({ i: h.a, j: ju, dist: -1 }, { i: h.b, j: jv, dist: -1 });
    }
    /* the best whole pairing of everyone left (gates and costs as the greedy pairing has them) */
    const forced = list.filter(q => q.dist === -1), rest = list.filter(q => q.dist !== -1);
    const usedI = new Set(forced.map(q => q.i)), usedJ = new Set(forced.map(q => q.j));
    const players = [...new Set(rest.filter(q => !usedI.has(q.i)).map(q => q.i))].sort((m, n) => m - n);
    const options = players.map(i => rest.filter(q => q.i === i && !usedJ.has(q.j)).sort((m, n) => m.dist - n.dist || m.j - n.j).map(q => ({ j: q.j, cost: q.dist, q })));
    const pick = bestAssignment(options);
    const out = [...forced];
    pick.forEach((j, pi) => { const o = options[pi].find(o => o.j === j); if (o) out.push(o.q); });
    return out;
  },
  /* Learning a player's clothes: when they are new, a few samples a second, then now and then; only while their torso is clearly seen
     and nobody is on top of them; a sample that is nothing like what is known is not learned (a hand-over, a wrong body). */
  _learn(p, d, dets, now, picture, sigOf){
    try {
      const a = p.app;
      if (a && now - a.t < (a.n < 4 ? SAMPLE_EVERY_MS : LEARN_EVERY_MS)) return;
      if (dets.some(o => o !== d && apart(o, d) < Math.max(o.size, d.size) * 0.9)) return;
      if (![L.L_SHOULDER, L.R_SHOULDER, L.L_HIP, L.R_HIP].every(k => (d.lm[k].v ?? d.lm[k].visibility ?? 1) >= 0.7)) return;
      const s = sigOf(d);
      if (!s) return;
      if (!a || !a.sig){ p.app = { sig: s, n: 1, t: now, score: null }; return; }
      const dist = sigDistance(a.sig, s);
      a.t = now; a.score = 1 - dist;
      if (dist > 0.7) return;
      a.sig = blendSignature(a.sig, s, a.n < 4 ? 0.4 : 0.1); a.n++;
    } catch (e){ /* (nothing learned this time) */ }
  },

  /* Where a player's hips are and how they're moving, unsmoothed. */
  _track(p, d, dt){
    if (!p.at){ p.at = { x: d.x, y: d.y, vx: 0, vy: 0, size: d.size }; return; }
    if (d.size){ const m = p.at.size || d.size; p.at.size = d.size > m ? m + (d.size - m) * 0.3 : m + (d.size - m) * Math.min(1, dt * 0.2); }   /* (their standing size: a crouch doesn't shrink it for long) */
    const t = Math.max(dt, 1 / 120), k = 0.5;
    p.at.vx += ((d.x - p.at.x) / t - p.at.vx) * k; p.at.vy += ((d.y - p.at.y) / t - p.at.vy) * k;
    p.at.x = d.x; p.at.y = d.y;
  },

  _apply(p, lm, dt){
    const now = this.clock(), n = lm.length;
    const fresh = !p.lm;
    if (fresh){ p.lm = lm.map(k => ({...k})); p.filt = null; p.steady = null; p.calm = null; p.clm = null; }
    const sg = p.seg && p.seg.lm === p.lm && p.seg.n === n ? p.seg : null;
    /* where it is drawn right now (the start of the next stretch), before the new sample lands */
    if (sg){
      const since = Math.max(0, (now - sg.t1) / 1000);
      for (let j = 0; j < n * 3; j++) sg.a[j] = between(sg.a[j], sg.b[j], sg.before[j], sg.iv, since);
    }
    if (!fresh){
      /* Steadier hands (steady.js; Settings > Testing, off unless on): its own filtering; if it fails, the plain way below does this look */
      let done = false;
      if (switchOn('steady')){
        try { steadyFilter(p, lm, dt, { oneEuro, MIN_CUTOFF: smoothing.min, BETA: smoothing.beta, sizeOf }); done = true; } catch (e){ p.steady = null; }
      }
      if (!done) for (let i = 0; i < lm.length; i++){
        const f = (p.filt ||= [])[i] ||= { x: {}, y: {}, z: {} };
        /* a point the camera can't see (low confidence, or past the picture's edge) is smoothed hard so its guesses don't shiver (unseen.js);
           a clearly seen one exactly as before */
        const q = quieted(sureness(lm[i]), smoothing.min, smoothing.beta);
        p.lm[i].x = oneEuro(f.x, lm[i].x, dt, q.cutoff, q.beta);
        p.lm[i].y = oneEuro(f.y, lm[i].y, dt, q.cutoff, q.beta);
        /* Depth too - nearer the camera is smaller - for leaning toward or
           away from the screen. */
        p.lm[i].z = oneEuro(f.z, lm[i].z ?? 0, dt, q.cutoff, q.beta);
        p.lm[i].v  = lm[i].v;
      }
    }
    if (sg){
      sg.before.set(sg.b);
      const meas = Math.min(IV_MAX, Math.max(IV_MIN, (now - sg.t1) / 1000));
      sg.iv = Math.min(IV_MAX, Math.max(IV_MIN, sg.iv * 0.75 + meas * 0.25));
    } else {
      p.seg = { lm: p.lm, n, t1: 0, iv: 1 / 30, a: new Float64Array(n * 3), b: new Float64Array(n * 3), before: new Float64Array(n * 3) };
    }
    const g = p.seg;
    for (let i = 0; i < n; i++){ const k = p.lm[i], j = i * 3; g.b[j] = k.x; g.b[j+1] = k.y; g.b[j+2] = k.z ?? 0; }
    if (!sg){ g.a.set(g.b); g.before.set(g.b); }
    g.t1 = now;
    this._body(p, dt);
    /* Calm hands (calm.js; Settings > Testing, off unless on): a second, drawing-only path from the same sample. p.lm, p.hands x, y stay the honest ones. */
    if (switchOn('calm')){
      try {
        const c = p.calm || (p.calm = newCalm(n));
        calmSample(c, lm, now / 1000, lm.calmIn || null);
        /* Exact hands: the palm's offset from the calmed wrist and elbow and the shown palm offset is calmed as a point of its own */
        let palmIn = null;
        if (this.handsOn() && p.palm){
          palmIn = [0, 1].map(side => {
            const fit = p.palm[side], wi = side ? L.R_WRIST : L.L_WRIST, ei = side ? L.R_ELBOW : L.L_ELBOW, w = calmHeld(c, wi), pt = fit && fit.runs ? palmFrom(w, { ...calmHeld(c, ei), v: lm[ei].v }, ease(fit, now, 0)) : null;
            return pt ? { x: pt.x - w.x, y: pt.y - w.y } : null;
          });
          calmPalm(c, palmIn);
        }
        c.palmOn = palmIn ? palmIn.map(o => !!o) : null;
        if (!p.clm) p.clm = lm.map(k => ({ ...k }));
      }
      catch (e){ p.calm = null; p.clm = null; this._calmOff(p); }
    } else if (p.calm || p.clm){ p.calm = null; p.clm = null; this._calmOff(p); }
  },
  _calmOff(p){ for (const h of [p.hands.left, p.hands.right]) if (h.cx !== undefined){ delete h.cx; delete h.cy; } },

  /* Everything drawn from a body (the landmarks, the hands, the centre and size) as it is at this moment: between the last two
     samples, as above. Called once a frame after the looking; the games read p.lm, p.hands, p.centre and p.scale as ever. */
  at(now = this.clock()){
    if (this.mouse.active) return;
    for (const p of this.players){
      const g = p.seg;
      if (!p.present || !p.lm || !g || g.lm !== p.lm) continue;
      const since = Math.max(0, (now - g.t1) / 1000);
      for (let i = 0; i < g.n; i++){
        const k = p.lm[i], j = i * 3;
        k.x = between(g.a[j], g.b[j], g.before[j], g.iv, since);
        k.y = between(g.a[j+1], g.b[j+1], g.before[j+1], g.iv, since);
        k.z = between(g.a[j+2], g.b[j+2], g.before[j+2], g.iv, since);
      }
      this._body(p, 0);
      /* Steadier hands: the glow orb's hand, drawn a look ahead (dx, dy). x and y stay the honest position every game hits with. */
      if (p.steady || p.hands.left.dx !== undefined) this._lead(p, g, now);
      if (p.calm) this._calmDraw(p, now);
    }
  },
  /* Calm hands: the drawn landmarks (p.clm: figures, silhouettes) and the drawn hands (hands.left.cx, cy: orbs, the cursor, Cubo's Create's marker)
     at this moment. Nothing hit-tested reads these. A wrist the palm is known for is drawn on the palm (Exact hands), by a weight that eases in and out. */
  _calmDraw(p, now){
    try {
      const c = p.calm, t = now / 1000, lead = switchOn('steady') && !LEAD_OFF && !calmReduced() ? 1 : 0;
      calmDraw(c, t, p.lm, p.clm);
      const dt = c.drawn == null ? 0 : t - c.drawn; c.drawn = t;
      for (const [h, side] of [[p.hands.left, 0], [p.hands.right, 1]]){
        const wi = side ? L.R_WRIST : L.L_WRIST, pt = calmPoint(c, wi, t, c.pt || (c.pt = { x: 0, y: 0 }), lead);
        let x = pt.x, y = pt.y;
        const k = palmWeight(c, side, c.palmOn && c.palmOn[side] ? 1 : 0, dt);
        if (k > 0.002){ const o = calmPoint(c, c.n + side, t, c.pt2 || (c.pt2 = { x: 0, y: 0 }), 0); x += o.x * k; y += o.y * k; }
        h.cx = x; h.cy = y;
      }
    } catch (e){ p.calm = null; p.clm = null; this._calmOff(p); }
  },
  _lead(p, g, now){
    try {
      const on = switchOn('steady') && p.steady;
      if (!on) p.steady = null;
      for (const [h, k] of [[p.hands.left, L.L_WRIST], [p.hands.right, L.R_WRIST]]){
        if (!on || LEAD_OFF){ if (h.dx !== undefined){ delete h.dx; delete h.dy; } continue; }
        const d = led(p.steady, k, g, k * 3, now, p.steady.size, h.x, h.y);
        h.dx = d.x; h.dy = d.y;
      }
    } catch (e){ delete p.hands.left.dx; delete p.hands.left.dy; delete p.hands.right.dx; delete p.hands.right.dy; }
  },

  /* The centre and size, and the hands, from the landmarks as they are. A new sample (dt > 0) gives the hands' speed; drawing
     between samples (dt 0) only moves them. */
  _body(p, dt){
    const hip = { x:(p.lm[L.L_HIP].x + p.lm[L.R_HIP].x)/2, y:(p.lm[L.L_HIP].y + p.lm[L.R_HIP].y)/2 };
    const sh  = { x:(p.lm[L.L_SHOULDER].x + p.lm[L.R_SHOULDER].x)/2,
                  y:(p.lm[L.L_SHOULDER].y + p.lm[L.R_SHOULDER].y)/2 };
    p.centre = { x:(hip.x + sh.x)/2, y:(hip.y + sh.y)/2 };
    p.scale  = Math.max(0.08, Math.hypot(hip.x - sh.x, hip.y - sh.y) * 2.4);

    /* Exact hands (hands.js; off unless the owner switched it on): the hand is where its palm is, the wrist plus the offset the hand model found */
    if (this.handsOn()){
      try {
        const now = this.clock();
        for (const [h, side] of [[p.hands.left, 0], [p.hands.right, 1]]){
          const fit = p.palm && p.palm[side], k = p.lm[side ? L.R_WRIST : L.L_WRIST];
          let pt = null;
          if (fit && fit.runs){ pt = palmFrom(k, p.lm[side ? L.R_ELBOW : L.L_ELBOW], ease(fit, now, dt)); }
          this._hand(h, pt || k, dt);
          h.grip = fit ? gripNow(fit, now) : null; h.palmConf = fit && fit.runs && pt ? fit.conf : 0;
        }
        return;
      } catch (e){ /* (the wrists, below) */ }
    }
    for (const h of [p.hands.left, p.hands.right]) if (h.grip !== undefined){ delete h.grip; delete h.palmConf; }
    this._hand(p.hands.left,  p.lm[L.L_WRIST], dt);
    this._hand(p.hands.right, p.lm[L.R_WRIST], dt);
  },

  /* Speed is for games that care how hard a hand moves, so it is kept in
     screen-widths per second rather than pixels: the same swing scores the
     same on any size of television. */
  _hand(h, k, dt){
    const nx = k.x, ny = k.y;
    if (dt > 0){
      const d = Math.max(dt, 1/120), px = h.px ?? h.x, py = h.py ?? h.y;
      h.vx = (nx - px) / d; h.vy = (ny - py) / d;
      h.speed = Math.hypot(h.vx, h.vy);
      h.px = nx; h.py = ny;
    }
    h.x = nx; h.y = ny;
  },

  /* No new video frame means no detection ran. Ageing the players here matters:
     without it a frozen or unplugged camera leaves everyone marked present
     forever, and the game waits for a motionless person who is not there. */
  _decay(dt){
    for (const p of this.players){
      if (!p.present) continue;
      p.lostFor += dt;
      if (p.lostFor > LOST_AFTER * 4) p.present = false;
    }
  },

  _mouseUpdate(dt){
    const p = this.players[0];
    p.present = true; p.lostFor = 0;
    this._hand(p.hands.right, { x:this.mouse.x, y:this.mouse.y }, dt);
    p.hands.left.x = this.mouse.x; p.hands.left.y = this.mouse.y;
    p.centre = { x:this.mouse.x, y:Math.min(0.9, this.mouse.y + 0.2) };
    p.scale = 0.3;
    for (const q of this.players.slice(1)) q.present = false;
    this.personCount = 1;
  },

  /* The cursor hand: the raised one, when both are seen (someone waving one hand has the other at their side). Otherwise the right
     wrist by default, but a hand that has gone missing should not drag the cursor into a corner, so fall back to the other. */
  cursorHand(p){
    const r = p.lm ? p.lm[L.R_WRIST] : null, l = p.lm ? p.lm[L.L_WRIST] : null;
    if (this.mouse.active) return p.hands.right;
    if (r && l){
      const rv = r.v ?? 1, lv = l.v ?? 1;
      const up = p.hands.left.y - p.hands.right.y;      /* (above 0: the right hand is the higher) */
      if (Math.min(rv, lv) > 0.5 && Math.abs(up) > HAND_RAISED) p.cursorSide = up > 0 ? 'right' : 'left';
      else if (p.cursorSide === 'left' ? rv > lv + HAND_SWAP : p.cursorSide === 'right' ? lv > rv + HAND_SWAP : true) p.cursorSide = rv >= lv ? 'right' : 'left';
      return p.cursorSide === 'left' ? p.hands.left : p.hands.right;
    }
    return p.hands.right;
  },

  /* Enough of a body in frame to play: head, both hips, and a knee or an ankle.
     Measured against live landmarks rather than guessed - ankle visibility on a
     standing figure swings between 0.26 and 0.93 frame to frame, so demanding
     0.5 at both ankles strands people on the calibration screen with the
     camera plainly working. Knees carry the same information (if a knee is in
     frame you are standing back far enough) and are steadier. */
  fullBody(p){
    if (!p.lm || !p.present) return false;
    const seen = (i) => (p.lm[i].v ?? 1) > 0.3;
    const inFrame = (i) => p.lm[i].y > 0.02 && p.lm[i].y < 0.99;
    const legs = seen(L.L_KNEE) || seen(L.R_KNEE) || seen(L.L_ANKLE) || seen(L.R_ANKLE);
    return seen(L.NOSE) && inFrame(L.NOSE) && seen(L.L_HIP) && seen(L.R_HIP) && legs;
  }
};

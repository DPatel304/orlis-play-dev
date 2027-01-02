/* Tiny Dash's art on the Run engine (types/run.js): what is specific to the playroom and not to running. The stage drawers, one for each kind of picture the zones have (the floor world, under the
   bed, the shelf-top, the toy train, the balloon float), the start's tumble out of the crayon box, the finish's leap into the toy box and its confetti, and which stills each zone makes ready.
   The toolkit and the toys are in toolbox/playroom.js, the zones' rooms and moment pictures in playroom-zones.js, the route (plain data) in tiny-dash-route.js. Palette by name only: nothing here
   has a colour of its own. Each drawer is (game, c, W, H): `game` is the engine (its `_drawRunner`, `_S()`, `_lane(i)`, `_ghost(i)`, `pl`, `obs`, `t`, `zone`). */
import { PLAYER_COLORS, crew, sfx, speedOf, WORLD, steerRange, WAGON, clamp } from '../../../kit/index.js';
import { Playroom as A } from '../../../kit/index.js';
import * as Z from './playroom-zones.js';
import { BOX } from './route.js';

const TAU = Math.PI * 2;
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

const TUMBLE = { t0: 0.7, per: 1.5, stagger: 0.28 };                    /* the start: when the first runner comes out of the crayon box, how long the tumble takes, the gap between runners */
const LEAP_PHASES = 8;                                                  /* the stomp's stills on the run to the toy box (an eighth of a stride apart) */
export const LEAP = { t0: 0.35, stagger: 0.35, run: 0.9, hop: 1.1 };           /* the finish: when the first runner sets off for the toy box, the gap between runners, how long the run up and the jump in take */
/* the moves each zone asks of the runners (their stills are made ready a zone ahead: the engine's _queueWarm) */
export const WARM_POSES = { start: ['stomp', 'hop'], rug: ['hop'], bridge: ['crouch', 'hop'], train: ['hop'], city: ['stomp', 'side', 'hop'], bed: ['crouch', 'hop'], float: [], shelf: ['hop', 'crouch'], slide: ['cheer'], dash: ['hop'], finish: ['hop', 'cheer'] };

/* ---------- the zones' pictures ---------- */
/* the floor: the start (the crayon box), the rug race, the train bridge, block city, the final dash and the toy box */
function drawFloor(g, c, W, H){
  const z = g.zone, n = g.players, t = g.t, S = g._S(), st = Z.stageFloor(c, W, H, z.id, S), P = st.P, u = t - z.t0;
  Z.moments(st, c, P, g);
  for (let i = 0; i < n; i++){
    if (z.id === 'start' && t < TUMBLE.t0 + TUMBLE.per + TUMBLE.stagger * (n - 1) + 0.05){
      /* they tumble out of the crayon box, turning over in the air, onto the rug */
      const s = (t - TUMBLE.t0 - i * TUMBLE.stagger) / TUMBLE.per;
      if (s < 0) continue;                                       /* (still inside the box) */
      if (s < 1){
        const e = smooth(s), m = Z.boxMouth(S.z), X = m.X + (g._lane(i) - m.X) * e, rel = m.Z * (1 - e), air = 0.6 + (m.h - 0.6) * (1 - e) + 2.3 * Math.sin(Math.PI * s) * (1 - 0.3 * e), rot = TAU * 2 * smooth(Math.min(1, s * 1.15));
        st.push(rel, () => { A.groundShadow(c, P, X, rel, 0.6); A.tumbler(c, P, X, rel, air, rot, crew.lookOf(i), 0.3, { pose: 'hop' }); });
        continue;
      }
    }
    if (z.id === 'finish'){ leap(g, st, c, P, i, u); continue; }
    st.push(0, () => g._drawRunner(c, P, i));
  }
  st.run(c);
}
/* the finish: each runner runs up to the toy box and jumps in, to stand cheering in it, the front hiding their legs */
function leap(g, st, c, P, i, u){
  const s0 = u - (LEAP.t0 + i * LEAP.stagger), lane = g._lane(i), look = crew.lookOf(i), away = g._ghost(i);
  let X = lane, Zr = 0, air = 0, pose_ = 'stand', tt = 0.3;
  if (s0 >= 0 && s0 < LEAP.run){ Zr = 3.0 * smooth(s0 / LEAP.run); pose_ = 'stomp'; tt = (Math.floor((g.pl[i].clk + s0) * LEAP_PHASES) / LEAP_PHASES) % 1; }
  else if (s0 >= LEAP.run){
    const hf = (s0 - LEAP.run) / LEAP.hop, e = smooth(Math.min(1, hf));
    Zr = 3.0 + (BOX.front - 3.0) * e; X = lane * (1 - 0.45 * e);
    if (hf < 1){ air = BOX.stand * e + 2.6 * Math.sin(Math.PI * hf); pose_ = 'hop'; tt = (Math.min(3, Math.floor(hf * 4)) + 0.5) / 5; }
    else { air = BOX.stand + 0.1 * Math.abs(Math.sin((u + i * 0.3) * 6)); pose_ = 'cheer'; tt = (Math.floor((u + i * 0.2) * 5) % 4 + 0.5) / 5; }
  }
  /* (they get bigger and smaller as they go to the box, and a figure cut at a new size every frame costs 6 ms: so each pose is cut ONCE, at the runners' own size, and the picture is scaled as it is laid down) */
  st.push(Zr, () => { if (away) c.globalAlpha *= 0.75; A.groundShadow(c, P, X, Zr, 1); A.tumbler(c, P, X, Zr, air, 0, look, tt, { pose: pose_, pivot: 0 }); if (away) c.globalAlpha /= 0.75; });
}

/* under the bed */
function drawBed(g, c, W, H){
  const n = g.players, S = g._S(), st = Z.stageBed(c, W, H, S), P = st.P;
  Z.moments(st, c, P, g);
  for (let i = 0; i < n; i++) st.push(0, () => g._drawRunner(c, P, i));
  st.run(c);
}

/* a missed gap (dip runs 0.6 to 0): a short drop into it, then a bounce back out */
const gapBounce = (dip) => { const u = 1 - dip / 0.6; return dip <= 0 ? 0 : u < 0.2 ? -0.45 * Math.sin(Math.PI * u / 0.2) : 0.5 * Math.sin(Math.PI * (u - 0.2) / 0.8); };
/* along the top of the shelf, and the slide down the blanket */
function drawShelf(g, c, W, H){
  const z = g.zone, n = g.players, S = g._S(), st = Z.stageShelf(c, W, H, z.id, S), P = st.P, u = S.u, t = g.t;
  Z.moments(st, c, P, g);
  for (let i = 0; i < n; i++){
    if (z.id === 'slide' && u >= 0.45){
      const look = crew.lookOf(i), X = g._lane(i) + Math.sin(u * 4 + i * 1.3) * 0.12, away = g._ghost(i);
      st.push(0, () => { if (away) c.globalAlpha *= 0.75; A.runner(c, P, X, 0, look, (Math.floor((t + i * 0.2) * 5) % 4 + 0.5) / 5, 'cheer', 0.05 * Math.abs(Math.sin(u * 7 + i))); if (away) c.globalAlpha /= 0.75; });
    } else st.push(0, () => g._drawRunner(c, P, i, { air: g.pl[i].air > 0.05 ? 0 : gapBounce(g.pl[i].dip) }));
  }
  st.run(c);
}

/* the toy train ride: everyone in the open wagon; lean to tilt and collect stars; both arms up for the whistle */
function drawTrain(g, c, W, H){
  const n = g.players, t = g.t, z = g.zone, S = g._S(), st = Z.stageTrain(c, W, H, S), P = st.P, out = Math.max(S.out, S.inn), v = speedOf(z), range = steerRange(n);
  const bob = Z.wagonBob(t, out, H), sFar = S.z + S.extra;
  for (const o of g.obs){
    if (o.zone !== 'train' || o.k !== 'tstar') continue;
    for (const i of o.who){
      if (i >= n) continue;
      const X = g._lane(i) * WAGON.lane + o.off * range;
      for (let j = 0; j < o.n; j++){
        if (o.got && o.got[i] && o.got[i][j]) continue;
        const d = g._dtA(o, i) + j * 0.28, rel = d * v;
        if (rel > -1 && rel < 46) st.push(rel, () => { const lat = Z.trackLat(sFar, Math.max(0, rel)); A.put(c, P, rel < 4 ? 'star' : 'starsm', X + lat, rel, { y: 0.6 + 0.9 + 0.12 * Math.sin(t * 5 + j), s: 0.8, alpha: 1 - out }); });
      }
    }
  }
  for (let i = 0; i < n; i++){
    const p = g.pl[i], look = crew.lookOf(i), X = g._lane(i) * WAGON.lane + p.off, away = g._ghost(i), tilt = clamp(p.off / Math.max(0.2, range), -1, 1) * 0.3;
    st.push(0.2, () => {
      if (away) c.globalAlpha *= 0.75;
      c.save(); c.translate(0, bob);
      if (out > 0.02){ const hf = out; A.runner(c, P, X * (1 - 0.3 * hf), 0, look, (Math.min(3, Math.floor(hf * 4)) + 0.5) / 5, 'hop', 0.6 * (1 - hf) + 2.0 * Math.sin(Math.PI * hf)); }
      else A.tumbler(c, P, X, 0, 0.6, tilt, look, 0.3, { pose: 'stand', pivot: 0, qrot: 0.1 });
      c.restore();
      if (away) c.globalAlpha /= 0.75;
    });
  }
  st.run(c);
}

/* the balloon float (rest 2): each runner holds a big balloon in their own colour, on a thin string, and floats up past the bookshelf; stars drift down to collect by leaning; they land on the shelf-top */
const BALLOON = { string: 0.7, ry: 0.5, rx: 0.42 };
function drawFloat(g, c, W, H){
  const n = g.players, t = g.t, S = g._S(), u = S.u, st = Z.stageFloat(c, W, H, S), P = st.P, range = steerRange(n), v = speedOf(g.zone), rp = P.rp;
  const lift = Z.floatLift(u), grab = smooth((u - 0.3) / 1.5), gone = smooth((u - 17.5) / 1.6);
  /* the stars: they come down from above toward the riders' hands, each in its own line (X across, as on the train) */
  for (const o of g.obs){
    if (o.zone !== 'float' || o.k !== 'tstar') continue;
    for (const i of o.who){
      if (i >= n) continue;
      const X = g._lane(i) * WAGON.lane + o.off * range;
      for (let j = 0; j < o.n; j++){
        if (o.got && o.got[i] && o.got[i][j]) continue;
        const rel = (g._dtA(o, i) + j * 0.28) * v;
        if (rel > -1.5 && rel < 14) st.push(-1 - rel * 0.01, () => A.put(c, P, 'starsm', X + 0.12 * Math.sin(t * 1.3 + j), 0, { y: 1.45 + rel * 0.2 + 0.06 * Math.sin(t * 3 + j), s: 0.42 }));
      }
    }
  }
  for (let i = 0; i < n; i++){
    const p = g.pl[i], look = crew.lookOf(i), X = g._lane(i) * WAGON.lane + p.off, away = g._ghost(i), tilt = clamp(p.off / Math.max(0.2, range), -1, 1) * 0.3;
    const air = 0.7 * lift + 0.06 * lift * Math.sin(t * 1.6 + i * 1.7), sway = Math.sin(t * 0.9 + i * 2.1) * 0.12 * lift;
    st.push(0.2, () => {
      if (away) c.globalAlpha *= 0.75;
      if (u < 3.6) A.groundShadow(c, P, X, 0, 1 - lift);
      /* the runner: arms up on the string (cheer) while they float, standing when they have landed or not yet lifted */
      const holding = lift > 0.05 || gone > 0.02, po = holding ? 'cheer' : 'stand';
      A.tumbler(c, P, X + sway, 0, air, tilt * lift, look, 0.3, { pose: po, pivot: 0, qrot: 0.1 });
      if (away) c.globalAlpha /= 0.75;
      /* the balloon: their own colour (it is theirs), a flat fill with its shade and a soft highlight, a thin string down to the hands; it swells as they grab it and floats off as they land */
      const k = 1, hx = P.cx + (X + sway) * rp, hy = syP(P, air + 0.95 * (1 - gone * 0.3), k), a = grab * (1 - smooth((gone - 0.8) / 0.2));
      if (a > 0.02){
        const rise = gone * gone * H * 0.9, swing = Math.sin(t * 1.1 + i * 1.3) * 0.18 * rp, s = grab, bx = hx + swing * lift + tilt * lift * 0.5 * rp, by = hy - (BALLOON.string + BALLOON.ry) * rp * s - rise;
        c.globalAlpha = a;
        c.strokeStyle = A.c('zone.cream'); c.lineWidth = Math.max(2, rp * 0.014); c.lineCap = 'round'; c.beginPath(); c.moveTo(hx, hy - rise * 0.0); c.quadraticCurveTo((hx + bx) / 2 + 12 * Math.sin(t * 2 + i), (hy + by) / 2, bx, by + BALLOON.ry * rp * s * 0.95); c.stroke();
        const nm = 'fav.' + look.colour;
        A.obj({ g: c }, A.EL(bx, by, BALLOON.rx * rp * s, BALLOON.ry * rp * s), nm, { d: 0.13 });
        c.fillStyle = A.c(nm, 'shade'); c.beginPath(); c.moveTo(bx - 0.07 * rp * s, by + BALLOON.ry * rp * s * 0.97); c.lineTo(bx + 0.07 * rp * s, by + BALLOON.ry * rp * s * 0.97); c.lineTo(bx, by + BALLOON.ry * rp * s * 1.12); c.closePath(); c.fill();
        c.globalAlpha = 1;
      }
    });
  }
  st.run(c);
}
const syP = A.syP;

/* every zone has one: the floor world carries start, rug, bridge, city, dash and finish; the bed, the float, the shelf (and the slide) and the train each have their own */
export const stages = { start: drawFloor, rug: drawFloor, bridge: drawFloor, train: drawTrain, city: drawFloor, bed: drawBed, float: drawFloat, shelf: drawShelf, slide: drawShelf, dash: drawFloor, finish: drawFloor };

/* ---------- made ready before a zone (the sprites and rooms; the engine adds the runners' stills) ---------- */
export function warm(g, id){
  const n = g.players, q = [];
  if (id === 'train' || id === 'float') for (let i = 0; i < n; i++) for (let j = -3; j <= 3; j++) q.push((c) => A.tumbler(c, A.camera(1920, 1080, { hz: 0.45, feet: 0.83, up: 0.6, dx: Z.dxFor(n, 1920) }), -12, 0, 0.6, j * 0.1, crew.lookOf(i), 0.3, { pose: 'stand', pivot: 0, qrot: 0.1 }));
  if (id === 'float') for (let i = 0; i < n; i++) for (let j = -3; j <= 3; j++) q.push((c) => A.tumbler(c, A.camera(1920, 1080, { hz: 0.3, dx: Z.dxFor(n, 1920) }), -12, 0, 0.6, j * 0.1, crew.lookOf(i), 0.3, { pose: 'cheer', pivot: 0, qrot: 0.1 }));
  if (id === 'finish') for (let i = 0; i < n; i++){                                 /* (made ready in the dash, not before: the cache is full, and the train's tilted riders must not be pushed out) the finish's runners: each pose once at the runners' own size (see _leap) */
    const P0 = A.camera(1920, 1080, {}), look = crew.lookOf(i);
    for (let j = 0; j < LEAP_PHASES; j++) q.push((c) => A.tumbler(c, P0, -12, 6, 1, 0, look, j / LEAP_PHASES, { pose: 'stomp', pivot: 0 }));
    for (let j = 0; j < 4; j++) for (const po of ['hop', 'cheer']) q.push((c) => A.tumbler(c, P0, -12, 6, 1, 0, look, (j + 0.5) / 5, { pose: po, pivot: 0 }));
    q.push((c) => A.tumbler(c, P0, -12, 6, 1, 0, look, 0.3, { pose: 'stand', pivot: 0 }));
  }
  if (id === 'start') for (let i = 0; i < n; i++) q.push((c) => A.tumbler(c, A.camera(1920, 1080, {}), -12, 6, 1, 0, crew.lookOf(i), 0.3, { pose: 'hop' }));
  q.push(...Z.zoneWarm(id, 1920, 1080, n));
  return q;
}

/* ---------- what a zone does besides ---------- */
export function zoneStep(g, dt){
  void dt;
  /* the finish: each runner lands in the toy box with a burst, and confetti goes up from the box all through the cheering */
  if (g.zone.id === 'finish'){
    const u = g.t - g.zone.t0, n = g.players, W = g.W, H = g.H, dx = Z.dxFor(n, W);
    for (let i = 0; i < n; i++){
      if (!g._landed) g._landed = {};
      if (!g._landed[i] && u >= LEAP.t0 + i * LEAP.stagger + LEAP.run + LEAP.hop){ g._landed[i] = 1; g.j.burst(W * 0.5 + dx + g._lane(i) * 0.55 * WORLD.RH * H, H * 0.3, PLAYER_COLORS[i], 12, 1.0); sfx.hooray?.(); }
    }
    const b = Math.floor(u * 10);
    if (u > 1.2 && u < 9 && b !== g._conf){ g._conf = b; if (b % 3 === 0) g.j.burst(W * (0.3 + 0.4 * ((b * 0.618) % 1)) + dx, H * 0.16 + H * 0.12 * ((b * 0.37) % 1), PLAYER_COLORS[b % n], 16, 1.2); }
  }
}

export const art = { stages, runner: A.runner, dxFor: Z.dxFor, roomsWarm: Z.roomsWarm, warmPoses: WARM_POSES, warm, zoneStep };

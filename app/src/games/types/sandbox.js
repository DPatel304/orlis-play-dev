/* The Sandbox game type (the owner, 2026-12-13: "a plain flat level which features Cubo in 3D space, and I can move like a platformer and it
   features 10 assets in 3D from the theme"; first built as the Spring sandbox, docs/spring-sandbox/README.md; the Summer one reuses it).

   A small flat level in a 3D theme place where each child's Cubo (the kit's 3D character, in their colour) runs left and right along one lane
   and jumps: onto the things that are solid (Cubo lands on their tops and is stopped by their sides), and a bouncy thing throws Cubo high. The
   theme's things stand along the lane and behind and in front of it; the ones that fly (a butterfly, a bird) flutter about. Visiting a thing for
   the first time makes it wiggle with a soft chime. Nothing to win, no clock, no score (0155): it runs until the children leave it (the pause
   card's Home), and waits behind "Still there?" when nobody has moved for a minute. Nothing is lost, nobody falls out, no fail (0013, 0070).

   MOVING (body only, 0116): LEAN left or right to run that way (riderLeanOf, as Apple Catch reads it), JUMP to jump (JumpWatch, the light hop).
   The mouse: lean by where it is, click to jump. The keyboard, for trying it at a desk: the arrow keys or A and D to run, Space, W or the up
   arrow to jump (it moves the first Cubo).

   A Sandbox game is data given to createSandboxGame (exported from kit/3d.js):
     { id, name, theme, accent, moods?, secs?,
       place(opts) -> the theme's 3D place (createSpring3D's shape: add, blob, look, render, resize, canvas, stats, gov, dispose; opts are
                      { W, H, dpr, pics: {}, world }),
       world() -> the place's Blender world ({ meadow, clouds }) or null, model(slot) -> a Blender model's geometry or null (the kit's model()),
       modelsOn() -> are the Blender models on, things: [THING], bounds?: [left, right], start?: x }
     THING: { id, slot, wing? (a second model, flapped in pairs: 'butterfly' flaps about z, 'bird' about x), fly?: 'butterfly' | 'bird',
              at: [[x, z, size, turnY], ...], solid?: [[left, right, top], ...] (along x from each spot), bounce?, code?: the stand-in shape when
              the model is missing ({ shape: 'ball' | 'box' | 'tree' | 'disc', colour, w, h }) }
   Units are Cubo's height: +x to the right, +z toward the camera, y up; Cubo's lane is z = 0 (each child a little in front or behind, LANE). */
import { color } from '../assets/palette.js';
import { pose, PLAYER_COLORS, MAX_PLAYERS } from '../../tracking/pose.js';
import { JumpWatch, HOP } from '../../tracking/jump.js';
import { leanOf } from '../rocket-race.js';
import { crew } from '../../ui/crew.js';
import { sfx } from '../../audio/sound.js';
import { MomentSlot } from '../moments.js';
import { createSandboxArt } from '../../kit3d/sandbox-art.js';
import { dprOf } from '../../kit3d/polish.js';

/* how Cubo moves (units a second, a second squared) */
export const MOVE = {
  speed: 3.4, accel: 14, half: 0.24,           /* running speed, how fast it gets there, half Cubo's width (for bumping) */
  jump: 6.8, bounce: 9.6, gravity: 16,          /* a jump's speed up (about 1.45 high), a bouncy thing's (about 2.9), the pull down */
  coyote: 0.12, buffer: 0.15,                   /* a jump still counts just after running off an edge, and just before landing */
  dead: 0.12                                    /* a lean smaller than this stands still */
};
export const BOUNDS = [-17.5, 17.5];
export const LANE = [0, -0.55, 0.55, -1.1];   /* each child's Cubo a little in front or behind, so four never stand inside each other */
export const NEAR = 1.3;                       /* how close (along x) counts as visiting a thing */

/* the level's solid boxes { x0, x1, top, bounce, id } and the spots to visit { id, x } */
export const solidsOf = (things) => things.flatMap(t => (t.solid || []).flatMap(([l, r, top]) => t.at.map(([x]) => ({ x0: x + l, x1: x + r, top, bounce: !!t.bounce, id: t.id }))));
export const spotsOf = (things) => things.flatMap(t => t.at.map(([x]) => ({ id: t.id, x })));

/* the ground under x for a Cubo whose feet are at y: the highest top at or below the feet (0 is the ground) */
export function floorAt(solids, x, y, half = MOVE.half){
  let f = 0;
  for (const s of solids) if (x + half > s.x0 && x - half < s.x1 && s.top <= y + 0.06 && s.top > f) f = s.top;
  return f;
}
const boxAt = (solids, x, top, half = MOVE.half) => solids.find(s => x + half > s.x0 && x - half < s.x1 && Math.abs(s.top - top) < 1e-6) || null;

export function newCubo(seat = 0, x = -2 + seat * 0.9){
  return { seat, x, y: 0, z: LANE[seat % LANE.length], vx: 0, vy: 0, ground: true, on: null, face: 1, airT: 0, offT: 0, wantT: -9, t: 0, runT: 0, landT: -9, stillSince: 0, cheer: 0, bounced: 0, jumps: 0 };
}

/* one step of one Cubo. lean: -1 (left) .. 1 (right); jump: true on the frame a jump is asked for. Returns what happened: { jumped, landed, bounced, bumped } */
export function stepCubo(C, dt, lean, jump, solids, bounds = BOUNDS){
  const M = MOVE, out = { jumped: false, landed: false, bounced: false, bumped: false };
  C.t += dt;
  const l = Math.abs(lean) < M.dead ? 0 : Math.max(-1, Math.min(1, (lean - Math.sign(lean) * M.dead) / (1 - M.dead) * 1.25));
  C.vx += (l * M.speed - C.vx) * Math.min(1, dt * M.accel);
  if (Math.abs(C.vx) > 0.25) C.face = Math.sign(C.vx);
  if (jump) C.wantT = C.t;
  /* a jump: on the ground, or just after leaving it, and asked for just now */
  if (C.t - C.wantT <= M.buffer && (C.ground || C.offT < M.coyote)){
    C.vy = M.jump; C.ground = false; C.on = null; C.offT = M.coyote; C.wantT = -9; C.airT = 0; C.jumps++; out.jumped = true;
  }
  /* across: stopped by the side of anything taller than the feet */
  let nx = Math.max(bounds[0], Math.min(bounds[1], C.x + C.vx * dt));
  for (const s of solids){
    if (s.top <= C.y + 0.06) continue;
    if (nx + M.half > s.x0 && nx - M.half < s.x1){
      const left = C.x + M.half <= s.x0 + 1e-6 ? true : C.x - M.half >= s.x1 - 1e-6 ? false : C.x < (s.x0 + s.x1) / 2;
      nx = left ? Math.min(nx, s.x0 - M.half) : Math.max(nx, s.x1 + M.half);
      C.vx = 0; out.bumped = true;
    }
  }
  C.x = nx;
  /* up and down */
  if (C.ground){
    const f = floorAt(solids, C.x, C.y);
    if (f < C.y - 1e-6){ C.ground = false; C.on = null; C.offT = 0; C.airT = 0; C.vy = 0; }   /* walked off an edge */
  } else C.offT += dt;
  if (!C.ground){
    C.airT += dt;
    const before = C.y; C.vy -= M.gravity * dt; let ny = C.y + C.vy * dt;
    if (C.vy <= 0){
      const f = floorAt(solids, C.x, before);
      if (ny <= f){
        ny = f; C.vy = 0; C.ground = true; C.on = f > 0 ? boxAt(solids, C.x, f) : null; C.landT = C.t; out.landed = true;
        if (C.on && C.on.bounce){ C.vy = M.bounce; C.ground = false; C.on = null; C.offT = M.coyote; C.airT = 0; C.bounced++; out.bounced = true; ny = f + 0.001; }
      }
    }
    C.y = ny;
  }
  if (C.ground) C.runT += Math.abs(C.vx) > 0.4 ? dt : 0;
  if (Math.abs(C.vx) > 0.4 || !C.ground) C.stillSince = C.t;
  return out;
}

/* the keyboard, for a desk (one listener for the page, made the first time a sandbox runs) */
const KEYS = { left: false, right: false, jumps: 0, at: -1e9 };
let listening = false;
function listen(){
  if (listening || typeof addEventListener !== 'function' || typeof window === 'undefined') return; listening = true;
  const set = (e, on) => {
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') KEYS.left = on;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') KEYS.right = on;
    else if ((k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') && on && !e.repeat) KEYS.jumps++;
    else return;
    KEYS.at = performance.now();
  };
  addEventListener('keydown', (e) => set(e, true)); addEventListener('keyup', (e) => set(e, false));
}
const play = (f) => { try { f(); } catch { /* no sound */ } };

/* the game: the level's metadata and create(n) */
export function createSandboxGame(level){
  const L = { bounds: BOUNDS, start: -2, secs: 90, moods: ['move'], ...level };
  L.solids = solidsOf(L.things); L.spots = spotsOf(L.things);
  L.slots = [...new Set(L.things.flatMap(t => [t.slot, t.wing].filter(Boolean)))];
  let art = null;   /* the 3D picture: made once and kept (a game played again reuses it) */
  const artOf = (W, H, dpr) => { art ||= createSandboxArt(L); return art.get(W, H, dpr); };
  return {
    id: L.id, name: L.name, lab: true, moods: L.moods, unit: 'things', stars: 1, accent: color(L.accent || 'meadow.fresh'),
    theme: L.theme,   /* its theme (ui/themes.js): no song of its own, so it plays the theme's (audio/songs.js) */
    secs: L.secs, endless: true, idleAfter: 60, noHands: true, moves: ['lean', 'jump'], level: L,   /* (no clock and nothing to win, 0155) */
    create(n, opts = {}){ return new Sandbox(L, n, { ...opts, artOf }); }
  };
}

export class Sandbox {
  constructor(L, players, { artOf = () => null } = {}){
    this.L = L; this.artOf = artOf;
    this.players = Math.max(1, Math.min(players || 1, MAX_PLAYERS));
    this.cubos = Array.from({ length: this.players }, (_, i) => newCubo(i, L.start + i * 0.9));
    this.lean = Array(MAX_PLAYERS).fill(0); this.leanSt = Array.from({ length: MAX_PLAYERS }, () => ({}));
    this.seen = Array(MAX_PLAYERS).fill(false); this.found = Array.from({ length: MAX_PLAYERS }, () => new Set());
    this.jw = new JumpWatch(HOP); this.clicks = pose.mouse.clicks || 0; this.keyJumps = KEYS.jumps;
    this.t = 0; this.dt = 1 / 60; this.over = false; this.boingAt = -9; this.wig = new Map(); this.moment = new MomentSlot(); this.art = null;
    this.input = null;   /* (the tests and the video tool: { lean: [..], jump: [..] } in place of the body, the mouse and the keys) */
    listen();
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  /* the seats whose Cubo is in the picture: everyone seen so far, and the first Cubo always (so the place is never empty, and the keys move it) */
  shown(){ const s = [0]; for (let i = 1; i < this.players; i++) if (this.seen[i]) s.push(i); return s; }
  lookOf(i){ try { return crew.lookOf(i); } catch { return { colour: ['sky', 'orange', 'green', 'pink'][i % 4], top: 'none', face: 'smile' }; } }
  sound(name){ play(() => sfx[name] && sfx[name]()); }
  floorUnder(i = 0){ const C = this.cubos[i]; return floorAt(this.L.solids, C.x, C.y); }
  floorOf(x, y){ return floorAt(this.L.solids, x, y); }

  /* what each child asks for this frame: { lean: [], jump: [] } */
  _read(dt){
    const n = this.players, lean = Array(n).fill(0), jump = Array(n).fill(false);
    if (this.input){
      for (let i = 0; i < n; i++){ lean[i] = this.input.lean?.[i] || 0; jump[i] = !!this.input.jump?.[i]; if (lean[i] || jump[i]) this.seen[i] = true; }
      return { lean, jump };
    }
    const pls = pose.players, mouse = pose.mouse.active;
    for (let i = 0; i < n; i++){
      const on = this._here(i); if (on) this.seen[i] = true;
      this.lean[i] += ((on ? leanOf(pls[i], this.leanSt[i], dt) : 0) - this.lean[i]) * Math.min(1, dt * (on ? 8 : 2));
      lean[i] = this.lean[i];
    }
    if (mouse){ const k = pose.mouse.clicks || 0; if (k > this.clicks) jump[0] = true; this.clicks = k; }
    else for (const i of this.jw.step(dt, pls, n)) if (i < n) jump[i] = true;
    /* the keys: they move the first Cubo while held, and a second after */
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    if (KEYS.left || KEYS.right || now - KEYS.at < 1000) lean[0] = (KEYS.right ? 1 : 0) - (KEYS.left ? 1 : 0);
    if (KEYS.jumps > this.keyJumps){ jump[0] = true; this.keyJumps = KEYS.jumps; }
    return { lean, jump };
  }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.dt = dt; this.t += dt; this.moment.step(dt);
    const { lean, jump } = this._read(dt), shown = this.shown();
    for (const C of this.cubos){
      const i = C.seat, o = stepCubo(C, dt, lean[i], jump[i], this.L.solids, this.L.bounds);
      C.cheer = Math.max(0, C.cheer - dt);
      if (!shown.includes(i)) continue;
      if (o.jumped) this.sound('spring');
      if (o.bounced){ this.boingAt = this.t; this.sound('boing'); }
      else if (o.landed && C.on) this.sound('land');
      /* a first visit to a thing: it wiggles, a soft chime, Cubo cheers a moment */
      for (const S of this.L.spots){
        if (this.found[i].has(S.id) || Math.abs(C.x - S.x) > NEAR) continue;
        this.found[i].add(S.id); this.wig.set(S.id, this.t); C.cheer = 0.6; this.sound('chime');
      }
    }
  }

  draw(c, W, H){
    const A = this.art = this.artOf(W, H, dprOf(c));
    if (A){ A.draw(this, this.dt); c.drawImage(A.canvas, 0, 0, W, H); return; }
    this._flat(c, W, H);
  }
  /* no WebGL (or the models still loading): a plain field with the Cubos as squares, so the round still plays */
  _flat(c, W, H){
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color('sky.high')); g.addColorStop(0.62, color('sky.horizon')); g.addColorStop(0.62, color('meadow.lawn')); g.addColorStop(1, color('meadow.grass'));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const k = H / 9, gx = (x) => W / 2 + x * k * 0.5, gy = H * 0.8;
    for (const C of this.cubos){
      if (!this.shown().includes(C.seat)) continue;
      c.fillStyle = PLAYER_COLORS[C.seat % PLAYER_COLORS.length];
      c.fillRect(gx(C.x) - k * 0.2, gy - (C.y + 1) * k * 0.5, k * 0.4, k * 0.5);
    }
  }

  /* the shell's hooks */
  startStep(dt){ this.moment.step(dt); }
  holdStep(dt){ dt = Math.min(dt, 0.1); this.dt = dt; this.t += dt; for (const C of this.cubos){ stepCubo(C, dt, 0, false, this.L.solids, this.L.bounds); C.cheer = Math.max(0, C.cheer - dt); } }
  finish(){ for (const C of this.cubos) C.cheer = 3; }
  howTo(){ return { move: 'lean', text: 'Lean to run, jump to jump!' }; }
  card(){ return null; }
  hud(){ return { score: this.found.map(() => 0), hideScore: true, scoreStyle: 'faces', hideClock: true, showLives: false, words: null, moment: this.moment.spec }; }
  pausable(){ return true; }
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++) if (i === 0 || this.seen[i]) rows.push({ label: `Player ${i + 1}`, value: this.found[i].size, color: PLAYER_COLORS[i] });
    return rows;
  }
  winner(){ return null; }
  teamTotal(){ return new Set(this.found.flatMap(s => [...s])).size; }
  summary(){ const n = this.teamTotal(), all = new Set(this.L.things.map(t => t.id)).size; return n ? `${n} of ${all} ${this.L.name.replace(/ sandbox$/i, '')} things visited` : null; }
  value(){ return this.teamTotal(); }
  /* for the tools: what the 3D picture costs */
  art3d(){ return this.art ? this.art.info() : null; }
  /* for the playtest rig: the move to make now */
  asks(){ return this.t % 6 < 4 ? 'lean-right' : 'jump'; }
}

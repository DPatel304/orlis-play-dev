/* The Sandbox type: a 3D asset viewer (the owner, 2026-12-13: "For the 3d sandbox, let's make it a non motion game. Let's make it so I move cubo
   around with the arrow keys. The purpose is for me to simply take a look at the assets in 3d space. This will never be a game, I just want to know
   that when I do make a 3d game, that I will like the look"; decision 0155; the Spring sandbox is docs/spring-sandbox/README.md, the Summer one
   reuses this).

   A small flat level in a theme's 3D place with its Blender things standing about, and Cubo (the kit's 3D character) walking among them, moved
   with the KEYBOARD only: the left and right arrows (or A and D) walk across, up and down (or W and S) walk away and toward the camera, Space jumps.
   Cubo lands on the things that are solid and is stopped by their sides; a bouncy thing throws Cubo high; the camera follows. The camera is never
   turned on (passive: no line-up, no body, nobody to count). No clock, no score, nothing to win: it runs until it is left (Escape, the pause card).

   A sandbox is data given to createSandboxGame (exported from kit/3d.js):
     { id, name, theme, accent,
       place(opts) -> the theme's 3D place (createSpring3D's shape: add, blob, look, render, resize, canvas, stats, gov, dispose; opts are
                      { W, H, dpr, pics: {}, world }),
       world() -> the place's Blender world ({ meadow, clouds }) or null, model(slot) -> a Blender model's geometry or null (the kit's model()),
       modelsOn() -> are the Blender models on, things: [THING], bounds?: { x: [left, right], z: [far, near] }, start?: [x, z] }
     THING: { id, slot, wing? (a second model, flapped in pairs), fly?: 'butterfly' | 'bird' (perch?: the bird's height when perched),
              at: [[x, z, size, turnY], ...], solid?: [[left, right, top, depth?], ...] (a box from each spot: left and right along x, its top, and
              half its depth along z, 0.6 if not given), bounce?, foot? (the soft shadow's radius, 0 for none),
              code: { shape: 'ball' | 'box' | 'tree' | 'disc', colour, w, h } (the stand-in when the model is missing) }
   Units are Cubo's height: +x to the right, +z toward the camera, y up. */
import { color } from '../assets/palette.js';
import { crew } from '../../toolbox/crew.js';
import { sfx } from '../../audio/sound.js';
import { createSandboxArt } from '../../kit3d/sandbox-art.js';
import { dprOf } from '../../kit3d/polish.js';
import { show3D } from '../../toolbox/under-stage.js';

/* how Cubo moves (units a second, a second squared) */
export const MOVE = {
  speed: 3.4, accel: 14, half: 0.24,           /* walking speed, how fast it gets there, half Cubo's width (for bumping) */
  jump: 6.8, bounce: 9.6, gravity: 16,          /* a jump's speed up (about 1.45 high), a bouncy thing's (about 2.9), the pull down */
  coyote: 0.12, buffer: 0.15                    /* a jump still counts just after walking off an edge, and just before landing */
};
export const BOUNDS = { x: [-17.5, 17.5], z: [-2, 3.6] };
const DEPTH = 0.6;

/* the level's solid boxes { x0, x1, z0, z1, top, bounce, id } */
export const solidsOf = (things) => things.flatMap(t => (t.solid || []).flatMap(([l, r, top, d = DEPTH]) => t.at.map(([x, z]) => ({ x0: x + l, x1: x + r, z0: z - d, z1: z + d, top, bounce: !!t.bounce, id: t.id }))));

const over = (s, x, z, h = MOVE.half) => x + h > s.x0 && x - h < s.x1 && z + h > s.z0 && z - h < s.z1;
/* the ground under (x, z) for a Cubo whose feet are at y: the highest top at or below the feet (0 is the ground) */
export function floorAt(solids, x, y, z = 0){
  let f = 0;
  for (const s of solids) if (over(s, x, z) && s.top <= y + 0.06 && s.top > f) f = s.top;
  return f;
}
const boxAt = (solids, x, z, top) => solids.find(s => over(s, x, z) && Math.abs(s.top - top) < 1e-6) || null;

export function newCubo(x = -2, z = 0){
  return { seat: 0, x, y: 0, z, vx: 0, vz: 0, vy: 0, ground: true, on: null, heading: Math.PI, airT: 0, offT: 0, wantT: -9, t: 0, runT: 0, landT: -9, stillSince: 0, cheer: 0, bounced: 0, jumps: 0 };
}

/* one step of Cubo. mx, mz: where the keys push (-1..1 across, -1 away .. 1 toward the camera); jump: true on the frame Space is pressed.
   Returns what happened: { jumped, landed, bounced, bumped } */
export function stepCubo(C, dt, mx, mz, jump, solids, bounds = BOUNDS){
  const M = MOVE, out = { jumped: false, landed: false, bounced: false, bumped: false };
  C.t += dt;
  const n = Math.hypot(mx, mz), k = n > 1 ? 1 / n : 1, a = Math.min(1, dt * M.accel);
  C.vx += (mx * k * M.speed - C.vx) * a; C.vz += (mz * k * M.speed - C.vz) * a;
  if (Math.hypot(C.vx, C.vz) > 0.25) C.heading = Math.atan2(-C.vx, -C.vz);   /* (the character faces -z when its turn is 0) */
  if (jump) C.wantT = C.t;
  if (C.t - C.wantT <= M.buffer && (C.ground || C.offT < M.coyote)){
    C.vy = M.jump; C.ground = false; C.on = null; C.offT = M.coyote; C.wantT = -9; C.airT = 0; C.jumps++; out.jumped = true;
  }
  /* across, then in depth: stopped by the side of anything taller than the feet */
  const blocked = (x, z) => solids.some(s => s.top > C.y + 0.06 && over(s, x, z));
  const nx = Math.max(bounds.x[0], Math.min(bounds.x[1], C.x + C.vx * dt));
  if (blocked(nx, C.z)){ C.vx = 0; out.bumped = true; } else C.x = nx;
  const nz = Math.max(bounds.z[0], Math.min(bounds.z[1], C.z + C.vz * dt));
  if (blocked(C.x, nz)){ C.vz = 0; out.bumped = true; } else C.z = nz;
  /* up and down */
  if (C.ground){
    if (floorAt(solids, C.x, C.y, C.z) < C.y - 1e-6){ C.ground = false; C.on = null; C.offT = 0; C.airT = 0; C.vy = 0; }   /* walked off an edge */
  } else C.offT += dt;
  if (!C.ground){
    C.airT += dt;
    const before = C.y; C.vy -= M.gravity * dt; let ny = C.y + C.vy * dt;
    if (C.vy <= 0){
      const f = floorAt(solids, C.x, before, C.z);
      if (ny <= f){
        ny = f; C.vy = 0; C.ground = true; C.on = f > 0 ? boxAt(solids, C.x, C.z, f) : null; C.landT = C.t; out.landed = true;
        if (C.on && C.on.bounce){ C.vy = M.bounce; C.ground = false; C.on = null; C.offT = M.coyote; C.airT = 0; C.bounced++; out.bounced = true; ny = f + 0.001; }
      }
    }
    C.y = ny;
  }
  const moving = Math.hypot(C.vx, C.vz) > 0.4;
  if (C.ground && moving) C.runT += dt;
  if (moving || !C.ground) C.stillSince = C.t;
  return out;
}

/* the keyboard (one listener for the page, made the first time a sandbox runs) */
const KEYS = { left: false, right: false, up: false, down: false, jumps: 0 };
const KEY_OF = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down' };
let listening = false;
function listen(){
  if (listening || typeof window === 'undefined' || typeof addEventListener !== 'function') return; listening = true;
  addEventListener('keydown', (e) => { if (KEY_OF[e.key]) KEYS[KEY_OF[e.key]] = true; else if (e.key === ' ' && !e.repeat) KEYS.jumps++; });
  addEventListener('keyup', (e) => { if (KEY_OF[e.key]) KEYS[KEY_OF[e.key]] = false; });
  addEventListener('blur', () => { KEYS.left = KEYS.right = KEYS.up = KEYS.down = false; });
}
const play = (f) => { try { f(); } catch { /* no sound */ } };

/* the viewer: the level's metadata and create() */
export function createSandboxGame(level){
  const L = { start: [-2, 0], moods: ['calm'], ...level };
  L.bounds = { ...BOUNDS, ...(level.bounds || {}) };
  L.solids = solidsOf(L.things);
  L.slots = [...new Set(L.things.flatMap(t => [t.slot, t.wing].filter(Boolean)))];
  let art = null;   /* the 3D picture: made once and kept */
  const artOf = (W, H, dpr) => { art ||= createSandboxArt(L); return art.get(W, H, dpr); };
  return {
    id: L.id, name: L.name, lab: true, moods: L.moods, unit: 'things', stars: 1, accent: color(L.accent || 'meadow.fresh'),
    theme: L.theme,   /* its theme (toolbox/themes.js): it plays the theme's song (audio/songs.js) */
    secs: 90, endless: true, passive: true, moves: [], level: L,   /* (no camera, no clock, nothing to win) */
    create(n, opts = {}){ return new Sandbox(L, { ...opts, artOf }); }
  };
}

export class Sandbox {
  constructor(L, { artOf = () => null } = {}){
    this.L = L; this.artOf = artOf; this.players = 1;
    this.cubos = [newCubo(L.start[0], L.start[1])];
    this.keyJumps = KEYS.jumps;
    this.t = 0; this.dt = 1 / 60; this.over = false; this.boingAt = -9; this.wig = new Map(); this.art = null;
    this.input = null;   /* (the tests and the video tool: { x, z, jump } in place of the keys) */
    listen();
  }
  shown(){ return [0]; }
  lookOf(i){ try { return crew.lookOf(i); } catch { return { colour: 'sky', top: 'none', face: 'smile' }; } }
  sound(name){ play(() => sfx[name] && sfx[name]()); }
  floorOf(x, y, z = 0){ return floorAt(this.L.solids, x, y, z); }

  _read(){
    if (this.input) return { x: this.input.x || 0, z: this.input.z || 0, jump: !!this.input.jump };
    const jump = KEYS.jumps > this.keyJumps; this.keyJumps = KEYS.jumps;
    return { x: (KEYS.right ? 1 : 0) - (KEYS.left ? 1 : 0), z: (KEYS.down ? 1 : 0) - (KEYS.up ? 1 : 0), jump };
  }
  step(dt){
    dt = Math.min(dt, 0.1); this.dt = dt; this.t += dt;
    const k = this._read(), C = this.cubos[0], o = stepCubo(C, dt, k.x, k.z, k.jump, this.L.solids, this.L.bounds);
    if (o.jumped) this.sound('spring');
    if (o.bounced){ this.boingAt = this.t; this.sound('boing'); }
    else if (o.landed && C.on) this.sound('land');
  }
  draw(c, W, H){
    const A = this.art = this.artOf(W, H, dprOf(c));
    if (A){ A.draw(this, this.dt); show3D(c, A.canvas, W, H); return; }
    /* no WebGL (or the models still loading): a plain field with Cubo as a square */
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color('sky.high')); g.addColorStop(0.62, color('sky.horizon')); g.addColorStop(0.62, color('meadow.lawn')); g.addColorStop(1, color('meadow.grass'));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const C = this.cubos[0], u = H / 9; c.fillStyle = color('toy.blue');
    c.fillRect(W / 2 + C.x * u * 0.5 - u * 0.2, H * 0.8 + C.z * u * 0.2 - (C.y + 1) * u * 0.5, u * 0.4, u * 0.5);
  }

  /* the shell's hooks */
  startStep(){}
  holdStep(dt){ this.step(dt); }
  finish(){}
  howTo(){ return { move: null, text: 'Arrow keys to walk, Space to jump' }; }
  card(){ return null; }
  hud(){ return { score: [0], hideScore: true, scoreStyle: 'faces', hideClock: true, showLives: false, words: null }; }
  pausable(){ return true; }
  tally(){ return []; }
  winner(){ return null; }
  summary(){ return null; }
  value(){ return 0; }
  art3d(){ return this.art ? this.art.info() : null; }
}

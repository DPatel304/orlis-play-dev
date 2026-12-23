/* The friends along the way (the owner's pick "Fill out Pterry Flight", 2026-12-23, as Ninja Course's 0213): every few seconds something on the ground ahead wakes up as Pterry comes near.
     run    golden dinosaurs trot off along the way we fly        hatch  eggs pop open and babies hop out        birds  baby Pterrys take off and fly along
     bloom  a patch of giant buds opens, one after another         swim   a long-neck in a lake leaps and splashes
   Scenery with manners: no points, no words, nothing to miss. Flying low right over one is a sparkle and a chime. This file says where they are and when they wake;
   friends-3d.js draws them. Places are the game's (x, z) and, for what stands on the ground, the scene's ([X, Y, Z]). */
import { sfx } from '../../../kit/index.js';
import { landH, toScene, WATER } from './sky-3d.js';

export const FRIENDS = ['bloom', 'run', 'birds', 'hatch'];
/* game units: how far ahead one is placed and how near it wakes; seconds between two */
export const AHEAD = 48, WAKE = 25, EVERY = [2.8, 3.8];
/* how near a friend may be to another one or to a wonder (game units) */
export const ROOM = 12, STEP = 2;
/* right over one, and low: a hello */
const HELLO = 3.6, HELLO_ALT = 3.6;
const SOUND = { run: () => sfx.spring?.(3), hatch: () => sfx.pop?.(0.6), birds: () => sfx.chirp?.(2), bloom: () => sfx.twinkle?.(), swim: () => sfx.splash?.() };

const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
const ring = (X, Z, n, r) => Array.from({ length: n }, (_, i) => { const a = (i + rnd(-0.25, 0.25)) / n * TAU, q = r * (i % 2 ? 1 : 0.55); return [X + Math.cos(a) * q, Z + Math.sin(a) * q]; });
const onLand = (list) => list.map(([X, Z]) => [X, landH(X, Z), Z]);

export class Friends {
  constructor(){ this.list = []; this.next = 0; this.nth = Math.floor(Math.random() * FRIENDS.length); this.begun = false; }

  /* is there room at (x, z) for something new? */
  free(g, x, z){ return [...this.list.flatMap(f => [f, ...f.path]), ...g.wonders].every(q => Math.hypot(q.x - x, q.z - z) > ROOM); }

  /* a wonder comes at (x, z): whoever still sleeps there makes room */
  clear(x, z){ this.list = this.list.filter(f => f.wokeAt != null || [f, ...f.path].every(q => Math.hypot(q.x - x, q.z - z) > ROOM)); }

  /* put the next friend about `d` ahead on the route: a swimmer where there is a lake, the next of FRIENDS where the ground is dry and gentle */
  place(g, d){
    for (let n = 0; n < 8; n++){
      const p = g._routeAt(d + rnd(-3, 3), rnd(-8, 8)), { X, Z } = toScene(p.x, p.z);
      if (!this.free(g, p.x, p.z)) continue;
      const hs = [[0, 0], [15, 0], [-15, 0], [0, 15], [0, -15]].map(([a, b]) => landH(X + a, Z + b)), lo = Math.min(...hs), hi = Math.max(...hs);
      const f = { x: p.x, z: p.z, h: p.h + rnd(-0.3, 0.3), born: g.t, wokeAt: null, seed: Math.random(), path: [] };
      if (hi < WATER - 0.5) f.kind = 'swim';
      else if (lo > WATER + 1 && hi - lo < 11 && hi < 30) f.kind = FRIENDS[this.nth++ % FRIENDS.length];
      else continue;
      if (f.kind === 'run'){      /* as far as the way is dry and clear (a step is STEP game units) */
        for (let s = 1; s <= 9; s++){
          const x = p.x + Math.sin(f.h) * s * STEP, z = p.z + Math.cos(f.h) * s * STEP, at = toScene(x, z);
          if (landH(at.X, at.Z) < WATER + 1.5 || !this.free(g, x, z)) break;
          f.path.push({ x, z });
        }
        if (f.path.length < 4){ f.kind = 'bloom'; f.path = []; }
      }
      f.spots = onLand(f.kind === 'bloom' ? ring(X, Z, 13, 15) : f.kind === 'birds' ? ring(X, Z, 6, 9) : [[X, Z]]);
      this.list.push(f); return f;
    }
    return null;
  }

  step(g, dt, loud){
    if (!this.begun){ this.begun = true; for (const d of [16, 30, 42]) this.place(g, d); }      /* (the first picture is not empty) */
    this.next -= dt;
    if (this.next <= 0) this.next = this.place(g, AHEAD) ? rnd(...EVERY) : 0.4;      /* (no room just here: try again a little farther on) */
    for (const f of this.list){
      if (f.wokeAt == null && g._ahead(f.x, f.z) < WAKE){ f.wokeAt = g.t; if (loud) SOUND[f.kind](); }
      if (!f.met && g.alt < HELLO_ALT && Math.hypot(f.x - g.x, f.z - g.z) < HELLO){ f.met = true; g.hello(); }
    }
    this.list = this.list.filter(f => g._ahead(f.x, f.z) > -7 || g.t - (f.wokeAt ?? g.t) < 7 && (f.kind === 'run' || f.kind === 'birds'));
  }

  view(t){ return this.list.map(f => ({ ...f, age: t - f.born, woke: f.wokeAt == null ? -1 : t - f.wokeAt })); }
}

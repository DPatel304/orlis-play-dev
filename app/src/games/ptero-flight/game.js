/* Pterry Flight, in 3D (on Home since 2026-12-09, 0136, with the painted game's id 'ptero-flight'; docs/pterry-sky/README.md): Pterry Flight in real 3D, flying about three times higher over an endless golden-hour valley of hills, rivers, lakes, forests,
   herds of dinosaurs and smoking volcanoes, with clouds at Pterry's height and below. The owner chose 3D from the mock-ups on 2026-12-08 ("3d looks gorgeous! Let's do it").

   The flying is Pterry Flight's own (games/ptero-flight.js): spread your arms like wings, tip them to turn, raise or lower both to climb and dive; everyone whose wings are out steers together;
   the rings, fruit, soft clouds and wonders, the sticker book, the hints and the results are the same. Only the picture is new: the scene is kit3d/pterry-sky.js. With no WebGL the old
   painted picture is drawn instead, so the game still plays. */
import { color, aiOn, pic, clamp, sfx } from '../../../kit/index.js';
import { PteroFlight, ROUND, WONDERS, FRUIT, ALT_MIN, ALT_MAX } from './painted.js';
import { createSkyArt, volcanoIn, VCELL, U } from './sky-3d.js';
import { Friends } from './friends.js';
import { model } from '../../../kit/3d.js';
import { cover } from './cover.js';

/* the baby pterosaurs fly along with Pterry for a while, twice a round (seconds: from, to) */
export const FLOCK = [[18, 32], [58, 72]];
/* the finale (seconds): the whole flock comes and a rainbow stands over the way, passed under just before the end */
export const FINALE = ROUND - 18;
/* how far ahead a new wonder appears (game units; the painted game's is 20 to 26) */
export const SPAWN = [38, 44];
/* the tall wonders (the long-neck, the bear, the flowers, the palm, the waterfall) stand this far beside the way (game units), so Pterry flies past them, never through them */
export const BESIDE = [0, 4.5, 0, 4.5, 5.5, 0, 4.5, 6];
/* FORWARD-ONLY FLIGHT (owner, 2026-12-09: "go-ahead"): Pterry always flies on along a route that bends gently by itself. Tipping your arms drifts Pterry
   left or right inside a wide lane (LANE either side of the route, game units); raising or lowering both arms climbs and dives as before. The route leans
   toward a volcano ahead so it passes beside it, and the wonders, rings, fruit and soft clouds are all placed on the route, inside the lane. */
export const LANE = 9, DRIFT = 6, BEND = 0.3, BEND_LEN = 70, ROUTE_TURN = 0.06, VOLCANO_SIDE = 26;

let ART = null;
/* Outer World (the owner, 2026-12-13; was Dino Valley, 2026-12-12): the theme's painted pictures, handed to the 3D kit when they are all here (else the code's
   own valley): the Strange Planet far hills (mint volcanoes with rust tops) and the ringed planet for the sky */
export const DINO_PICS = ['layer-far@planet', 'planet-day'];
export const dinoPics = () => DINO_PICS.every(id => aiOn(id)) ? { far: pic('layer-far@planet'), planet: pic('planet-day') } : null;
export function artOf(){ if (!ART || ART.disposed) ART = createSkyArt(undefined, dinoPics(), model); return ART; }
export function disposeArt(){ if (ART){ ART.dispose(); ART = null; } }

export default {
  id: 'ptero-flight', moods: ['move', 'calm'], unit: 'wonders', name: 'Pterry Flight', stars: 1, accent: color('earth.clay'),
  secs: ROUND, moves: ['steer', 'glide'], noHands: true,
  cover,
  create(n){ return new PterrySky(n); }
};

export class PterrySky extends PteroFlight {
  constructor(n){ super(n); this.nextAt = 2; this.lat = 0; this.tick = 0; this.artTick = -1; this.dt = 1 / 60; this.friends = new Friends(); this.rainbow = null; }
  /* a wonder appears farther ahead than in the painted game (about 130 m in the scene, well inside the clear air) so it grows into view in the distance instead of popping up close by (owner, 2026-12-09) */
  _spawn(){
    const w = WONDERS[this.nth % WONDERS.length]; let lat, p, at;
    for (let n = 0; n < 8; n++){      /* (not on top of a friend, if it can be helped) */
      lat = (Math.random() * 2 - 1) * LANE * 0.6; p = this._routeAt(SPAWN[0] + Math.random() * (SPAWN[1] - SPAWN[0]), lat);
      const side = BESIDE[this.nth % WONDERS.length] * (lat < 0 ? -1 : 1); at = { x: p.x + Math.cos(p.h) * side, z: p.z - Math.sin(p.h) * side };
      if (this.friends.free(this, at.x, at.z)) break;
    }
    this.friends.clear(at.x, at.z);
    this.wonders.push({ x: p.x, z: p.z, at, lat, w, born: this.t });
    this.nth++;
  }
  /* a trail of rings and fruit along the route, weaving gently across the lane and drifting up and down */
  _trail(){
    let d = 17 + Math.random() * 4, lat = clamp(this.lat + (Math.random() - 0.5) * 6, -LANE * 0.8, LANE * 0.8), alt = clamp(this.alt + (Math.random() - 0.5) * 1.6, 1.8, 4.2);
    const wave = Math.random() * 6, fruit = FRUIT[(Math.random() * FRUIT.length) | 0], dl = (Math.random() - 0.5) * 2.4;
    for (let n = 0; n < 5; n++){
      const l = clamp(lat, -LANE * 0.85, LANE * 0.85), p = this._routeAt(d, l);
      this.treats.push({ x: p.x, z: p.z, lat: l, alt: clamp(alt + Math.sin(wave + n * 0.9) * 0.5, 1.7, 4.3), kind: n % 2 ? fruit : 'ring', got: false });
      d += 3.4; lat += dl; alt += (Math.random() - 0.5) * 0.3;
    }
  }
  /* a soft cloud across the route (never on top of anything to collect) */
  _puff(){
    const lat = (Math.random() * 2 - 1) * LANE * 0.7, p = this._routeAt(22 + Math.random() * 5, lat), alt = clamp(this.alt + (Math.random() - 0.5) * 1.2, 1.5, 4.4);
    if (this.treats.some(q => !q.got && Math.hypot(q.x - p.x, q.z - p.z) < 4.5)) return false;
    this.puffs.push({ x: p.x, z: p.z, lat, alt, bumped: false, born: this.t });
    return true;
  }

  /* ---------- the route ---------- */
  /* the route's own heading at a distance s along it, before any volcano: a slow, gentle bend */
  _bendAt(s){ return BEND * Math.sin(s / BEND_LEN) + BEND * 0.5 * Math.sin(s / (BEND_LEN * 0.43) + 1.3); }
  /* a volcano ahead (in the scene's big cells): aim the route to pass beside it, on the side it already leans to */
  _aim(){
    const X = -this.rx * U, Z = this.rz * U, ci = Math.floor(X / VCELL), cj = Math.floor(Z / VCELL);
    let best = null;
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++){
      const v = volcanoIn(i, j); if (!v) continue;
      const vx = -v.x / U, vz = v.z / U, dx = vx - this.rx, dz = vz - this.rz, ahead = dx * Math.sin(this.rh) + dz * Math.cos(this.rh), across = dx * Math.cos(this.rh) - dz * Math.sin(this.rh);
      if (ahead < 30 || ahead > 200 || Math.abs(across) > ahead * 1.3) continue;
      if (!best || ahead < best.ahead) best = { ahead, across, vx, vz };
    }
    if (!best) return null;
    const side = best.across >= 0 ? -1 : 1, px = best.vx + Math.cos(this.rh) * side * VOLCANO_SIDE, pz = best.vz - Math.sin(this.rh) * side * VOLCANO_SIDE;
    return Math.atan2(px - this.rx, pz - this.rz);
  }
  /* a place d ahead along the route, lat across it (+ is to the right of the way we go) */
  _routeAt(d, lat = 0){
    let x = this.rx, z = this.rz, h = this.rh, s = this.rs;
    for (let k = 0; k < d; k++){ const st = Math.min(1, d - k); h += clamp(this._bendAt(s) + this.rAim - h, -ROUTE_TURN, ROUTE_TURN) * st * 0.25; x += Math.sin(h) * st; z += Math.cos(h) * st; s += st; }
    return { x: x + Math.cos(h) * lat, z: z - Math.sin(h) * lat, h };
  }
  /* gliding on its own: ease back toward the middle of the lane */
  _drift(){ return clamp(this.lat / LANE, -1, 1) * 0.5; }
  /* fly on along the route; the arms' tilt drifts across the lane, their height climbs and dives */
  _move(dt){
    if (this.rx == null){ this.rx = this.x; this.rz = this.z; this.rh = this.head; this.rs = 0; this.rAim = 0; this.aimAt = 0; }
    const v = this.k.speed - this.pitch * 0.8, ds = v * dt;
    if (this.t >= this.aimAt){ const a = this._aim(); this.rAimTarget = a == null ? 0 : Math.atan2(Math.sin(a - this.rh), Math.cos(a - this.rh)) + this.rh - this._bendAt(this.rs); this.aimAt = this.t + 1; }
    this.rAim += ((this.rAimTarget || 0) - this.rAim) * Math.min(1, dt * 0.5);
    this.rh += clamp(this._bendAt(this.rs) + this.rAim - this.rh, -ROUTE_TURN, ROUTE_TURN) * ds * 0.25;
    this.rx += Math.sin(this.rh) * ds; this.rz += Math.cos(this.rh) * ds; this.rs += ds; this.dist += ds;
    /* across the lane: the tilt drifts; near the edge it softly stops (never a wall, never a bump) */
    const want = this.bank * this.k.turn * DRIFT, edge = 1 - Math.pow(clamp(Math.abs(this.lat) / LANE, 0, 1), 4);
    this.lat = clamp(this.lat + (Math.sign(want) === Math.sign(this.lat) ? want * edge : want) * dt, -LANE, LANE);
    this.alt = Math.max(ALT_MIN, Math.min(ALT_MAX, this.alt + this.pitch * this.k.climb * dt));
    this.x = this.rx + Math.cos(this.rh) * this.lat; this.z = this.rz - Math.sin(this.rh) * this.lat;
    this.head = this.rh + this.bank * 0.22;          /* Pterry turns his head a little the way he drifts */
  }
  step(dt, W, H){
    super.step(dt, W, H); this.tick++; this.dt = dt; this.size = [W, H];
    this.friends.step(this, dt, !!(ART && ART.ready));      /* (heard only when they are drawn) */
    if (!this.rainbow && this.t >= FINALE) this.rainbow = { ...this._routeAt((ROUND - 3 - FINALE) * this.k.speed), born: this.t };
  }
  /* "Finished!": nothing scores now, but Pterry flies on */
  holdStep(dt){ this.t += dt; this.tick++; this.dt = dt; this.j.step(dt); this._move(dt); }
  /* low over a friend: a chime and a few sparkles */
  hello(){
    const [W, H] = this.size; sfx.chime?.(0.7);
    for (const c of ['touch.sunflower', 'touch.bubblegum', 'touch.mint']) this.j.burst(W * (0.42 + Math.random() * 0.16), H * 0.72, color(c), 5, 1);
  }
  tier(){ return ART && !ART.disposed && ART.renderer ? ART.gov.tier : 0; }

  /* how far the flock has come in (0 away, 1 beside us) */
  flock(){
    let k = clamp((this.t - FINALE) / 2.5, 0, 1);
    for (const [a, b] of FLOCK) k = Math.max(k, Math.min(1, Math.max(0, (this.t - a) / 2.5), Math.max(0, (b - this.t) / 2.5)));
    return k;
  }

  /* what the scene needs this step */
  view(){
    const t = this.t;
    return {
      t, f: Math.min(1, t / ROUND), x: this.x, z: this.z, head: this.head, alt: this.alt, bank: this.bank, pitch: this.pitch, flap: this.flap, wob: this.wob, flock: this.flock(),
      friends: this.friends.view(t), rainbow: this.rainbow && { ...this.rainbow, age: t - this.rainbow.born },
      wonders: this.wonders.map(w => ({ x: w.at.x, z: w.at.z, kind: Math.max(0, WONDERS.indexOf(w.w)), got: !!w.got, age: w.got ? t - (w.goneAt ?? t) : t - w.born })),
      treats: this.treats.map(q => ({ x: q.x, z: q.z, alt: q.alt, kind: q.kind, got: q.got, age: q.got ? t - q.goneAt : 0 })),
      puffs: this.puffs.map(q => ({ x: q.x, z: q.z, alt: q.alt, bumped: q.bumped, age: q.bumped ? t - q.goneAt : 0 }))
    };
  }

  draw(c, W, H){
    const art = artOf();
    if (!art.ready && !art.dead) art.init(W, H);
    /* (the picture moves once a step: a second copy of the game drawn small behind a card or the results does not move it again) */
    if (art.ready && this.tick !== this.artTick){
      this.artTick = this.tick;
      try { art.update(this.view(), this.dt); } catch (e){ if (typeof console !== 'undefined' && !this.warned){ this.warned = true; console.warn('pterry-sky art', e); } }
    }
    if (!art.render(c, W, H)) return super.draw(c, W, H);      /* no WebGL: the painted picture (the game still plays) */
    this.j.draw(c, H);
    this._book(c, W, H);
  }
}

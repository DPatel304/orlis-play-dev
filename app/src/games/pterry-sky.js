/* Pterry Flight, in 3D (on Home since 2026-12-09, 0136, with the painted game's id 'ptero-flight'; docs/pterry-sky/README.md): Pterry Flight in real 3D, flying about three times higher over an endless golden-hour valley of hills, rivers, lakes, forests,
   herds of dinosaurs and smoking volcanoes, with clouds at Pterry's height and below. The owner chose 3D from the mock-ups on 2026-12-08 ("3d looks gorgeous! Let's do it").

   The flying is Pterry Flight's own (games/ptero-flight.js): spread your arms like wings, tip them to turn, raise or lower both to climb and dive; everyone whose wings are out steers together;
   the rings, fruit, soft clouds and wonders, the sticker book, the hints and the results are the same. Only the picture is new: the scene is kit3d/pterry-sky.js. With no WebGL the old
   painted picture is drawn instead, so the game still plays. */
import { color } from './assets/palette.js';
import { PteroFlight, ROUND, WONDERS } from './ptero-flight.js';
import { createSkyArt } from '../kit3d/pterry-sky.js';

/* the baby pterosaurs fly along with Pterry for a while, twice a round (seconds: from, to) */
export const FLOCK = [[18, 32], [58, 72]];
/* how far ahead a new wonder appears (game units; the painted game's is 20 to 26) */
export const SPAWN = [38, 44];

let ART = null;
export function artOf(){ if (!ART || ART.disposed) ART = createSkyArt(); return ART; }
export function disposeArt(){ if (ART){ ART.dispose(); ART = null; } }

export default {
  id: 'ptero-flight', moods: ['move', 'calm'], unit: 'wonders', name: 'Pterry Flight', stars: 1, accent: color('earth.clay'),
  secs: ROUND, moves: ['steer', 'glide'],
  create(n){ return new PterrySky(n); }
};

export class PterrySky extends PteroFlight {
  constructor(n){ super(n); this.nextAt = 2; this.tick = 0; this.artTick = -1; this.dt = 1 / 60; }
  /* a wonder appears farther ahead than in the painted game (about 130 m in the scene, well inside the clear air) so it grows into view in the distance instead of popping up close by (owner, 2026-12-09) */
  _spawn(){
    const a = this.head + (Math.random() - 0.5) * 0.6, d = SPAWN[0] + Math.random() * (SPAWN[1] - SPAWN[0]);
    this.wonders.push({ x: this.x + Math.sin(a) * d, z: this.z + Math.cos(a) * d, w: WONDERS[this.nth % WONDERS.length], born: this.t });
    this.nth++;
  }
  step(dt, W, H){ super.step(dt, W, H); this.tick++; this.dt = dt; }
  tier(){ return ART && !ART.disposed && ART.renderer ? ART.gov.tier : 0; }

  /* how far the flock has come in (0 away, 1 beside us) */
  flock(){
    let k = 0;
    for (const [a, b] of FLOCK) k = Math.max(k, Math.min(1, Math.max(0, (this.t - a) / 2.5), Math.max(0, (b - this.t) / 2.5)));
    return k;
  }

  /* what the scene needs this step */
  view(){
    const t = this.t;
    return {
      t, f: Math.min(1, t / ROUND), x: this.x, z: this.z, head: this.head, alt: this.alt, bank: this.bank, pitch: this.pitch, flap: this.flap, wob: this.wob, flock: this.flock(),
      wonders: this.wonders.map(w => ({ x: w.x, z: w.z, kind: Math.max(0, WONDERS.indexOf(w.w)), got: !!w.got, age: w.got ? t - (w.goneAt ?? t) : t - w.born })),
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
    this.avatars.drawMitts(c, W, H, this.players);
  }
}

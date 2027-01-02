/* Ice Hop: a party game on the winter sea (docs/ice-hop/README.md; the owner's pick from four ideas, 2026-12-24). A card shows a picture; everyone steps left or right to the ice
   with that picture before the other two sink. A miss is a splash: that Cubo bobs in the water, still copying their child, until the ice comes back. Nothing is lost.

   A child's step is read from their hips against their own spot (where they stood at GO), in their own shoulder widths, so four children all step the same way side by
   side and never crowd into one corner of the room. The ice and the pictures move; a Cubo only ever moves because its child did. */
import { color, Juice, crew, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, clamp, visOf, SEEN, L as POINT } from '../../../kit/index.js';
import { ROUND, CELEBRATE, BEARS, BEAR_SECS, planRound, swapped, timeline } from './round.js';
import { layout, backdrop, sea, bear, ice, ripple, cubo, shadow, card, picture } from './art.js';
import { cover } from './cover.js';

/* a step, in the child's own shoulder widths: this far from a sheet's middle to leave it (one sheet is 1 apart); how fast their spot follows them (a second)
   while they stand within NEAR of it, so a slow drift about the room never leaves them on the wrong ice, and a step to the side is never taken for a drift */
export const LEAVE = 0.7, NEAR = 0.4, FOLLOW = 0.3;
/* seconds: a hop from one sheet to the next, the ice going down or up, the shiver before, a splash's rings */
const HOP = 0.28, SINK = 0.35, SHIVER = 0.7, RINGS = 0.8;

export default {
  id: 'ice-hop', name: 'Ice Hop', moods: ['move', 'team'], unit: 'stars', stars: 1, accent: color('sea.far'), secs: ROUND,
  theme: 'winter', moves: ['side'], lab: true, noHands: true, layoutAllow: [['bear-awake', 'ice-floe']],   /* (the bear cub stands on its little sheet of ice) */
  timeline,
  cover,
  create: (n) => new IceHop(n)
};

/* where a child's hips are across the picture, and how wide their shoulders are there; null when the camera can't see their hips */
function hipsOf(p){
  const lm = p && p.present && p.lm, seen = (...ids) => ids.every(i => visOf(lm[i]) >= SEEN);
  if (!lm || !seen(POINT.L_HIP, POINT.R_HIP)) return null;
  const span = seen(POINT.L_SHOULDER, POINT.R_SHOULDER) ? Math.abs(lm[POINT.L_SHOULDER].x - lm[POINT.R_SHOULDER].x) : 0;
  return { x: (lm[POINT.L_HIP].x + lm[POINT.R_HIP].x) / 2, wide: Math.max(span, 0.11 * (p.scale || 0.3)) };   /* (a child turned sideways still has a width) */
}

class IceHop {
  constructor(players, { rnd } = {}){
    this.players = clamp(players || 1, 1, MAX_PLAYERS);
    /* each child: home (their own spot), wide (their shoulders, evened out: turning to look narrows them), floe (the ice they stand on: -1, 0, 1), at (where their Cubo is, on its way there), wet (0..1), splash (when they last fell in) */
    this.kids = Array.from({ length: this.players }, () => ({ home: null, wide: 0, floe: 0, at: 0, wet: 0, splash: -9 }));
    this.score = Array(MAX_PLAYERS).fill(0);
    this.order = [];
    this.plan = planRound(rnd); this.k = 0;
    this.deep = [0, 0, 0]; this.sankAt = -9;
    this.t = 0; this.over = false; this.dims = [1920, 1080];
    this.j = new Juice();
  }
  get turn(){ return this.plan[this.k]; }
  get called(){ return this.t >= this.turn.call && !this.turn.judged; }

  /* behind How to play and Ready, Set: everyone is in the middle, wherever they stand */
  startStep(dt, W, H){
    this.dims = [W, H]; this.j.step(dt);
    for (const kid of this.kids) Object.assign(kid, { home: null, floe: 0, at: 0 });
    this.order = []; this._read(dt);
  }
  step(dt, W, H){
    const was = this.t, next = this.plan[this.k + 1], passed = (s) => was < s && this.t >= s;
    this.t += dt; this.dims = [W, H]; this.j.step(dt);
    this._read(dt);
    if (this.turn.judged && next && this.t >= next.up) this.k++;
    if (passed(this.turn.call)) this.turn.golden ? sfx.goldenAppears?.() : sfx.pop?.(0.7);
    if (this.turn.swap && passed(this.turn.call + 0.35)) sfx.whoosh?.();
    if (this.t >= this.turn.judge && !this.turn.judged) this._judge(this.turn);
    if (passed(CELEBRATE)){ sfx.hooray?.(); for (let k = 0; k < 5; k++) this.j.burst(W * (0.1 + k * 0.2), H * 0.35, color(['touch.cherry', 'touch.sunflower', 'touch.mint', 'touch.grape', 'touch.tangerine'][k]), 24, 1.4); }
    this._move(dt);
    if (this.t >= ROUND) this.over = true;
  }
  /* "Finished!": nothing scores now, but the Cubos go on copying their children */
  holdStep(dt){ this.t += dt; this.j.step(dt); this._read(dt); this._move(dt); }

  /* which ice each child stands on */
  _read(dt){
    this.kids.forEach((kid, i) => {
      const mouse = pose.mouse.active && i === 0, h = mouse ? { x: pose.mouse.x, wide: 0.28 } : hipsOf(pose.players[i]);
      if (!h) return;                                    /* (out of sight: they stay where they were) */
      if (kid.home == null){ kid.home = mouse ? 0.5 : h.x; kid.wide = h.wide; this.order = [...this.order, i].sort((a, b) => this.kids[a].home - this.kids[b].home); }
      kid.wide += (h.wide - kid.wide) * Math.min(1, dt);
      const off = (h.x - kid.home) / kid.wide;
      if (Math.abs(off - kid.floe) > LEAVE) kid.floe = clamp(Math.round(off), -1, 1);
      if (Math.abs(off) < NEAR && !mouse) kid.home += (h.x - kid.home) * Math.min(1, dt * FOLLOW);
    });
  }
  /* the ice and the Cubos on their way to where they should be */
  _move(dt){
    const { turn, t } = this, down = turn.judged && t < (this.plan[this.k + 1]?.up ?? turn.judge + 1);
    this.deep = this.deep.map((d, k) => clamp(d + (down && k - 1 !== turn.at ? dt : -dt) / SINK, 0, 1));
    for (const i of this.order){
      const kid = this.kids[i], was = kid.wet, lo = Math.floor(kid.at), part = kid.at - lo;
      kid.at += clamp(kid.floe - kid.at, -dt / HOP, dt / HOP);
      kid.wet = this.deep[lo + 1] * (1 - part) + (part ? this.deep[lo + 2] * part : 0);
      if (was < 0.5 && kid.wet >= 0.5){
        const { x, water } = this.place(i);
        kid.splash = t; sfx.splash?.();
        this.j.burst(x, water, color('earth.snow'), 16, 1.1); this.j.burst(x, water, color('sea.sunlit'), 16, 1);
      }
    }
  }
  _judge(turn){
    turn.judged = true; this.sankAt = this.t;
    const dry = this.order.filter(i => (pose.players[i]?.present || pose.mouse.active) && this.kids[i].floe === turn.at), points = turn.golden ? 2 : 1;
    for (const i of dry){
      const { x, y, s } = this.place(i);
      this.score[i] += points;
      this.j.score(x, y - s * 1.1, points, { color: PLAYER_COLORS[i], level: points });
      this.j.burst(x, y - s * 0.6, turn.golden ? color('ui.gold') : PLAYER_COLORS[i], 14, 0.9);
    }
    if (dry.length) turn.golden ? sfx.combo?.() : sfx.gold?.();
  }
  /* where child i's Cubo is: its feet at (x, y), on the way over a gap it is up in the air */
  place(i){
    const L = layout(...this.dims, Math.max(1, this.order.length)), { at, wet } = this.kids[i];
    return { x: L.x(at) + L.slots[this.order.indexOf(i)], y: L.foot - Math.abs(Math.sin(at * Math.PI)) * L.s * 0.45 + wet * L.s * 0.5, s: L.s, water: L.water };
  }

  draw(c, W, H){
    this.dims = [W, H];
    const { t, turn } = this, L = layout(W, H, Math.max(1, this.order.length)), left = turn.judge - t;
    backdrop(c, W, H); sea(c, W, H, t);
    for (const at of BEARS) if (t > at && t < at + BEAR_SECS) bear(c, W, H, (t - at) / BEAR_SECS, t);
    if (t >= CELEBRATE) bear(c, W, H, Math.min(0.5, (t - CELEBRATE) / 3), t, 1.5);      /* (the bear cub comes to the party) */
    const rings = (t - this.sankAt - SINK * 0.6) / RINGS;
    for (const f of [-1, 0, 1]){
      ice(c, L, f, this.deep[f + 1], t, turn.at !== f && left > 0 && left < SHIVER ? 1 : 0);
      if (turn.judged && f !== turn.at && rings > 0 && rings < 1) ripple(c, L.x(f), L.water, L.ice * 0.3, rings);
    }
    if (!this.onStage) for (const i of this.order) this._cubo(c, W, H, i);
    if (t < CELEBRATE && !this.over) this._pictures(c, L);
    this.j.draw(c, H);
  }
  _cubo(c, W, H, i){
    const { x, y, s, water } = this.place(i), kid = this.kids[i], p = pose.players[i], wet = kid.wet > 0.05, bob = wet ? Math.sin(this.t * 4 + i) * s * 0.02 : 0;
    if (!wet) shadow(c, x, layout(W, H).foot, s);
    cubo(c, W, H, { x, y: y + bob, s, lm: p && p.present && (p.clm || p.lm), look: crew.lookOf(i), t: this.t, wet, water });
    if (wet) ripple(c, x, water, s * 0.3, clamp((this.t - kid.splash) / RINGS, 0, 0.4));
  }
  _pictures(c, L){
    const { t, turn } = this, past = t - turn.judge, show = turn.judged ? 1 - past / 0.25 : this.k ? (t - turn.up) / 0.25 : 1, trade = swapped(turn, t), e = trade * trade * (3 - 2 * trade);
    turn.pics.forEach((id, k) => {
      const f = k - 1, other = turn.swap?.includes(f) ? turn.swap.find(v => v !== f) : f;
      /* (two that trade places pass one over the other) */
      picture(c, id, L.x(f + (other - f) * e), L.pic.y - Math.sin(e * Math.PI) * Math.sign(other - f) * L.pic.h * 0.6 + Math.sin(t * 2 + k * 2) * L.pic.h * 0.04, L.pic.h, turn.judged && f === turn.at ? clamp((0.7 - past) / 0.2, 0, 1) * (1 + 0.3 * clamp(past / 0.15, 0, 1)) : clamp(show, 0, 1));      /* (the right one stays a moment, bigger) */
    });
    if (t >= turn.call) card(c, L.card, turn.id, turn.golden, clamp(Math.min((t - turn.call) / 0.2, (0.7 - past) / 0.2), 0, 1), t);
  }

  /* ------------------------------------------------------------------------------------------------ the shell's questions */
  howTo(){ return { move: 'side', text: 'Step to the matching ice!', icon: '', quiet: true, side: this.turn.at }; }
  needs(i){ return this.t - this.kids[i].splash < 7 ? 'side' : null; }      /* (after a splash) */
  hud(){ return { score: this.score, showLives: false }; }
  resultsView(on){ this.onStage = !!on; }                /* (the children are on the results' stands then; the loading screen's window still shows its pretend ones) */
  tally(){
    return this.order.map(i => ({ label: `Player ${i + 1}`, value: this.score[i], color: PLAYER_COLORS[i], quiet: true })).sort((a, b) => a.label.localeCompare(b.label));
  }
  winner(){ return null; }                               /* one team: every star counts for the family */
  teamTotal(){ return this.score.reduce((a, b) => a + b, 0); }
  value(){ return Math.max(0, ...this.score); }
}

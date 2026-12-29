/* Basketball Shootout (its brief: docs/basketball-shootout/README.md): everyone has a hoop and a ball of their own and shoots as fast as they can for 90 seconds.
   Throw the hands up and the ball flies; bring them down for the next one. From 0:12 the hoops glide from side to side, quicker and quicker, so a shot has to be timed.
   Each child has a level of their own: three baskets in a row and their hoop glides wider, asks for a truer shot and pays more; a miss brings it back a step. On the first level
   every shot goes in, so a small child always scores and a grown-up is soon stretched. For a few seconds now and then, and all through the finale, the balls are gold and pay double.
   The most points wins; a miss takes nothing away.

   THE MOVE is read from body points: a wrist up past the forehead is a shot, and the hands must come down under the nose before the next. With the MOUSE a click is a shot. */
import { color, Juice, clamp, lerp, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, createFx, visOf, SEEN, fxState, L as POINT } from '../../../kit/index.js';
import { layout, scene, visitors, hoop, net, ball, cubo, heldY } from './art.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* ---------- the rules ---------- */
export const ROUND = 90, FINALE = 75, CELEBRATE_AT = 87.5;
export const GOLD = [[33, 40], [55, 62], [FINALE, ROUND]];                       /* golden balls, paying double (from, to) */
export const GLIDES = [{ from: 12, to: 33, secs: 5 }, { from: 40, to: 62, secs: 4 }, { from: 62, to: FINALE, secs: 3.2 }, { from: FINALE, to: ROUND, secs: 2.6 }];     /* the hoops slide, there and back in secs */
export const TOP = 4, STEP = 3, PAYS = [1, 1, 2, 2, 3];                           /* the highest level, baskets in a row to go up one, and what a basket pays on each */
export const RELOAD = 0.35;                                                       /* seconds until the next ball is in their hands */
const OVER = 0.1, DOWN = 0.08;                                                    /* a wrist this far over the nose (body sizes) is a shot; both under it this long (seconds) and they may shoot again */
const G = 3.6, ARC = 0.17;                                                        /* in screen heights: gravity, how far over the rim a shot peaks */
/* on each level, how far off the hoop's middle still goes in (a share of the hoop's height), and how far the hoop glides (px): on the first never too far to miss */
export const nearOf = (level) => lerp(0.112, 0.055, level / TOP);
export const swayOf = (L, level) => lerp(L.hoop * nearOf(0) * 0.8, L.sway, level / TOP);
export const SURPRISES = [[12, 'glide'], [22, 'gull'], [33, 'gold'], [45, 'crab'], [55, 'gold'], [65, 'gull'], [FINALE, 'finale'], [CELEBRATE_AT, 'celebrate']].map(([t, kind]) => ({ t, kind }));

export const goldAt = (t) => GOLD.some(([a, b]) => t >= a && t < b);
/* where the hoops are at time t, -1..1 of their sway: easing in from standing still and out again, and running on where one glide follows another */
export function glideAt(t){
  const turns = GLIDES.reduce((sum, { from, to, secs }) => sum + clamp(t - from, 0, to - from) / secs, 0);
  const still = Math.min(...[[0, GLIDES[0].from], [GLIDES[0].to, GLIDES[1].from]].map(([a, b]) => Math.max(a - t, t - b)));      /* seconds from standing still */
  return Math.sin(turns * Math.PI * 2) * clamp(still, 0, 1);
}

/* the pacing checker's timeline (src/games/pacing.js): the shots are the action all the way through */
export function timeline(){
  const acts = Array.from({ length: Math.floor((CELEBRATE_AT - 4) / 4) + 1 }, (_, k) => ({ t: 4 + k * 4, move: 'lift', kind: 'action' }));
  return {
    secs: ROUND, short: true,
    zones: [['warm-up', 0, 25, 'warm'], ['quicker', 25, 50, 'build'], ['quick', 50, FINALE, 'peak'], ['golden', FINALE, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...acts, ...SURPRISES.map(({ t, kind }) => ({ t, move: kind, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'lift', extra: [] },
    cues: acts.map(({ t, move }) => ({ t: t - 2, move }))
  };
}

export default {
  id: 'basketball-shootout', name: 'Basketball Shootout', moods: ['move', 'versus'], unit: 'points', stars: 1, accent: color('thing.orange'), secs: ROUND, noHands: true,
  theme: 'summer', moves: ['lift'], lab: true,
  layoutAllow: [['hoop-front-net', 'hoop-front']],   /* (the net hangs on its hoop) */
  create(n){ return new BasketballShootout(n); },
  timeline
};

/* a child's higher hand: up (at the forehead or over it), down (under the nose) and lift, 0 at the tummy to 1 up; null when the camera can't see it */
function handOf(p){
  const lm = p && p.present && p.lm; if (!lm) return null;
  const seen = (i) => visOf(lm[i]) >= SEEN, wrists = [POINT.L_WRIST, POINT.R_WRIST].filter(seen);
  if (!wrists.length || !seen(POINT.NOSE)) return null;
  const s = p.scale || 0.3, over = (lm[POINT.NOSE].y - Math.min(...wrists.map(i => lm[i].y))) / s;
  return { up: over > OVER, down: over < 0, lift: clamp((over + 0.4) / (OVER + 0.4), 0, 1) };
}

class BasketballShootout {
  constructor(players){
    this.players = clamp(players || 1, 1, MAX_PLAYERS);
    const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
    this.score = each(() => 0); this.seen = each(() => false); this.shots = each(() => 0); this.made = each(() => 0);
    /* a child: x their place (px, eased), lift how high their hands are drawn, ready whether their hands came down since the last shot, low for how long (seconds), reload until the next ball, held how far it has popped into their hands, run baskets in a row, level how hard their hoop is, sway how far it glides (px, eased), swish their net's billow */
    this.kids = each(() => ({ x: null, lift: 0, ready: true, low: 0, reload: 0, held: 1, run: 0, level: 0, sway: null, swish: 0, click: 0 }));
    this.balls = []; this.order = []; this.clicks = pose.mouse.clicks || 0;
    this.t = 0; this.idle = 0; this.over = this.fin = this.hidePlayers = false; this.next = 0;
    this.W = 1920; this.H = 1080; this.L = layout(this.W, this.H, this.players); this.j = new Juice(); this.fx = null; this.reduced = reducedMotion();
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  _seats(){ return this.order.length ? this.order : Array.from({ length: this.players }, (_, i) => i); }
  hoopX(i, t = this.t){ return this.kids[i].x + glideAt(t) * (this.kids[i].sway ?? swayOf(this.L, 0)); }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
    while (this.next < SURPRISES.length && this.t >= SURPRISES[this.next].t) this._surprise(SURPRISES[this.next++].kind);
    this._read(dt, true); this._scene(dt);
    if (this.t >= ROUND) this.over = true;
  }
  /* everyone seen has a place, left to right as they stood when they came in */
  _places(dt){
    for (let i = 0; i < this.players; i++) if (this._here(i) && !this.seen[i]){
      this.seen[i] = true; this.order.push(i);
      this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
    }
    this.L = layout(this.W, this.H, this.order.length || this.players);
    this._seats().forEach((i, slot) => { const k = this.kids[i], x = this.L.x(slot); k.x = k.x == null || !this.t ? x : lerp(k.x, x, Math.min(1, dt * 5)); });
  }

  /* ---------- the shots ---------- */
  _read(dt, playing){
    this._places(dt);
    const mouse = pose.mouse.active, clicks = pose.mouse.clicks || 0, clicked = mouse && clicks > this.clicks; this.clicks = clicks;
    for (const i of this._seats()){
      const k = this.kids[i];
      k.click = clicked ? 0.2 : Math.max(0, k.click - dt); k.reload = Math.max(0, k.reload - dt);
      const h = mouse && this._here(i) ? { up: k.click > 0, down: !k.click, lift: +(k.click > 0) } : handOf(pose.players[i]);
      if (!h) continue;                                  /* (out of sight: the ball waits) */
      k.lift += (h.lift - k.lift) * Math.min(1, dt * 22);
      k.low = h.down ? k.low + dt : 0;
      if (k.low > DOWN) k.ready = true;
      if (h.up && k.ready && !k.reload && playing) this._shoot(i);
    }
  }
  /* where the hoop will be when the ball comes down is known, so the shot is judged as it leaves: near enough curves in, a little wide hits the rim */
  _shoot(i){
    const k = this.kids[i], { H, rim } = this.L, y = heldY(this.L, 1), v = Math.sqrt(2 * G * (y - rim + ARC * H) * H), secs = (v + Math.sqrt(2 * G * ARC) * H) / (G * H);
    const off = this.hoopX(i, this.t + secs) - k.x, near = nearOf(k.level) * this.L.hoop, good = Math.abs(off) < near;
    k.ready = false; k.reload = RELOAD; k.held = 0; k.lift = 1; this.shots[i]++;
    this.balls.push({ i, good, gold: goldAt(this.t), age: 0, secs, x0: k.x, x: k.x, y0: y, y, v, near, points: PAYS[k.level] * (goldAt(this.t) ? 2 : 1), to: k.x + Math.sign(off) * near * 0.6, side: -Math.sign(off), vx: 0, vy: 0, through: false, bounced: 0 });
    sfx.handWhoosh?.(0.7);
  }
  _fly(dt){
    const { H, rim, foot, ball: r } = this.L;
    for (const b of this.balls){
      b.age += dt;
      if (b.age < b.secs){ b.x = lerp(b.x0, b.good ? this.hoopX(b.i, this.t + b.secs - b.age) : b.to, b.age / b.secs); b.y = b.y0 - b.v * b.age + G * H * b.age * b.age / 2; continue; }
      if (!b.landed){
        b.landed = true; b.y = rim; b.vy = H * 0.45;
        if (b.good){ this._pay(b); this._basket(b); }
        else { this._miss(b.i); if (Math.abs(this.hoopX(b.i) - b.x) < this.L.half * 1.6){ b.vy = -H * 0.6; b.vx = b.side * H * 0.35; sfx.boing?.(0.6); } }      /* (off the rim, or right past it) */
      }
      b.vy += G * H * 0.6 * dt; b.y += b.vy * dt; b.x += b.vx * dt;
      if (b.good && b.y < this.L.net) b.x = this.hoopX(b.i);
      if (b.y > foot - r * 2 && b.vy > 0){ b.y = foot - r * 2; b.vy *= -0.5; b.vx ||= (b.i % 2 ? 1 : -1) * H * 0.12; b.bounced ||= b.age; }
    }
    this.balls = this.balls.filter(b => !b.bounced || b.age - b.bounced < 0.7);
  }
  _pay(b){ if (!b.paid){ b.paid = true; this.score[b.i] += b.points; this.made[b.i]++; } }
  _miss(i){ const k = this.kids[i]; k.run = 0; k.level = Math.max(0, k.level - 1); }
  _basket(b){
    const k = this.kids[b.i], x = this.hoopX(b.i), y = this.L.rim, up = ++k.run % STEP === 0 && k.level < TOP;
    k.swish = 1; if (up) k.level++;
    sfx.rustle?.(); up ? sfx.combo?.(k.level) : b.gold ? sfx.gold?.() : sfx.gather?.(k.run % 6);
    this.j.score(x, y - this.H * 0.07, b.points, { color: PLAYER_COLORS[b.i], level: clamp(b.points, 1, 3) });
    this.fx?.sparkle(x, y, b.gold || up ? 'ui.gold' : 'earth.snow', up ? 24 : 6);
  }
  _surprise(kind){
    if (kind === 'gull') sfx.chirp?.();
    if (kind === 'crab') sfx.chitter?.();
    if (kind === 'glide') sfx.whoosh?.();
    if (kind === 'gold') sfx.goldenAppears?.();
    if (kind === 'finale'){ sfx.fanfare?.(); this._confetti(); }
    if (kind === 'celebrate'){ sfx.hooray?.(); this._confetti(); }
  }

  /* ---------- everything that moves the picture ---------- */
  _scene(dt){
    this.j.step(dt); this.fx ||= createFx({ scale: this.H / 1080, seed: 23, reduced: this.reduced }); this.fx.step(dt);
    for (const k of this.kids){ k.swish = Math.max(0, k.swish - dt * 2.2); if (k.ready && !k.reload) k.held = Math.min(1, k.held + dt * 8); const to = swayOf(this.L, k.level); k.sway = k.sway == null ? to : lerp(k.sway, to, Math.min(1, dt * 2)); }
    this._fly(dt);
  }
  _confetti(){ for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(this.W * x, this.H * 0.3, 40, 1.4); }

  /* (a ball already on its way in as the time runs out counts) */
  finish(W, H){ this.W = W; this.H = H; this.fin = true; for (const b of this.balls) if (b.good) this._pay(b); this._confetti(); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this._drift(dt); }
  startStep(dt, W = this.W, H = this.H){ this.W = W; this.H = H; this._drift(dt); }
  _drift(dt){ dt = Math.min(dt, 0.1); this.idle += dt; this._read(dt, false); this._scene(dt); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    this.W = W; this.H = H; this._places(0);
    const t = this.t + this.idle, L = this.L, seats = this._seats(), since = (k) => this.t - SURPRISES[k].t;
    const drawBall = (b) => ball(c, b.x, b.y, L.ball, { gold: b.gold, spin: b.side * b.age * 5, fade: b.bounced ? clamp((0.7 - b.age + b.bounced) / 0.4, 0, 1) : 1 });
    const inside = (b) => b.good && b.y < L.net + L.ball && b.age > b.v / (G * L.H);           /* (coming down through the rim: behind the net) */
    scene(c, W, H, t); visitors(c, W, H, { gull: this.t < 40 ? since(1) : since(5), crab: since(3) });
    for (const i of seats) hoop(c, L, this.hoopX(i));
    this.balls.filter(inside).forEach(drawBall);
    for (const i of seats) net(c, L, this.hoopX(i), this.kids[i].swish);
    this.balls.filter(b => !inside(b)).forEach(drawBall);
    if (!this.hidePlayers && !fxState.hidePlayers) for (const i of seats) if (this._here(i) || !this.order.length){
      const k = this.kids[i];
      cubo(c, L, i, k.x, k.lift, t);
      if (k.held) ball(c, k.x, heldY(L, k.lift), L.ball * k.held, { gold: goldAt(this.t) });
    }
    this.fx?.draw(c); this.j.draw(c, H);
  }

  /* ---------- the shell's side ---------- (no move cards or words in play: the ball in their hands shows what to do) */
  howTo(){ return { move: 'lift', text: 'Throw your hands up to shoot!' }; }
  hud(){ return { score: this.score, showLives: false }; }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){
    const top = Math.max(...this.score), won = this.score.flatMap((s, i) => s === top ? [i] : []);
    return this.tally().length < 2 ? null : top && won.length === 1 ? won[0] : -1;
  }
  value(){ return Math.max(...this.score); }
}

/* Basketball Shootout (its brief: docs/basketball-shootout/README.md): in 3D and first person. Everyone has a hoop of their own and shoots as fast as they can for 90 seconds, and all
   they see of themselves is a pair of see-through hands holding the ball. The hands go where theirs go; push the ball up at the hoop and it flies as a real one does
   (court.js), off the rim and the board or through the net. From 0:12 the hoops glide from side to side, quicker and quicker, so a shot has to be timed, or aimed ahead.
   Each child has a level of their own: three baskets in a row and their hoop glides wider, helps less and pays more; a miss brings it back a step. On the first level the help
   is whole and every shot goes in, so a small child always scores and a grown-up is soon stretched. For a few seconds now and then, and all through the finale, the balls are
   gold and pay double. The most points wins; a miss takes nothing away.

   THE MOVE is read from both hands (`palms`: where the palms are, when the tracker has time to look; else a little past the wrists), from the middle of the child's own shoulders
   and in their own size (torso lengths). How hard they push is how fast the ball goes up, against how hard they usually push, so it is the same game for a child and a grown-up.
   A child the camera loses keeps their hands and their ball. With the MOUSE a click is a shot. */
import { awaySign, color, Juice, clamp, lerp, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, createFx, visOf, SEEN, seatColour, unseen, L as POINT } from '../../../kit/index.js';
import { aim, BALL, court, FAR, flightSecs, fly, goesIn, project, RIM_Y } from './court.js';
import { flat } from './art.js';
import { picture } from './view3d.js';
import { cover } from './cover.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* ---------- the rules ---------- */
export const ROUND = 90, FINALE = 75, CELEBRATE_AT = 87.5;
export const GOLD = [[33, 40], [55, 62], [FINALE, ROUND]];                       /* golden balls, paying double (from, to) */
export const GLIDES = [{ from: 12, to: 33, secs: 5 }, { from: 40, to: 62, secs: 4 }, { from: 62, to: FINALE, secs: 3.2 }, { from: FINALE, to: ROUND, secs: 2.6 }];     /* the hoops slide, there and back in secs */
export const TOP = 4, STEP = 3, PAYS = [1, 1, 2, 2, 3];                           /* the highest level, baskets in a row to go up one, and what a basket pays on each */
export const RELOAD = 0.35;                                                       /* seconds until the next ball is in their hands */
const LOW = 0.35, HIGH = 0.95, FLICK = 2, DOWN = 0.05;                             /* how high the hands are over the shoulders (torso lengths): under LOW for DOWN seconds and the next ball comes; over HIGH it goes, or sooner, as a push of FLICK (torsos a second) slows down */
const REST = [[-0.3, -0.35], [0.3, -0.35]];                                       /* where the hands wait: [across, up] */
/* on each level: how much of the aim is the child's own (0: the ball always finds the hoop), and how far the hoop glides (m) */
export const OWN = [0, 0.3, 0.5, 0.7, 0.9];
export const swayOf = (C, level) => lerp(C.sway * 0.45, C.sway, level / TOP);
const REACH = 1.2, PUSH = 1.1;                                                    /* how far to the side a ball goes for hands a torso length to the side, and how much further for a push harder than usual (m) */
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
  theme: 'summer', moves: ['lift'], palms: true,
  cover,
  create(n){ return new BasketballShootout(n); },
  timeline
};

/* a child's two hands from the middle of their shoulders, in their torso lengths: [[across, up], [across, up]], left first. at(n): hand n in the picture */
const SIDES = [['left', POINT.L_WRIST, POINT.L_ELBOW], ['right', POINT.R_WRIST, POINT.R_ELBOW]], PALM = 0.35;      /* (PALM: how far past the wrist the palm is, in forearms) */
function fromShoulders(lm, size, at){
  const mid = (a) => (lm[POINT.L_SHOULDER][a] + lm[POINT.R_SHOULDER][a]) / 2;
  return SIDES.map((_, n) => { const { x, y } = at(n); return [(x - mid('x')) * 16 / 9 / size, (mid('y') - y) / size]; });
}
const onward = (lm, n, by, from) => { const w = lm[SIDES[n][1]], e = lm[SIDES[n][2]]; return { x: from.x + (w.x - e.x) * by, y: from.y + (w.y - e.y) * by }; };
const ease = (v, to, by) => lerp(v, to, Math.min(1, by));
/* how high the ball is with the hands there: between them, or, when they are far apart, with the higher one (a shot with one hand is a shot too) */
const height = ([[, l], [, r]]) => (l + r) / 2 + Math.abs(l - r) / 2 * clamp((Math.abs(l - r) - 0.5) / 0.4, 0, 1);

class BasketballShootout {
  constructor(players){
    this.players = clamp(players || 1, 1, MAX_PLAYERS);
    const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
    this.score = each(() => 0); this.seen = each(() => false); this.shots = each(() => 0); this.made = each(() => 0);
    /* a child: hands where theirs are ([across, up]), to read the throw from, and shown where they are drawn, steadied (size, trust and past: their body, whether each hand can be seen and how far past its wrist it is, all eased so nothing drawn jumps), up and v how high the ball is held and how fast it goes up (torso lengths, a second), peak the push so far, usual how hard they push,
       ready whether their hands came down since the last shot, low for how long (s), reload until the next ball, held how far it has come into their hands, run baskets in a row, level how hard their hoop is, sway how far it glides (m, eased), swish their net's billow */
    this.kids = each(() => ({ hands: REST, shown: REST, size: 0, trust: [1, 1], past: [PALM, PALM], up: -0.35, v: 0, peak: 0, usual: 0, ready: true, low: 0, reload: 0, held: 1, run: 0, level: 0, sway: null, swish: 0, click: 0 }));
    this.balls = []; this.order = []; this.clicks = pose.mouse.clicks || 0;
    this.t = 0; this.idle = 0; this.lead = 0; this.over = this.fin = this.hidePlayers = false; this.next = 0;
    this.W = 1920; this.H = 1080; this.C = court(this.players); this.j = new Juice(); this.fx = null; this.reduced = reducedMotion();
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  _seats(){ return this.order.length ? this.order : Array.from({ length: this.players }, (_, i) => i); }
  yaw(i){ return this.C.yaw(Math.max(0, this._seats().indexOf(i))); }
  /* where child i's hoop is across their own space (m), at time t of the round */
  hoopX(i, t = this.t){ return glideAt(t) * (this.kids[i].sway ?? swayOf(this.C, 0)); }
  /* the ball in their hands (m), and how it is turned */
  ballAt(i){
    const k = this.kids[i], [l, r] = k.shown, side = this.C.side, up = height(k.shown);
    return { x: clamp((l[0] + r[0]) / 2 * 0.36, -side, side), y: clamp(1.5 + 0.28 * up, 1.42, 1.85), z: this.C.hold + 0.1 * clamp(up, 0, 1), tilt: clamp(Math.atan2(r[1] - l[1], Math.max(0.3, r[0] - l[0])), -0.6, 0.6) };
  }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
    while (this.next < SURPRISES.length && this.t >= SURPRISES[this.next].t) this._surprise(SURPRISES[this.next++].kind);
    this._read(dt, true); this._scene(dt);
    if (this.t >= ROUND) this.over = true;
  }
  /* everyone seen has a place, left to right as they stood when they came in */
  _places(){
    for (let i = 0; i < this.players; i++) if (this._here(i) && !this.seen[i]){
      this.seen[i] = true; this.order.push(i);
      this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
    }
    this.C = court(this.order.length || this.players);
  }

  /* ---------- the shots ---------- */
  _read(dt, playing){
    this._places();
    const mouse = pose.mouse.active, clicks = pose.mouse.clicks || 0, clicked = mouse && clicks > this.clicks; this.clicks = clicks;
    for (const i of this._seats()){
      const k = this.kids[i];
      k.click = clicked ? 0.2 : Math.max(0, k.click - dt); k.reload = Math.max(0, k.reload - dt);
      const p = pose.players[i], clicking = mouse && this._here(i) && REST.map(([x, y]) => [x, k.click ? 1.1 : y]), sees = !clicking && this._here(i) && this._hands(p, k, dt);
      const [read, drawn] = clicking ? [clicking, clicking] : sees || (unseen(i) ? [REST, REST] : [k.hands, k.shown]), seen = clicking || sees;      /* (out of sight: the hands stay where they were, then come to rest) */
      const move = (from, to, by) => from.map((h, n) => h.map((v, a) => ease(v, to[n][a], dt * by)));
      k.hands = move(k.hands, read, seen ? 30 : 4); k.shown = move(k.shown, drawn, seen ? 24 : 4);
      const was = k.up; k.up = height(k.hands);
      if (!seen || !dt){ k.v = 0; continue; }
      k.v = lerp(k.v, (k.up - was) / dt, Math.min(1, dt * 25));
      k.low = k.up < LOW ? k.low + dt : 0;
      if (k.low > DOWN) k.ready = true;
      k.peak = k.up < LOW && k.v < 0.3 ? 0 : Math.max(k.peak, k.v);
      if (playing && k.ready && k.held > 0.6 && (k.up > HIGH || (k.up > LOW && k.peak > FLICK && k.v < k.peak * 0.6))) this._shoot(i);
    }
  }
  /* where a child's hands are, [to read, to draw], or nothing if neither can be seen; a hand out of sight goes with the other. The throw is read from the tracker's honest points. What is drawn comes from
     its calmed ones, and passes smoothly between seen and unseen, palm and wrist */
  _hands(p, k, dt){
    const lm = p.lm, calm = p.clm || lm, sure = lm && SIDES.map(([, wr]) => visOf(lm[wr]) >= SEEN); if (!sure || !sure.some(Boolean)) return null;
    const size = Math.max(0.05, (p.scale || 0.3) / 2.4), palm = (n) => p.hands?.[SIDES[n][0]] || {}, mirrored = ([x, y]) => [-x, y];      /* (the tracker's scale is 2.4 torsos) */
    k.size = k.size ? ease(k.size, size, dt * 3) : size;
    const past = SIDES.map(([,, el], n) => palm(n).palmConf || visOf(lm[el]) < SEEN ? 0 : PALM);
    k.past = k.past.map((v, n) => ease(v, past[n], dt * 5)); k.trust = k.trust.map((v, n) => ease(v, +sure[n], dt * 5));
    const read = fromShoulders(lm, size, (n) => palm(n).palmConf ? palm(n) : onward(lm, n, past[n], lm[SIDES[n][1]]));
    const drawn = fromShoulders(calm, k.size, (n) => { const h = palm(n), w = calm[SIDES[n][1]]; return onward(calm, n, k.past[n], { x: h.cx ?? w.x, y: h.cy ?? w.y }); });
    return [read.map((h, n) => sure[n] ? h : mirrored(read[1 - n])), drawn.map((h, n) => { const m = mirrored(drawn[1 - n]); return h.map((v, a) => lerp(m[a], v, k.trust[n])); })];
  }
  /* The ball leaves the hands. Where it would come down if it were all theirs: as far to the side as their hands are, and further or shorter as they pushed harder or softer than they usually do.
     On the lower levels it is helped toward where the hoop will be by then; from there on it is only physics */
  _shoot(i){
    const k = this.kids[i], { x, y, z, tilt } = this.ballAt(i), peak = Math.max(1, k.peak), push = k.usual ? clamp(Math.log(peak / k.usual), -0.6, 0.6) : 0, own = OWN[k.level];
    k.usual = k.usual ? lerp(k.usual, peak, 0.3) : peak;
    const mid = (k.hands[0][0] + k.hands[1][0]) / 2, side = Math.sign(mid) * Math.max(0, Math.abs(mid) - 0.08) * REACH, secs = flightSecs(y);
    const v = aim({ x, y, z }, lerp(this.hoopX(i, this.t + secs), side, own), FAR + 0.05 + own * push * PUSH);
    Object.assign(k, { ready: false, reload: RELOAD, held: 0, peak: 0, low: 0 }); this.shots[i]++;
    this.balls.push({ i, x, y, z, vx: v.vx, vy: v.vy, vz: v.vz, t: this.now, t0: this.now, gold: goldAt(this.t), points: PAYS[k.level] * (goldAt(this.t) ? 2 : 1), tilt });
    sfx.handWhoosh?.(0.7);
  }
  /* the balls' own clock goes on after the round's has stopped, with the hoops where they were */
  get now(){ return this.t + this.idle; }
  _hoopAt(i){ return (x) => this.hoopX(i, Math.min(x - this.lead, this.t)); }
  _fly(){
    for (const b of this.balls) fly(b, this.now, this._hoopAt(b.i), (what, hard) => {
      if (what === 'in'){ this._pay(b); this._basket(b); }
      else if (what === 'miss') this._miss(b.i);
      else if (what === 'rim') sfx.boing?.(clamp(hard * 0.12, 0.2, 0.6));
      else if (what === 'board') sfx.thump?.(clamp(hard * 0.12, 0.2, 0.6));
    });
    this.balls = this.balls.filter(b => !b.landed || this.now - b.landed < 0.8);
  }
  _pay(b){ if (!b.paid){ b.paid = true; this.score[b.i] += b.points; this.made[b.i]++; } }
  _miss(i){ const k = this.kids[i]; k.run = 0; k.level = Math.max(0, k.level - 1); }
  _basket(b){
    const k = this.kids[b.i], { x, y, k: m } = project(this.W, this.H, this.yaw(b.i), this.hoopX(b.i), RIM_Y, FAR), up = ++k.run % STEP === 0 && k.level < TOP;
    k.swish = 1; if (up) k.level++;
    sfx.rustle?.(); up ? sfx.combo?.(k.level) : b.gold ? sfx.gold?.() : sfx.gather?.(k.run % 6);
    this.j.score(x, y - m * 0.35, b.points, { color: PLAYER_COLORS[b.i], level: clamp(b.points, 1, 3) });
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
    for (const k of this.kids){ k.swish = Math.max(0, k.swish - dt * 2.2); if (this.fin) k.held = Math.max(0, k.held - dt * 5); else if (k.ready && !k.reload) k.held = Math.min(1, k.held + dt * 8); const to = swayOf(this.C, k.level); k.sway = k.sway == null ? to : lerp(k.sway, to, Math.min(1, dt * 0.5)); }
    this._fly();
  }
  _confetti(){ for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(this.W * x, this.H * 0.3, 40, 1.4); }

  /* (a ball already on its way in as the time runs out counts) */
  finish(W, H){ this.W = W; this.H = H; this.fin = true; for (const b of this.balls) if (!b.done && goesIn(b, this._hoopAt(b.i))) this._pay(b); this._confetti(); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this._drift(dt); }
  startStep(dt, W = this.W, H = this.H){ this.W = W; this.H = H; this._drift(dt); this.lead = this.idle; }
  _drift(dt){ dt = Math.min(dt, 0.1); this.idle += dt; this._read(dt, false); this._scene(dt); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    this.W = W; this.H = H; this._places();
    const since = (k) => this.t - SURPRISES[k].t, gull = this.t < 40 ? since(1) : since(5), crab = since(3);
    const kids = this._seats().map(i => ({ i, col: seatColour(i), yaw: this.yaw(i), hoopX: this.hoopX(i), swish: this.kids[i].swish, hands: this.hidePlayers && this.fin ? null : this.kids[i].shown, held: this.kids[i].held, ball: this.ballAt(i) }));
    const shown = { t: this.now, C: this.C, gold: goldAt(this.t), gull, crab, kids, fin: this.fin, balls: this.balls.map(b => ({ ...b, yaw: this.yaw(b.i), fade: b.landed ? clamp((b.landed + 0.8 - this.now) / 0.4, 0, 1) : 1 })) };
    if (!picture(c, W, H, shown)) flat(c, W, H, shown);
    for (const { i, yaw, hands, ball } of kids) if (hands && unseen(i)){ const p = project(W, H, yaw, ball.x, ball.y + BALL * 1.3, ball.z); awaySign(c, p.x, p.y, H * 0.075, PLAYER_COLORS[i]); }
    this.fx?.draw(c); this.j.draw(c, H);
  }

  /* ---------- the shell's side ---------- (no move cards or words in play: the ball in their hands shows what to do) */
  howTo(){ return { move: 'shoot', text: 'Hold the ball and shoot!', quiet: true }; }
  needs(){ return this.fin || this.over ? null : 'shoot'; }
  hud(){ return { score: this.score, showLives: false }; }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){
    const top = Math.max(...this.score), won = this.score.flatMap((s, i) => s === top ? [i] : []);
    return this.tally().length < 2 ? null : top && won.length === 1 ? won[0] : -1;
  }
  value(){ return Math.max(...this.score); }
}

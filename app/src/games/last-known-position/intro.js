/* Last Known Position's opening: waking up inside the helmet, after the
   crash. A scripted run of beats (INTRO_BEATS): the timed ones run
   themselves, the interactive ones wait on the players - never forever
   (max).

     dark    black; a heartbeat; the eyes flutter open
     wake    the eyes coming open, the blur clearing, on the grass
     watch   a jellycrawl walks in: a jump, and the view follows it away...
     notice  ...to the ship beyond it: crashed, smoking
     call    their suits ring: INCOMING CALL, NOVA - her window comes on
     out     the head turns to the path, and the camera pulls back out over
             your shoulder into the game's view, Nova asking for a wiggle
     move    each child's wiggle springs their own Cubo up onto its feet,
             and it copies them for a moment: that one's you
     go      and off they go

   The view through the helmet is the game's own world (lkp-crashsite.js),
   lying on your side: low, tilted, drawn small and stretched to blur it,
   doubled, behind eyelids. */
import { pose, L, PLAYER_COLORS, crew, sfx, MoveWatch } from '../../../kit/index.js';
import { SKY } from './world.js';
import { Radio, script, novaBox } from './captain.js';
import { novaFeed } from './nova.js';
import { mirrorBody, drawCrew } from './cast.js';
import { P } from './art.js';
import { CREW_SIZE } from './game.js';
import { skyJellies } from './critters.js';
import { SITE } from './crashsite.js';

export const INTRO_BEATS = [
  /* (the title comes up over the world, at the summit: lkp-summit.js) */
  { id: 'dark', time: 2, shot: 'black, then a flutter of the eyes: blurred, tilted, doubled', blocking: 'ringing, a heartbeat, a radio crackling' },
  { id: 'wake', time: 2.5, shot: 'through the helmet, sitting in the grass: the eyes coming open', blocking: 'nothing asked' },
  { id: 'watch', time: 4.2, shot: 'a jellycrawl wandering in, and away - the view following it', blocking: 'nothing asked - wind, birds' },
  { id: 'notice', time: 2.2, shot: 'beyond it: the ship, crashed, smoking', blocking: 'nothing asked' },
  { id: 'call', time: 1.6, shot: 'through the helmet, looking at the ship', blocking: 'their suits ring: INCOMING CALL - NOVA' },
  { id: 'out', time: 4.4, lines: 'wakeup', shot: 'the head turning: your crew, sat right beside you - one waves, one shrugs; then the camera pulling back out over your shoulder into the game\'s view', blocking: 'Nova: are you okay? give me a wiggle!' },
  { id: 'move', until: 'everyone up, and a moment to play', max: 12, shot: 'the game\'s view: each Cubo springing up as its player wiggles, then copying them', blocking: 'everyone wiggling' },
  { id: 'go', time: 1, shot: 'behind them on the path, setting off', blocking: 'nothing asked' }
];
const BEAT = Object.fromEntries(INTRO_BEATS.map(b => [b.id, b]));
export const DARK = BEAT.dark.time, WAKE = BEAT.wake.time, WATCH = BEAT.watch.time, NOTICE = BEAT.notice.time, OUT_TIME = BEAT.out.time, GO = BEAT.go.time;
export const CALL = BEAT.call.time, MOVE_MAX = BEAT.move.max;

/* Getting up: moving (body sizes a second) more than STIR counts; WIGGLE
   seconds of it each and you've done your share - it slips back DROOP a
   second when you stop. */
export const STIR = 0.45, WIGGLE = 0.8, DROOP = 0.35;
/* ...and then PLAY seconds to play with it, once everyone's up: each Cubo
   copying its own player, arm for arm. */
export const PLAY = 2.5;
/* They start on START of their health: hurt in the crash. */
export const START = 0.75;
/* Through the helmet: looking at (cx, cy) - screens - s times closer,
   tilted (lying on your side). */
const POV = { cx: 0.152, cy: 0.41, s: 1.75, tilt: -0.12 };
/* Where to look, sitting there (POV pans: + left; down: lower): the
   hopshells, close, just in front; the chimeblooms, a little right of
   the ship (heard, not looked at). */
const AT_CHIMES = -0.33;
/* The jellycrawl, walking off right and away (lanes and rel a second,
   from where it starts, just in front of you); when it lifts off and is
   gone (seconds of its walk); and the camera: how close it starts, on it,
   zooming slowly out as it goes. */
const CRAWL = { lane: -4.6, rel: 0.1, dl: 0.2, dr: 0.02, fly: 15.6, flyFor: 1.4 };
const ZOOM_IN = 1.76;
/* Waking, you're looking down at the ground in front of you (SITE.patch);
   SEE seconds after your eyes are open, the jellycrawl's feet wander into
   the top left of it - and STARTLE seconds in, you jump, and look straight
   at it (SNAP seconds, the head jerking round), then follow it. */
const STARTLE = 0.9, SNAP = 0.35;
/* Turning to your crew, sat right beside you: the head coming round over
   LOOK seconds; one of them waving at WAVE, another shrugging at SHRUG. */
const LOOK = 0.8, WAVE = 0.7, SHRUG = 1;
/* Standing on the grass, this far (lanes) to the left of their places on
   the path. */
const GRASS = 0;   /* (on the path itself: the camera comes out over their shoulders, looking down it) */
/* Pulling back out of the visor: from, to (seconds into the pull), and
   how close it starts. */
/* Out of your eyes and back over your shoulder: how long (seconds into
   the pull), and how far round your head turns to look down the path
   (POV pan: the path's middle, from looking at the ship). */
const TURN = 1.8, OUT = 2.6, TO_PATH = -(0.5 - POV.cx) * POV.s * 0.82;
/* A moment after it's done. */
const AFTER = 0.5;
/* Getting up, cartoon style: a spring up onto their feet, a landing, a
   ta-da. Seconds from their own wiggle. */
const GETUP = { land: 0.5, tada: 0.7, done: 1.5 };
const backOut = (k) => { k = Math.max(0, Math.min(1, k)); const c1 = 1.9; return 1 + (c1 + 1) * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };

export class Intro {
  constructor(game){
    this.g = game; this.kind = 'intro'; this.done = false;
    this.k = 0; this.stage = INTRO_BEATS[0].id; this.st = 0; this.t = 0;
    this.moves = pose.players.map(() => new MoveWatch());
    this.woke = pose.players.map(() => 0);       /* each one's wiggle, 0..WIGGLE */
    this.upAt = pose.players.map(() => null);    /* when each sprang up onto their feet (seconds into the beat) */
    this.open = 0;                                /* how open the eyes are, 0..1, shown */
    this.beatT = 0;
    this.radio = new Radio(); this.radio.visible = false;
  }
  get beat(){ return INTRO_BEATS[this.k]; }
  _next(){
    this.k++; this.st = 0; this.afterT = 0;
    if (this.k >= INTRO_BEATS.length){ this.done = true; this.radio.visible = false; return; }
    this.stage = this.beat.id;
    const on = BEGIN[this.stage]; if (on) on.call(this);
  }
  step(dt){
    if (this.done) return;
    this.t += dt; this.st += dt;
    if (['out', 'move', 'go'].includes(this.stage)) this.cineT = (this.cineT || 0) + dt;
    /* the hopshell, hopping along (it's out in the world: lkp-crashsite.js) */
    if (this.stage !== 'dark') this.hopT = (this.hopT || 0) + dt * (this.stage === 'wake' ? 0.25 : 1);
    const jc = this.g.things.find(t => t.kind === 'crawler');
    if (jc){ const cr = this._crawl(); jc.lane = cr.lane; jc.d = this.g.z + cr.rel; jc.walk = cr.walk; jc.fly = cr.fly; jc.gone = cr.fly >= 1; if (cr.fly > 0 && !this.flew){ this.flew = true; sfx.whoosh?.(); } }
    const g = this.g;
    /* Hurt in the crash; on the path, where play starts. */
    if (!this.hurt){
      this.hurt = true;
      for (const rn of g.crew) rn.hp = Math.round(rn.max * START);
      for (const i of g.here){ g.crew[i].played = true; g.crew[i].x = g._home(i); }
    }
    this.radio.step(dt);
    /* the heartbeat, while you're coming round */
    if (this.stage === 'dark' || (this.stage === 'wake' && this.st < WAKE * 0.6)){
      /* (your heartbeat, coming in in the dark) */
      if (this.stage === 'wake' || this.st > 0.6){
        this.beatT -= dt;
        if (this.beatT <= 0){ sfx.heartbeat?.(1.5); this.beatT = 1.05; this.beatAt = this.t; }
      }
    }
    this._sounds(dt);
    const b = this.beat;
    this.dt = dt;
    const over = STEP[b.id].call(this, dt);
    /* the eyes: how open, eased */
    const want = EYES[this.stage].call(this);
    this.open += (want - this.open) * Math.min(1, dt * 5);
    if (over || (b.time && this.st >= b.time) || (b.max && this.st >= b.max)) this._next();
  }

  /* What you hear, coming round: the ears ringing (loud at first, then
     less, again each time you wake a little more); the fire burning,
     muffled in the dark and clearer as your eyes open; and voices, far
     off, crackling over a radio somewhere in the wreck. Quieter once the
     call comes, and gone once you're up. */
  _sounds(dt){
    const s = this.stage, clear = s === 'dark' ? 0 : s === 'wake' ? this._clear() : 1;
    if (s === 'go' || this.done) return;
    /* once the eyes are open it settles: the fire further off, quieter;
       wind and birds; a soft calm hum coming in */
    const calm = s === 'dark' ? 0 : s === 'wake' ? Math.min(1, this.st / 3) : 1;
    /* the chimeblooms ringing, softly, now and then: louder the more you're looking their way */
    if (!['dark', 'wake'].includes(s)){
      const f = Math.max(0.12, 1 - Math.abs(this._looking().pan - AT_CHIMES) / 0.45);
      if (Math.random() < dt * 1.6 * (0.4 + f)) sfx.chime?.(f);
    }
    /* (no soft calm hum for now - left out while the sound's worked out) */
    /* (the ringing: just once, faintly, in the dark) */
    if (s === 'dark' && this.ringT == null){ this.ringT = this.t; sfx.earRing?.(1); }
    /* the fire: burning steadily, crackling all the time */
    /* (no fire now: the ship's just smoking) */
    this.talkT = (this.talkT ?? 2.2) - dt;
    if (this.talkT <= 0 && (s === 'dark' || s === 'wake')){ this.talkT = 2.5 + Math.random() * 2.5; sfx.chatter?.(0.5 + 0.5 * clear, clear); }
    /* outside, as the eyes open: wind in the trees, birds singing - it's
       lovely out there */
    if (clear > 0.2){
      this.windT = (this.windT ?? 0) - dt;
      if (this.windT <= 0){ this.windT = 5 + Math.random() * 3; sfx.wind?.(clear * 0.4); }
      if (Math.random() < dt * (0.6 + 0.5 * calm) * clear) sfx.bird?.(clear);
    }
  }

  /* ---------- drawing ---------- */

  draw(c, W, H){
    const s = this.stage;
    if (s === 'out' && this.st >= TURN) this._pullBack(c, W, H, (this.st - TURN) / OUT);
    else if (s === 'move' || s === 'go') this._cine(c, W, H);
    else this._helmet(c, W, H);
    this._lids(c, W, H);
    if (s === 'move') this._sparkles(c, W, H);
    if (s === 'call') this._ringing(c, W, H);
    this.radio.draw(c, W, H);
  }

  /* Through the helmet: the crash site, lying on your side - blurred and
     doubled till you're properly awake - the visor cracked, the suit's
     display, the edges dark (red with each heartbeat). */
  _helmet(c, W, H){
    const g = this.g, clear = this._clear(), sway = Math.sin(this.t * 0.6) * 0.02 * (1 - clear * 0.6), look = this._looking();
    const view = (cx) => {
      cx.save();
      /* (sky: tipped right back, the sky filling the view) */
      /* (the head's tilt turns the view round its middle: what you're looking at stays in the middle) */
      cx.translate(W / 2, H / 2); cx.rotate((POV.tilt * (1 - look.rise * 0.45) * (1 - look.up) + sway * (1 - look.up * 0.6)) * (1 - 0.6 * (look.sky || 0)));
      cx.translate(look.pan * W, look.rise * H * 0.06 + look.up * H * 0.14 - look.down * H * 0.42 + (look.sky || 0) * H * 0.75); cx.scale(POV.s * (look.zoom || 1) * (1 - 0.18 * look.up), POV.s * (look.zoom || 1) * (1 - 0.18 * look.up)); cx.translate(-POV.cx * W, -POV.cy * H);
      g.inIntro = true; g.introCrew = []; SKY.above = H * (1 + (look.sky || 0)); SKY.wide = W * 1.3;
      g._drawPlay(cx, W, H);
      g.inIntro = false; g.introCrew = null; SKY.above = 0; SKY.wide = 0;
      /* up there, high above the ship: little sky jellies, drifting - out in the sky, where they are, whichever way you look */
      if (look.sky > 0.01){ cx.save(); cx.translate(-W * 0.42, -H * 0.32); skyJellies(cx, W, H, this.t, 1, 12 + this.st * 0.3, 0.55); cx.restore(); }
      cx.restore();
    };
    /* blurred: drawn small, stretched back up - the smaller, the blurrier */
    const r = clear > 0.97 ? 1 : [0.08, 0.12, 0.18, 0.28, 0.45, 0.7][Math.min(5, Math.floor(clear * 6))];
    const buf = r < 1 ? bufOf(Math.round(W * r), Math.round(H * r)) : null;
    if (buf){
      const bc = buf.getContext('2d');
      bc.setTransform(r, 0, 0, r, 0, 0); view(bc); bc.setTransform(1, 0, 0, 1, 0, 0);
      c.save(); c.imageSmoothingEnabled = true; c.drawImage(buf, 0, 0, W, H);
      /* seeing double */
      c.globalAlpha = 0.45 * (1 - clear); c.drawImage(buf, W * 0.035 * (1 - clear), H * 0.01 * (1 - clear), W, H);
      c.restore();
    } else view(c);
    if (this.stage === 'out') this._beside(c, W, H, 1);
    /* the edges: red with each heartbeat */
    const beat = Math.exp(-(this.t - (this.beatAt ?? -9)) * 4) * (1 - clear * 0.7);
    const vg = c.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, W * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(${Math.round(60 + 120 * beat)},0,0,${0.7 * beat})`);
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
    this._visor(c, W, H);
  }
  /* The jellycrawl, now: where (lane, rel), walking - never stopping, on
     past the ship while you stare at it - and then, near the edge of the
     view, lifting off (fly 0..1) and gone. */
  _crawl(){
    const u = this.hopT || 0, fly = Math.max(0, Math.min(1, (u - CRAWL.fly) / CRAWL.flyFor));
    return { lane: CRAWL.lane + CRAWL.dl * u, rel: CRAWL.rel + CRAWL.dr * u, fly, walk: 1 - fly };
  }
  /* Where you're looking, sitting there: following the hopshell (waking,
     watching); then on to the ship beyond it, settling there (noticing,
     the call, her words); then turning to the path (out). */
  _looking(){
    const e = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
    const s = this.stage, t = this.st, W = 1920, H = 1080;
    /* (close in on it at first, looking down at the grass; zooming slowly out as it walks away) */
    /* (close in, looking down at the grass; once you've seen it, zooming slowly out as it walks away) */
    const zoom = s === 'dark' || s === 'wake' ? ZOOM_IN : s === 'watch' ? ZOOM_IN + (1 - ZOOM_IN) * e((t - STARTLE) / (WATCH - STARTLE)) : 1;
    const cr = this._crawl(), q = P(cr.lane, cr.rel, W, H), sc = POV.s * zoom, fy = q.y - H * 0.32 * q.k * 0.45;
    const on = { pan: -sc * (q.x - POV.cx * W) / W, down: sc * (fy - POV.cy * H) / (H * 0.42) };
    const at = { rise: 1, up: 0, sky: 0, zoom: 1 };
    /* the ground in front of you, where you're looking as you wake */
    const gp = P(SITE.patch[0], SITE.patch[1], W, H), g0 = POV.s * ZOOM_IN;
    const ground = { pan: -g0 * (gp.x - POV.cx * W) / W, down: g0 * (gp.y - POV.cy * H) / (H * 0.42) };
    if (s === 'dark' || s === 'wake') return { ...at, ...ground, zoom, rise: s === 'dark' ? 0 : e(t / WAKE) };
    if (s === 'watch'){
      if (t < STARTLE) return { ...at, ...ground, zoom };
      /* startled: the head jerking round to it - a little overshoot - and a jolt */
      const k = backOut((t - STARTLE) / SNAP), jolt = t - STARTLE < 0.5 ? Math.sin((t - STARTLE) / 0.5 * Math.PI) * 0.12 : 0;
      return { ...at, zoom, pan: ground.pan + (on.pan - ground.pan) * k, down: ground.down + (on.down - ground.down) * k, rise: 1 - jolt };
    }
    /* the ship, glimpsed beyond it: the view settling there, and staying */
    if (s === 'notice'){ const u = e((t - 0.4) / 3); return { ...at, pan: on.pan * (1 - u), down: on.down * (1 - u) }; }
    if (s === 'out'){ const u = e(t / LOOK); return { ...at, pan: TO_PATH * u, down: 0 }; }
    return { ...at, pan: 0, down: 0 };
  }
  /* How clear the view is, 0..1: blurred coming round, clear once awake. */
  _clear(){
    const s = this.stage;
    if (s === 'dark') return 0;
    if (s === 'wake') return Math.min(1, Math.pow(this.st / (WAKE * 0.85), 1.2));
    return 1;
  }

  /* The visor: you're inside a helmet - its rim round the edge of the
     view, the glass's faint curve and gleam. */
  _visor(c, W, H){
    c.save();
    /* the helmet's rim: pale glass, brighter at the very edge, never dark (the owner's sunlit look) */
    const rim = c.createRadialGradient(W / 2, H / 2, H * 0.7, W / 2, H / 2, W * 0.6);
    rim.addColorStop(0, 'rgba(240,248,255,0)'); rim.addColorStop(1, 'rgba(240,248,255,.4)');
    c.fillStyle = rim; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(230,240,255,.18)'; c.lineWidth = H * 0.008;
    c.beginPath(); c.ellipse(W / 2, H / 2, W * 0.52, H * 0.6, 0, 0, Math.PI * 2); c.stroke();
    /* a gleam across the glass */
    c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = H * 0.05; c.lineCap = 'round';
    c.beginPath(); c.ellipse(W / 2, H * 0.55, W * 0.46, H * 0.52, 0, Math.PI * 1.12, Math.PI * 1.36); c.stroke();
    c.restore();
  }

  /* The eyelids: black from above and below, curved, softened at the
     edge; closed at 0, gone at 1. */
  _lids(c, W, H){
    const o = Math.max(0, Math.min(1, this.open));
    if (o >= 0.999) return;
    const gap = H * 0.62 * o, top = H / 2 - gap, bot = H / 2 + gap, bow = H * 0.12 * (1 - o * 0.5);
    c.save(); c.fillStyle = '#000';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, top + bow * 0.6); c.quadraticCurveTo(W / 2, top - bow, 0, top + bow * 0.6); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(0, H); c.lineTo(W, H); c.lineTo(W, bot - bow * 0.6); c.quadraticCurveTo(W / 2, bot + bow, 0, bot - bow * 0.6); c.closePath(); c.fill();
    /* soft lid edges */
    for (const [y, d] of [[top, 1], [bot, -1]]){
      const g = c.createLinearGradient(0, y, 0, y + d * H * 0.08);
      g.addColorStop(0, 'rgba(0,0,0,.7)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, Math.min(y, y + d * H * 0.08) - (d > 0 ? bow * 0.4 : 0), W, H * 0.08 + bow * 0.4);
    }
    c.restore();
  }

  /* Wiggling: sparkles in each one's own colour, rising up the edges of
     the screen - their side of it - while they move: you see it's you. */
  _sparkles(c, W, H){
    const here = this.g.here;
    c.save();
    /* (round each one's own Cubo, rising off them, while they wiggle) */
    here.forEach((i, k) => {
      const on = this.stirring && this.stirring[i], p = P(this._lane(i), RUN_AT, W, H), h = H * CREW_SIZE * p.k;
      for (let j = 0; j < 14; j++){
        const u = (this.t * 0.8 + j / 14 + i * 0.13) % 1, a = on ? (1 - u) : 0;
        if (a <= 0) continue;
        const x = p.x + Math.sin(u * 9 + j) * h * 0.45, y = p.y - h * (0.2 + u * 1.1);
        c.globalAlpha = a; c.fillStyle = PLAYER_COLORS[i];
        c.beginPath(); c.arc(x, y, H * (0.006 + 0.008 * (1 - u)), 0, 6.2832); c.fill();
      }
    });
    c.restore();
  }

  /* The suit's display ringing: INCOMING CALL - NOVA. */
  _ringing(c, W, H){
    const ring = 0.5 + 0.5 * Math.sin(this.t * 9);
    /* it rings in bursts: two buzzes, a pause - her window (where she
       always is, novaBox) shaking with each */
    const ph = this.t % 1.6, buzz = ph < 0.25 || (ph > 0.35 && ph < 0.6);
    const b = novaBox(W, H), x = b.x + (buzz ? Math.sin(this.t * 70) * H * 0.005 : 0), y = b.y;
    c.save();
    c.fillStyle = '#30353f'; c.beginPath(); c.roundRect(x, y, b.w, b.h, b.h * 0.08); c.fill();
    c.save(); c.clip();
    novaFeed(c, x, y, b.w, b.h, this.t, false);
    /* INCOMING CALL, across it */
    c.fillStyle = 'rgba(5,12,30,.72)'; c.fillRect(x, y + b.h * 0.36, b.w, b.h * 0.28);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.globalAlpha = buzz ? 1 : 0.6 + 0.3 * ring;
    c.font = `700 ${Math.round(b.h * 0.13)}px Fredoka, sans-serif`; c.fillStyle = '#a2dfe3'; c.fillText('INCOMING CALL', x + b.w / 2, y + b.h * 0.5);
    c.restore();
    c.strokeStyle = `rgba(127,243,255,${buzz ? 0.95 : 0.5 + 0.2 * ring})`; c.lineWidth = H * (buzz ? 0.006 : 0.003);
    c.beginPath(); c.roundRect(x, y, b.w, b.h, b.h * 0.08); c.stroke();
    if (buzz) for (const k of [1.04, 1.09]){ c.globalAlpha = 0.4 / k; c.beginPath(); c.roundRect(x - b.w * (k - 1), y - b.h * (k - 1), b.w * (2 * k - 1), b.h * (2 * k - 1), b.h * 0.1); c.stroke(); }
    c.globalAlpha = 1;
    c.restore();
  }

  /* Where each of them is, across: on the grass beside the path (GRASS
     lanes to its left, between it and the ship) until they walk over to
     it, at the end. */
  _lane(i){
    const g = this.g, home = g._home(i);
    if (this.stage !== 'go') return home - GRASS;
    const u = Math.min(1, this.st / (GO * 0.85)), e = u * u * (3 - 2 * u);
    return home - GRASS * (1 - e);
  }
  /* Out of your eyes: you're looking down the path - the way the game
     looks - so the camera just pulls straight back and up over your
     shoulder, one move, from your view (zoomed in, as through the visor)
     to the game's own view behind the crew: your Cubo, then the
     others, rising into the bottom of the picture as it goes; the
     helmet's dark edges and display fading away. */
  _pullBack(c, W, H, p){
    const u0 = Math.max(0, Math.min(1, p)), u = u0 * u0 * (3 - 2 * u0);
    const look = this._looking(), s0 = POV.s * (1 - 0.18 * look.up);
    const A = [W / 2 + look.pan * W, H / 2 + look.rise * H * 0.06 + look.up * H * 0.14], C = [POV.cx * W, POV.cy * H];
    const lerp = (a, b) => a + (b - a) * u, s = Math.exp(lerp(Math.log(s0), 0));
    c.save();
    /* (the head's tilt, levelling out as the camera comes out) */
    c.translate(W / 2, H / 2); c.rotate(POV.tilt * (1 - look.rise * 0.45) * (1 - look.up) * (1 - u)); c.translate(-W / 2, -H / 2);
    c.translate(lerp(A[0], W / 2), lerp(A[1], H / 2)); c.scale(s, s); c.translate(-lerp(C[0], W / 2), -lerp(C[1], H / 2));
    SKY.above = H * (1 - u); SKY.wide = W * 1.3 * (1 - u);
    this._outside(c, W, H);
    SKY.above = 0; SKY.wide = 0;
    c.restore();
    /* your crew beside you, gone as you come out of your eyes */
    this._beside(c, W, H, Math.max(0, 1 - u0 * 8));
    /* the helmet round you, going */
    const a = Math.pow(1 - u, 1.5);
    if (a > 0.01){
      c.save(); c.globalAlpha = a;
      const vg = c.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, W * 0.62);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
      c.fillStyle = vg; c.fillRect(0, 0, W, H);
      this._visor(c, W, H);
      c.restore();
    }
  }
  /* Your crew, sat right beside you on the grass - close, from the waist
     up - coming into view as your head turns their way (a, how much). One
     waves at you, one shrugs, one looks themselves over. */
  _beside(c, W, H, a){
    const g = this.g, them = g.here.slice(1);
    if (!them.length || a <= 0.01) return;
    const t = this.st, k0 = Math.max(0, Math.min(1, t / LOOK)), slide = (1 - k0 * k0 * (3 - 2 * k0)) * W * 0.75;
    c.save(); c.globalAlpha = a;
    for (let j = them.length - 1; j >= 0; j--){
      const i = them[j], h = H * (0.66 - 0.1 * j), x = W * (0.32 + 0.28 * j) + slide, base = H + h * 0.3;
      const pose = j === 0 ? (t >= WAVE ? 'wave' : null) : j === 1 ? (t >= SHRUG ? 'shrug' : null) : 'check';
      drawCrew(c, x, base, h, this.t + i, crew.lookOf(i), { facing: true, pose, look: -0.6 + 0.1 * j, air: j === 1 && t >= SHRUG && t < SHRUG + 0.4 ? Math.sin((t - SHRUG) / 0.4 * Math.PI) * h * 0.02 : 0 });
    }
    c.restore();
  }
  /* Behind them, in the game's own view. */
  _cine(c, W, H){ this._outside(c, W, H); }
  /* What each of them is doing: sat in the grass, looking round; up; and
     wiggling - bouncing, arms up - when their own player is. */
  _act(i, k){
    const s = this.stage, T = (this.cineT || 0) + k * 1.9;
    /* (their own body, if the camera can see it; a bounce, arms up, if not) */
    if (s === 'move' && this.upAt[i] == null) return { ground: 1, pose: this.stirring && this.stirring[i] ? 'hang' : null, look: Math.sin(T * 0.8) * 0.5 };
    if (s === 'move' && this.st - this.upAt[i] < GETUP.done) return this._getUpAct(this.st - this.upAt[i]);
    const m = s === 'move' && this.mirror && this.mirror[i];
    if (m && m.body) return { pose: null, look: 0, bob: 0, body: m.body };
    if (s === 'move' && this.stirring && this.stirring[i]) return { pose: 'hang', look: 0, bob: Math.abs(Math.sin(this.t * 13 + k)) * 0.12 };
    if (s === 'out') return { ground: 1, pose: null, look: Math.sin(T * 0.8) * 0.5 };
    return { pose: null, look: s === 'move' ? Math.sin(T * 1.1) * 0.4 : 0 };
  }
  /* Getting up, cartoon style - u seconds after their wiggle. */
  _getUpAct(u){
    const G = GETUP;
    /* boing! up and onto their feet, stretched tall, an arm thrown up */
    if (u < G.land){ const p = u / G.land; return { pose: 'reach', bob: Math.sin(p * Math.PI) * 0.32, sq: 1 + 0.16 * (1 - p) }; }
    /* landing, squashed */
    if (u < G.tada) return { pose: null, sq: 1 - 0.2 * Math.sin((u - G.land) / (G.tada - G.land) * Math.PI) };
    /* ta-da: a fist up, a nod, a little bounce */
    const p = (u - G.tada) / (G.done - G.tada), s = Math.sin(p * Math.PI * 2);
    return { pose: 'reach', bob: Math.abs(s) * 0.05, nod: Math.max(0, s) * 0.5 };
  }
  _outside(c, W, H){
    const g = this.g;
    g.introCrew = g.here.map((i, k) => { const a = this._act(i, k); return { i, lane: this._lane(i), rel: RUN_AT, down: 0, ground: a.ground || 0, pose: a.pose, look: a.look, bob: a.bob || 0, body: a.body || null, sq: a.sq || 1, nod: a.nod || 0 }; });
    g.inIntro = true;
    g._drawPlay(c, W, H);
    g.inIntro = false; g.introCrew = null;
  }
}

/* ---------- what each beat does ---------- */

const BEGIN = {
  call(){ sfx.trill?.(); },
  out(){ this.radio.visible = true; this.radio.say(...script('wakeup', this.g)); }
};
/* Each step: true once it's done. */
const STEP = {
  dark(){ return false; },
  /* the eyes opening by themselves; the suit's display coming on */
  wake(){ if (!this.booted && this.st > WAKE * 0.8){ this.booted = true; sfx.visorOn?.(); } return false; },
  watch(){ if (!this.jumped && this.st >= STARTLE){ this.jumped = true; sfx.startle?.(); } return false; },
  notice(){ return false; },
  out(){
    const two = this.g.here.length > 1, three = this.g.here.length > 2;
    if (two && !this.waved && this.st >= WAVE){ this.waved = true; sfx.hey?.(); }
    if (three && !this.shrugged && this.st >= SHRUG){ this.shrugged = true; sfx.dunno?.(); }
    if (!this.pulled && this.st >= TURN){ this.pulled = true; sfx.pullBack?.(); sfx.hudOff?.(); }
    if (!this.landed && this.st >= TURN + OUT * 0.85){ this.landed = true; sfx.pop?.(0.3); }
    return false;
  },
  /* each one's wiggle springs their own Cubo up; then a moment to play with it */
  move(dt){
    const here = this.g.here;
    this._mirror(dt);
    for (const i of here){
      const moving = this.moves[i].step(pose.players[i], dt, pose.mouse.active);
      this.stirring = this.stirring || [];
      this.stirring[i] = moving > STIR;
      if (moving > STIR){ this.woke[i] = Math.min(WIGGLE, this.woke[i] + dt); if (Math.random() < dt * 4) sfx.step(i, 0.25); }
      else if (this.woke[i] < WIGGLE) this.woke[i] = Math.max(0, this.woke[i] - dt * DROOP);
      if (this.woke[i] >= WIGGLE && this.upAt[i] == null){ this.upAt[i] = this.st; sfx.spring?.(i); }
      const u = this.upAt[i] == null ? -1 : this.st - this.upAt[i];
      if (u >= GETUP.land && u - dt < GETUP.land) sfx.land?.();
      if (u >= GETUP.tada && u - dt < GETUP.tada) sfx.tada?.(i);
    }
    return this._settled(dt, here.length ? here.every(i => this.upAt[i] != null && this.st - this.upAt[i] >= PLAY) : this.st > 3);
  },
  call(){ return false; },
  go(){ return this.st > 0.4 && !this.radio.busy; }
};
/* How open the eyes want to be, in each beat. */
const EYES = {
  /* closed - a flutter open - closed again */
  dark(){ const u = (this.st - 0.9) / 0.9; return u > 0 && u < 1 ? 0.35 * Math.sin(u * Math.PI) * (0.8 + 0.2 * Math.sin(this.t * 20)) : 0; },
  /* coming open by themselves: heavy, a slow blink on the way */
  wake(){ const u = this.st / WAKE, blink = u > 0.35 && u < 0.5 ? Math.sin((u - 0.35) / 0.15 * Math.PI) * 0.6 : 0; return Math.min(1, 0.15 + u * 1.1 - blink); },
  watch(){ return 1; },
  notice(){ return 1; },
  out(){ return 1; },
  move(){ return 1; },
  call(){ return 1; },
  go(){ return 1; }
};
/* Each Cubo copying its own player, standing its ground: their arms,
   legs, lean, head and hips. */
Intro.prototype._mirror = function (dt){
  this.mirror = this.mirror || [];
  for (const i of this.g.here){
    const lm = pose.players[i] && pose.players[i].lm;
    const body = mirrorBody(lm);
    if (!body){ this.mirror[i] = null; continue; }
    /* their hips, against where they've been standing (following slowly):
       a hip shake sways the Cubo's, its feet staying put */
    const sw = Math.max(0.03, Math.abs(lm[L.R_SHOULDER].x - lm[L.L_SHOULDER].x));
    const hipsSeen = (lm[L.L_HIP].v ?? 1) > 0.4 && (lm[L.R_HIP].v ?? 1) > 0.4;
    const hx = hipsSeen ? (lm[L.L_HIP].x + lm[L.R_HIP].x) / 2 : null;
    const m = this.mirror[i] || { rest: hx };
    if (hx == null){ m.rest = null; body.sway = 0; }
    else {
      if (m.rest == null) m.rest = hx;
      m.rest += (hx - m.rest) * Math.min(1, dt * 0.7);
      body.sway = Math.max(-38, Math.min(38, (hx - m.rest) / sw * 92));
    }
    m.body = body;
    this.mirror[i] = m;
  }
};
Intro.prototype._settled = function (dt, ok){
  if (!ok){ this.afterT = 0; return false; }
  this.afterT = (this.afterT || 0) + dt;
  return this.afterT >= AFTER;
};

/* (the crew's own depth, in play: lkp-art.js RUN) */
const RUN_AT = 0.03;

/* An offscreen canvas of a size, kept (one per size). */
const BUFS = new Map();
function bufOf(w, h){
  const key = `${w}x${h}`;
  if (BUFS.has(key)) return BUFS.get(key);
  let cv = null;
  if (typeof document !== 'undefined'){
    cv = document.createElement('canvas');
    if (cv && cv.getContext){ cv.width = Math.max(1, w); cv.height = Math.max(1, h); if (!cv.getContext('2d')) cv = null; } else cv = null;
  }
  BUFS.set(key, cv);
  return cv;
}


import {
  color, alpha, Juice, fxState, clamp, tuned, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, music, songFor, beatAt, pulseOf, SOFT,
  createFx, Scene, lookFor, randomLook, lookOfColour, drawLook, paintRainbow, lookBit, objectColours, reaches, Avatars,
  BURST_SECS, createHitStop, ANIMALS, animalParts, animalCol, touches, drawAnimal
} from '../../../kit/index.js';

/* Pop Party plays its own song (0080) and the game follows it: the round is as long as the song, and every stage and surprise lands on
   one of the song's sections (their start times come from the song's plan, docs/songs/pop-party.plan.json, through audio/songs.js).
   The sections: 0 hook, 1 wave, 2 giant, 3 hook again, 4 sides, 5 build, 6 final hook. */
const SONG = songFor('pop-party');
const at = (section) => SONG.sections[section].t0;
/* The song's beat grid (bpm and first beat, measured from the master by tools/build-song.mjs; audio/beat.js is the clock): the screen dances to it.
   Nothing here changes what counts: only when a new balloon starts to rise (on a beat) and how things are drawn (a bob on the beat, a few
   party-popper bursts in the last section). With the system's reduced-motion setting on, none of it happens and the game is as it was. */
const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
/* A 90-second round (0079: short rounds of 60-120 s); the storm is the song's last section, the last twelve seconds. */
export const ROUND = SONG.secs;
export const FINALE = at(6);
/* The opening: one balloon at a time, so the first thing anyone learns is
   simply to reach for it. */
export const OPENING = 12;
/* The song's first section (14 s; 0079 says the warm-up is about 15) is just balloons: nothing but reaching. */
export const WARM = at(1);
/* How many balloons, against the first version: the sky holds this many times as many at every moment, and refills that much faster when they
   are popped. (1.5 from 2026-12-08, for the pacing; the owner, 2026-12-24: "increase number of balloons by 2x", 0247; the owner, 2026-12-29: "make it
   hard to pop multiple at a time", 0271: at 3 a round was 500 pops, half of them several at once. More players get more: PER_PLAYER.) */
export const MORE = 1.8;
/* ...and the shared sky holds this much more for each player after the first, and refills that much quicker too. It was a quarter (the
   owner, 2026-12-08); the playtest of 2026-12-16 found four players' eight hands emptied that sky (players waited 9-12 s for a point, against
   about 3 s alone), so it is a half now (the owner's yes, 2026-12-16): four players get 2.5 times a child alone's. */
export const PER_PLAYER = 0.5;
/* ...on top of the sky a player alone has. The shell makes every round with room for four (pose.cap), and this game used to count those
   places, not the people, so a child alone has always played under the four-player sky (1 + 3 x 0.25 = 1.75): that is the sky the owner tuned
   by playing (MORE, 2026-12-08), and it stays. Now the people the camera sees are counted (_people), and each one after the first adds PER_PLAYER. */
export const ALONE = 1.75;

/* Pop Party. Balloons rise, hands pop them. The gentlest game in the set and
   the one a two-year-old can play without being told anything - so nothing
   in it punishes: no lives, nothing to avoid, only things to chase. */
export default {
  id:'pop-party', moods: ['move', 'versus'], unit: 'points', name:'Pop Party', stars:1, accent:color('fav.pink'), secs:ROUND,
  theme: 'spring',   /* its theme (ui/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  bestId: 'pop-party-harder',   /* the best score is shown at the end (0272), kept apart from the ones of the easier game before 0271 */
  /* The moves it uses, shown as pictures on the home screen. */
  moves: ['reach'],
  create(n){ return new PopParty(n); },
  /* the pacing checker's timeline of this round (src/games/pacing.js; `node tools/pacing-check.mjs pop-party`), made from the same schedule the game runs */
  timeline(){ return timeline(); }
};

/* Size classes rather than a continuous range, so a child can learn that the
   little ones are worth chasing. The first is a rare teeny one, a fifth of an
   ordinary balloon. Radius is a fraction of screen height; rise is screen
   heights per second. */
export const SIZES = [
  { w:0.05, r:[0.011, 0.014], rise:[0.13, 0.18], worth:10 },
  { w:0.20, r:[0.034, 0.046], rise:[0.16, 0.23], worth:3 },
  { w:0.45, r:[0.056, 0.076], rise:[0.11, 0.17], worth:1 },
  { w:0.30, r:[0.088, 0.125], rise:[0.07, 0.11], worth:6 }
];
/* The big ones (the last size) are tough (the owner, 2026-12-29): this many separate hits, each one a boing that swells the balloon and knocks it away. */
export const BIG_HITS = 3, BIG_SWELL = 0.09;
const KNOCK = 0.7;

/* Big enough to cover a quarter of a 16:9 screen: this balloon shape has an
   area of 2.46 r², which is a quarter of the screen at r = 0.425 - about 85%
   of the screen height, top to bottom. */
export const GIANT_R = 0.425;
/* Something that size would pop the instant any hand reached it, before
   anyone had seen it. Instead it takes slaps - separate ones, so a hand
   resting on it counts once - each one answered with a wobble and a boing
   a step higher. However many it gets, it cannot pop until the whole
   balloon is on screen, and once it is, it slows to hover there a while.
   Each player after the first makes it GIANT_MORE slaps tougher (0271). */
export const GIANT_SLAPS = 8, GIANT_MORE = 3;
/* ...and every slap shows: the giant swells this much more (a share of its size) with each one, up to GIANT_SLAPS, and quivers harder,
   so a child can see it getting ready to burst (the playtest, 2026-12-16: with only the boing to tell them, the giant often floated off) */
export const GIANT_SWELL = 0.025;
/* Fully on screen this long (seconds) with nobody popping it, the giant floats up and away, so it never hangs about for the rest of
   the round (owner, 2026-12-01). It rises GIANT_AWAY times its normal speed as it goes; it can still be popped on the way. */
export const GIANT_STAY = 10;
export const GIANT_AWAY = 3;

/* Teeny balloons are tiny to look at but not to catch: a hand that lands
   anywhere near one counts. */
const MIN_REACH = 0.04;

/* One shared sky, but it rises to meet everyone: a balloon slows to a hover where a player can reach it (inside their reach band,
   and within a step of where they stand), and once it is above the top of the tallest player's reach it's off - a child alone doesn't
   watch balloons float up where they can't go, and a grown-up isn't left with the balloons nobody short could get. The numbers are
   how fast a balloon rises then (1 is its own speed) and how near sideways counts as a step (screen widths). */
export const HOVER = 0.3, AWAY = 12, APPROACH = 10, STEP_X = 0.45;
/* ...but only in the upper part of the band (0 the top, 1 the knees): lower than that is a stoop, and a short player's stooping
   would be a tall player's hovering - balloons wait where they're a reach, not where they're a bend */
export const COMFY = 0.6;
/* ...and it only waits so long (the owner, 2026-12-29: balloons "can float away without being popped"): STAY seconds in reach, down to STAY_END by the end
   of the round, and then it floats up and away at LEAVE times its own speed. It can still be popped on the way. */
export const STAY = 4, STAY_END = 2.5, LEAVE = 3;
/* ...and never up beside the clock and the faces (screen heights from the top): a balloon that high floats on out */
const CLOCK_Y = 0.18;
/* ...and balloons come up to that part at speed, but slow down in good time: this far (screen heights) of ordinary speed before it */
export const RUNWAY = 0.1;
/* Where new balloons come up: this share of them next to a player (the rest anywhere), within this far of them (screen widths) */
export const NEAR = 0.9, NEAR_X = 0.3;
/* lanes: a new balloon keeps clear (its width and the other's, plus LANE_PAD screen widths) of every balloon still below LANE_Y (screen heights
   from the top: coming up, or hovering in reach), trying LANE_TRIES places */
const LANE_Y = 0.25, LANE_PAD = 0.03, LANE_TRIES = 8;
/* two balloons closer than this share of their two sizes (centre to centre) bump apart, this briskly (a crowded sky needs quick elbows, 0247) */
const BUMP = 0.9, PUSH = 14;
/* ...and how strongly they come up by whoever is behind (0: not at all; 1: a player with none gets twice the share of one on the average) */
export const FAIR = 6;
/* ...a balloon for a player who's behind comes up this far (screen widths) away from a leader within LEADER_X of them */
export const AWAY_X = 0.1, LEADER_X = 0.25;

/* Slicing (the owner, 2026-12-26: Fruit Ninja has "a lot more oomph"). A hand touches everything on its way between two frames, so a quick swipe never
   skips a balloon; faster than SLICE (screen heights a second) it cuts the balloon in two along the swipe, and a slower touch pops it as ever, for the
   same points. A jump of more than LEAP (screen heights) in one frame is the camera finding the hand again, not a swipe. */
export const SLICE = 1.1, LEAP = 0.4;
/* SWEEP or more balloons in one swipe (each within SWEEP_GAP seconds of the one before) earn a point more for each. */
export const SWEEP = 3, SWEEP_GAP = 0.2;
/* a pop blows the balloons within SHOVE_R (screen heights) away, at up to SHOVE screen heights a second, so the next one has to be chased */
const SHOVE_R = 0.3, SHOVE = 1.6;

const tri = (x) => { const f = x - Math.floor(x); return f < 0.5 ? f * 4 - 1 : 3 - f * 4; };

/* How a balloon wanders on its way up, as a sideways and vertical offset at a
   given age. The rise itself is applied separately so the difficulty ramp
   speeds every pattern up alike. */
export const MOTIONS = {
  float:  { w:0.32, at:(b, a) => [Math.sin(a * b.f + b.ph) * 0.03, 0] },
  zigzag: { w:0.18, at:(b, a) => [tri(a * b.f * 0.35 + b.ph) * 0.08, 0] },
  loop:   { w:0.16, at:(b, a) => [Math.cos(a * b.f + b.ph) * 0.05, Math.sin(a * b.f + b.ph) * 0.045] },
  /* Surges and hangs: the vertical swing nearly cancels the rise at its
     slowest, which is the moment a toddler catches up with it. */
  bob:    { w:0.16, at:(b, a) => [Math.sin(a * 0.9 + b.ph) * 0.02, Math.sin(a * b.f * 1.3 + b.ph) * 0.05] },
  drift:  { w:0.18, at:(b, a) => [b.dir * a * 0.045 + Math.sin(a * b.f + b.ph) * 0.015, 0] }
};

/* Decisions 0110 and 0111: a balloon is never in a player colour (and so never purple): it is the game's own glossy balloon in one of three object colours (orange, teal, scarlet; no cocoa, 0203) with a white
   pattern or a two-tone cap for variety (balloon-look.js). Each balloon carries its `look`; the pieces that fly out of it, its flower and its confetti are in the colours of that look. */
const bitCol = (look) => lookBit(look);

/* Popping the giant slows the world to this fraction for SLOW_SECS. */
export const SLOW = 0.3, SLOW_SECS = 5;

/* The parade: a line of balloons in rainbow order marching across the sky,
   worth a bonus to whoever pops every one. */
export const PARADE_N = 12, PARADE_BONUS = 20;
/* the looks of the parade, head to tail: the three colours in turn, each pattern in turn, so no two neighbours match */
export const PARADE_LOOKS = Array.from({ length: PARADE_N }, (_, i) => lookFor(i % 3 + 3 * (1 + i % 6)));
const PARADE_SPEED = 0.16, PARADE_GAP = 0.075;

/* A balloon animal walks across the lower sky; one touch pops it, part by
   part, face last. */
export const ANIMAL_WORTH = 15;
const ANIMAL_SOUNDS = { dog: 'bark', giraffe: 'squeak', elephant: 'toot' };
const STR_N = 7;
const STR_GIVE = 1.15;   /* the most a piece of a balloon's string may stretch, as a share of its length */

function pick(table){
  let r = Math.random() * table.reduce((s, e) => s + e.w, 0);
  for (const e of table){ r -= e.w; if (r <= 0) return e; }
  return table[table.length - 1];
}
const rand = ([a, b]) => a + Math.random() * (b - a);

let blob = null;
export class PopParty {
  constructor(players){
    this.k = tuned('pop-party');           /* (the owner's tuning sliders, Settings > Tuning: read once a round; the defaults are the numbers this file always had) */
    this.players = players;
    const each = (v) => Array.from({ length: MAX_PLAYERS }, () => v);
    this.score = each(0);
    this.combo = each(0);
    this.comboT = each(0);
    this.balloons = [];
    this.fx = [];
    this.j = new Juice();
    this.t = 0; this.spawn = 0; this.wind = 0; this.over = false;
    /* The breeze: a few slow waves at their own speeds and strengths, different
       every round, so it drifts and never sweeps back and forth in a pattern. */
    this.waves = Array.from({ length: 4 }, (_, k) => ({ f: 0.04 + Math.random() * 0.16 + k * 0.03, ph: Math.random() * 6.2832, a: 0.4 + Math.random() * 0.6 }));
    this.slowT = 0; this.scale = 1;
    this.reach = reaches(MAX_PLAYERS);
    this.parade = null; this.animal = null;
    this.events = planEvents();
    /* when the next 'reach' beats are due to come up (see BEATS) */
    this.beats = BEATS.map(t => t - BEAT.lead);
    this.scene = new Scene();
    /* the beat: `bt` is what the drawing reads (all zero with beat motion off); balloons that are ready wait in `waiting` for the next beat */
    this.beatOn = !reducedMotion();
    this.bt = { on: false, n: 0, pulse: 0, accent: 0 };
    this.waiting = []; this.lastBeat = beatAt(0, SONG).beat; this.jfx = null; this.endDone = false;
    this.avatars = new Avatars();
    this.avatars.feel.trail = blade;
    this.hands = new Map();                /* each hand's place last frame and the swipe it is in: { x, y, n, t, bx, by } */
    this.hs = createHitStop({ enabled: this.beatOn });
    this.fin = null;
  }

  step(dt, W, H){
    this.t += dt;
    this.onBeat = false;
    if (this.beatOn) this._onBeat(W, H);
    if (this.jfx) this.jfx.step(dt);

    /* Slow motion stretches the world, not the round: balloons, animals, the
       spawner and the effects run on scaled time while the clock and the
       storm keep real time. Eased in and out so it reads as slowing down
       rather than a jump. */
    if (this.slowT > 0){
      this.slowT = Math.max(0, this.slowT - dt);
      if (!this.slowT) sfx.speedup();
    }
    this.scale += ((this.slowT > 0 ? SLOW : 1) - this.scale) * Math.min(1, dt * 4);
    const sdt = this.hs.step(dt) * this.scale;
    this.j.step(sdt);

    for (const e of this.events){
      if (e.done || this.t < e.at) continue;
      /* One animal at a time: a second waits for the first to leave. */
      if (ANIMALS[e.kind] && this.animal){
        e.at += 3;
        if (e.at > FINALE - 10) e.done = true;   /* too late now; skip it */
        continue;
      }
      e.done = true;
      if (e.kind === 'parade') this._parade();
      else if (e.kind === 'giant') this._enter(this._giant(), true);
      else if (e.kind === 'rainbow') this._enter(this._rainbow());
      else if (ANIMALS[e.kind]) this._animal(e.kind);
    }

    /* The sky fills up as the round goes: a couple of balloons to start, so
       the first seconds are about learning to reach, building to a dozen,
       then a storm for the last ten seconds so the end feels like the end. */
    const storm = this.t >= FINALE;
    /* No words for anything: the balloon storm starts with confetti
       showering down from the top of the screen. */
    if (storm && this.t - dt < FINALE){
      for (let k = 0; k < 6; k++) this._confetti(W * (0.1 + k * 0.16), H * 0.02, H);
      sfx.combo(2);
    }
    /* A parade wants the sky to itself, near enough: a few balloons for each player beside it (with four in all, a family of four waited up to 8 s for a point). */
    const want0 = this.parade && this._paradeOn() ? Math.min(this.target(), 4 * this._people()) : this.target();
    const want = this.k.count === 1 ? want0 : Math.max(1, Math.round(want0 * this.k.count));
    const ramp = 1 + Math.min(1, this.t / FINALE) * 0.3 + (storm ? 0.25 : 0);
    const alive = this.balloons.filter(b => !b.giant && !b.parade).length + this.waiting.filter(b => !b.giant).length;
    /* The beat: on schedule a fresh balloon comes up beside a player, so something asks for a reach every few seconds (unless the sky is already full of them). */
    while (this.beats.length && this.t >= this.beats[0]){ this.beats.shift(); if (alive < want) this._enter(this._beat()); }
    this.spawn -= sdt;
    if (this.spawn <= 0 && alive < want){
      this.spawn = (storm ? 0.18 : 0.5) / (MORE * (ALONE + PER_PLAYER * (this._people() - 1)));
      if (want >= 7 && alive + 4 <= want + 1 && Math.random() < 0.1) this._bunch();
      else this._enter(this._make());
    }

    this._release();

    this.wind = this._breeze(this.t);
    this.scene.step(dt, {
      beat: this.bt,
      t: this.t, p: this.t / FINALE, storm: storm, wind: this.wind,
      joy: Math.max(0, Math.min(1, (Math.max(...this.combo) - 2) / 6)),
      look: this._look(), rainbow: this._paradeOn()
    });
    const lift = ramp;
    for (let i = 0; i < this.players; i++){ const p = pose.players[i]; if (p && p.present) this.reach[i].step(dt, p, pose.mouse.active); }
    for (const b of this.balloons){
      b.age += sdt;
      if (b.wob) b.wob *= Math.pow(0.03, dt);
      if (b.parade){
        const { dir, idx } = b.parade, wave = b.age * 2.4 - idx * 0.55;
        b.x = b.x0 + dir * PARADE_SPEED * b.age;
        b.y = b.by + Math.sin(wave) * 0.05;
        b.tilt = Math.cos(wave) * 0.12;
        this._string(b, W, H);
        continue;
      }
      if (b.giant){
        /* slapped enough on its way up: it bursts the moment all of it is on screen, for whoever slapped it last */
        if (b.slaps >= b.need && this._giantUp(b) && !b.dead){ this._hit(b, b.by_ ?? 0, W, H); continue; }
        if (this._giantUp(b)) b.upT += sdt;
        const want = b.upT >= GIANT_STAY ? GIANT_AWAY : this._giantUp(b) ? 0.45 : 1;
        /* (leaving, it speeds up gently rather than shooting off) */
        b.sp = want > b.sp ? b.sp + (want - b.sp) * Math.min(1, dt * 1.5) : want;
      }
      else { const want = this._rise(b); if (want === HOVER) b.upT += sdt; b.sp += (want - b.sp) * Math.min(1, dt * (want < b.sp ? 10 : 4)); }
      b.by -= b.rise * lift * sdt * b.sp * this.k.rise;
      b.wx += this.wind * sdt;
      if (b.kx || b.ky){ const k = Math.pow(0.004, sdt); b.wx += b.kx * sdt * H / W; b.by += b.ky * sdt; b.kx *= k; b.ky *= k; }
      const [ox, oy] = MOTIONS[b.motion].at(b, b.age);
      const nx = clamp(b.x0 + ox + b.wx, 0.04, 0.96);
      const vx = b.x == null ? 0 : (nx - b.x) / Math.max(sdt, 1e-3);
      b.x = nx; b.y = b.by + oy;
      /* Leans into its own sideways motion, eased so it sways rather than
         snaps. */
      b.tilt += (clamp(vx * 2.4, -0.4, 0.4) - b.tilt) * Math.min(1, dt * 5);
      this._string(b, W, H);
      if (b.kind === 'rainbow' && Math.random() < dt * 14) this._spark(b.x * W, b.y * H, b.r * H);
    }

    this._bump(sdt, W / H);

    for (let i = 0; i < this.comboT.length; i++) this.comboT[i] = Math.max(0, this.comboT[i] - dt);
    this._stepAnimal(sdt, W, H);

    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      if (!p.present) continue;
      /* The mouse drives both hands at once; counting both would make every
         touch on the giant a double slap. */
      const hands = pose.mouse.active ? [p.hands.right] : [p.hands.left, p.hands.right];
      for (const hand of hands){
        const key = hand === p.hands.left ? i * 2 : i * 2 + 1;
        const sw = this._swipe(key, i, hand, dt, W, H);
        for (const b of this.balloons){
          if (b.dead) continue;
          const d = pathDist(b, sw, hand, W / H);
          if (this._need(b) > 1){
            if (d < b.r * (b.giant ? 0.85 : 1)){
              if (!b.inside.has(key)){ b.inside.add(key); this._slap(b, i, W, H, sw, hand); }
            } else b.inside.delete(key);
          } else if (d < Math.max(b.r, MIN_REACH)){
            if (sw.cut != null){ if (!sw.n++) sfx.slash(); sw.t = SWEEP_GAP; sw.bx = b.x; sw.by = b.y; if (sw.n === SWEEP) this.hs.trigger(60); }
            this._hit(b, i, W, H, sw.cut);
          }
        }
        sw.x = hand.x; sw.y = hand.y;
        const an = this.animal;
        if (an && an.popT < 0 && touches(an, hand.x, hand.y, W, H)) this._hitAnimal(i, W, H);
      }
    }

    this.balloons = this.balloons.filter(b => {
      if (b.dead) return false;
      if (b.parade){
        const gone = b.parade.dir > 0 ? b.x > 1.15 : b.x < -0.15;
        if (gone) this.parade.escaped++;
        return !gone;
      }
      /* (the giant, once its bottom edge is past the top of the screen: gone) */
      if (b.giant) return b.y + b.r > -0.02;
      return b.y > -0.2 - b.r * 3;
    });
    this._stepFx(sdt, H);
    /* where a hand can pop something (the drawn hand leans toward the nearest; what pops is still the hand itself) */
    this.avatars.targets(this.balloons.filter(b => !b.dead && !b.giant && b.y > -0.05 && b.y < 1.05).map(b => ({ x: b.x, y: b.y, r: b.r })));
    this.avatars.step(dt, this.players, this.combo.map((c, i) => this.comboT[i] > 0 ? (c >= 10 ? 2 : c >= 5 ? 1 : 0) : 0));
  }

  /* A balloon that is ready to come up. With the beat on it waits for the next beat of the song (at most one beat, a half second) and starts
     rising then; its place in the schedule is unchanged (it counts as alive from the moment it is made, so the sky holds no more than before). */
  _enter(b, front = false){
    if (!this.beatOn){ if (front) this.balloons.unshift(b); else this.balloons.push(b); return; }
    b.wanted = this.t; b.front = front;
    this.waiting.push(b);
  }

  /* The beat's own work, once a step: the numbers the drawing reads, the waiting balloons let go on a beat, the party poppers on the last
     section's downbeats, and the end celebration on the song's last big hit. */
  _onBeat(W, H){
    const bs = beatAt(this.t, SONG), bt = this.bt, p = pulseOf(bs.phase);
    bt.on = true; bt.n = bs.n; bt.pulse = p; bt.accent = p * (bs.downbeat ? 1 : SOFT);
    if (bs.beat > this.lastBeat){
      this.lastBeat = bs.beat; this.onBeat = true;
      if (bs.downbeat && this.t >= FINALE && this.t < ROUND){
        const f = this._jfx(H);
        f.confetti(W * 0.04, H * 0.97, 7, 0.55); f.confetti(W * 0.96, H * 0.97, 7, 0.55);
      }
    }
    if (!this.endDone && this.t >= SONG.lastHit){
      this.endDone = true;
      const f = this._jfx(H);
      for (const x of [0.12, 0.38, 0.62, 0.88]){ f.confetti(W * x, H * 0.97, 22, 0.7); f.sparkle(W * x, H * 0.45, 'touch.sunflower', 10); }
    }
  }
  /* a beat fell in this step: the balloons that were waiting come up now (called after this step's new ones are made, so they go too) */
  _release(){
    if (!this.onBeat) return;
    for (const b of this.waiting){ b.born = this.t; if (b.front) this.balloons.unshift(b); else this.balloons.push(b); }
    this.waiting.length = 0;
  }
  _jfx(H){ return this.jfx || (this.jfx = createFx({ scale: H / 1080, seed: 7, reduced: false })); }

  _make(x0){
    const size = pick(SIZES);
    const motion = pick(Object.entries(MOTIONS).map(([k, m]) => ({ k, w: m.w }))).k;
    const rainbow = Math.random() < 0.08;
    const dir = Math.random() < 0.5 ? -1 : 1;
    /* Drifters start on the side they drift away from, so they cross the
       screen instead of piling into a wall. */
    const r = rand(size.r) * this.k.size;
    const x = x0 ?? this._clear(r, () => motion === 'drift'
      ? (dir > 0 ? 0.08 + Math.random() * 0.32 : 0.6 + Math.random() * 0.32)
      : this._lane());
    return {
      x0: x, x: null, wx: 0, by: 1.15 + Math.random() * 0.05, y: 1.2, tilt: 0,
      r, rise: rand(size.rise), worth: rainbow ? 5 : size.worth,
      look: randomLook(),
      motion, dir, f: 1.2 + Math.random() * 1.4, ph: Math.random() * 6.28,
      kind: rainbow ? 'rainbow' : 'normal', age: 0, dead: false, str: [], sp: 1, slaps: 0, inside: new Set(), upT: 0
    };
  }

  /* a place across the screen for a new balloon of radius r, from where(): one that keeps it out of the lane of a balloon still coming up
     or hovering where hands reach, so two never rise or hover one on top of the other (the layout check, 2026-12-17: two balloons rose
     stacked). A few tries; if the sky is too full for any clear lane, the clearest one. */
  _clear(r, where){
    const low = [...this.balloons, ...this.waiting].filter(b => !b.dead && !b.giant && !b.parade && (b.y == null || b.y > LANE_Y));
    let best = null, bestGap = -Infinity;
    for (let k = 0; k < LANE_TRIES; k++){
      const x = where();
      let gap = Infinity;
      for (const b of low) gap = Math.min(gap, Math.abs(x - (b.x ?? b.x0)) - ((r + b.r) * 9 / 16 + LANE_PAD));
      if (gap >= 0) return x;
      if (gap > bestGap){ bestGap = gap; best = x; }
    }
    return best;
  }

  /* Balloons that drift into each other bump apart, so two never sit one on top of the other (the layout check, 2026-12-17: a drifter
     hovering in reach slid into a zigzagger and the two hung there piled up; the parade marched through hovering ones). Each pair closer than BUMP of their two sizes is eased apart,
     sideways through the breeze offset and up or down through the height it rides at. */
  _bump(sdt, aspect){
    const bs = this.balloons.filter(b => !b.dead && !b.giant && b.x != null && b.y < 1.05);
    for (let i = 0; i < bs.length; i++) for (let k = i + 1; k < bs.length; k++){
      const a = bs[i], b = bs[k], dx = (b.x - a.x) * aspect, dy = b.y - a.y, d = Math.hypot(dx, dy), want = (a.r + b.r) * BUMP;
      if (d >= want) continue;
      if (a.parade && b.parade) continue;
      /* (the parade keeps its step: a balloon in its way is the one that moves, all the way) */
      const share = a.parade || b.parade ? 1 : 0.5, push = (want - d) * Math.min(1, sdt * PUSH) * share;
      const ux = d > 1e-4 ? dx / d : (a.x < 0.5 ? 1 : -1), uy = d > 1e-4 ? dy / d : 0;
      if (!a.parade){ a.wx -= ux * push / aspect; a.by -= uy * push; }
      if (!b.parade){ b.wx += ux * push / aspect; b.by += uy * push; }
    }
  }

  /* a beat's balloon: an ordinary-sized one (never a teeny one), up beside a player; it is in reach about BEAT.lead seconds after it comes into view */
  _beat(){
    const b = this._make();
    return Object.assign(b, { r: rand(SIZES[2].r) * this.k.size, rise: rand([0.16, 0.2]), worth: 1, kind: 'normal', motion: 'float' });
  }

  /* the scheduled rainbow balloon: the one that changes colour and sparkles, a size that is easy to catch, and worth five */
  _rainbow(){
    const b = this._make();
    return Object.assign(b, { kind: 'rainbow', worth: 5, r: 0.07 * this.k.size, rise: 0.16, motion: 'float' });
  }

  /* how fast this balloon rises, as a share of its own speed: slowly where a player can reach it, quickly once it's gone over
     everyone's head, and as it is the rest of the way up */
  _rise(b){
    if (b.x == null) return 1;
    const off = b.upT >= STAY + (STAY_END - STAY) * Math.min(1, this.t / ROUND);
    let top = 9, near = null;
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i], r = this.reach[i];
      if (!p || !p.present || !r.ready) continue;
      top = Math.min(top, r.top);
      if (!near || Math.abs(b.x - r.x) < Math.abs(b.x - near.x)) near = r;
    }
    if (!near) return 1;
    if (off && b.y >= top - 0.02) return LEAVE;
    /* it waits for the player it's nearest, not for everyone who could get there */
    if (Math.abs(b.x - near.x) < STEP_X){
      if (b.y >= Math.max(near.top, CLOCK_Y) && b.y <= near.at(COMFY)) return HOVER;
      if (b.y > near.at(COMFY) + RUNWAY) return APPROACH;
      if (b.y > near.at(COMFY)) return 1;
    }
    return b.y < top - 0.02 ? AWAY : 1;
  }

  /* the parade marches at a height everyone can reach: a little under the top of the shortest player's reach */
  _paradeY(){
    let y = 0.38;
    for (let i = 0; i < this.players; i++){ const p = pose.players[i]; if (p && p.present && this.reach[i].ready) y = Math.max(y, this.reach[i].top + 0.08); }
    return Math.min(0.7, y);
  }

  /* where a new balloon comes up across the screen: usually by somebody, and by whoever has popped the fewest - so the sky doesn't
     go to the quickest hands (a child's, as often as not) and nobody is left with nothing but balloons that aren't theirs */
  _lane(){
    const near = [];
    for (let i = 0; i < this.players; i++){ const p = pose.players[i]; if (p && p.present && this.reach[i].ready) near.push(i); }
    if (!near.length || Math.random() > NEAR) return 0.08 + Math.random() * 0.84;
    const mean = near.reduce((s, i) => s + this.score[i], 0) / near.length;
    const w = near.map(i => clamp(1 + FAIR * (1 - this.score[i] / (mean + 5)), 0.05, 4));
    let r = Math.random() * w.reduce((s, v) => s + v, 0), k = 0;
    while (k < w.length - 1 && (r -= w[k]) > 0) k++;
    /* ...on the side away from anyone ahead of them who stands near, where those hands would have to walk to take it */
    const me = near[k], x = this.reach[me].x;
    let away = 0;
    for (const i of near) if (i !== me && this.score[i] > this.score[me] * 1.1 + 2 && Math.abs(this.reach[i].x - x) < LEADER_X) away += x >= this.reach[i].x ? 1 : -1;
    return clamp(x + (Math.random() - 0.5) * NEAR_X + Math.sign(away) * AWAY_X, 0.08, 0.92);
  }

  _breeze(t){
    let w = 0, tot = 0;
    for (const v of this.waves){ w += Math.sin(t * v.f + v.ph) * v.a; tot += v.a; }
    return (w / tot) * 0.007;
  }

  /* how many people are playing now: the ones the camera sees, of the places the round was made with (the shell makes every round with room
     for all of them, pose.cap, so `players` alone would give a child playing alone the sky of four) - at least one */
  _people(){
    let n = 0;
    for (let i = 0; i < this.players; i++){ const p = pose.players[i]; if (p && p.present) n++; }
    return Math.max(1, n);
  }

  target(){
    /* A few in the sky from the very start - enough that nobody pops them
       all - then a steady climb to a crowded sky by the storm (all of it MORE times the old 3, 16 and 24). */
    const k = MORE * (ALONE + PER_PLAYER * (this._people() - 1));
    if (this.t >= FINALE) return 24 * k;
    if (this.t < OPENING) return 3 * k;
    return (3 + 13 * (this.t - OPENING) / (FINALE - OPENING)) * k;
  }

  _giant(){
    const b = this._make(0.5 + (Math.random() - 0.5) * 0.2);
    Object.assign(b, { giant: true, kind: 'normal', look: { c: 3, p: 'stripes', c2: 0 }, r: GIANT_R, rise: 0.075, worth: 25,
                       motion: 'float', f: 0.5, by: 1.05 + GIANT_R,
                       wob: 0, need: GIANT_SLAPS + GIANT_MORE * (this._people() - 1) });
    return b;
  }

  /* how many separate hits pop it */
  _need(b){ return b.need ?? (b.r >= SIZES[3].r[0] * this.k.size ? BIG_HITS : 1); }

  /* The whole balloon on screen, bottom edge and all. */
  _giantUp(b){ return b.y != null && b.y + b.r <= 0.98; }

  _slap(b, who, W, H, sw, hand){
    b.slaps++; b.wob = 1; b.by_ = who;
    this.avatars.hit(b.x, b.y, who);
    const need = this._need(b);
    if (b.slaps >= need && (!b.giant || this._giantUp(b))) return this._hit(b, who, W, H, b.giant ? null : sw.cut);
    sfx.boing(Math.min(6, Math.ceil(b.slaps * 6 / need)));
    if (b.giant) this.j.kick(6);
    else {
      this.comboT[who] = Math.max(this.comboT[who], 1);      /* (a streak lives on through the hits) */
      const dx = (b.x - hand.x) * W / H, dy = b.y - hand.y, d = Math.hypot(dx, dy) || 1;
      b.kx = dx / d * KNOCK; b.ky = dy / d * KNOCK * 0.6;
    }
    this.fx.push({ k:'ring', x:b.x * W, y:b.y * H, r:b.r * H * 0.5, age:0, life:0.3 });
  }

  /* Every so often a bunch comes up together, close enough to sweep in one
     go - the moment that makes a room cheer. Four of one size, side by side and just touching (the layout check, 2026-12-17: they were
     any size 0.05 apart, so the big ones rose piled on each other). */
  _bunch(){
    const r = rand(SIZES[2].r) * this.k.size, gap = r * 2.1 * 9 / 16;
    const cx = this._clear(1.5 * gap * 16 / 9 + r, () => 0.2 + Math.random() * 0.6);
    for (let k = 0; k < 4; k++){
      const b = this._make(cx + (k - 1.5) * gap);
      b.motion = 'float'; b.r = r; b.by += k * 0.04; b.rise = 0.13; b.ph = k;
      this._enter(b);
    }
  }

  /* A short verlet rope hanging from the knot. It costs a few multiplies per
     balloon and is most of why they read as balloons rather than circles. */
  _string(b, W, H){
    const r = b.r * this._swell(b) * H;
    const ax = b.x * W - Math.sin(b.tilt) * r * 1.12;
    const ay = b.y * H + Math.cos(b.tilt) * r * 1.12;
    const seg = r * 0.42, pts = b.str;
    if (!pts.length) for (let i = 0; i < STR_N; i++) pts.push({ x:ax, y:ay + i * seg, px:ax, py:ay + i * seg });
    pts[0].x = pts[0].px = ax; pts[0].y = pts[0].py = ay;
    const g = 600 * (H / 1080) / 3600;
    for (let i = 1; i < pts.length; i++){
      const p = pts[i], vx = (p.x - p.px) * 0.94, vy = (p.y - p.py) * 0.94;
      p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + g;
    }
    for (let k = 0; k < 3; k++){
      for (let i = 1; i < pts.length; i++){
        const a = pts[i - 1], p = pts[i];
        const dx = p.x - a.x, dy = p.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - seg) / d;
        if (i === 1){ p.x -= dx * f; p.y -= dy * f; }
        else { a.x += dx * f * 0.5; a.y += dy * f * 0.5; p.x -= dx * f * 0.5; p.y -= dy * f * 0.5; }
      }
    }
    /* Three passes cannot pull a rope back after a big jump (a slow frame, a balloon leaping to the clamp): it stretched to almost four times
       its length and swung across the sky as a long straight line (the playtest, 2026-12-13). Walking down from the knot, no piece may be
       more than a little longer than it is, and a piece pulled back loses the speed it was flung with. */
    for (let i = 1; i < pts.length; i++){
      const a = pts[i - 1], p = pts[i], dx = p.x - a.x, dy = p.y - a.y, d = Math.hypot(dx, dy), most = seg * STR_GIVE;
      if (d <= most) continue;
      const nx = a.x + dx * most / d, ny = a.y + dy * most / d;
      p.px += nx - p.x; p.py += ny - p.y; p.x = nx; p.y = ny;
    }
  }
  /* This hand's swipe, up to date for this frame: where the hand came from (px, py) and the angle it is cutting at (null: too slow to cut).
     A swipe that has met nothing for SWEEP_GAP is over, and pays its bonus. */
  _swipe(key, who, hand, dt, W, H){
    let s = this.hands.get(key);
    if (!s) this.hands.set(key, s = { x: hand.x, y: hand.y, n: 0, t: 0 });
    const dx = (hand.x - s.x) * W / H, dy = hand.y - s.y, d = Math.hypot(dx, dy), leap = d > LEAP;
    s.px = leap ? hand.x : s.x; s.py = leap ? hand.y : s.y;
    s.cut = !leap && d > SLICE * dt ? Math.atan2(dy, dx) : null;
    if (s.n && (s.t -= dt) <= 0){
      if (s.n >= SWEEP){
        this.score[who] += s.n;
        this.j.score(s.bx * W, s.by * H, s.n, { color: PLAYER_COLORS[who], level: s.n >= SWEEP * 2 ? 3 : 2 });
        sfx.sweep(s.n); this.j.kick(10);
      }
      s.n = 0;
    }
    return s;
  }
  /* The picture of a pop, the same in play and at the finish: a flash and a ring, drops and a splash of its colour that fades off the sky, and the balloon
     itself - in shreds, or in two halves flying apart when a hand cut it at the angle `cut`. The balloons around it are shoved and wobble. */
  _popFx(b, cols, W, H, cut = null, shards = 7){
    const x = b.x * W, y = b.y * H, r = b.r * H, u = H / 1080, fly = (k, n, from, speed, more) => {
      for (let i = 0; i < n; i++){
        const a = (i / n) * 6.2832 + Math.random() * 0.5, s = (speed + Math.random() * speed * 1.5) * u;
        this.fx.push({ k, x:x + Math.cos(a) * r * from, y:y + Math.sin(a) * r * from, vx:Math.cos(a) * s, vy:Math.sin(a) * s - 120 * u, rot:a, vr:(Math.random() - 0.5) * 18,
          col:cols[i % cols.length], age:0, life:0.5 + Math.random() * 0.3, ...more() });
      }
    };
    this.fx.push({ k:'ring', x, y, r, age:0, life:0.35 });
    if (this.beatOn && !b.giant) this.fx.push({ k:'splash', x, y, r:r * 1.15, rot:Math.random() * 6.28, col:cols[0], age:0, life:0.9 });
    fly('drop', 7, 0.6, 330, () => ({ s:r * (0.06 + Math.random() * 0.1) }));
    if (cut == null || b.giant) fly('shard', shards, 0.5, 180, () => ({ s:r * (0.16 + Math.random() * 0.17) }));
    else {
      this.fx.push({ k:'slash', x, y, r, rot:cut, age:0, life:0.2 });
      const vx = Math.cos(cut) * 260 * u, vy = Math.sin(cut) * 260 * u;       /* (both halves carry on the way the hand went, and part either side of the cut) */
      for (const side of [-1, 1]) this.fx.push({ k:'half', b, side, cut, x, y, r, rot:0, vr:side * (2 + Math.random() * 3),
        vx:vx - Math.sin(cut) * side * 380 * u, vy:vy + Math.cos(cut) * side * 380 * u - 200 * u, age:0, life:0.75 });
    }
    for (const o of this.balloons){
      if (o === b || o.dead || o.giant || o.parade || o.x == null) continue;
      const dx = o.x * W - x, dy = o.y * H - y, d = Math.hypot(dx, dy) || 1, k = 1 - d / (SHOVE_R * H);
      if (k > 0){ o.kx = dx / d * k * SHOVE; o.ky = dy / d * k * SHOVE; o.wob = Math.max(o.wob || 0, k); }
    }
  }
  _hit(b, who, W, H, cut = null){
    b.dead = true;
    this.avatars.hit(b.x, b.y, who);
    const px = b.x * W, py = b.y * H, r = b.r * H;
    const cols = b.kind === 'rainbow' ? objectColours() : [bitCol(b.look)];

    this.combo[who] = this.comboT[who] > 0 ? this.combo[who] + 1 : 1;
    this.comboT[who] = 1.3;
    const c = this.combo[who];
    const mult = c >= 10 ? 3 : c >= 5 ? 2 : 1;
    const pts = b.worth * mult;
    this.score[who] += pts;
    if (c === 5 || c === 10){ sfx.combo(mult - 1); this.avatars.burst(who, this.players); }

    /* Bigger balloons pop lower and heavier; the combo walks the pop up the
       scale the music is in, so a streak plays a tune. */
    const size = clamp((b.r - 0.04) / 0.058, 0, 1);
    sfx.burst(size, c - 1, cut != null);
    if (b.kind === 'rainbow'){ sfx.rainbow(); this.j.kick(12); }
    else if (size > 0.7) this.j.kick(5);

    this._popFx(b, cols, W, H, cut, 7 + Math.round(size * 6));
    this.scene.pop(b.x, cols[(Math.random() * cols.length) | 0]);
    if (b.kind === 'rainbow') this._confetti(px, py, H, cols);
    if (b.giant){
      for (let k = 0; k < 3; k++) this._confetti(px + (k - 1) * r * 0.6, py, H, objectColours());
      for (let k = 0; k < 6; k++) this.scene.pop(b.x + (k - 2.5) * 0.05, objectColours()[k % 3]);
      sfx.blast(); this.j.kick(34);
      this.slowT = SLOW_SECS;
      sfx.slowmo(); music.dream(SLOW_SECS);
      /* Slow ripples spreading out from where it burst. */
      for (let k = 0; k < 3; k++) this.fx.push({ k:'ripple', x:px, y:py, r:H * 0.05, age:-k * 0.35, life:2.2 });
    }
    if (b.str.length) this.fx.push({ k:'string', pts:b.str.map(p => ({ ...p })), age:0, life:0.9 });

    /* the points gained as a number only for the special ones (the giant, a rainbow balloon, a teeny one): an ordinary pop's +1/+3/+9 piled up
       into an unreadable heap in a streak (the playtest, 2026-12-16), and the pop itself is the reward. A combo is still a bigger, sparklier pop (0092). */
    if (b.giant || b.kind === 'rainbow' || b.worth >= 10) this.j.score(px, py, pts, { color: PLAYER_COLORS[who], level: mult });

    if (b.parade && ++this.parade.popped === this.parade.total){
      this.score[who] += PARADE_BONUS;
      this.j.score(px, py - H * 0.08, PARADE_BONUS, { color: PLAYER_COLORS[who], level: 2 });
      sfx.combo(3);
    }
  }

  _confetti(x, y, H, cols = objectColours()){
    for (let i = 0; i < 46; i++){
      const a = Math.random() * 6.2832, s = (150 + Math.random() * 520) * (H / 1080);
      this.fx.push({ k:'conf', x, y, vx:Math.cos(a) * s, vy:Math.sin(a) * s - 260,
        rot:Math.random() * 6, vr:(Math.random() - 0.5) * 14, w:H * 0.012, h:H * 0.006,
        col:cols[(Math.random() * cols.length) | 0], ph:Math.random() * 6, age:0, life:1.6 });
    }
  }

  _spark(x, y, r){
    const a = Math.random() * 6.2832, d = r * (0.9 + Math.random() * 0.6);
    this.fx.push({ k:'spark', x:x + Math.cos(a) * d, y:y + Math.sin(a) * d,
      s:r * (0.12 + Math.random() * 0.12), age:0, life:0.5 });
  }

  /* ---------- the finish (0087) ----------
     The clock hit 0: the shell calls finish() once, the song has stopped and "Finished!" is up. Every balloon still in the sky pops at once - the
     usual pop (ring, shards, confetti, a pop sound) but no score - staggered over BURST_SECS so it reads as a burst, not one frame. The shell then
     calls holdStep() each frame for the hold (nobody can pop or score now), and then each frame of the results stage behind the blur (0088: the meadow keeps moving).
     There is no bouquet outro any more (0088): a bunch's size would give the winner away; "Finished!" and its burst of balloons are Pop Party's moment. */
  finish(W, H){
    if (this.fin) return;
    const all = [...this.balloons, ...this.waiting].filter(b => !b.dead);
    this.waiting = [];
    this.fin = { t: 0, queue: all.map((b, i) => ({ b, at: all.length > 1 ? BURST_SECS * ((i * 0.618) % 1) : 0, k: i })).sort((x, y) => x.at - y.at) };
    this.bt.on = false; this.bt.pulse = this.bt.accent = 0;
    this._confetti(W * 0.5, H * 0.18, H);
  }
  holdStep(dt, W, H){
    if (!this.fin) this.finish(W, H);
    const f = this.fin;
    f.t += dt; this.t += dt;
    while (f.queue.length && f.queue[0].at <= f.t){ const { b, k } = f.queue.shift(); this._burst(b, k, W, H); }
    this.scene.step(dt, { t: this.t, p: 1, storm: false, wind: this.wind, joy: 1, look: this._look(), rainbow: true });
    this.j.step(dt); this._stepFx(dt, H); this._stepAnimal(dt, W, H);
    if (this.jfx) this.jfx.step(dt);
    this.avatars.step(dt, this.players);
    this.balloons = this.balloons.filter(b => !b.dead);
  }
  /* one balloon bursting at the finish: the pop's picture and sound, no points */
  _burst(b, k, W, H){
    b.dead = true;
    const px = b.x * W, py = b.y * H, r = b.r * H, cols = b.kind === 'rainbow' ? objectColours() : [bitCol(b.look)];
    if (k < 8) sfx.burst(clamp((b.r - 0.04) / 0.058, 0, 1), k);
    this._popFx(b, cols, W, H);
    this.scene.pop(b.x, cols[(Math.random() * cols.length) | 0]);
    if (b.str && b.str.length) this.fx.push({ k:'string', pts:b.str.map(p => ({ ...p })), age:0, life:0.9 });
    if (k % 3 === 0 || b.giant) this._confetti(px, py, H, cols);
  }

  _paradeOn(){ return this.balloons.some(b => b.parade); }

  /* Where the players stand, averaged, for the scene's parallax. */
  _look(){
    let sum = 0, n = 0;
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      if (p.present && p.centre){ sum += p.centre.x; n++; }
    }
    return n ? sum / n : 0.5;
  }

  _parade(){
    const dir = Math.random() < 0.5 ? 1 : -1;
    this.parade = { total: PARADE_N, popped: 0, escaped: 0 };
    for (let i = 0; i < PARADE_N; i++){
      const b = this._make();
      /* the three colours in turn, a pattern for each (0111, 0203) */
      Object.assign(b, { parade: { dir, idx: i }, kind: 'normal', r: 0.06, worth: 2, rise: 0,
        look: PARADE_LOOKS[i],
        x0: dir > 0 ? -0.06 - i * PARADE_GAP : 1.06 + i * PARADE_GAP, by: this._paradeY() });
      b.x = b.x0; b.y = b.by;
      this.balloons.push(b);
    }
    sfx.parade(); music.parade(PARADE_N * PARADE_GAP / PARADE_SPEED + 6);
  }

  _animal(kind){
    const def = ANIMALS[kind], dir = Math.random() < 0.5 ? 1 : -1;
    this.animal = { kind, dir, x: dir > 0 ? -0.25 : 1.25, age: 0, popT: -1, popped: 0,
                    y0: def.y0[0] + Math.random() * (def.y0[1] - def.y0[0]), y: def.y0[0],
                    colour: def.colours[(Math.random() * def.colours.length) | 0] };
    sfx[ANIMAL_SOUNDS[kind]]();
  }

  _stepAnimal(sdt, W, H){
    const an = this.animal;
    if (!an) return;
    const def = ANIMALS[an.kind];
    an.age += sdt;
    if (an.popT < 0){
      an.x += an.dir * def.speed * sdt;
      an.y = an.y0 - def.bob(an.age);
      if (an.dir > 0 ? an.x > 1.3 : an.x < -0.3) this.animal = null;
      return;
    }
    /* Popping runs through the parts one after another, face last. */
    an.popT += sdt;
    const parts = animalParts(an, W, H);
    while (an.popped < parts.length && an.popT >= an.popped * 0.08){
      const p = parts[an.popped];
      const mx = (p.a[0] + p.b[0]) / 2, my = (p.a[1] + p.b[1]) / 2;
      this.fx.push({ k:'ring', x:mx, y:my, r:p.w * 0.8, age:0, life:0.3 });
      for (let i = 0; i < 5; i++){
        const a = Math.random() * 6.2832, sp = (160 + Math.random() * 220) * (H / 1080);
        this.fx.push({ k:'shard', x:mx, y:my, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp - 120,
          rot:a, vr:(Math.random() - 0.5) * 18, s:p.w * 0.35, col:animalCol(an, p.far),
          age:0, life:0.6 });
      }
      sfx.burst(0.2, an.popped);
      an.popped++;
    }
    if (an.popped >= parts.length && an.popT > parts.length * 0.08 + 0.3) this.animal = null;
  }

  _hitAnimal(who, W, H){
    const an = this.animal;
    an.popT = 0;
    this.avatars.hit(an.x, an.y, who);
    this.score[who] += ANIMAL_WORTH;
    this.scene.pop(an.x, animalCol(an, false));
    sfx[ANIMAL_SOUNDS[an.kind]](); this.j.kick(10);
    this.j.score(an.x * W, an.y * H - H * 0.12, ANIMAL_WORTH, { color: PLAYER_COLORS[who], level: 2 });
  }

  _stepFx(dt, H){
    const g = 1400 * (H / 1080);
    for (const f of this.fx){
      f.age += dt;
      if (f.k === 'shard' || f.k === 'drop' || f.k === 'half'){ f.vy += g * dt; f.vx *= 0.985; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt; }
      else if (f.k === 'conf'){
        /* Confetti flutters: heavy drag, light gravity, a sideways wobble. */
        f.vx *= Math.pow(0.08, dt); f.vy = f.vy * Math.pow(0.08, dt) + g * 0.18 * dt;
        f.x += (f.vx + Math.sin(f.age * 9 + f.ph) * 40) * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
      }
      else if (f.k === 'string'){ for (const p of f.pts){ p.vy = (p.vy || 0) + g * 0.6 * dt; p.y += p.vy * dt; } }
    }
    this.fx = this.fx.filter(f => f.age < f.life);
  }

  draw(c, W, H){
    this.scene.drawBack(c, W, H);
    /* The children are only their hands, the glow orbs on top of everything: no Cubo (the owner, 2026-12-21, 0203). */
    const shook = this.j.applyShake(c);

    /* The meadow's grass and flowers go down first, and the balloons, their strings and the animal go on top of them: a balloon is
       always the top layer, so it never slips under a flower. */
    this.scene.drawFront(c, W, H);
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = alpha('shade.shadow', 0.55);
    c.lineWidth = Math.max(1.5, H * 0.0022);
    for (const b of this.balloons) this._shadow(c, b, W, H);
    for (const b of this.balloons) rope(c, b.str);
    /* (the splashes go over the giant and under everything else) */
    for (const b of this.balloons) if (b.giant) this._balloon(c, b, W, H);
    this._drawFx(c, H, SPLASH);
    for (const b of this.balloons) if (!b.giant) this._balloon(c, b, W, H, this.avatars.near(b.x, b.y, b.r));
    if (this.animal) drawAnimal(c, this.animal, W, H);
    this._drawFx(c, H, (f) => !SPLASH(f));
    this.j.draw(c, H);
    if (shook) c.restore();
    if (this.jfx) this.jfx.draw(c);
    this._drawSlow(c, W, H);
    /* The hands go on top of everything, so a child never loses them (and are gone behind the results stage, 0088: the children are on the stands). */
    this.avatars.drawMitts(c, W, H, this.players);
  }

  /* a soft shadow on the grass under a balloon: smaller and fainter the higher it floats, leaning away from the sun
     (one soft blob, painted once and stamped) */
  _shadow(c, b, W, H){
    if (blob === null){
      try { const cv = document.createElement('canvas'); cv.width = cv.height = 96; const x = cv.getContext('2d'), g = x.createRadialGradient(48, 48, 0, 48, 48, 48); g.addColorStop(0, alpha('shade.shadow', 1)); g.addColorStop(1, alpha('shade.shadow', 0)); x.fillStyle = g; x.fillRect(0, 0, 96, 96); blob = cv; }
      catch (e){ blob = false; }
    }
    if (!blob) return;
    const gy = H * 0.93, up = Math.max(0, Math.min(1, (gy - b.y * H) / (H * 0.9))), r = b.r * H * (1.5 - up * 0.6);
    c.globalAlpha = 0.5 - up * 0.28; c.drawImage(blob, b.x * W + b.r * H * (0.4 + up * 0.8) - r, gy - r * 0.22, r * 2, r * 0.44); c.globalAlpha = 1;
  }

  /* near: 0..1, how close a hand is - the balloon grows up to 8% and glows (only drawn so; what pops it is unchanged) */
  /* how much bigger than its size a balloon is drawn: only the giant, swelling a little with every slap (GIANT_SWELL); what touches it is unchanged */
  _swell(b){ return 1 + (b.giant ? GIANT_SWELL : BIG_SWELL) * Math.min(b.slaps || 0, this._need(b)); }

  _balloon(c, b, W, H, near = 0){
    const x = b.x * W, y = b.y * H, r = b.r * this._swell(b) * H;
    if (near > 0.01){
      const gl = c.createRadialGradient(x, y, r * 0.6, x, y, r * 2.1);
      gl.addColorStop(0, alpha('sky.sunGlow', 0.55 * near)); gl.addColorStop(1, alpha('sky.sunGlow', 0));
      c.fillStyle = gl; c.beginPath(); c.arc(x, y, r * 2.1, 0, 6.2832); c.fill();
    }
    /* A slow breath in the rubber, out of step between balloons. */
    const br = 1 + Math.sin(this.t * 2.6 + b.ph) * 0.018 + (b.wob ? Math.sin(this.t * 32) * 0.07 * b.wob : 0) + Math.sin(this.t * 2.6 + b.ph) * 0.03 + Math.sin(this.t * 5.3 + b.ph * 2) * 0.012;
    /* on the beat: a small squash (a little wider, a little shorter) and a tiny tilt either way, out of step between balloons */
    const bt = this.bt, sq = bt.on ? 0.028 * bt.accent : 0, wob = bt.on ? Math.sin(bt.n * Math.PI + b.ph) * 0.035 : 0;
    /* a giant that has been slapped quivers, harder with every slap, as if it could burst any moment */
    const shiver = b.slaps ? Math.sin(this.t * 41 + b.ph) * 0.036 * Math.min(1, b.slaps / this._need(b)) : 0;
    c.save(); c.translate(x, y); c.rotate(b.tilt + wob + shiver); c.scale(br * (1 + 0.08 * near) * (1 + sq), (2 - br) * (1 + 0.08 * near) * (1 - sq));

    /* (the knot, the body, its shading and shine, and its pattern: balloon-look.js; the rainbow one moves, so it is painted fresh, the others are stamped from a sprite. b.col: only the asset library
       sets it, to a palette name of an object colour) */
    this._skin(c, b, r, H);
    c.restore();

    if (b.r < SIZES[1].r[0]){
      const pulse = 0.5 + 0.5 * Math.sin(this.t * 6 + b.ph);
      c.strokeStyle = alpha('earth.snow', 0.45 + pulse * 0.4);
      c.lineWidth = Math.max(2, H * 0.003);
      c.beginPath(); c.arc(x, y, r * (2.2 + pulse * 0.6), 0, 6.2832); c.stroke();
    }
  }

  _skin(c, b, r, H){
    if (b.kind === 'rainbow') paintRainbow(c, r, this.t);
    else drawLook(c, r, b.col ? lookOfColour(b.col) : b.look, H);
  }

  _drawFx(c, H, which){
    for (const f of fxState.hidden ? [] : this.fx.filter(which)){
      const k = f.age / f.life;
      if (f.k === 'ring'){
        c.globalAlpha = 1 - k;
        c.strokeStyle = color('earth.snow'); c.lineWidth = Math.max(2, f.r * 0.18 * (1 - k));
        c.beginPath(); c.arc(f.x, f.y, f.r * (0.9 + k * 1.1), 0, 6.2832); c.stroke();
        if (k < 0.25){ c.fillStyle = color('earth.snow'); c.globalAlpha = (0.25 - k) * 2.4;
          c.beginPath(); c.arc(f.x, f.y, f.r * 0.8, 0, 6.2832); c.fill(); }
      } else if (f.k === 'shard'){
        c.globalAlpha = Math.min(1, (1 - k) * 2);
        c.save(); c.translate(f.x, f.y); c.rotate(f.rot);
        c.fillStyle = f.col;
        c.beginPath(); c.moveTo(-f.s, -f.s * 0.3); c.quadraticCurveTo(0, -f.s * 0.9, f.s, -f.s * 0.2);
        c.lineTo(f.s * 0.4, f.s * 0.5); c.closePath(); c.fill();
        c.restore();
      } else if (f.k === 'drop'){
        c.globalAlpha = Math.min(1, (1 - k) * 2);
        c.fillStyle = f.col; c.beginPath(); c.arc(f.x, f.y, f.s * (1 - k * 0.5), 0, 6.2832); c.fill();
      } else if (f.k === 'splash'){
        c.globalAlpha = 0.8 * Math.min(1, (1 - k) * 1.3);
        c.save(); c.translate(f.x, f.y + k * k * f.r * 0.5); c.rotate(f.rot); c.fillStyle = f.col; splash(c, f.r * Math.min(1, 0.5 + f.age * 7)); c.restore();
      } else if (f.k === 'slash'){
        c.globalAlpha = 1 - k;
        c.save(); c.translate(f.x, f.y); c.rotate(f.rot); c.fillStyle = color('earth.snow');
        c.beginPath(); c.ellipse(f.r * (k - 0.3), 0, f.r * (1.6 + k * 1.4), f.r * 0.13 * (1 - k), 0, 0, 6.2832); c.fill();
        c.restore();
      } else if (f.k === 'half'){
        c.globalAlpha = Math.min(1, (1 - k) * 2.5);
        c.save(); c.translate(f.x, f.y); c.rotate(f.rot + f.cut);
        c.beginPath(); c.rect(-f.r * 1.4, f.side < 0 ? -f.r * 1.4 : 0, f.r * 2.8, f.r * 1.4); c.clip();
        c.rotate(f.b.tilt - f.cut); this._skin(c, f.b, f.r, H);
        c.restore();
      } else if (f.k === 'conf'){
        c.globalAlpha = Math.min(1, (1 - k) * 3);
        c.save(); c.translate(f.x, f.y); c.rotate(f.rot); c.scale(1, Math.cos(f.age * 11 + f.ph));
        c.fillStyle = f.col; c.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);
        c.restore();
      } else if (f.k === 'spark'){
        c.globalAlpha = 1 - k;
        c.fillStyle = color('sky.sun');
        star(c, f.x, f.y - k * f.s * 3, f.s * (1 - k * 0.5));
      } else if (f.k === 'string'){
        c.globalAlpha = 1 - k;
        c.strokeStyle = alpha('shade.shadow', 0.55); c.lineWidth = Math.max(1.5, H * 0.0022);
        rope(c, f.pts);
      } else if (f.k === 'ripple' && f.age > 0){
        c.globalAlpha = 0.6 * (1 - k);
        c.strokeStyle = '#bfe8ff'; c.lineWidth = Math.max(3, H * 0.008 * (1 - k));
        c.beginPath(); c.arc(f.x, f.y, f.r + k * H * 0.9, 0, 6.2832); c.stroke();
      }
    }
    c.globalAlpha = 1;
  }

  /* A cool vignette, as strong as the slow-down is deep. */
  _drawSlow(c, W, H){
    const k = (1 - this.scale) / (1 - SLOW);
    if (k < 0.02) return;
    const g = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.05);
    g.addColorStop(0, `rgba(120,200,255,${0.1 * k})`);
    g.addColorStop(1, `rgba(50,100,210,${0.62 * k})`);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }

  /* Each player's score, a number beside their face in the corner (owner, 2026-12-01; it was faces only). The face goes grey while the camera
     can't see that player; the round plays on. */
  /* the move card: which move the card in the corner shows right now, or null for none (show it for the first few seconds, then get out of the way of the balloons) */
  card(){ return this.t < 8 ? 'reach' : null; }
  /* How to play (0091): the move and the words the round starts with (shown on the start screen, not again over the opening of play) */
  howTo(){ return { move: 'reach', text: 'Pop the balloons!', icon: 'balloon' }; }
  /* the world drifts behind How to play and Ready, Set, GO! (the round's own clock `t` does not move, nothing is popped, nothing scores) */
  startStep(dt){
    this.idleT = (this.idleT || 0) + dt;
    this.scene.step(dt, { t: this.idleT, p: 0, storm: false, wind: 0, joy: 0, look: this._look(), rainbow: false });
  }
  hud(){
    /* the score pills (face and number), and in the first seconds what to do (the shell eases the words away a few seconds after the start) */
    return { score: this.score, showLives: false, scoreStyle: 'face',
      words: { icon: 'balloon', text: 'Pop the balloons!', t: this.t } };
  }
  /* No pausing by gesture: reaching up with both hands is how you pop the
     high ones. The remote's Back still pauses it; stepping out of view
     doesn't (the round plays on). */
  pausable(){ return false; }

  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){
      if (!this.score[i] && !pose.players[i].present) continue;
      rows.push({ label: `Player ${i + 1}`, value: this.score[i], color: PLAYER_COLORS[i] });
    }
    return rows;
  }
  winner(){
    const played = this.score.slice(0, this.players).map((s, i) => i).filter(i => this.score[i] > 0 || pose.players[i].present);
    if (played.length < 2) return null;
    const top = Math.max(...played.map(i => this.score[i]));
    const best = played.filter(i => this.score[i] === top);
    return best.length > 1 ? -1 : best[0];
  }
  value(){ return Math.max(...this.score.slice(0, this.players)); }
}

/* THE SCHEDULE (0079, 0070, 0080). A 90-second round is planned, not rolled: every surprise has its time, so no stretch is ever more than 15 s
   without one. Randomness is only in WHERE things come up and WHICH animal walks past - never in whether. The times are the song's sections
   (`at(n)` above), so the game follows the song; this one list is the single source of truth: the game runs `planEvents()` from it, and
   `timeline()` (for the pacing checker) is made from it too.
     0:00  the hook: just balloons, nothing but reaching (the warm-up, the song's first section)
     0:14  "wave": a balloon animal walks across the lower sky
     0:26  "giant", ZONE 2 (noon), TWIST: a giant balloon rises (slap it again and again)
     0:38  "hook again": a rainbow balloon (changes colour, sparkles, worth 5)
     0:52  "sides", ZONE 3 (dusk), TWIST: the rainbow parade marches across
     1:04  "build": a second balloon animal
     1:18  "final hook", FINALE, TWIST: the balloon storm, with confetti (the sky fills); afterwards "Finished!" and the results stage (0088)
     1:28  a second rainbow balloon in the storm
   Surprises are 12-14 s apart (the first at 0:14, the last 2 s before the end); twists come every 26 s, with the sky turning from morning to dusk as each zone begins. */
export const SCHEDULE = [
  { at: at(1),  kind: 'animal' },
  { at: at(2),  kind: 'giant',   twist: true },
  { at: at(3),  kind: 'rainbow' },
  { at: at(4),  kind: 'parade',  twist: true },
  { at: at(5),  kind: 'animal' },
  { at: FINALE, kind: 'storm',   twist: true },
  { at: ROUND - 2, kind: 'rainbow' }
];
/* The places of the round: three skies of 26 s (morning, noon, dusk: the sky's own keyframes in pop-party-scene.js turn at about these times) and the storm for the last 12 s. */
export const ZONES = [
  { id: 'morning', t0: 0,      t1: at(2),  kind: 'zone',   energy: 'warm' },
  { id: 'noon',    t0: at(2),  t1: at(4),  kind: 'zone',   energy: 'build' },
  { id: 'dusk',    t0: at(4),  t1: FINALE, kind: 'zone',   energy: 'peak' },
  { id: 'storm',   t0: FINALE, t1: ROUND,  kind: 'finale', energy: 'finale' }
];
/* The beat: a fresh balloon comes up beside a player every BEAT.every seconds from BEAT.first, so something asks for a reach every 4 s
   (the balloons already in the sky are the main move itself and are not scheduled). It comes into view `lead` seconds before it is in reach:
   that is the cue (Pop Party has no spoken cue: the balloon rising into view is it). */
export const BEAT = { first: 16, every: 4, lead: 2 };
export const BEATS = [];
for (let t = BEAT.first; t <= ROUND - 2; t += BEAT.every) BEATS.push(t);

/* The animals come in a different order each round; everything else is where it is on the list. The balloon dog no longer comes
   (the owner's asset review, 2026-12-11: "Not now"); it stays in ANIMALS (the kit keeps its names), so the giraffe and the elephant
   take the two animal turns, in either order. */
export const RETIRED_ANIMALS = new Set(['dog']);
export function planEvents(){
  const pool = Object.keys(ANIMALS).filter(k => !RETIRED_ANIMALS.has(k)).map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  let i = 0;
  return SCHEDULE.filter(s => s.kind !== 'storm').map(s => ({ kind: s.kind === 'animal' ? pool[i++ % pool.length] : s.kind, at: s.at, done: false }));
}

/* The pacing checker's timeline (src/games/pacing.js, the short-round profile of 0079), made from the schedule above.
   Which kind is which: popping a balloon IS the main move (reach), so the sky's own balloons are not listed; each beat is an ASK of
   that move (kind 'action': a balloon comes up for you to reach, with its cue 2 s ahead). A balloon needs no new move, so none is
   'busy' - 'busy' is for things that keep players occupied without asking for a move, and nothing here is that. Every scheduled surprise
   (animal, giant, rainbow, parade, storm) is a 'surprise'. The celebration is the finale zone running to the end (then "Finished!" and the results stage). */
export function timeline(){
  const moments = [], cues = [];
  for (const t of BEATS){ moments.push({ t, move: 'reach', kind: 'action' }); cues.push({ t: t - BEAT.lead, move: 'reach' }); }
  for (const s of SCHEDULE) moments.push({ t: s.at, move: s.kind, kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'reach', extra: [] }, cues };
}

/* how near a hand came to a balloon on its way from (s.px, s.py) to where it is now, in screen heights */
function pathDist(b, s, hand, aspect){
  const ax = (s.px - b.x) * aspect, ay = s.py - b.y, dx = (hand.x - s.px) * aspect, dy = hand.y - s.py, l = dx * dx + dy * dy;
  const u = l ? clamp(-(ax * dx + ay * dy) / l, 0, 1) : 1;
  return Math.hypot(ax + dx * u, ay + dy * u);
}

/* a splash of paint, `r` its body: a blob with uneven arms and a few loose drops (the splashes go down behind the balloons) */
const SPLASH = (f) => f.k === 'splash';
const ARMS = [1.2, 0.85, 1.45, 0.95, 1.3, 0.8, 1.5, 1];
function splash(c, r){
  c.beginPath(); c.arc(0, 0, r * 0.75, 0, 6.2832);
  ARMS.forEach((d, i) => {
    const a = i * Math.PI / 4, x = Math.cos(a) * r, y = Math.sin(a) * r, s = r * (0.32 - d * 0.09);
    c.moveTo(x * d * 0.7 + s * 1.5, y * d * 0.7); c.arc(x * d * 0.7, y * d * 0.7, s * 1.5, 0, 6.2832);
    c.moveTo(x * d + s * 0.6, y * d); c.arc(x * d, y * d, s * 0.6, 0, 6.2832);
  });
  c.fill();
}

/* A quick hand's trail here is a blade: a ribbon in the player's colour with a white-hot middle, a point at the tail and widest at the hand. */
function blade(c, W, H, o, col){
  const k = clamp((o.speed - 0.5) / 0.8, 0, 1), n = o.trail.length;
  if (k < 0.02 || n < 3) return;
  const pts = o.trail.map(p => [p.x * W, p.y * H]);
  for (const [w, fill] of [[0.026, col], [0.012, color('earth.snow')]]){
    const edge = (side) => pts.map(([x, y], i) => {
      const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(n - 1, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1, h = side * w * H * k * i / (n - 1);
      return [x - (by - ay) / l * h, y + (bx - ax) / l * h];
    });
    c.fillStyle = fill; c.beginPath();
    for (const [x, y] of [...edge(1), ...edge(-1).reverse()]) c.lineTo(x, y);
    c.closePath(); c.fill();
  }
}

function rope(c, pts){
  if (pts.length < 2) return;
  c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++){
    const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
    c.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  const l = pts[pts.length - 1];
  c.lineTo(l.x, l.y); c.stroke();
}

function star(c, x, y, s){
  c.beginPath();
  for (let i = 0; i < 8; i++){
    const a = i * Math.PI / 4, d = i % 2 ? s * 0.32 : s;
    c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  c.closePath(); c.fill();
}

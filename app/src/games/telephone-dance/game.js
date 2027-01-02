/* Telephone Dance (LABS; its brief: docs/telephone-dance/README.md): the whisper game, danced (the owner, 2026-12-29). Everyone faces away from the TV. Cubo shows the first child a
   silly four-second dance, once; they turn to the room and dance it from memory, and the camera keeps what they did. The next child is called, turns round, and sees only THAT, danced
   by a Cubo in the last child's colour. After five turns everybody looks: every version side by side, a crown for the change that was the funniest, and a party dancing
   what is left of it. Nobody can lose: the family gets how much of what they saw they remembered, over all the turns.

   dance.js: the plan, the dances, reading a child, how alike two dances are. art.js: the drawing. The song is Glow Beats' Sky High, 120 bpm (audio/songs.js BORROWED). */
import { clamp, color, createFx, crew, CUBO_COLOUR, fxState, Juice, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, sfx, voice } from '../../../kit/index.js';
import { ROUND, PASSES, TURN, WATCH, READY, GO, DANCE, REVEAL, ROW, CROWN, PAIR, PARTY, CELEBRATE, PASSERS, PASS_AT, RATE, FRAMES, timeline, frame, at, mix, newDance, hipsOf, read, survived } from './dance.js';
import { scene, row, rows, dancer, ring, passer, words, topper } from './art.js';

const COLOUR = { sky: 'Blue', green: 'Green', yellow: 'Yellow', pink: 'Pink', purple: 'Purple' };
export const turnLine = (i) => { const n = COLOUR[crew.colourNames()[i]]; return n ? `${n}'s turn!` : 'Your turn!'; };
export const SEEN = 0.5;                /* a child must be in view this share of their dance for it to count; else the dance is passed on as it was */
const CROSS = 2.4, ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

export default {
  id: 'telephone-dance', name: 'Telephone Dance', moods: ['team', 'move'], unit: '% remembered', bestId: 'telephone-dance', stars: 1, accent: color('thing.orange'), secs: ROUND, noHands: true,
  previewFrom: 2.5,
  theme: 'summer', moves: ['dance'],
  create(n, o){ return new TelephoneDance(n, o); },
  timeline, cover
};

class TelephoneDance {
  constructor(players, { rnd } = {}){
    this.players = clamp(players || 1, 1, MAX_PLAYERS);
    this.versions = [{ who: -1, track: newDance(rnd) }];      /* Cubo's dance, then each child's: { who, track, kept: how much of the one before is in it } */
    this.kids = Array.from({ length: MAX_PLAYERS }, () => ({ f: null, home: null, seen: false }));
    this.order = []; this.who = -1; this.rec = null; this.funniest = 0; this.kept = 0;
    this.t = 0; this.idle = 0; this.over = false; this.place = 'summer'; this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null;
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present && !!p.lm; }
  get turn(){ return Math.min(PASSES - 1, Math.floor(this.t / TURN)); }
  get s(){ return this.t - this.turn * TURN; }                /* seconds into the turn */
  get dancing(){ return this.t < REVEAL && this.s >= GO; }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); const was = this.t; this.t += dt;
    this._read(dt); this._scene(dt, W, H);
    const on = (at) => was < at && this.t >= at, k = this.turn, t0 = k * TURN;
    if (this.rec && this.t >= this.rec.end) this._keep();
    if (this.t < REVEAL){
      if (this.who < 0 || on(t0)) this._call(k);
      if (on(t0 + PASS_AT)) ({ ball: sfx.boing, gull: sfx.chirp, crab: sfx.chitter, butterfly: sfx.chime })[PASSERS[k]]?.(1);
      for (const b of [0, 0.5]) if (on(t0 + READY + b)) sfx.readyBeep?.(b ? 2 : 1);
      if (on(t0 + GO)){ sfx.goHorn?.(); this.rec = { track: [], seen: 0, end: t0 + GO + DANCE }; }
      if (this.rec) this._record(this.t - t0 - GO);
    }
    if (on(REVEAL)){ sfx.fanfare?.(); this._confetti(20); }
    if (on(CROWN)){ sfx.crownLand?.(); sfx.cheer?.(); }
    if (on(PARTY)){ sfx.hooray?.(); this._confetti(30); }
    if (on(CELEBRATE)){ sfx.cheer?.(); this._confetti(40); }
    if (this.t >= ROUND) this.over = true;
  }

  /* ---------- the children ---------- */
  _read(dt){
    for (let i = 0; i < this.players; i++){
      const k = this.kids[i]; if (!this._here(i)){ k.live = false; continue; }
      const p = pose.players[i], lm = p.clm || p.lm, h = hipsOf(lm), first = !k.seen;
      if (first){ k.seen = true; this.order.push(i); this.order.sort((a, b) => pose.players[a].centre.x - pose.players[b].centre.x || a - b); }
      /* where they stand: followed closely until they dance, then left alone, so a jump, a crouch or a step can be seen */
      const free = !(this.dancing && i === this.who), ease = 1 - Math.exp(-dt / (this.t < PARTY ? 0.5 : 3));      /* (slowly in the party, so nobody wanders off) */
      k.home = !k.home || !k.live ? h : free ? { x: lerp(k.home.x, h.x, ease), y: lerp(k.home.y, h.y, ease), T: lerp(k.home.T, h.T, ease) } : k.home;
      k.f = read(lm, k.home, k.f || frame()); k.live = true;
    }
  }
  /* the next child, left to right as they stood, round and round; one who has gone is passed over */
  _call(k){
    const n = this.order.length, from = this.order.indexOf(this.who);
    this.who = Array.from({ length: n }, (_, j) => this.order[(from + 1 + j) % n]).find(i => this._here(i)) ?? (this.who < 0 ? 0 : this.who);
    sfx.boing?.(1); if (this.order.length > 1) voice.say(turnLine(this.who), 'nova');       /* (said aloud: they are facing away) */
  }
  _record(t){
    const k = this.kids[this.who], f = k.live && k.f, upto = Math.min(FRAMES, Math.floor(t * RATE) + 1);
    while (this.rec.track.length < upto){ this.rec.track.push(f || this.rec.track.at(-1) || frame()); if (f) this.rec.seen++; }
  }
  _keep(){
    this._record(DANCE);
    const { track, seen } = this.rec, last = this.versions.at(-1).track, ok = seen >= FRAMES * SEEN; this.rec = null;
    this.versions.push(ok ? { who: this.who, track, kept: survived(last, track) } : { who: this.who, track: last, kept: 1, skipped: true });
    if (this.versions.length <= PASSES) return;
    const mine = this.versions.filter(v => v.who >= 0 && !v.skipped);
    this.funniest = mine.length ? this.versions.indexOf(mine.reduce((a, b) => b.kept < a.kept ? b : a)) : 0;
    this.kept = mine.length ? Math.max(1, Math.round(mine.reduce((sum, v) => sum + v.kept, 0) / mine.length * 100)) : 0;      /* (not the last dance against Cubo's: after five turns that was 1% however well they did) */
  }

  /* ---------- everything that only moves the picture ---------- */
  _scene(dt, W = this.W, H = this.H){
    this.W = W; this.H = H; this.idle += dt; this.j.step(dt); this.fx ||= createFx({ scale: H / 1080, seed: 29 }); this.fx.step(dt);
  }
  _confetti(n){ for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(this.W * x, this.H * 0.3, n, 1.2); }
  startStep(dt, W, H){ this._read(dt); this._scene(dt, W, H); }
  holdStep(dt, W, H){ this.startStep(dt, W, H); }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    scene(c, W, H, this.idle, this.place);
    if (!fxState.hidePlayers){ if (this.t < REVEAL) this._drawTurn(c, W, H); else if (this.t < PAIR) this._drawRow(c, W, H); else if (this.t < PARTY) this._drawPair(c, W, H); else this._drawParty(c, W, H); }
    this.fx?.draw(c); this.j.draw(c, H);
  }
  _col(v){ return v.who < 0 ? CUBO_COLOUR : PLAYER_COLORS[v.who]; }
  /* a kept dance, over and over from `from` */
  _loop(v, from){ return at(v.track, Math.max(0, this.t - from) % DANCE); }
  _version(c, m, v, f){ ring(c, m, f, this._col(v)); return dancer(c, m, f, this._col(v)); }
  /* from one place to another, or up from below the picture (a: null) */
  _go(a, b, k){ a ||= { ...b, foot: this.H * 1.5 }; return Object.fromEntries(Object.keys(b).map(q => [q, lerp(a[q], b[q], k)])); }

  /* a turn: on the left whoever shows the dance, on the right the child it is for, who has the stage to themselves when they dance; they are next turn's shower, so they move over to the left */
  _drawTurn(c, W, H){
    const { s, turn: k } = this, [L, R] = row(W, H, 2, 0.18), mid = { ...L, x: W / 2 }, show = this.versions[Math.min(k, this.versions.length - 1)], kid = this.kids[Math.max(0, this.who)], col = PLAYER_COLORS[Math.max(0, this.who)];
    const away = ease((s - READY) / 0.8), to = ease(s / 0.8), from = k ? mid.x : -W * 0.2;
    const step = Math.sin(to * Math.PI) * 0.12 + Math.sin(away * Math.PI) * 0.12, still = mix(frame(), show.track[0], ease((s - WATCH + 0.4) / 0.4));
    if (away < 1){
      const f = s < WATCH ? still : at(show.track, s - WATCH), m = { ...L, x: lerp(lerp(from, L.x, to), -W * 0.2, away) };
      const head = this._version(c, m, show, { ...f, up: f.up + (s < WATCH || away ? step : 0) }); if (!k) topper(c, 'star', head, 1);      /* (the star is Cubo's: a child may be blue too) */
    }
    const me = { ...R, x: lerp(lerp(W * 1.2, R.x, ease((s - 0.5) / 0.8)), mid.x, away) };
    const f = kid.f || frame(), now = ease((s - READY) / 0.4) * ease((GO + 1 - s) / 0.3); ring(c, me, f, col, s >= GO ? 1 - (s - GO) / DANCE : null);
    const head = dancer(c, me, f, col); if (now > 0) topper(c, 'arrow', { ...head, y: head.y - Math.abs(Math.sin(s * Math.PI * 2)) * head.h * 0.15 }, now, col);      /* (you, now) */
    const u = (s - PASS_AT) / CROSS; if (u > 0 && u < 1) passer(c, W, H, PASSERS[k], u, this.t);
    if (this.order.length > 1 && s < WATCH) words(c, turnLine(this.who), W / 2, H * 0.13, H * 0.12, col, Math.min(ease(s / 0.35), ease((WATCH - s) / 0.3)));
  }
  /* the reveal: Cubo's dance and every child's after it, together */
  _drawRow(c, W, H){
    const drop = (from) => ease((this.t - from) / 0.4), last = this.versions.length - 1;
    rows(W, H, last + 1).forEach((m, i) => {
      const v = this.versions[i], from = i === last ? { ...row(W, H, 2, 0.18)[0], x: W / 2 } : null;      /* (the last one is still there from their dance) */
      const head = this._version(c, this._go(from, m, ease((this.t - REVEAL - (from ? 0 : i * 0.12)) / 0.4)), v, this._loop(v, ROW));
      if (!i) topper(c, 'star', head, drop(ROW)); else if (i === this.funniest) topper(c, 'crown', head, drop(CROWN - 0.4));
    });
  }
  /* the funniest change close up: what they saw, and what they made of it; the two step out of the row */
  _drawPair(c, W, H){
    const i = this.funniest, pair = i ? [i - 1, i] : [0], k = ease((this.t - PAIR) / 0.5), were = rows(W, H, this.versions.length);
    if (k < 1) were.forEach((m, n) => { if (!pair.includes(n)) this._version(c, this._go(null, m, 1 - k), this.versions[n], this._loop(this.versions[n], ROW)); });
    row(W, H, pair.length, 0.18).forEach((m, n) => { const v = this.versions[pair[n]], head = this._version(c, this._go(were[pair[n]], m, k), v, this._loop(v, PAIR + 0.5)); if (i && n) topper(c, 'crown', head, 1); });
  }
  /* everyone dances what is left of it, live, with the last version leading in the middle */
  _drawParty(c, W, H){
    const here = this.order.filter(i => this.kids[i].live), lead = Math.ceil(here.length / 2), all = [...here.slice(0, lead), -1, ...here.slice(lead)], v = this.versions.at(-1), k = (n) => ease((this.t - PARTY - n * 0.1) / 0.5);
    if (k(0) < 1){ const i = this.funniest, pair = i ? [i - 1, i] : [0]; row(W, H, pair.length, 0.18).forEach((m, n) => this._version(c, this._go(null, m, 1 - k(0)), this.versions[pair[n]], this._loop(this.versions[pair[n]], PAIR + 0.5))); }
    row(W, H, all.length, 0.17).forEach((m, n) => {
      const i = all[n], f = i < 0 ? this._loop(v, PARTY) : this.kids[i].f, head = this._version(c, this._go(null, m, k(n)), { who: i }, f); if (i < 0) topper(c, 'star', head, 1);
    });
  }

  /* ---------- the shell's side ---------- */
  howTo(){
    const steps = [{ move: 'back', text: 'Turn around, no peeking!', secs: 2.4 }, { move: 'watch', text: 'Your turn? Watch the dance!', secs: 4 }, { move: 'dance', text: 'Now dance it for the next player!', secs: 4 }].slice(this.players > 1 ? 0 : 1);      /* (alone there is nobody to turn away from) */
    return { ...steps[0], steps };
  }
  /* the loading screen's moments (0298): turn away while they come on, watch, and then dance it */
  teach(n){ this.t = [0.3, WATCH - 0.2, GO - 0.05].at(n - this.howTo().steps.length); return n > 0; }
  needs(i){ return this.dancing && i === this.who ? 'dance' : null; }
  hud(){ return { score: Array(MAX_PLAYERS).fill(0), scoreStyle: 'faces', showLives: false }; }
  pausable(){ return false; }        /* (both arms up is part of a dance; Back on the remote still pauses) */
  tally(){ return this.kids.flatMap((k, i) => k.seen ? [{ label: `Player ${i + 1}`, value: 0, color: PLAYER_COLORS[i], quiet: true }] : []); }
  winner(){ return null; }
  teamTotal(){ return this.kept; }
  summary(){ return this.kept ? `You remembered ${this.kept}% of what you saw!` : null; }
  value(){ return this.kept; }

  /* for the playtest rig: the frame child i should be in now (what they saw, from memory), or null */
  ask(i){ return this.t >= PARTY ? this._loop(this.versions.at(-1), PARTY) : this.dancing && i === this.who ? at(this.versions[this.turn].track, this.s - GO) : null; }
}

/* the cover: Cubo's dance passed along the beach, a little more wrong each time */
function cover(c, W, H){
  const kick = { armL: [-90, -90], armR: [90, 90], legL: [-45, -45] }, wide = W / H > 1.3;
  scene(c, W, H, 0);
  const line = [[CUBO_COLOUR, kick], [PLAYER_COLORS[1], { ...kick, armR: [140, 160], legL: [-30, -30], lean: 6 }], [PLAYER_COLORS[3], { armL: [-160, -150], armR: [60, 170], legR: [48, 40], lean: 14 }]];
  row(W, H, 3, wide ? 0.17 : 0.2).forEach((m, i) => { const f = frame(line[i][1]); ring(c, m, f, line[i][0]); const head = dancer(c, m, f, line[i][0]); if (!i) topper(c, 'star', head, 1); });
}

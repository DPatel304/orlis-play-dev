/* Starter Game: what the children do and why it is fun, in a sentence or two (its brief: docs/starter-game/README.md).
   Out of the starter (tools/new-game.mjs) it is already a whole game: stars drift down over each child, and a jump at the right moment catches one. Change it into yours. */
import { body, clamp, color, createFx, crew, drawTheme, Juice, JumpWatch, MAX_PLAYERS, PLAYER_COLORS, pose, sfx, shown } from '../../../kit/index.js';
import { cover, star } from './cover.js';

export const ROUND = 90, FALL = 2.4, EARLY = 0.5, FINALE = 75, CELEBRATE_AT = 88;
/* when each star arrives over the children's heads (worth: points; the last ones are gold) */
export const STARS = [];
for (let t = 4; t < CELEBRATE_AT - 1; t += t < 26 ? 4 : t < FINALE ? 3 : 2) STARS.push({ t, worth: t >= FINALE ? 2 : 1 });
const SURPRISES = [[12, 'chirp'], [24, 'whoosh'], [36, 'twinkle'], [48, 'chirp'], [60, 'whoosh'], [FINALE, 'fanfare'], [82, 'twinkle'], [CELEBRATE_AT, 'hooray']];

/* the round's plan, for the pacing rules (0070): node tools/pacing-check.mjs starter-game */
export function timeline(){
  return {
    secs: ROUND, short: true,
    zones: [['first', 0, 25, 'warm'], ['more', 25, 50, 'build'], ['quick', 50, FINALE, 'peak'], ['gold', FINALE, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...STARS.map(({ t }) => ({ t, move: 'jump', kind: 'action' })), ...SURPRISES.map(([t, move]) => ({ t, move: t === CELEBRATE_AT ? 'celebrate' : move, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'jump', extra: [] },
    cues: STARS.map(({ t }) => ({ t: t - 2, move: 'jump' }))
  };
}

export default {
  id: 'starter-game', name: 'Starter Game', moods: ['move'], unit: 'stars', stars: 1, accent: color('ui.gold'), secs: ROUND, noHands: true,
  theme: 'spring', moves: ['jump'], lab: true,
  cover,
  create(n){ return new StarterGame(n); },
  timeline
};

class StarterGame {
  constructor(players){
    this.players = clamp(players || 1, 1, MAX_PLAYERS);
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.score = each(() => 0); this.seen = each(() => false); this.hop = each(() => 9);      /* hop: seconds since the last jump */
    this.watch = new JumpWatch(); this.clicks = pose.mouse.clicks || 0;
    this.t = 0; this.idle = 0; this.next = 0; this.over = this.hidePlayers = false; this.W = 1920; this.H = 1080;
    this.got = new Set(); this.j = new Juice(); this.fx = null;
  }
  _here(i){ return i < this.players && !!pose.players[i]?.present; }
  _seats(){ const s = this.seen.flatMap((on, i) => on ? [i] : []); return s.length ? s : [0]; }
  /* each child's place across the screen, left to right */
  _x(i){ const s = this._seats(); return (s.indexOf(i) + 1) / (s.length + 1) * this.W; }

  /* one step of the round */
  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.t += dt;
    this._move(dt, W, H);
    for (const [t, sound] of SURPRISES) if (this.t >= t && this.t - dt < t){ sfx[sound]?.(); if (sound === 'hooray' || sound === 'fanfare') this.fx.confetti(W / 2, H * 0.3, 50, 1.4); }
    const star = STARS[this.next];
    if (star && this.t >= star.t - EARLY) for (const i of this._seats()) if (this.hop[i] < EARLY && !this.got.has(i)) this._catch(i, star);
    if (star && this.t >= star.t + 0.3){ this.next++; this.got.clear(); }
    if (this.t >= ROUND) this.over = true;
  }
  _catch(i, { worth }){
    this.got.add(i); this.score[i] += worth; sfx[worth > 1 ? 'gold' : 'twinkle']?.();
    this.j.score(this._x(i), this.H * 0.42, worth, { color: PLAYER_COLORS[i], level: worth }); this.fx.sparkle(this._x(i), this.H * 0.42, 'ui.gold', 12);
  }
  /* what moves the picture, before the round (behind How to play) and in it */
  _move(dt, W, H){
    this.W = W; this.H = H; this.fx ||= createFx({ scale: H / 1080, seed: 7 }); this.fx.step(dt); this.j.step(dt);
    const clicks = pose.mouse.clicks || 0, clicked = pose.mouse.active && clicks > this.clicks; this.clicks = clicks;      /* (a click is a jump, for testing with the mouse) */
    const up = this.watch.step(dt, pose.players, this.players);
    for (let i = 0; i < this.players; i++){ if (this._here(i)) this.seen[i] = true; this.hop[i] = clicked || up.includes(i) ? 0 : this.hop[i] + dt; }
  }
  startStep(dt, W, H){ this.idle += dt; this._move(dt, W, H); }

  draw(c, W, H){
    const t = this.t + this.idle, h = H * 0.32, foot = H * 0.93;
    drawTheme(c, W, H, 'spring', { t });
    for (const i of this._seats()){
      const x = this._x(i), lift = this.hop[i] < 0.6 ? Math.sin(Math.PI * this.hop[i] / 0.6) * H * 0.1 : 0;
      if (!this.hidePlayers && (shown(i) || !this.seen[i])) body(c, x, foot - lift, h, crew.lookOf(i), t + i, lift ? 'cheer' : 'stand');
      for (const s of STARS.slice(this.next, this.next + 2)){
        const u = 1 - (s.t - this.t) / FALL;
        if (u > 0 && !(s === STARS[this.next] && this.got.has(i))) star(c, x, H * (0.12 + 0.36 * Math.min(1, u)), H * (s.worth > 1 ? 0.06 : 0.045));
      }
    }
    this.fx?.draw(c); this.j.draw(c, H);
  }

  /* ---------- what the app asks: the lesson on the loading screen, the help for a child who is stuck, the scores ---------- */
  howTo(){ return { move: 'jump', text: 'Jump to catch the stars!', quiet: true, at: Math.max(0, 0.6 - ((STARS[this.next]?.t ?? 9) - this.t)) }; }
  needs(i){ return this.over || this.score[i] ? null : 'jump'; }
  hud(){ return { score: this.score, showLives: false }; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){ return null; }      /* (a team game; for a race give the winning seat, or -1 for a tie) */
  teamTotal(){ return this.score.reduce((a, b) => a + b, 0); }
  value(){ return this.teamTotal(); }
}

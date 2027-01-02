/* Sleepy Bear: freeze dance, with a bear.

   Music plays and everyone dances. Then the music stops dead and it's
   "Freeze!": the bear in the cave on the hill opens one eye and peeks.
   Hold still and frost gathers on your hands, and you earn a star. Wobble,
   and the bear grumbles and rolls over to sleep again - funny, never a
   telling-off, and nothing is lost. Then the music's back.
   For the last PARTY seconds nobody freezes: the bear wakes up, comes out of
   his cave and dances with everyone (0244).

   For the very youngest: no reading (the pictures say it all - notes
   bouncing, notes frozen, the bear's eye), nothing to avoid, no way out.
   First person, like every Orlis game: the players are their glowing hands.

   How still is still: each player's movement is how fast their body's
   points (head, shoulders, wrists, hips) are going - the two fastest, so
   waving just your arms counts - in screen widths a second, smoothed a
   little; the camera's jitter is well under STILL.

   A star is for dancing and then freezing: a player who stood still all along
   (no dancing in the few seconds before the music stopped) gets no star.
   A star for each frozen hand (the playtest, 2026-12-16): each hand is judged
   on its own wrist and the body (head, shoulders, hips), so a wobbly arm loses
   only that hand's star - a little one who wobbles still earns one, and can
   keep up with a grown-up. A wobble of the body loses both.
   "Wobble!" is shown by the player who wobbled, not as one shared pill. */
import { color, alpha, Juice, fxState, tuned, pose, PLAYER_COLORS, MAX_PLAYERS, headOf, sfx, music, clamp, Scene, Avatars, aiOn, pic, drawPic, newCanvas } from '../../../kit/index.js';
import { cover } from './cover.js';

/* a 90 s short round (0079): dance first (the main move, taught from the start), then a freeze every 10 s or so, and a quicker finale */
export const ROUND = 90;
/* how long the dancing goes between freezes (a range, so it can't be
   timed), how long a freeze lasts, and the grace at its start - nobody
   stops on the exact beat. GRACE is longer than a reaction (a child 0.25-0.6 s, a
   grown-up 0.4-0.8 s, then arms to slow down), so a player who is trying gets the star. */
export const DANCE = [5, 8], FREEZE = [3.5, 5], GRACE = 1.5;
/* the last dance: no more freezes, the bear comes out and dances along (0244) */
export const PARTY = 8;
/* the finale (the last FINALE seconds of the round, the last dance in it): the dances between freezes are shorter, so the freezes come quicker */
export const FINALE = 15 + PARTY, DANCE_FINALE = [3.5, 5.5];
/* "was dancing": moving at least DANCING (screen widths a second) for DANCED seconds in the last few (the count leaks away
   with a time constant of DANCE_MEMORY) before the music stopped */
export const DANCING = 0.2, DANCED = 0.6, DANCE_MEMORY = 3;
/* how long a player's own "Wobble!" shows */
export const WOBBLE_SHOW = 1.3;
/* movement, in screen widths a second: under STILL is frozen, over WOBBLE
   is a wobble the bear notices (between: nearly - no frost yet, no grumble) */
export const STILL = 0.06, WOBBLE = 0.2;
/* the first dance is longer, to get going (the first freeze is the first surprise) */
const FIRST_DANCE = 7;
/* the feel (drawing only): FREEZE! comes as a big moment (0092) for this long into a freeze (s), the bear's head jumps this much as it wakes, and a star earned
   pops up over the player's head and floats away over STAR_SECS */
export const FREEZE_WORD = 2.2, BEAR_JUMP = 0.14, STAR_SECS = 1.5;
const POINTS = [0, 11, 12, 15, 16, 23, 24];
/* the body's points (no wrists), and each hand's wrist: left, right */
const BODY = [0, 11, 12, 23, 24], WRISTS = [15, 16];

export default {
  id: 'sleepy-bear', moods: ['move', 'versus'], unit: 'stars', name: 'Sleepy Bear', stars: 1, accent: color('fur.brown'), secs: ROUND,
  theme: 'spring',   /* its theme (toolbox/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  moves: ['dance'],
  cover,
  create(n){ return new SleepyBear(n); }
};

/* How much each of a player's hands is moving: [left, right], each the faster of its wrist and the body's points
   (so a wobble of the body counts for both hands), in screen widths a second; the mouse's hands' own speeds. */
export function handMotionOf(p, prev, dt){
  if (!p || !p.present) return [0, 0];
  if (p.lm && prev){
    const sp = (i) => { const a = p.lm[i], b = prev[i]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) / Math.max(dt, 1 / 120) : 0; };
    const body = Math.max(0, ...BODY.map(sp));
    return WRISTS.map(w => Math.max(body, sp(w)));
  }
  const h = p.hands || {};
  return [(h.left && h.left.speed) || 0, (h.right && h.right.speed) || 0];
}

/* How much a player is moving, from their landmarks between two frames
   (or their hands, when there are no landmarks - the mouse). */
export function motionOf(p, prev, dt){
  if (!p || !p.present) return 0;
  if (p.lm && prev){
    /* the two fastest points: waving just your arms is still moving */
    const v = [];
    for (const i of POINTS){ const a = p.lm[i], b = prev[i]; if (a && b) v.push(Math.hypot(a.x - b.x, a.y - b.y)); }
    if (!v.length) return 0;
    v.sort((a, b) => b - a);
    const top = v.slice(0, 2);
    return top.reduce((a, b) => a + b, 0) / top.length / Math.max(dt, 1 / 120);
  }
  const h = p.hands || {};
  return Math.max((h.left && h.left.speed) || 0, (h.right && h.right.speed) || 0);
}

class SleepyBear {
  constructor(players){
    this.k = tuned('sleepy-bear');           /* (the owner's tuning sliders, Settings > Tuning: read once a round; the defaults are the numbers this file always had) */
    this.players = players;
    const each = (v) => Array.from({ length: MAX_PLAYERS }, () => v);
    this.score = each(0);          /* stars: good freezes */
    this.move = each(0);           /* smoothed movement */
    this.frost = each(0);          /* 0..1: how frozen their hands look (the more frozen hand) */
    this.caught = each(false);     /* wobbled this freeze (either hand) */
    const two = (v) => Array.from({ length: MAX_PLAYERS }, () => [v, v]);
    this.hmove = two(0);           /* each hand's smoothed movement: [left, right] */
    this.hfrost = two(0);          /* each hand's frost, 0..1 */
    this.hcaught = two(false);     /* each hand wobbled this freeze */
    this.act = each(0);            /* seconds of dancing in the last few (leaky) */
    this.danced = each(false);     /* was dancing when the music stopped: only they can earn the star */
    this.wob = each(0);            /* seconds left of this player's "Wobble!" */
    this.prev = each(null);
    this.t = 0; this.over = false;
    this.phase = 'dance'; this.left = FIRST_DANCE; this.inPhase = 0;
    this.bear = { eye: 0, roll: 0, grumble: 0, wake: 0, out: 0, snore: 2 };
    this.notes = [];
    this.noteT = 0;
    this.say = { icon: 'musicnote', text: 'Dance!', t: 0 };
    this.j = new Juice();
    this.stars = [];               /* the stars just earned, floating up over their players' heads (drawing only) */
    this.scene = new Scene({ place: 'bedtime' });
    this.avatars = new Avatars();
  }

  step(dt, W, H){
    this.t += dt; this.dims = { W, H };
    this.j.step(dt);
    for (const st of this.stars) st.t += dt;
    this.stars = this.stars.filter(st => st.t < STAR_SECS);
    this.inPhase += dt;
    this.say.t += dt;

    /* everyone's movement */
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      const m = motionOf(p, this.prev[i], dt), hm = handMotionOf(p, this.prev[i], dt);
      for (let k = 0; k < 2; k++) this.hmove[i][k] = p && p.present ? this.hmove[i][k] + (hm[k] - this.hmove[i][k]) * Math.min(1, dt * 6) : 0;
      this.prev[i] = p && p.present && p.lm ? p.lm.map(k => ({ x: k.x, y: k.y })) : null;
      this.move[i] += (m - this.move[i]) * Math.min(1, dt * 6);
      if (!p || !p.present) this.move[i] = 0;
      if (this.phase === 'dance'){
        this.act[i] = this.act[i] * Math.exp(-dt / DANCE_MEMORY) + (this.move[i] > DANCING ? dt : 0);
        if (!p || !p.present) this.act[i] = 0;
      }
      this.wob[i] = Math.max(0, this.wob[i] - dt);
    }

    if (this.t >= ROUND && !this.over){ this.over = true; music.hold(false); }

    this.left -= dt;
    if (this.phase === 'dance'){
      /* notes bob up with the music; the bear snores */
      this.noteT -= dt;
      if (this.noteT <= 0){ this.noteT = 0.45 + Math.random() * 0.3; this.notes.push({ x: 0.24 + Math.random() * 0.3, y: 0.75, vy: -0.09 - Math.random() * 0.04, ph: Math.random() * 6, age: 0 }); }
      this.bear.snore -= dt;
      if (this.bear.snore <= 0 && !this.party()){ this.bear.snore = 3 + Math.random() * 2; sfx.snore?.(); }
      for (let i = 0; i < this.players; i++){ for (let k = 0; k < 2; k++) this.hfrost[i][k] = Math.max(0, this.hfrost[i][k] - dt * 2); this.frost[i] = Math.max(...this.hfrost[i]); }
      /* (no freeze that would run into the last dance) */
      if (this.left <= 0 && !this.over){ if (ROUND - PARTY - this.t >= FREEZE[0]) this._freeze(); else this.left = 1; }
    } else {
      const graced = this.inPhase > GRACE;
      /* the bear's eye opens */
      this.bear.eye = Math.min(1, this.bear.eye + dt * 3);
      for (let i = 0; i < this.players; i++){
        const p = pose.players[i];
        if (!p || !p.present || !graced) continue;
        if (!this.danced[i]) continue;          /* (stood still all along: nothing to freeze from) */
        for (const k of this._hands()){
          if (this.hcaught[i][k]) continue;
          if (this.hmove[i][k] < this.k.still) this.hfrost[i][k] = Math.min(1, this.hfrost[i][k] + dt * 0.9);
          else if (this.hmove[i][k] > WOBBLE) this._wobble(i, k);
        }
        this.frost[i] = Math.max(...this.hfrost[i]);
      }
      if (this.left <= 0) this._dance();
    }

    /* the notes: rising and swaying while the music plays, stopped dead in a freeze */
    for (const n of this.notes){
      if (this.phase === 'dance'){ n.age += dt; n.y += n.vy * dt; }
    }
    this.notes = this.notes.filter(n => n.y > 0.08 && n.age < 7);

    const b = this.bear;
    if (this.phase === 'dance') b.eye = Math.max(0, b.eye - dt * 2.5);
    b.grumble = Math.max(0, b.grumble - dt);
    b.roll = Math.max(0, b.roll - dt * 0.8);
    b.wake = this.party() ? Math.min(1, b.wake + dt * 2) : 0;
    if (b.wake >= 1 && !b.out) sfx.hooray?.();
    b.out = b.wake >= 1 ? Math.min(1, b.out + dt * 1.5) : 0;

    this.scene.step(dt, { t: this.t, p: Math.min(1, this.t / ROUND), storm: false, wind: 0.004, joy: this.phase === 'dance' ? 0.6 : 0.2, look: 0.5, rainbow: this.over });
    this.avatars.step(dt, this.players);
  }
  /* the last dance (and after it): the bear is up */
  party(){ return this.phase === 'dance' && this.t >= ROUND - PARTY; }
  /* "Finished!": nothing scores now, but the world stays alive */
  holdStep(dt){ this.t += dt; this.j.step(dt); }

  _freeze(){
    this.freezes = (this.freezes || 0) + 1;
    this.phase = 'freeze'; this.inPhase = 0;
    this.left = (FREEZE[0] + Math.random() * (FREEZE[1] - FREEZE[0])) * this.k.freeze;
    this.caught.fill(false);
    for (const h of this.hcaught) h.fill(false);
    for (let i = 0; i < MAX_PLAYERS; i++) this.danced[i] = this.act[i] >= DANCED;
    music.hold(true);
    sfx.startle?.(); this.j.kick(7);
    this.say = { text: '', t: 0 };               /* (FREEZE! is the big moment now, hud().moment: no small bubble under it) */
  }
  _dance(){
    /* a star for each hand that held still */
    let still = 0;
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      if (!p || !p.present || !this.danced[i]) continue;
      const won = this._hands().filter(k => !this.hcaught[i][k] && this.hfrost[i][k] > 0.6);
      const h = won.length && p.lm ? headOf(p.lm) : p.centre ? { x: p.centre.x, y: p.centre.y - 0.2 } : { x: 0.5, y: 0.4 };
      won.forEach((k, n) => {
        this.score[i]++; still++;
        const x = h.x + (won.length > 1 ? (n ? 0.045 : -0.045) : 0), y = Math.max(0.24, h.y - 0.12);      /* (never over the score faces and the clock) */
        this.stars.push({ i, x, y, t: 0 });
        this.j.burst(x * (this.dims ? this.dims.W : 1920), y * (this.dims ? this.dims.H : 1080), color('ui.gold'), 14, 0.9);
      });
    }
    if (still) sfx.gold?.(); else sfx.yawn?.();
    this.phase = 'dance'; this.inPhase = 0;
    const D = this.t >= ROUND - FINALE ? DANCE_FINALE : DANCE;
    this.left = D[0] + Math.random() * (D[1] - D[0]);
    music.hold(false);
    this.say = still ? { text: 'Hooray! Dance!', t: 0 } : { icon: 'musicnote', text: 'Dance!', t: 0 };
  }
  /* the hands a player is judged on: both, or the mouse's one */
  _hands(){ return pose.mouse.active ? [1] : [0, 1]; }
  _wobble(i, k){
    this.hcaught[i][k] = true; this.hfrost[i][k] = 0; this.frost[i] = Math.max(...this.hfrost[i]);
    this.caught[i] = true; this.wob[i] = WOBBLE_SHOW;
    const b = this.bear;
    if (b.grumble <= 0){ b.grumble = 1.2; b.roll = 1; sfx.grumble?.(); }
  }

  draw(c, W, H){
    this.scene.drawBack(c, W, H);
    const shook = this.j.applyShake(c);           /* (the little jolt as the music stops) */
    this._cave(c, W, H);
    this._notes(c, W, H);
    if (shook) c.restore();
    this.scene.drawFront(c, W, H);
    /* the hands: glow orbs, with frost round them when frozen */
    this.avatars.drawCubos(c, W, H, this.players);   /* each child as their Cubo along the bottom, under their hands (the playtest, 2026-12-11) */
    this.avatars.drawMitts(c, W, H, this.players);
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      if (!p || !p.present || this.frost[i] < 0.05) continue;
      for (const k of this._hands()){
        const h = k ? p.hands.right : p.hands.left;
        if (h && this.hfrost[i][k] >= 0.05) frost(c, h.x * W, h.y * H, H * 0.03, this.hfrost[i][k], this.t);
      }
    }
    /* each player's own "Wobble!", above their head, in their colour */
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      if (!p || !p.present || this.wob[i] <= 0) continue;
      const h = p.lm ? headOf(p.lm) : { x: p.centre.x, y: p.centre.y - 0.2 };
      wobbleTag(c, W, H, h.x, h.y, PLAYER_COLORS[i], Math.min(1, this.wob[i] * 4, (WOBBLE_SHOW - this.wob[i]) * 6 + 0.3), this.t);
    }
    /* the stars just earned: a big gold star pops in over the head, floats up and fades */
    for (const st of fxState.hidden ? [] : this.stars){
      const u = st.t / STAR_SECS, k = st.t < 0.35 ? 1 + 0.25 * Math.sin(st.t / 0.35 * Math.PI) : 1;   /* (an overshoot as it pops in) */
      const grow = Math.min(1, st.t / 0.18), r = H * 0.06 * grow * k, x = st.x * W, y = (st.y - 0.08 * u) * H;
      c.save(); c.globalAlpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3; c.translate(x, y); c.rotate(Math.sin(st.t * 5) * 0.12);
      c.beginPath(); for (let q = 0; q < 10; q++){ const ang = -Math.PI / 2 + q * Math.PI / 5, rr = q % 2 ? r * 0.45 : r; c.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); } c.closePath();
      c.fillStyle = color('ui.gold'); c.lineJoin = 'round'; c.lineWidth = Math.max(2, H * 0.006); c.strokeStyle = color('shade.ink'); c.fill(); c.stroke();
      c.restore();
    }
    this.j.draw(c, H);
  }

  /* the bear's hill, with the cave and the bear in it, big on the right (0244) */
  _cave(c, W, H){
    const cx = W * 0.72, base = H * 0.76, s = H / 900;
    if (this._paintedCave(c, W, H, cx, base, s)) return;
    c.fillStyle = color('meadow.grass');
    c.beginPath(); c.ellipse(cx, base, W * 0.26, H * 0.33, 0, Math.PI, 0); c.fill();
    c.save(); c.beginPath(); c.ellipse(cx, base, W * 0.26, H * 0.33, 0, Math.PI, 0); c.clip();
    c.fillStyle = color('meadow.grass', 'shade'); c.beginPath(); c.ellipse(cx + W * 0.2, base - H * 0.05, W * 0.18, H * 0.4, 0, 0, Math.PI * 2); c.fill(); c.restore();
    c.fillStyle = color('fur.charcoal'); c.beginPath(); c.ellipse(cx - W * 0.01, base, 190 * s, 170 * s, 0, Math.PI, 0); c.fill();
    const b = this.bear;
    /* rolling over: a tip to the side and back */
    const tip = Math.sin(b.roll * Math.PI) * 0.35;
    const jump = this.phase === 'freeze' && this.inPhase < 0.45 ? Math.sin(this.inPhase / 0.45 * Math.PI) * BEAR_JUMP : 0;   /* (it wakes with a start) */
    c.save(); c.translate(cx - W * 0.01, base - 80 * s); c.rotate(tip); c.scale(1 + jump, 1 + jump);
    bearHead(c, 0, 0, 0.85 * s, b, this.t);
    c.restore();
    c.fillStyle = color('fur.brown'); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(cx - W * 0.01 + d * 120 * s, base - 2 * s, 46 * s, 22 * s, 0, 0, Math.PI * 2); c.fill(); }
    /* asleep: Zzz */
    if (this.phase === 'dance' && !this.party()){
      c.fillStyle = alpha('earth.snow', 0.8); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      for (let k = 0; k < 3; k++){
        const a = ((this.t * 0.35 + k / 3) % 1);
        c.globalAlpha = Math.sin(a * Math.PI) * 0.8;
        c.font = `800 ${Math.round((26 + k * 8) * s)}px Inter, sans-serif`;
        c.fillText('z', cx + (110 + a * 80 + k * 10) * s, base - (200 + a * 140) * s);
      }
      c.globalAlpha = 1;
    }
  }

  /* the painted cave and bear (the art rollout, 2026-12-11): the cave in its hill, and in its mouth the bear asleep, peeking with one
     eye, or wide awake at the end; it tips as it rolls over and jumps when it wakes with a start, as the drawn one does */
  _paintedCave(c, W, H, cx, base, s){
    if (!['bear-cave', 'bear-sleep', 'bear-sleep-peek', 'bear-awake'].every(id => aiOn(id))) return false;
    const floor = H * 0.8, mouthH = H * 0.31;
    if (this.den?.W !== W || this.den.H !== H) this.den = { W, H, cv: caveHill(W, H, cx, floor, mouthH) };
    if (this.den.cv) c.drawImage(this.den.cv, 0, 0, W, H);
    const b = this.bear;
    /* a warm night light inside, so the bear is easy to see */
    const gy = floor - mouthH * 0.5, glow = c.createRadialGradient(cx, gy, 0, cx, gy, mouthH * 0.85);
    glow.addColorStop(0, alpha('sky.sunGlow', 0.55)); glow.addColorStop(1, alpha('sky.sunGlow', 0));
    c.fillStyle = glow; c.fillRect(cx - mouthH, gy - mouthH, mouthH * 2, mouthH * 2);
    const tip = Math.sin(b.roll * Math.PI) * 0.35;
    const jump = this.phase === 'freeze' && this.inPhase < 0.45 ? Math.sin(this.inPhase / 0.45 * Math.PI) * BEAR_JUMP : 0;
    /* waking: the eye opens, and then he stands up out of the cave, the sleeping bear fading behind him */
    const id = b.eye > 0.5 || b.wake > 0.1 ? 'bear-sleep-peek' : 'bear-sleep', up = clamp(b.wake * 2 - 1, 0, 1), h = mouthH * 1.5;
    /* out: from the cave's mouth to the grass in front of it, growing as he comes, then swaying and hopping to the music */
    const u = b.out * b.out * (3 - 2 * b.out), beat = this.t * 5, big = h + (H * 0.62 - h) * u;
    const x = cx + (W * 0.62 - cx) * u + Math.sin(beat) * W * 0.012 * u, y = floor + (H * 0.94 - floor) * u - Math.abs(Math.sin(beat)) * H * 0.03 * u;
    c.save(); c.translate(x, y); c.rotate(tip * 0.3 + Math.sin(beat) * 0.08 * u); c.scale(1 + jump, 1 + jump);
    if (up < 1) drawPic(c, id, 0, -mouthH * 0.46, mouthH * 0.92, { alpha: 1 - up });
    if (up > 0){ c.beginPath(); c.rect(-W, -H, W * 2, H + big * 0.02); c.clip(); drawPic(c, 'bear-awake', 0, big * (0.4 * (1 - up) ** 2 - 0.5), big, { alpha: Math.min(1, up * 2) }); }
    c.restore();
    if (this.phase === 'dance' && !this.party()){
      c.fillStyle = alpha('earth.snow', 0.8); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      for (let k = 0; k < 3; k++){
        const a = ((this.t * 0.35 + k / 3) % 1);
        c.globalAlpha = Math.sin(a * Math.PI) * 0.8;
        c.font = `800 ${Math.round((26 + k * 8) * s)}px Inter, sans-serif`;
        c.fillText('z', cx + mouthH * 0.4 + (a * 80 + k * 10) * s, floor - mouthH * 0.8 - a * 100 * s);
      }
      c.globalAlpha = 1;
    }
    return true;
  }

  _notes(c, W, H){
    const frozen = this.phase === 'freeze';
    c.fillStyle = frozen ? alpha('sky.high', 0.9) : alpha('earth.snow', 0.75);
    for (const n of this.notes){
      const x = (n.x + (frozen ? 0 : Math.sin(n.age * 2.5 + n.ph) * 0.012)) * W, y = n.y * H, r = H * 0.02;
      c.beginPath(); c.ellipse(x, y, r, r * 0.72, -0.4, 0, Math.PI * 2); c.fill();
      c.fillRect(x + r * 0.75, y - r * 3.4, r * 0.32, r * 3.4);
    }
  }


  /* How to play (0091): the first move and words, shown on the start screen */
  howTo(){ return { move: 'dance', text: 'Dance!', icon: 'musicnote', steps: [{ move: 'dance', text: 'Dance!', secs: 2.8 }, { move: 'freeze', text: 'Freeze!', secs: 3 }] }; }
  /* the loading screen's moments (0298): dancing, and then the music stops */
  teach(n){ if (n){ this.act.fill(DANCED); this._freeze(); } return false; }
  needs(){ return this.over ? null : this.phase === 'dance' ? 'dance' : this.freezes === 1 ? 'freeze' : null; }
  hud(){
    const moment = this.phase === 'freeze' && this.inPhase < FREEZE_WORD && !this.over ? { text: 'Freeze!', t: this.inPhase, warn: false } : null;   /* (its own sound: the startle) */
    return { score: this.score, nightClock: true, softClock: true, showLives: false, words: this.say, moment };
  }
  /* both hands up is a dance move here; Back on the remote still pauses */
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
  value(){ return Math.max(0, ...this.score.slice(0, this.players)); }
}

/* The bear's cave in a rise of the night hills (the owner, 2026-12-24: the gray mound "looks wildly out of place", 0244): one big hill in the land's own
   violets, moonlit along its ridge, that melts into the meadow at its foot; of the painted cave only its rock and mouth are used, turned to the same night.
   A picture the size of the screen, made once a round. floor, mouthH: where the mouth stands and how tall it is. (the cover draws it too) */
export function caveHill(W, H, cx, floor, mouthH){
  const [hill, rock] = [0, 1].map(() => newCanvas(W, H)), [g, r] = [hill, rock].map(v => v && v.getContext && v.getContext('2d'));
  if (!g || !r) return null;
  const path = () => { g.beginPath(); g.moveTo(-W * 0.1, H * 0.92); g.bezierCurveTo(cx - W * 0.24, H * 0.9, cx - W * 0.28, H * 0.3, cx, H * 0.29); g.bezierCurveTo(cx + W * 0.16, H * 0.29, cx + W * 0.21, H * 0.5, W * 1.08, H * 0.56); };
  const wash = (x0, y0, x1, y1, stops) => { const w = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([at, col]) => w.addColorStop(at, col)); g.fillStyle = w; g.fillRect(0, 0, W, H); };
  path(); g.lineTo(W * 1.08, H); g.lineTo(-W * 0.1, H); g.closePath(); g.save(); g.clip();
  g.fillStyle = color('night.farHills'); g.fillRect(0, 0, W, H);
  wash(W * 0.35, H * 0.3, W, H * 0.8, [[0, alpha('shade.light', 0.34)], [0.5, alpha('shade.light', 0.12)], [1, alpha('night.sky', 0.3)]]);
  path(); g.strokeStyle = alpha('shade.light', 0.12); for (const w of [0.08, 0.045, 0.02]){ g.lineWidth = w * H; g.stroke(); }
  g.strokeStyle = alpha('shade.light', 0.6); g.lineWidth = H * 0.007; g.stroke();
  /* the rock: the painted cave with its colours turned to the hill's, fading out into it all round */
  const im = pic('bear-cave'), k = mouthH / (0.325 * im.height), w = im.width * k, h = im.height * k, x = cx - w * 0.5, y = floor - h * 0.815;
  r.drawImage(im, x, y, w, h);
  r.globalCompositeOperation = 'color'; r.fillStyle = alpha('night.hills', 0.8); r.fillRect(0, 0, W, H);
  r.globalCompositeOperation = 'multiply'; for (const m of [color('shade.light'), alpha('night.hills', 0.3)]){ r.fillStyle = m; r.fillRect(0, 0, W, H); }
  r.globalCompositeOperation = 'destination-in'; r.save(); r.translate(cx, y + h * 0.6); r.scale(w * 0.34, h * 0.33);
  const f = r.createRadialGradient(0, 0, 0, 0, 0, 1); f.addColorStop(0.8, alpha('shade.ink', 1)); f.addColorStop(1, alpha('shade.ink', 0)); r.fillStyle = f; r.fillRect(-9, -9, 18, 18); r.restore();
  g.drawImage(rock, 0, 0); g.restore();
  /* the foot melts into the meadow */
  g.globalCompositeOperation = 'destination-out'; wash(0, H * 0.78, 0, H * 0.9, [[0, alpha('shade.ink', 0)], [1, alpha('shade.ink', 1)]]);
  return hill;
}

/* the bear: asleep (eye 0), one eye peeking (eye 1), grumbling (frown),
   wide awake and waving goodbye at the end (wake) */
export function bearHead(c, x, y, s, b, t){
  const fur = color('fur.brown'), dark = color('fur.brown', 'shade'), muzzle = color('earth.sand'), ink = color('shade.ink');
  for (const d of [-1, 1]){ c.fillStyle = fur; c.beginPath(); c.arc(x + d * 95 * s, y - 85 * s, 42 * s, 0, Math.PI * 2); c.fill(); c.fillStyle = color('earth.peach', 'shade'); c.beginPath(); c.arc(x + d * 95 * s, y - 85 * s, 22 * s, 0, Math.PI * 2); c.fill(); }
  const head = () => { c.beginPath(); c.ellipse(x, y, 140 * s, 120 * s, 0, 0, Math.PI * 2); };
  c.fillStyle = fur; head(); c.fill();
  c.save(); head(); c.clip(); c.fillStyle = dark; c.beginPath(); c.ellipse(x + 90 * s, y + 60 * s, 130 * s, 120 * s, 0, 0, Math.PI * 2); c.fill(); c.restore();
  c.fillStyle = muzzle; c.beginPath(); c.ellipse(x, y + 45 * s, 62 * s, 46 * s, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = color('fur.charcoal'); c.beginPath(); c.ellipse(x, y + 22 * s, 24 * s, 16 * s, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = ink; c.lineCap = 'round'; c.lineWidth = 6 * s;
  const open = Math.max(b.eye, b.wake);
  for (const d of [-1, 1]){
    const ex = x + d * 52 * s, ey = y - 18 * s;
    /* the left eye peeks; both open when awake */
    const o = d < 0 ? open : b.wake;
    if (o > 0.3){ c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(ex, ey, 15 * s * o, 0, Math.PI * 2); c.fill(); c.fillStyle = ink; c.beginPath(); c.arc(ex + 3 * s, ey + 2 * s, 9 * s * o, 0, Math.PI * 2); c.fill(); }
    else { c.beginPath(); c.arc(ex, ey - 4 * s, 14 * s, 0.2, Math.PI - 0.2); c.stroke(); }
  }
  /* a grumpy brow */
  if (b.grumble > 0){ c.beginPath(); c.moveTo(x - 76 * s, y - 50 * s); c.lineTo(x - 30 * s, y - 40 * s); c.moveTo(x + 76 * s, y - 50 * s); c.lineTo(x + 30 * s, y - 40 * s); c.stroke(); }
  /* the mouth: a sleepy smile, a grumble, a big happy grin at the end */
  c.beginPath();
  if (b.wake > 0.5) c.arc(x, y + 50 * s, 26 * s, 0.15, Math.PI - 0.15);
  else if (b.grumble > 0) c.arc(x, y + 78 * s, 18 * s, Math.PI + 0.3, -0.3);
  else c.arc(x, y + 48 * s, 14 * s, 0.3, Math.PI - 0.3);
  c.stroke();
}

/* "Wobble!" in a little pill above a player's head (x, y: the head, screen fractions), kept on the picture */
function wobbleTag(c, W, H, hx, hy, col, a, t){
  const fs = Math.round(H * 0.04), w = fs * 5.2, h = fs * 1.6;
  const x = Math.min(W - w / 2 - 12, Math.max(w / 2 + 12, hx * W)), y = Math.max(H * 0.28, hy * H - H * 0.1) + Math.sin(t * 14) * H * 0.004;
  c.save(); c.globalAlpha = a;
  c.fillStyle = alpha('earth.snow', 0.94); c.strokeStyle = col; c.lineWidth = Math.max(3, fs * 0.14);
  c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h / 2); c.fill(); c.stroke();
  c.fillStyle = color('shade.ink'); c.font = `800 ${fs}px Inter, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('Wobble!', x, y + fs * 0.04);
  c.restore();
}

/* frost round a frozen hand: little ice spikes, growing with how frozen */
function frost(c, x, y, r, k, t){
  c.save();
  c.strokeStyle = alpha('touch.skyBlue', 0.5 + 0.4 * k, 'light'); c.lineWidth = Math.max(2, r * 0.12); c.lineCap = 'round';
  for (let i = 0; i < 6; i++){
    const a = i * Math.PI / 3 + t * 0.2, r0 = r * 1.6, r1 = r * (1.6 + 1.1 * k);
    c.beginPath(); c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); c.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); c.stroke();
  }
  c.restore();
}

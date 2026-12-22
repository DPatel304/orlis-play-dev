/* Mirror Me (LABS, owner only until the owner has played it): a fairground mirror show. Players take turns as the leader. The leader's mirror lights up, they
   strike any pose they like (a picture idea floats over their mirror in case they freeze), and at "Snap!" their pose jumps onto the podium as a cardboard
   cut-out of their cube kid. Everyone else copies it in their own mirror, where the cut-out's outline glows gold as they match it. Every good copy pops a star,
   the closest wears the crown, and the leader gets a star when anybody copied them. A miss squashes in a wobbly funhouse mirror with a honk and dizzy stars:
   funny, never a telling-off, nothing lost. Cubo leads the first turn to show how, butts in once, and leads the finale with everyone copying at once. One child
   alone copies Cubo, and every few turns leads while Cubo copies them.

   Whole body, camera only, no hand dots (noHands, 0110/0116): each child is Strike a Pose's chunky cube kid in their colour, posed by the camera. Only the
   DIRECTIONS of arms, legs and lean are used, never size or place, so a small child copies a grown-up as well as the other way round. The camera's picture is
   never shown or kept: the "snap" is the leader's angles, drawn as their cube kid.

   The round (mirror-me-round.js): 1:30 (0115), nine 8 s turns then the finale (0079's short-round profile). Files: mirror-me-round.js (the plan, the pose,
   the match, the timeline), mirror-me-art.js (the show, the mirrors, the cut-out). No song of its own (the Orlis music plays). */
import { color, Juice, fxState, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, MomentSlot } from '../../../kit/index.js';
import { CubeKid } from '../../../kit/index.js';
const { bodyAngles, drawnAngles, STAND, dizzy } = CubeKid;
import { ROUND, POSE, SETTLE, SURPRISES, IDEAS, planRound, timeline, poseFrom, cuboPose, fullPose, matchPose, nextLeader } from './round.js';
import { layout, stage, podium, mirror, reflection, bakeCutout, bakeGhost, drawCutout, drawGhost, crown, flash, notes, idea, sparkle, coverArt } from './art.js';

/* the feel: how long the funhouse squash, the dizzy stars and the crown last after a turn is judged (s); how long a child the camera loses keeps their mirror */
export const SQUASH = 1.0, DIZZY = 1.1, CROWN = 1.6, FLASH = 0.45, LANE_GRACE = 2;
const SAY = {
  'your-turn': 'Your turn!', 'golden-mirror': 'Golden mirror!', 'cubo-butts-in': 'Cubo jumps in!', 'wobbly-mirrors': 'Wobbly mirrors!',
  'golden-mirrors': 'Golden mirrors!', 'cubo-copies-too': 'Cubo copies too!', 'all-together': 'All together!'
};

export default {
  id: 'mirror-me', moods: ['move', 'versus'], unit: 'stars', name: 'Mirror Me', stars: 1, accent: color('thing.scarlet'), secs: ROUND,
  theme: 'spring',   /* its theme (ui/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  moves: ['reach', 'lean', 'side'], lab: true, noHands: true,
  timeline(){ return timeline(); },
  create(n){ return new MirrorMe(n); }
};
export { coverArt };

const lerpA = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const lerpPose = (a, b, k) => ({ armL: lerpA(a.armL, b.armL, k), armR: lerpA(a.armR, b.armR, k), legL: lerpA(a.legL, b.legL, k), legR: lerpA(a.legR, b.legR, k), lean: a.lean + (b.lean - a.lean) * k });

class MirrorMe {
  constructor(players, o = {}){
    this.players = Math.max(1, Math.min(MAX_PLAYERS, players || 1));
    const each = (v) => Array.from({ length: MAX_PLAYERS }, () => (typeof v === 'function' ? v() : v));
    this.score = each(0);
    this.bodies = each(null);      /* { seen (bodyAngles), draw (angles to draw with) } */
    this.best = each(null);        /* each copier's best match in this turn's copy window */
    this.live = each(null);
    this.glow = each(0);
    this.squash = each(0); this.dizzy = each(0); this.crownT = each(0); this.notesT = each(0);
    this.laneOf = each(-1); this.seenAt = each(-99); this.lastX = Array.from({ length: MAX_PLAYERS }, (_, i) => (i + 0.5) / MAX_PLAYERS);
    this.lanes = 1;
    this.t = 0; this.over = false; this.W = 1920; this.H = 1080;
    /* two plans with the same timing (a group's and one child's); each turn is taken from the one that fits how many children are in view as it starts */
    const rnd = o.rnd || Math.random;
    this.plans = [planRound(false, rnd), planRound(true, rnd)];
    this.steps = [];               /* the turns as played */
    this.si = -1; this.cur = null; this.lastLeader = -1;
    this.target = null; this.cut = null; this.ghosts = new Map(); this.prevCut = null; this.prevCutT = 0;
    this.flashT = 0; this.cuboCopy = 0; this.topple = 0;
    this.gallery = [];             /* the poses the children made: { pose, col } */
    this.surprises = SURPRISES.map(s => ({ ...s, done: false }));
    this.j = new Juice();
    this.moment = new MomentSlot();
    this.say = { icon: 'acrobat', text: 'Copy the pose!', t: 0 };
  }

  /* ------------------------------------------------------------------------------------------------ each frame */
  step(dt, W = 1920, H = 1080){
    this.t += dt; this.W = W; this.H = H;
    this.j.step(dt); this.moment.step(dt); this.say.t += dt;
    this._lanes(); this._read();
    for (const s of this.surprises) if (!s.done && this.t >= s.t){ s.done = true; this._surprise(s); }
    /* the turn: start, snap, judge */
    let st = this.cur;
    if (st && st.snapped && !st.judged && this.t >= st.judge) this._judge(st);
    const next = this.plans[0][this.si + 1];
    if (next && this.t >= next.t0){ this._begin(this.si + 1); st = this.cur; }
    if (st){
      if (!st.snapped && this.t >= st.snap) this._snap(st);
      if (st.snapped && !st.judged){
        for (const i of this._copiers(st)){
          const m = this.bodies[i] ? matchPose(this.bodies[i].seen, this.target) : null;
          this.live[i] = m;
          if (m && m.overall != null && this.t >= st.snap + (st.finale ? 0.3 : SETTLE) && (!this.best[i] || m.overall > this.best[i].overall || (m.fit && !this.best[i].fit))) this.best[i] = m;
        }
        if (st.cuboCopies) this.cuboCopy = Math.min(1, this.cuboCopy + dt / 2.2);
        if (this.t >= st.judge) this._judge(st);
      }
    }
    for (let i = 0; i < MAX_PLAYERS; i++){
      const m = this.live[i], want = m && m.overall != null ? Math.max(0, Math.min(1, (m.overall - 40) / 40)) : 0;
      this.glow[i] += (want - this.glow[i]) * Math.min(1, dt * 8);
      this.squash[i] = Math.max(0, this.squash[i] - dt / SQUASH); this.dizzy[i] = Math.max(0, this.dizzy[i] - dt);
      this.crownT[i] = Math.max(0, this.crownT[i] - dt); this.notesT[i] = Math.max(0, this.notesT[i] - dt);
    }
    this.flashT = Math.max(0, this.flashT - dt); this.prevCutT = Math.max(0, this.prevCutT - dt * 3);
    if (this.topple > 0) this.topple = Math.min(1, this.topple + dt * 2.5);
    if (this.t >= ROUND && !this.over) this.over = true;
  }
  /* the How to play and Ready, Set: nothing moves but the pop-ups */
  startStep(dt){ this.j.step(dt); }
  holdStep(dt){ this.j.step(dt); }

  /* each child's mirror, left to right as they stand (as Strike a Pose's lanes): a child the camera loses keeps theirs for LANE_GRACE seconds */
  _lanes(){
    const xs = [];
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      if (p && p.present && p.lm){ this.seenAt[i] = this.t; if (p.centre) this.lastX[i] = p.centre.x; }
      if (this.t - this.seenAt[i] <= LANE_GRACE) xs.push([i, this.lastX[i]]);
      else this.laneOf[i] = -1;
    }
    xs.sort((a, b) => a[1] - b[1] || a[0] - b[0]).forEach(([i], k) => { this.laneOf[i] = k; });
    this.lanes = Math.max(1, xs.length);
  }
  _read(){
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      if (!p || !p.present || !p.lm){ this.bodies[i] = null; continue; }
      const seen = bodyAngles(p.clm || p.lm);
      this.bodies[i] = { seen, draw: drawnAngles(seen) };
    }
  }
  _present(){ const a = []; for (let i = 0; i < this.players; i++) if (this.laneOf[i] >= 0) a.push(i); return a; }
  /* who copies this turn: everyone in view but the leader */
  _copiers(st){ return this._present().filter(i => i !== st.seat); }

  _begin(k){
    const st = { ...this.plans[this._present().length === 1 ? 1 : 0][k] };
    this.steps.push(st);
    this.si = k; this.cur = st;
    if (this.cut || this.target){ this.prevCut = { cut: this.cut, target: this.target, col: this._cutCol }; this.prevCutT = 1; }
    this.target = null; this.cut = null; this.ghosts.clear(); this.cuboCopy = 0; this.topple = 0;
    for (let i = 0; i < MAX_PLAYERS; i++){ this.best[i] = null; this.live[i] = null; }
    st.snapped = false; st.judged = false; st.helped = false;
    st.seat = -1;
    if (st.leader === 'kid'){
      const s = nextLeader(this._present(), this.lastLeader);
      if (s == null){ st.leader = 'cubo'; st.pose = st.pose || 'y'; st.cuboCopies = false; }
      else { st.seat = s; this.lastLeader = s; }
    }
    if (st.finale) this._snap(st);
    if (st.leader === 'kid') this.say = { icon: 'acrobat', text: 'Strike a pose!', t: 0 };
    else if (!st.finale) this.say = { icon: 'acrobat', text: 'Watch Cubo!', t: 0 };
  }
  _snap(st){
    st.snapped = true;
    let p = null;
    if (st.seat >= 0){
      p = poseFrom(this.bodies[st.seat] && this.bodies[st.seat].seen);
      if (!p){ p = cuboPose(IDEAS[st.idea].pose); st.helped = true; }
      else this.gallery.push({ pose: p, col: PLAYER_COLORS[st.seat] });
      this._cutCol = PLAYER_COLORS[st.seat];
    } else { p = cuboPose(st.pose); this._cutCol = color('fav.sky'); }
    this.target = p;
    const L = layout(this.W, this.H, this.lanes);
    this.cut = bakeCutout(p, L.cutTorso, this._cutCol); this._cutTorso = L.cutTorso;
    this.flashT = FLASH; this.snapAt = this.t;
    sfx.pop?.(0.7); if (!st.finale) sfx.twinkle?.();
    this.say = { icon: 'acrobat', text: st.cuboCopies && this._present().length === 1 ? 'Cubo copies you!' : 'Copy the pose!', t: 0 };
  }
  _judge(st){
    st.judged = true;
    const L = layout(this.W, this.H, this.lanes), copiers = this._copiers(st);
    let fits = 0, top = null;
    for (const i of copiers){
      const m = this.best[i] || this.live[i]; this.live[i] = null;
      const mm = L.mirrors[this.laneOf[i]];
      if (!m || m.overall == null || !mm) continue;
      if (m.fit){
        fits++;
        const pts = st.golden ? 2 : 1;
        this.score[i] += pts;
        this.j.score(mm.x, mm.top + mm.h * 0.2, pts, { color: PLAYER_COLORS[i], level: m.perfect || st.golden ? 2 : 1 });
        this.j.burst(mm.x, mm.foot - mm.torso * 1.6, PLAYER_COLORS[i], m.perfect ? 22 : 14, m.perfect ? 1.2 : 0.9);
        if (st.golden) this.j.burst(mm.x, mm.foot - mm.torso * 1.6, color('ui.gold'), 16, 1);
        if (!top || m.overall > top.m.overall) top = { i, m };
      } else { this.squash[i] = 1; this.dizzy[i] = DIZZY; this.notesT[i] = 1; }
    }
    if (top && copiers.length >= 2) this.crownT[top.i] = CROWN;
    /* the leader's star: somebody copied them (Cubo always does, when he copies) - but only for a pose of their own: a leader who stood still, so Cubo
       gave the idea, earns no star for it (the playtest, 2026-12-16) */
    if (st.seat >= 0 && !st.helped && (fits || st.cuboCopies)){
      this.score[st.seat] += 1;
      const lm = L.mirrors[this.laneOf[st.seat]];
      if (lm){ this.j.score(lm.x, lm.top - 10 * L.u, 1, { color: PLAYER_COLORS[st.seat], level: 1 }); this.j.burst(lm.x, lm.top + lm.h * 0.3, color('ui.gold'), 12, 0.8); }
    }
    if (st.cuboCopies && st.k === 8 && this.players > 1) this.topple = 0.01;
    if (fits) (st.golden ? sfx.gold : sfx.combo || sfx.gold)?.(); else if (copiers.length) sfx.honk?.();
  }
  _surprise(s){
    if (s.kind === 'celebrate'){ this.say = { icon: 'glowstar', text: 'Look at all your poses!', t: 0 }; return; }
    if (s.kind === 'cubo-copies-too' && this._present().length <= 1) return;
    if (s.kind === 'golden-mirror' || s.kind === 'golden-mirrors') sfx.goldenAppears?.();
    this.moment.say(SAY[s.kind]);
  }

  /* ------------------------------------------------------------------------------------------------ drawing */
  draw(c, W, H){
    stage(c, W, H);
    const L = layout(W, H, this.lanes), u = L.u, st = this.cur, t = this.t;
    const shook = this.j.applyShake(c);
    const posing = st && !st.snapped, copying = st && st.snapped && !st.judged;
    const left = copying ? Math.max(0, Math.ceil((st.judge - t) / (st.judge - st.snap) * 5 - 1e-6)) : posing ? 5 : 0;
    podium(c, L.pod, u, { lit: left, gold: st && st.finale, spot: !!st, floor: H * 0.88 });
    /* on the podium: the last cut-out leaving, Cubo getting into his pose, or the new cut-out */
    if (this.prevCut && this.prevCutT > 0 && this.prevCut.target){
      drawCutout(c, this.prevCut.cut, this.prevCut.target, this._cutTorso || L.cutTorso, this.prevCut.col, L.pod.x, L.pod.y + 4 * u - (1 - this.prevCutT) * 60 * u, { alpha: this.prevCutT });
    }
    if (st && posing && st.leader === 'cubo'){
      const k = Math.max(0, Math.min(1, (t - st.t0 - 0.6) / (POSE - 1.2)));
      const ang = lerpPose(fullPose(STAND), fullPose(cuboPose(st.pose)), k * k * (3 - 2 * k));
      drawCutout(c, null, ang, L.cutTorso, color('fav.sky'), L.pod.x, L.pod.y + 4 * u);
    } else if (st && posing){
      /* waiting for the leader: sparkles over the empty podium */
      for (let q = 0; q < 5; q++){ const a = t * 1.6 + q / 5 * Math.PI * 2; sparkle(c, L.pod.x + Math.cos(a) * L.pod.r * 0.6, L.pod.y - 110 * u + Math.sin(a) * 50 * u, 16 * u, color('ui.gold', 'light')); }
    }
    if (this.target){
      const pop = Math.min(1, (t - (this.snapAt ?? t)) / 0.3), gone = st && st.judged && st.finale && !this.plans[0][this.si + 1] ? Math.max(0, 1 - (t - st.judge) * 3) : 1;
      if (gone > 0) drawCutout(c, this.cut, this.target, this._cutTorso || L.cutTorso, this._cutCol, L.pod.x, L.pod.y + 4 * u, { pop, alpha: gone });
    }
    /* the mirrors */
    for (let i = 0; i < this.players; i++){
      const k = this.laneOf[i]; if (k < 0) continue;
      const m = L.mirrors[k]; if (!m) continue;
      const leader = st && st.seat === i, copier = st && !leader && st.snapped;
      const wob = st && st.wobbly && copying ? Math.min(1, (t - st.snap) * 3) : 0;
      mirror(c, m, u, {
        gold: st && st.golden && st.snapped, lit: leader && !st.judged, dim: st && posing && st.seat >= 0 && !leader, wobble: wob, t,
        shine: leader && this.flashT > 0 ? this.flashT / FLASH * 0.6 : 0
      }, () => {
        if (copier && this.target && (copying || this.squash[i] === 0)) drawGhost(c, this._ghost(m.torso), m, copying ? this.glow[i] : 1);
        const b = this.bodies[i];
        if (b && !fxState.hidePlayers) reflection(c, m, b.draw, PLAYER_COLORS[i], { squash: this.squash[i], wobble: wob, t });
      });
      if (leader && posing && st.idea) idea(c, st.idea, m.x + m.w * 0.42, m.top - 70 * u, 58 * u, u, Math.min(1, (t - st.t0) * 3));
      if (this.dizzy[i] > 0) dizzy(c, m.x, m.foot - m.torso * 3.3, m.torso * 0.8, t, this.dizzy[i] / DIZZY);
      if (this.notesT[i] > 0) notes(c, m.x + m.w * 0.36, m.top + 30 * u, 44 * u, this.notesT[i]);
      if (this.crownT[i] > 0){ const k2 = Math.min(1, (CROWN - this.crownT[i]) * 5); crown(c, m.x, m.top - 40 * u - (1 - k2) * 40 * u, 46 * u, u); }
      if (leader && this.flashT > 0) flash(c, m.x, m.top + m.h * 0.4, 380 * u, this.flashT / FLASH);
    }
    /* Cubo copying a child's pose beside the podium (and toppling over on his surprise turn) */
    if (st && st.cuboCopies && st.snapped && this.target){
      const k = this.cuboCopy, e = k * k * (3 - 2 * k), wig = Math.sin(t * 9) * 10 * (1 - e);
      const want = fullPose(this.target), ang = lerpPose(fullPose(STAND), want, e);
      ang.armL = [ang.armL[0] + wig, ang.armL[1] + wig]; ang.armR = [ang.armR[0] - wig, ang.armR[1] - wig];
      const x = L.solo ? L.pod.x - L.pod.r * 1.75 : L.pod.x + L.pod.r * 1.9, ct = L.cutTorso * 0.8, fy = L.solo ? L.pod.y + 30 * u : L.pod.y + 20 * u;
      c.save(); if (this.topple > 0){ c.translate(x, fy); c.rotate(this.topple * 1.25); c.translate(-x, -fy); }
      drawCutout(c, null, ang, ct, color('fav.sky'), x, fy);
      c.restore();
      if (this.topple >= 1) dizzy(c, x + ct * 2.2, fy - ct * 0.6, ct * 0.7, t, 1);
    }
    /* the celebration: the poses the children made line up over the stage (beside the big mirror when one child plays) */
    if (t >= 87 && this.gallery.length){
      const n = Math.min(L.solo ? 6 : 8, this.gallery.length), per = L.solo ? 3 : 8, gt = 34 * u;
      const x0 = L.solo ? W * 0.1 : W * 0.1, x1 = L.solo ? W * 0.47 : W * 0.9;
      this.gallery.slice(-n).forEach((g, q) => {
        const k = Math.max(0, Math.min(1, (t - 87 - q * 0.15) / 0.3)); if (k <= 0) return;
        const col = q % per, row = Math.floor(q / per), cols = Math.min(per, n);
        const x = x0 + (x1 - x0) * (cols > 1 ? col / (cols - 1) : 0.5), y = (L.solo ? H * 0.33 : H * 0.42) + row * 190 * u;
        drawCutout(c, null, fullPose(g.pose), gt, g.col, x, y, { pop: k, rot: q % 2 ? 0.08 : -0.08 });
      });
    }
    if (shook) c.restore();
    this.j.draw(c, H);
  }
  _ghost(torso){
    const key = Math.round(torso);
    if (!this.ghosts.has(key)) this.ghosts.set(key, bakeGhost(this.target, torso));
    return this.ghosts.get(key);
  }

  /* ------------------------------------------------------------------------------------------------ the shell's questions */
  /* (three or more mirrors reach under the card's place, and the pose on the podium already shows what to copy) */
  card(){ return this.lanes > 2 ? null : (this.cur && this.cur.move) || 'reach'; }
  howTo(){ return { move: 'reach', text: 'Copy the pose!', icon: 'acrobat' }; }
  hud(){ return { score: this.score, nightClock: true, showLives: false, words: this.say, moment: this.moment.spec }; }
  pausable(){ return false; }        /* (both arms up is a pose here; Back on the remote still pauses) */
  /* for the tests and the captures */
  get turn(){ return this.cur; }
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){
      if (!this.score[i] && !(pose.players[i] && pose.players[i].present)) continue;
      rows.push({ label: `Player ${i + 1}`, value: this.score[i], color: PLAYER_COLORS[i], quiet: true });
    }
    return rows;
  }
  /* one team (the playtest of every game, 2026-12-16): no winner and no per-player stands; the stand shows every star the family earned */
  winner(){ return null; }
  teamTotal(){ return this.score.slice(0, this.players).reduce((a, b) => a + b, 0); }
  value(){ return Math.max(0, ...this.score.slice(0, this.players)); }
}

/* Dance Like Cubo: a dancing game under the lights on Glow Beats' night planet (the owner, 2026-12-23: "Cubo on stage doing some dancing and then strikes a pose that everyone needs to
   copy"). Cubo dances on his stage and the children dance along; the music stops, he freezes in a pose, and everyone copies it at once where they stand. His outline
   round each child glows gold as they match it, and the bulbs on the string go out as the time runs down. A good copy pops a star and the closest wears the
   crown. A miss is a honk and dizzy stars: funny, never a telling-off, nothing lost. The finale is a new pose every three seconds with
   the music on, then everyone dances.

   Whole body, camera only, no hand dots (noHands, 0110/0116): each child is the kit's chunky cube kid in their colour, posed by the camera. Only the DIRECTIONS
   of arms, legs and lean are used, never size or place, so a small child copies as well as a grown-up. The camera's picture is never shown or kept.

   Files: round.js (the plan, the dances, the match, the timeline), art.js (the planet, the stage and its lights, the cut-out). The song is Moon Bounce (audio/songs.js BORROWED),
   120 bpm: the dance is on its beat, and it is held silent while everyone copies. */
import { awaySign, color, CUBO_COLOUR, seatColour, shown, unseen, Juice, fxState, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, music, songFor, beatAt, CubeKid } from '../../../kit/index.js';
const { bodyAngles, drawnAngles, STAND, dizzy } = CubeKid;
import { ROUND, SETTLE, HOLD, SURPRISES, TRICK, TOPPLE, LEAP, WOBBLE, planRound, timeline, cuboPose, fullPose, matchPose, danceAt } from './round.js';
import { layout, backdrop, lights, bulbs, spotlight, shade, pool, child, bakeCutout, bakeGhost, drawCutout, drawGhost, crown, notes, sparkle, cover } from './art.js';

/* the feel: how long the dizzy stars and the crown last after a pose is judged (s); how long a child the camera loses keeps their place;
   how fast the arms must move to be dancing along (degrees a second) */
export const DIZZY = 1.1, CROWN = 1.6, LANE_GRACE = 2, GROOVE = 60;
const SONG = songFor('mirror-me'), PARTY = 87, TRICK_POSE = 'superhero';

export default {
  id: 'mirror-me', moods: ['move', 'versus'], unit: 'stars', name: 'Dance Like Cubo', stars: 1, accent: color('thing.teal'), secs: ROUND,
  previewFrom: 9,
  theme: 'outer', moves: ['reach', 'lean', 'side'], lab: true, noHands: true,
  timeline(){ return timeline(); },
  cover,
  create(n){ return new MirrorMe(n); }
};

class MirrorMe {
  constructor(players, o = {}){
    this.players = Math.max(1, Math.min(MAX_PLAYERS, players || 1));
    const each = (v) => Array(MAX_PLAYERS).fill(v);
    this.score = each(0);
    this.bodies = each(null);      /* { seen (bodyAngles), draw (angles to draw with) } */
    this.best = each(null);        /* each child's best match in this turn's copy window */
    this.live = each(null);
    this.held = each(0);           /* how long they have been in the pose (s) */
    this.glow = each(0); this.groove = each(0);
    this.dizzy = each(0); this.crownT = each(0); this.notesT = each(0);
    this.laneOf = each(-1); this.seenAt = each(-99); this.lastX = each(0).map((_, i) => (i + 0.5) / MAX_PLAYERS);
    this.lanes = 1;
    this.t = 0; this.over = false; this.W = 1920; this.H = 1080;
    this.plan = planRound(o.rnd); this.si = -1; this.cur = null;
    this.target = null; this.cut = null; this.ghosts = new Map();
    this.surprises = SURPRISES.map(s => ({ ...s, done: false }));
    this.trickT = this.toppleT = this.leapT = this.wobbleT = 0;
    this.j = new Juice();
  }

  /* ------------------------------------------------------------------------------------------------ each frame */
  step(dt, W = 1920, H = 1080){
    const beat = beatAt(this.t, SONG).beat;
    this.t += dt; this.W = W; this.H = H;
    this.j.step(dt);
    this._lanes(); this._read(dt);
    for (const s of this.surprises) if (!s.done && this.t >= s.t){ s.done = true; this._surprise(s.kind); }
    /* the turn: dance, freeze, judge */
    if (this.frozen && this.t >= this.cur.judge) this._judge(this.cur);
    const next = this.plan[this.si + 1];
    if (next && this.t >= next.t0){ this.si++; this.cur = { ...next, snapped: false, judged: false }; }
    const st = this.cur;
    if (st && !st.snapped && this.t >= st.snap) this._snap(st);
    if (this.frozen) for (const i of this._present()){
      const seen = this.live[i] = this.bodies[i] && matchPose(this.bodies[i].seen, this.target);
      this.held[i] = seen && seen.fit ? this.held[i] + dt : 0;
      const m = seen && { ...seen, fit: this.held[i] >= HOLD };
      if (m && m.overall != null && this.t >= st.snap + SETTLE && (!this.best[i] || m.fit > this.best[i].fit || (m.fit === this.best[i].fit && m.overall > this.best[i].overall))) this.best[i] = m;
    }
    /* dancing along: notes float off a child who moves with the music */
    if (!this.frozen && beatAt(this.t, SONG).beat > beat) for (const i of this._present()) if (this.groove[i] > GROOVE) this.notesT[i] = 1;
    for (let i = 0; i < MAX_PLAYERS; i++){
      const m = this.live[i], want = m && m.overall != null ? (m.fit ? 1 : 0.45 * Math.max(0, Math.min(1, (m.overall - 40) / 40))) : 0;      /* (gold, past a half, only when it really fits) */
      this.glow[i] += (want - this.glow[i]) * Math.min(1, dt * 8);
      for (const k of ['dizzy', 'crownT', 'notesT']) this[k][i] = Math.max(0, this[k][i] - dt);
    }
    for (const k of ['trickT', 'toppleT', 'leapT', 'wobbleT']) this[k] = Math.max(0, this[k] - dt);
    if (this.t >= ROUND && !this.over){ this.over = true; music.hold(false); }
  }
  /* the How to play and Ready, Set: nothing moves but the pop-ups */
  startStep(dt){ this.j.step(dt); }
  /* "Finished!": nothing scores now, but the children's Cubos go on copying them */
  holdStep(dt){ this.j.step(dt); this._lanes(); this._read(dt); }
  /* Cubo is frozen in a pose and everyone is copying it */
  get frozen(){ return !!(this.cur && this.cur.snapped && !this.cur.judged); }

  /* each child's place, left to right as they stand: a child the camera loses keeps theirs for LANE_GRACE seconds */
  _lanes(){
    const xs = [];
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      if (p && p.present && p.lm){ this.seenAt[i] = this.t; if (p.centre) this.lastX[i] = p.centre.x; }
      if (this.t - this.seenAt[i] <= LANE_GRACE || (shown(i) && this.seenAt[i] >= 0)) xs.push([i, this.lastX[i]]);
    }
    if (!xs.length && this.laneOf.some(k => k >= 0)) xs.push([this.laneOf.findIndex(k => k >= 0), 0.5]);      /* (nobody in view: one dancer waits, so the place is never empty) */
    this.laneOf.fill(-1);
    xs.sort((a, b) => a[1] - b[1] || a[0] - b[0]).forEach(([i], k) => { this.laneOf[i] = k; });
    this.lanes = Math.max(1, xs.length);
  }
  _read(dt){
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i], was = this.bodies[i];
      if (!p || !p.present || !p.lm){ this.bodies[i] = null; this.groove[i] = 0; continue; }
      const seen = bodyAngles(p.clm || p.lm), draw = drawnAngles(seen);
      this.bodies[i] = { seen, draw };
      const moved = was && dt > 0 ? ['armL', 'armR'].reduce((s, k) => s + Math.abs(Math.sin((draw[k][0] - was.draw[k][0]) * Math.PI / 360)) * 360 / Math.PI, 0) / dt : 0;
      this.groove[i] += (moved - this.groove[i]) * Math.min(1, dt * 3);
    }
  }
  _present(){ const a = []; for (let i = 0; i < this.players; i++) if (this.laneOf[i] >= 0) a.push(i); return a; }

  _snap(st){
    st.snapped = true;
    this.target = cuboPose(st.pose); this.ghosts.clear(); this.best.fill(null); this.live.fill(null); this.held.fill(0); this.notesT.fill(0);
    const { cutTorso } = layout(this.W, this.H, this.lanes);
    this.cut = bakeCutout(this.target, cutTorso, CUBO_COLOUR, st.golden ? 'ui.gold' : 'earth.snow'); this.cutTorso = cutTorso;
    this.trickT = this.toppleT = this.leapT = this.wobbleT = 0;
    if (!st.finale) music.hold(true);
    sfx.pop?.(0.7);
  }
  _judge(st){
    st.judged = true; music.hold(false);
    const L = layout(this.W, this.H, this.lanes), here = this._present();
    let top = null;
    for (const i of here){
      const m = this.best[i], at = L.places[this.laneOf[i]]; this.live[i] = null;
      if (!m || m.overall == null) continue;
      if (!m.fit){ this.dizzy[i] = DIZZY; this.notesT[i] = 1; continue; }
      const pts = st.golden ? 2 : 1;
      this.score[i] += pts;
      this.j.score(at.x, at.top - 10 * L.u, pts, { color: PLAYER_COLORS[i], level: m.perfect || st.golden ? 2 : 1 });
      this.j.burst(at.x, at.foot - at.torso * 1.6, PLAYER_COLORS[i], m.perfect ? 22 : 14, m.perfect ? 1.2 : 0.9);
      if (st.golden) this.j.burst(at.x, at.foot - at.torso * 1.6, color('ui.gold'), 16, 1);
      if (!top || m.overall > top.overall) top = { i, overall: m.overall };
    }
    if (top && here.length >= 2) this.crownT[top.i] = CROWN;
    if (top) (st.golden ? sfx.gold : sfx.combo || sfx.gold)?.(); else if (here.length) sfx.honk?.();
  }
  _surprise(kind){
    if (kind === 'golden') sfx.goldenAppears?.();
    if (kind === 'trick'){ this.trickT = TRICK; sfx.pop?.(0.7); }
    if (kind === 'topple'){ this.toppleT = TOPPLE; sfx.honk?.(); }
    if (kind === 'leap') this.leapT = LEAP;
    if (kind === 'wobbly'){ this.wobbleT = WOBBLE; sfx.honk?.(); }
    if (kind === 'celebrate') sfx.twinkle?.();
  }

  /* ------------------------------------------------------------------------------------------------ drawing */
  draw(c, W, H){
    const L = layout(W, H, this.lanes), { u, pod } = L, st = this.cur, t = this.t, frozen = this.frozen;
    const { n } = beatAt(t, SONG), still = frozen && !st.finale, golden = !!st && st.golden;
    backdrop(c, W, H, pod);
    lights(c, H, pod, n, { still, gold: golden });
    bulbs(c, W, H, frozen ? Math.max(0, (st.judge - t) / (st.judge - st.snap)) : 1);
    spotlight(c, pod.x, pod.y, L.cutTorso * 1.7, u, still ? 0 : Math.sin(n * Math.PI / 4) * pod.w * 0.22);
    const shook = this.j.applyShake(c);
    this._cubo(c, L, n);
    for (let i = 0; i < this.players; i++){
      const m = L.places[this.laneOf[i]], b = this.bodies[i]; if (!m) continue;
      pool(c, m, PLAYER_COLORS[i]);
      if (frozen) drawGhost(c, this._ghost(m.torso), m, this.glow[i]);
      if (!fxState.hidePlayers){
        child(c, m, b?.draw || STAND, seatColour(i));      /* (a child the camera has lost stands and waits) */
        if (unseen(i)) awaySign(c, m.x, m.top, 80 * u, PLAYER_COLORS[i]);
      }
      if (this.dizzy[i] > 0) dizzy(c, m.x, m.top, m.torso * 0.8, t, this.dizzy[i] / DIZZY);
      if (this.notesT[i] > 0) notes(c, m.x + m.torso * 1.1, m.top + 30 * u, 44 * u, this.notesT[i]);
      if (this.crownT[i] > 0){ const k = Math.min(1, (CROWN - this.crownT[i]) * 5); crown(c, m.x, m.top - 10 * u - (1 - k) * 40 * u, 46 * u, u); }
    }
    if (shook) c.restore();
    this.j.draw(c, H);
  }
  /* Cubo on his stage: frozen in the pose (a white edge round him, gold when it is worth two), or dancing, with his leap, his jelly wobble, his trick freeze and his tumble */
  _cubo(c, { pod, cutTorso: T, u }, n){
    const st = this.cur, t = this.t;
    shade(c, pod.x, pod.y, T);
    if (this.frozen){
      drawCutout(c, this.cut, this.target, this.cutTorso, CUBO_COLOUR, pod.x, pod.y, { pop: Math.min(1, (t - st.snap) / 0.2) });
      if (st.golden) for (let q = 0; q < 6; q++){ const a = t * 1.2 + q / 6 * Math.PI * 2; sparkle(c, pod.x + Math.cos(a) * T * 2, pod.y - T * 1.7 + Math.sin(a) * T * 1.5, 18 * u, color('ui.gold', 'light')); }
      return;
    }
    const party = t >= PARTY, up = this.leapT > 0 ? Math.sin(this.leapT / LEAP * Math.PI) : 0, down = this.toppleT > 0 ? Math.min(1, (TOPPLE - this.toppleT) * 3, this.toppleT * 3) : 0;
    const ang = !st ? fullPose(STAND) : this.trickT > 0 ? fullPose(cuboPose(TRICK_POSE)) : up ? fullPose(cuboPose('star')) : danceAt(party ? 'pump' : st.dance, n);
    c.save(); c.translate(pod.x - down * T * 1.5, pod.y - up * T * 0.7 - down * T * 0.75); c.rotate(down * 1.35);      /* (he falls over on his stage, not off it) */
    if (this.wobbleT > 0){ const q = Math.sin(t * 9) * Math.sin(this.wobbleT / WOBBLE * Math.PI); c.transform(1 + q * 0.2, 0, q * 0.15, 1 - q * 0.16, 0, 0); }
    drawCutout(c, null, ang, T, CUBO_COLOUR, 0, 0);
    c.restore();
    if (down === 1) dizzy(c, pod.x + T * 0.9, pod.y - T * 1.9, T * 0.7, t, 1);
  }
  _ghost(torso){
    const key = Math.round(torso);
    if (!this.ghosts.has(key)) this.ghosts.set(key, bakeGhost(this.target, torso));
    return this.ghosts.get(key);
  }

  /* ------------------------------------------------------------------------------------------------ the shell's questions */
  howTo(){ return { move: 'dance', text: 'Copy the pose!', icon: 'acrobat', steps: [{ move: 'dance', text: 'Dance!', secs: 2.6 }, { move: this.target ? CubeKid.figureOf(this.target) : 'dance', text: 'Copy the pose!', secs: 3.4 }] }; }
  /* the loading screen's moments (0298): dancing, and then Cubo freezes in a pose. (No help in play: the Cubo on the stage shows every move) */
  teach(n){ if (n) this.t = this.cur.snap; return false; }
  hud(){ return { score: this.score, nightClock: true, showLives: false }; }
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

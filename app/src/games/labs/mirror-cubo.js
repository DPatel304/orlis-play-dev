/* Mirror Cubo (owner only; LABS): a measuring tool, not a game. A big Cubo copies each player's arms, legs, lean and head one to one, so the owner can SEE on the
   real TV how well the tracker does it before a game is designed on it.

     Keys:  1 smoothed (the app's own settings)   2 raw (no smoothing, no drawing between samples)   3 arms only   4 ghost skeleton over Cubo
            H  hold-still test (3 s, reports the wobble large)   P  copy the pose (cycles the silhouettes, then off)   I  show or hide the readout panel

   What it measures (all from the tracker's own numbers; nothing new is loaded, nothing leaves the page, and the camera's picture is never drawn):
     - the tracker's frames a second and inference time (shared: one camera), and each player's own pose updates a second;
     - the delay from the camera to the drawn pose: measured where it can be (camera frame -> pose landed, smoothing lag), assumed where not (the screen), and
       NOT including the TV's own processing. See mirror-cubo-math.js DelayMeter, and docs/mirror-cubo/README.md;
     - the wobble (jitter) of each limb joint over the last second, raw and smoothed, in pixels of a 1080-high picture;
     - the model's confidence (visibility) in each joint, so a dropped-out leg shows.
   Players stand in columns, left to right as they stand; one player gets the whole screen. */
import { pose, MAX_PLAYERS, PLAYER_COLORS } from '../../tracking/pose.js';
import { color, alpha } from '../assets/palette.js';
import { A, JOINT, POSE_TARGETS, JitterMeter, DelayMeter, HoldStill, cuboJoints, bodyFromAngles, matchPose, torsoOf, visOf, SEEN } from './mirror-cubo-math.js';
import { drawCubo, drawSilhouette, drawGhost, card, text, font, visColour } from './mirror-cubo-art.js';

export const MODES = [
  { key: '1', id: 'smoothed', name: 'Smoothed', note: "the app's own smoothing" },
  { key: '2', id: 'raw', name: 'Raw', note: 'no smoothing, no drawing between looks' },
  { key: '3', id: 'arms', name: 'Arms only', note: 'legs hidden' },
  { key: '4', id: 'ghost', name: 'Ghost skeleton', note: 'the raw points over Cubo' }
];
export const HOLD_SECS = 3;
const ZOOM_UP = 2.3, ZOOM_DOWN = 2.0, ZOOM_ACROSS = 3.4;       /* the window round each player, in torso lengths: above the hips, below them, across */

export default {
  id: 'mirror-cubo', moods: ['move'], unit: '', name: 'Mirror Cubo (tracking test)', stars: 1, accent: color('fav.sky'), secs: 600, endless: true,
  moves: ['arms', 'legs'], lab: true,
  create(n){ return new MirrorCubo(n); }
};

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const pad1 = (v) => (v == null ? '--' : v.toFixed(1));

class MirrorCubo {
  constructor(players){
    this.players = Math.min(MAX_PLAYERS, players || MAX_PLAYERS); this.t = 0; this.over = false; this.W = 1920; this.H = 1080;
    this.mode = 0; this.panel = true; this.poseIx = -1; this.hold = null; this.holdLeft = 0; this.report = null;
    this.s = Array.from({ length: MAX_PLAYERS }, () => this._blank());
    this.delay = new DelayMeter();
    this.dead = false; this._video = null; this._vfc = 0; this._lookT = 0; this._offs = [];
    this._wrapApply();
    this._keys();
  }
  _blank(){ return { raw: null, rawJ: new JitterMeter(1), smJ: new JitterMeter(1), stamps: [], rate: 0, hx: null, hy: null, size: 0.1, match: null, lastIv: null, seenAt: -9 }; }

  /* ---- the tracker's samples: the raw look (before any smoothing) is taken as it goes into the tracker; the smoothed one as it comes out ---- */
  _wrapApply(){
    /* (a round that was never torn down left its wrapper: take that off first, so wrappers do not pile up) */
    if (pose._apply && pose._apply.__mirrorCuboOrig) pose._apply = pose._apply.__mirrorCuboOrig;
    const self = this, orig = pose._apply;
    this._orig = orig;
    this._wrapper = function(p, lm, dt){
      const r = orig.call(this, p, lm, dt);
      try { if (self._alive()) self._sample(p, lm); } catch (e){ /* (a measure never stops the tracker) */ }
      return r;
    };
    this._wrapper.__mirrorCuboOrig = orig;
    pose._apply = this._wrapper;
  }
  _sample(p, lm){
    const i = p.id;
    if (i == null || i >= MAX_PLAYERS) return;
    const s = this.s[i], t = this.t;
    const raw = lm.map(k => ({ x: k.x, y: k.y, v: k.v ?? k.visibility ?? 1 }));
    s.raw = raw; s.rawAt = t;
    s.rawJ.add(t, raw);
    const sm = p.lm ? p.lm.map(k => ({ x: k.x, y: k.y, v: k.v ?? k.visibility ?? 1 })) : raw;       /* (the filtered sample the tracker just made) */
    s.smJ.add(t, sm);
    s.stamps.push(t); while (s.stamps.length && s.stamps[0] < t - 1) s.stamps.shift();
    s.seenAt = t;
    if (this.hold && !this.hold.done) this.hold.add(i, t, raw, sm);
    this.delay.landed(i, now(), pose.inferMs, !!pose.worker, pose.fps > 1 ? 1000 / pose.fps : 33);
  }

  /* The shell never tears a round down (it just stops stepping it), so this finds out for itself when its round is over: it is the round being played while the
     shell is in play mode; once it has been, and the shell has left play (Home, the results), it lets go of the keys and the tracker for good. Without a shell
     (the tests) it is alive until destroyed. */
  _alive(){
    if (this.dead) return false;
    const mode = globalThis.__mode, round = globalThis.__round;
    if (typeof mode !== 'function' || typeof round !== 'function') return true;
    let playing = false;
    try { playing = mode() === 'play' && round() === this; } catch (e){ return true; }
    if (playing){ this.sawPlay = true; return true; }
    if (this.sawPlay) this.destroy();
    return false;
  }

  /* ---- the camera's frames, only for their times (the picture itself is never touched) ---- */
  _watchVideo(){
    const v = pose.video;
    if (v === this._video) return;
    this._video = v;
    if (!v || typeof v.requestVideoFrameCallback !== 'function') return;
    const loop = (t, md) => { if (this.dead || this._video !== v) return; try { this.delay.frame(t, md); } catch (e){ /* (not counted) */ } this._vfc = v.requestVideoFrameCallback(loop); };
    this._vfc = v.requestVideoFrameCallback(loop);
  }

  /* ---- the keys (the owner's; they take the same keys the shell uses for its own owner tools, so the shell's do not also fire) ---- */
  _keys(){
    if (typeof addEventListener !== 'function') return;
    this._onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || !e.key || !this._alive()) return;
      if (this.key(e.key)){ e.preventDefault && e.preventDefault(); e.stopImmediatePropagation && e.stopImmediatePropagation(); }
    };
    addEventListener('keydown', this._onKey, true);
  }
  /* a key by name; true if Mirror Cubo took it */
  key(k){
    k = String(k).toLowerCase();
    const m = MODES.findIndex(q => q.key === k);
    if (m >= 0){ this.setMode(m); this.report = null; return true; }
    if (k === 'h'){ this.startHold(); return true; }
    if (k === 'p'){ this.nextPose(); this.report = null; return true; }
    if (k === 'i'){ this.panel = !this.panel; return true; }
    return false;
  }
  setMode(m){ this.mode = Math.max(0, Math.min(MODES.length - 1, m | 0)); }
  nextPose(){ this.poseIx = this.poseIx + 1 >= POSE_TARGETS.length ? -1 : this.poseIx + 1; }
  startHold(){ this.hold = new HoldStill(HOLD_SECS); this.holdLeft = HOLD_SECS; this.report = null; for (const s of this.s){ s.rawJ.clear(); s.smJ.clear(); } }

  /* ---- each frame ---- */
  step(dt, W, H){
    this.t += dt; if (W) this.W = W; if (H) this.H = H;
    this._alive();
    this._watchVideo();
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i], s = this.s[i];
      if (!p || !p.present || !p.lm){ s.hx = null; s.match = null; continue; }
      const lm = p.clm || p.lm;
      const hx = ((lm[23].x + lm[24].x) / 2) * A, hy = (lm[23].y + lm[24].y) / 2, tor = torsoOf(lm);
      if (s.hx == null){ s.hx = hx; s.hy = hy; s.size = Math.max(0.03, tor); }
      else {
        const k = 1 - Math.exp(-dt / 1.2);
        s.hx += (hx - s.hx) * k; s.hy += (hy - s.hy) * k;
        s.size += (tor - s.size) * (tor > s.size ? 0.3 : Math.min(1, dt * 0.2));      /* (their standing size: a crouch or a lean does not shrink it for long) */
        s.size = Math.max(0.03, s.size);
      }
      s.rate = s.stamps.filter(x => x > this.t - 1).length;
      s.lastIv = p.seg ? p.seg.iv : null;
      if (this.poseIx >= 0){
        const m = matchPose(lm, POSE_TARGETS[this.poseIx]), k = Math.min(1, dt * 6);
        const sm = s.match || (s.match = {});
        for (const key of ['armL', 'armR', 'legL', 'legR']){
          const v = m[key] ? m[key].pct : null;
          sm[key] = v == null ? null : sm[key] == null ? v : sm[key] + (v - sm[key]) * k;
        }
        sm.overall = m.overall == null ? null : sm.overall == null ? m.overall : sm.overall + (m.overall - sm.overall) * k;
      } else s.match = null;
    }
    if (this.hold && !this.hold.done){
      this.holdLeft -= dt;
      if (this.holdLeft <= 0){ this.hold.done = true; this.report = this.hold.report(this.H); this.reportAt = this.t; }
    }
  }

  /* ---- who is where on the screen ---- */
  _present(){
    const out = [];
    for (let i = 0; i < this.players; i++){ const p = pose.players[i], s = this.s[i]; if (p && p.present && p.lm && s.hx != null) out.push(i); }
    return out.sort((a, b) => this.s[a].hx - this.s[b].hx);
  }
  /* the screen's column for each (n columns, left to right) and how camera points land in it */
  _frame(list, W, H){
    const n = list.length, top = Math.round(H * 0.085), panelH = this.panel && n > 1 ? Math.round(H * 0.25) : 0, bot = H - 8 - panelH;
    return list.map((i, k) => {
      const s = this.s[i], colW = W / n, cx = colW * (k + 0.5), areaH = bot - top;
      const S = Math.min(areaH / (ZOOM_UP + ZOOM_DOWN), colW * 1.3 / ZOOM_ACROSS) / s.size;       /* pixels a picture height of the camera becomes */
      const cy = (top + bot) / 2 + ((ZOOM_UP - ZOOM_DOWN) / 2) * s.size * S;
      return { i, k, n, x0: colW * k, colW, cx, cy, S, panelY: bot + 4, to: (x, y) => ({ x: cx + (x * A - s.hx) * S, y: cy + (y - s.hy) * S }) };
    });
  }

  draw(c, W, H){
    this.W = W; this.H = H;
    c.save();
    c.fillStyle = color('shade.paper'); c.fillRect(0, 0, W, H);
    /* a faint grid, so a wobble can be seen against something that is still */
    c.strokeStyle = alpha('shade.line', 0.9); c.lineWidth = 1; c.beginPath();
    for (let x = 0; x <= W; x += H / 12){ c.moveTo(x, 0); c.lineTo(x, H); }
    for (let y = 0; y <= H; y += H / 12){ c.moveTo(0, y); c.lineTo(W, y); }
    c.stroke();
    const list = this._present(), frames = this._frame(list, W, H);
    if (frames.length > 1){ c.strokeStyle = alpha('shade.mid', 0.5); c.lineWidth = 2; c.beginPath(); for (const f of frames.slice(1)){ c.moveTo(f.x0, 0); c.lineTo(f.x0, H); } c.stroke(); }
    for (const f of frames) this._drawPlayer(c, f, W, H);
    this._drawBar(c, W, H, frames.length);
    if (!frames.length) this._drawEmpty(c, W, H);
    if (this.hold && !this.hold.done) this._drawHolding(c, W, H);
    else if (this.report) this._drawReport(c, W, H, frames);
    c.restore();
  }

  _lmFor(i){
    const p = pose.players[i], s = this.s[i];
    if (this.mode === 1 && s.raw) return s.raw;                       /* raw: the last look as it came from the model */
    return p.clm || p.lm;
  }
  _drawPlayer(c, f, W, H){
    const i = f.i, s = this.s[i], col = PLAYER_COLORS[i], lm = this._lmFor(i), mode = MODES[this.mode].id;
    if (this.poseIx >= 0){
      const t = POSE_TARGETS[this.poseIx];
      drawSilhouette(c, cuboJoints(bodyFromAngles(t, { x: s.hx / A, y: s.hy, torso: s.size }), f.to), { alpha: 0.3 });
    }
    const j = cuboJoints(lm, f.to);
    drawCubo(c, j, { col, legs: mode !== 'arms' });
    if (mode === 'ghost' && s.raw) drawGhost(c, s.raw, f.to, { r: Math.max(3.5, j.u * 0.045) });
    if (this.poseIx >= 0 && s.match) this._drawMatchPills(c, j, s.match, col);
    if (this.panel) this._drawPanel(c, f, i, W, H);
  }
  _drawMatchPills(c, j, m, col){
    const pill = (p, v, label) => {
      if (v == null){ return; }
      const px = Math.max(18, j.u * 0.2), s = `${Math.round(v)}%`;
      c.save(); c.font = font(px, 700); const w = c.measureText(s).width + px * 0.8;
      c.beginPath(); c.roundRect(p.x - w / 2, p.y - px * 1.9, w, px * 1.4, px * 0.4);
      c.fillStyle = v >= 80 ? color('touch.mint') : v >= 50 ? color('touch.sunflower') : color('touch.cherry'); c.fill();
      c.strokeStyle = color('shade.ink'); c.lineWidth = 2; c.stroke();
      c.fillStyle = color('shade.ink'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, p.x, p.y - px * 1.2); c.restore();
    };
    pill(j.wristL, m.armL); pill(j.wristR, m.armR); pill(j.ankleL, m.legL); pill(j.ankleR, m.legR);
  }

  /* ---- the readout panel, one per player ---- */
  _drawPanel(c, f, i, W, H){
    const s = this.s[i], p = pose.players[i], lm = p.clm || p.lm, n = f.n;
    const px = Math.round(H * (n > 2 ? 0.0165 : 0.0185)), lh = Math.round(px * 1.28), pw = Math.round(Math.min(f.colW - 16, n === 1 ? H * 0.46 : H * 0.5));
    const rows = WATCHED_ROWS;
    const lines = 4 + rows.length + (this.poseIx >= 0 ? 1 : 0);
    const ph = lines * lh + px, x = n === 1 ? 12 : f.x0 + (f.colW - pw) / 2, y = n === 1 ? H - ph - 12 : Math.min(f.panelY, H - ph - 6);
    card(c, x, y, pw, ph);
    const col = PLAYER_COLORS[i], xx = x + px * 0.7;
    let yy = y + lh;
    c.save(); c.beginPath(); c.roundRect(xx, yy - px * 0.95, px * 1.1, px * 1.1, px * 0.25); c.fillStyle = col; c.fill(); c.strokeStyle = color('shade.card'); c.lineWidth = 2; c.stroke(); c.restore();
    text(c, `Player ${i + 1}`, xx + px * 1.5, yy, px * 1.1, { w: 700 });
    const cam = pose.usingCamera;
    text(c, cam ? `tracker ${pad1(pose.fps)} fps  ${pad1(pose.inferMs)} ms/look` : 'no camera: scripted or mouse', x + pw - px * 0.7, yy, px * 0.9, { align: 'right', col: alpha('shade.card', 0.8) });
    yy += lh;
    const sm = this.mode === 1 ? s.rawJ : s.smJ;
    text(c, `pose updates ${s.rate}/s   zoom x${(f.S / H).toFixed(1)}   wobble: ${this.mode === 1 ? 'raw' : 'smoothed'}`, xx, yy, px * 0.92, { col: alpha('shade.card', 0.85) });
    yy += lh;
    const d = this.delay.read(i, s.lastIv);
    text(c, delayLine(d), xx, yy, px * 0.92, { col: d.totalMs != null ? color('shade.card') : color('touch.sunflower') });
    yy += lh;
    /* the table: visibility L R, wobble L R */
    const c1 = xx + pw * 0.27, c2 = xx + pw * 0.42, c3 = xx + pw * 0.62, c4 = xx + pw * 0.8;
    text(c, 'joint', xx, yy, px * 0.85, { col: alpha('shade.card', 0.6) });
    text(c, 'seen L', c1, yy, px * 0.85, { col: alpha('shade.card', 0.6), align: 'right' }); text(c, 'R', c2, yy, px * 0.85, { col: alpha('shade.card', 0.6), align: 'right' });
    text(c, 'wobble L', c3, yy, px * 0.85, { col: alpha('shade.card', 0.6), align: 'right' }); text(c, 'R px', c4, yy, px * 0.85, { col: alpha('shade.card', 0.6), align: 'right' });
    yy += lh;
    for (const name of rows){
      const [a, b] = JOINT[name];
      text(c, name, xx, yy, px, { w: 600 });
      for (const [k, side, cx] of [[a, 'L', c1], [b, 'R', c2]]){ const v = visOf(lm[k]); text(c, v.toFixed(2), cx, yy, px, { col: visColour(v), align: 'right', w: 700 }); }
      if (name === 'shoulder' || name === 'hip'){ text(c, '-', c3, yy, px, { col: alpha('shade.card', 0.4), align: 'right' }); text(c, '-', c4, yy, px, { col: alpha('shade.card', 0.4), align: 'right' }); }
      else for (const [side, cx] of [['L', c3], ['R', c4]]){
        const w = sm.read(name + side, this.H), v = w.n < 3 ? null : w.rms;
        text(c, v == null ? '--' : v.toFixed(1), cx, yy, px, { col: v == null ? alpha('shade.card', 0.4) : v < 4 ? color('touch.mint') : v < 12 ? color('touch.sunflower') : color('touch.cherry'), align: 'right', w: 700 });
      }
      yy += lh;
    }
    if (this.poseIx >= 0){
      const m = s.match || {}, f0 = (v) => (v == null ? '--' : Math.round(v) + '%');
      text(c, `match  arms ${f0(m.armL)} ${f0(m.armR)}   legs ${f0(m.legL)} ${f0(m.legR)}   all ${f0(m.overall)}`, xx, yy, px * 0.95, { w: 700, col: color('touch.sunflower') });
    }
  }

  /* ---- the bar across the top ---- */
  _drawBar(c, W, H, n){
    const px = Math.round(H * 0.024), y = Math.round(H * 0.052);
    card(c, 0, 0, W, Math.round(H * 0.07), { r: 0, a: 0.86 });
    text(c, 'Mirror Cubo', 18, y, px * 1.1, { w: 700 });
    let x = 18 + px * 9;
    MODES.forEach((m, k) => {
      const on = k === this.mode, s = `${m.key} ${m.name}`;
      c.save(); c.font = font(px * 0.95, on ? 700 : 500); const w = c.measureText(s).width + px; c.restore();
      if (on){ c.save(); c.beginPath(); c.roundRect(x - px * 0.3, y - px * 1.0, w, px * 1.4, px * 0.3); c.fillStyle = color('fav.sky'); c.fill(); c.restore(); }
      text(c, s, x + px * 0.2, y, px * 0.95, { w: on ? 700 : 500, col: on ? color('shade.ink') : alpha('shade.card', 0.85) });
      x += w + px * 0.4;
    });
    text(c, 'H hold still   P copy the pose   I panel', W - 18, y, px * 0.9, { align: 'right', col: alpha('shade.card', 0.8) });
    if (this.poseIx >= 0) text(c, `Copy:  ${POSE_TARGETS[this.poseIx].name}`, W / 2, Math.round(H * 0.115), px * 1.5, { w: 700, align: 'center', col: color('shade.ink') });
  }
  _drawEmpty(c, W, H){ text(c, 'Step in front of the camera', W / 2, H * 0.5, H * 0.045, { w: 700, align: 'center', col: color('shade.ink') }); }
  _drawHolding(c, W, H){
    const px = H * 0.06;
    card(c, W * 0.3, H * 0.4, W * 0.4, H * 0.2, { a: 0.88 });
    text(c, 'Hold still', W / 2, H * 0.49, px, { w: 700, align: 'center' });
    text(c, `${Math.max(0, this.holdLeft).toFixed(1)} s`, W / 2, H * 0.56, px * 0.9, { w: 700, align: 'center', col: color('touch.sunflower') });
  }
  /* the hold-still report, large: per player, per limb joint, the wobble in pixels, raw next to smoothed */
  _drawReport(c, W, H, frames){
    const ids = Object.keys(this.report).map(Number);
    if (!ids.length){ card(c, W * 0.25, H * 0.4, W * 0.5, H * 0.18, { a: 0.9 }); text(c, 'Nobody was in view for the test', W / 2, H * 0.51, H * 0.04, { w: 700, align: 'center' }); return; }
    const n = ids.length, colW = (W - 40) / n, px = Math.round(Math.min(H * 0.036, colW / 15));
    card(c, 12, H * 0.085, W - 24, H * 0.9, { a: 1 });
    text(c, 'Hold still: how much each point wobbled in 3 seconds (pixels of a 1080-high picture; smaller is steadier)', 30, H * 0.09 + px * 1.5, px * 0.85, { col: alpha('shade.card', 0.8) });
    ids.forEach((i, k) => {
      const r = this.report[i], x = 20 + colW * k + px * 0.5, rows = ['wrist', 'elbow', 'knee', 'ankle'];
      let y = H * 0.09 + px * 3.6;
      c.save(); c.beginPath(); c.roundRect(x, y - px, px * 1.1, px * 1.1, px * 0.25); c.fillStyle = PLAYER_COLORS[i]; c.fill(); c.restore();
      text(c, `Player ${i + 1}`, x + px * 1.5, y, px * 1.15, { w: 700 });
      y += px * 1.7;
      const cr = x + colW * 0.5, cs = x + colW * 0.84;
      text(c, 'raw', cr, y, px * 0.85, { col: alpha('shade.card', 0.6), align: 'right' }); text(c, 'smoothed', cs, y, px * 0.85, { col: alpha('shade.card', 0.6), align: 'right' });
      y += px * 1.45;
      let worstRaw = 0, worstSm = 0;
      for (const name of rows) for (const side of ['L', 'R']){
        const a = r.raw.joints[name + side], b = r.smooth.joints[name + side];
        text(c, `${name} ${side}`, x, y, px, { w: 600 });
        for (const [q, cx] of [[a, cr], [b, cs]]){
          const ok = q.n >= 6, v = q.rms;
          text(c, ok ? v.toFixed(1) : 'not seen', cx, y, px * 1.1, { w: 700, align: 'right', col: !ok ? color('touch.cherry') : v < 2 ? color('touch.mint') : v < 6 ? color('touch.sunflower') : color('touch.cherry') });
        }
        if (a.n >= 6) worstRaw = Math.max(worstRaw, a.max); if (b.n >= 6) worstSm = Math.max(worstSm, b.max);
        y += px * 1.45;
      }
      y += px * 0.4;
      text(c, `farthest: raw ${worstRaw.toFixed(1)}, smoothed ${worstSm.toFixed(1)}`, x, y, px * 0.85, { col: alpha('shade.card', 0.8) });
      y += px * 1.3;
      if (r.raw.moved || r.smooth.moved) text(c, `You moved ${Math.max(r.raw.drift, r.smooth.drift).toFixed(0)} px: these are partly your movement`, x, y, px * 0.85, { col: color('touch.sunflower'), w: 700 });
      else text(c, `Held still (drifted ${Math.max(r.raw.drift, r.smooth.drift).toFixed(0)} px)`, x, y, px * 0.85, { col: color('touch.mint'), w: 700 });
      y += px * 1.2;
      text(c, `${r.samples} looks in 3 s`, x, y, px * 0.8, { col: alpha('shade.card', 0.6) });
    });
    text(c, 'H: again    1 to 4 or P: close', W / 2, H * 0.965, px * 0.85, { align: 'center', col: alpha('shade.card', 0.7) });
  }

  howTo(){ return { move: null, icon: 'hand', text: 'Step in view. 1 to 4: modes. H: hold still. P: copy a pose.' }; }
  hud(){ return { score: [], hideScore: true, hideClock: true }; }
  pausable(){ return true; }
  tally(){ return []; }
  winner(){ return null; }
  value(){ return 0; }
  destroy(){
    this.dead = true;
    if (pose._apply === this._wrapper) pose._apply = this._orig;
    if (typeof removeEventListener === 'function' && this._onKey) removeEventListener('keydown', this._onKey, true);
    try { if (this._video && this._vfc && this._video.cancelVideoFrameCallback) this._video.cancelVideoFrameCallback(this._vfc); } catch (e){ /* (gone) */ }
  }
}
const WATCHED_ROWS = ['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle'];

/* "delay ~96 ms (cam 58 + smooth 30 + screen 8)": what is known, and which part is not */
export function delayLine(d){
  if (!d.haveFrames) return 'delay: no camera frames (nothing measured)';
  if (d.camMs == null || d.smoothMs == null) return 'delay: waiting for a look';
  const star = d.camSource === 'capture' ? '' : ' *';                    /* (* the camera did not say when it took the picture: its own time is missing) */
  return `delay ~${Math.round(d.totalMs)} ms est (cam ${Math.round(d.camMs)} + smooth ${Math.round(d.smoothMs)} + screen ${Math.round(d.screenMs)})${star}`;
}

/* Orlis avatars (decision 0042): every child is the same little cube character - the same cube head (rounded corners, a light top edge,
   a shaded side), one body with stubby arms and legs, a painted face, the thin paper edge and a soft shadow. A child chooses only five
   things (see look.js): their colour (a favourite, which is also their player colour), their face, something on top (hair pieces too),
   an outfit with a second colour, and one extra. Cubo is the blue one with the default face.

   Colours are palette names (0040) and the shade and highlight come from the base by rule (0041): shade toward the palette's purple-grey,
   light toward white, so nothing here picks a shade by hand and nothing is a raw colour code.

     head(c, x, y, r, look, t, opts)        the cube head, centred at (x, y), r = half its width; opts.back: seen from behind (no face)
     body(c, x, base, h, look, t, pose)     the whole character standing, feet at (x, base), h tall; pose: 'stand', 'wave', 'cheer', 'reach'
     portrait(c, x, y, s, look, t)          a head on a rounded tile, for name chips and tiles
     figure(c, lm, W, H, look, t, opts)     the character drawn over a player's tracked body (arms where theirs are, head tilting with theirs)
     surprise(rand)                         a random look
   `look` may be any look that was ever stored (look.js carries old ones over) or null (Cubo). */
import { color, alpha, tone } from '../games/assets/palette.js';
import { PARTS, CUBO, isPaletteName, normalizeLook, surprise as randomLook } from './look.js';
import { POSES, FRAMES, frameAt } from '../games/figure.js';
import { wornOf, hatRoom, drawBackLayer, drawTorsoFront, drawHeadFront } from './accessories.js';

export { PARTS };
export const surprise = randomLook;

/* ---------- the colours of one look ---------- */
/* two more mouths for Cubo's story faces (an open grin, a gasp); they are not in the creator's choices (look.js PARTS) */
const STORY_MOUTH = new Set(['open', 'gasp', 'smirk']);
const BROWS = new Set(['up', 'raise']);
/* what is moving in the face right now (set by body for the one figure it draws): { blink, look: [x, y], talk: 0..1 | null } */
let live = null;
const cache = new WeakMap();
function resolve(look){
  const key = look && typeof look === 'object' ? look : null;
  const hit = key && cache.get(key); if (hit) return hit;
  /* (paint: any palette colour, for a Cubo who is nobody's player, so never in a child's colour: the giants in Crumbs) */
  const L = normalizeLook(look), base = isPaletteName(look && look.paint) ? look.paint : 'fav.' + L.colour, c = color(base), c2 = color(L.outfitColour), white = L.outfitColour === 'shade.card';
  const a = {
    c, c2, c2n: L.outfitColour, t2n: white ? 'ui.go' : L.outfitColour, white, brow: BROWS.has(look && look.face && look.face.brow) ? look.face.brow : null, eyes: L.face.eyes, mouth: STORY_MOUTH.has(look && look.face && look.face.mouth) ? look.face.mouth : L.face.mouth, top: L.top, fit: L.outfit, extra: L.extra,
    shade: color(base, 'shade'), light: color(base, 'light'),
    /* the second colour for things that must not vanish into a white body (hats, a scarf, a cape) */
    t2: white ? color('ui.go') : c2
  };
  if (key) cache.set(key, a);
  return a;
}
const INK = () => color('shade.ink');
/* a pale icy wash over the colours of a look (the outline is not one of them) */
export const mixHex = (c1, c2, k) => { if (!/^#[0-9a-f]{6}$/i.test(c1) || !/^#[0-9a-f]{6}$/i.test(c2)) return c1; const A = parseInt(c1.slice(1), 16), B = parseInt(c2.slice(1), 16), ch = (sh) => Math.round(((A >> sh) & 255) * (1 - k) + ((B >> sh) & 255) * k); return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1); };
const frosted = new WeakMap();
const frost = (a) => { let f = frosted.get(a); if (!f){ const ice = color('sea.sunlit'), m = (c) => mixHex(c, ice, 0.25); f = { ...a, c: m(a.c), c2: m(a.c2), shade: m(a.shade), light: m(a.light), t2: m(a.t2) }; frosted.set(a, f); } return f; };

const rr = (x, a, b, w, h, q) => { x.beginPath(); x.moveTo(a + q, b); x.arcTo(a + w, b, a + w, b + h, q); x.arcTo(a + w, b + h, a, b + h, q); x.arcTo(a, b + h, a, b, q); x.arcTo(a, b, a + w, b, q); x.closePath(); };
const dot = (x, px, py, r) => { x.beginPath(); x.arc(px, py, Math.max(0.1, r), 0, Math.PI * 2); };

/* The painted light (2026-12-11, the art rollout): Cubo and every kid are lit like the new pictures - a gentle light from the upper
   left (a lit top-left, a shaded bottom-right) and a soft shine on the head, body and limbs; the shape, face and colours are as before.
   ?cubostyle=flat shows the old flat look (today's band and side stripe), ?cubostyle=soft the light over the old band, to compare. */
let STYLE = 'soft2';
try { const q = typeof location !== 'undefined' && new URLSearchParams(location.search).get('cubostyle'); if (q === 'flat' || q === 'soft' || q === 'soft2') STYLE = q; } catch {}
/* paintedLight: the same light on any drawn shape (the HUD's paper pieces and the move card use it too, so the shell matches Cubo).
   shape() traces the path to light; (x0, y0, w, h) its box; k the strength; shine false leaves out the soft shine spot. */
export function paintedLight(x, shape, x0, y0, w, h, k = 1, { shine = true } = {}){ softShade(x, shape, x0, y0, w, h, k, shine); }
function softShade(x, shape, x0, y0, w, h, k = 1, shine = true){
  if (STYLE === 'flat' || typeof x.createLinearGradient !== 'function') return;
  const g = x.createLinearGradient(x0, y0, x0 + w, y0 + h);
  if (!g || typeof g.addColorStop !== 'function') return;   /* (a test's stand-in canvas) */
  x.save(); shape(); x.clip();
  g.addColorStop(0, alpha('earth.snow', 0.30 * k)); g.addColorStop(0.45, alpha('earth.snow', 0)); g.addColorStop(0.6, alpha('shade.shadow', 0)); g.addColorStop(1, alpha('shade.shadow', 0.28 * k));
  x.fillStyle = g; x.fillRect(x0 - h - 2, y0 - h - 2, w + h * 2 + 4, h * 3 + 4);      /* (a bent limb goes outside its box) */
  if (shine){ x.fillStyle = alpha('earth.snow', 0.38 * k); x.beginPath(); x.ellipse(x0 + w * 0.26, y0 + h * 0.2, w * 0.16, h * 0.08, -0.35, 0, Math.PI * 2); x.fill(); }
  x.restore();
}

/* ---------- the head: origin at the middle of its top edge; S is the character's height ---------- */
function drawHead(x, a, S, back, t){
  const c = a.c, hw = S * 0.46, hh = S * 0.42, hx = -hw / 2, hy = 0, q = hw * 0.2, ink = INK();
  x.save(); x.lineJoin = 'round'; x.lineCap = 'round';
  /* the cube: base, a light top edge, a shaded side, the thin ink edge */
  x.fillStyle = c; rr(x, hx, hy, hw, hh, q); x.fill();
  x.save(); rr(x, hx, hy, hw, hh, q); x.clip();
  if (STYLE !== 'soft2'){
    x.fillStyle = a.light; x.fillRect(hx, hy, hw, hh * 0.14);
    x.fillStyle = a.shade; x.fillRect(hx + hw * 0.8, hy, hw * 0.2, hh);
  }
  x.restore();
  softShade(x, () => rr(x, hx, hy, hw, hh, q), hx, hy, hw, hh);
  x.strokeStyle = ink; x.lineWidth = S * 0.016; rr(x, hx, hy, hw, hh, q); x.stroke();
  const blink = live ? live.blink : (t % 4.3) > 4.18;
  const glance = live && live.look || [0, 0], talk = live && live.talk != null ? live.talk : null;

  if (!back){
    /* the face: always the same painted style - big friendly eyes with a shine, a wide mouth */
    const fy = hy + hh * 0.5, ex = hw * 0.2, er = S * 0.05;
    x.fillStyle = ink; x.strokeStyle = ink; x.lineWidth = S * 0.014;
    /* tall oval eyes (old Cubo's size) with a clear white shine, upper left, about a fifth of the eye's width across */
    const oval = (cx, ey, rx, ry) => { x.beginPath(); x.ellipse(cx, ey, rx, ry, 0, 0, 7); x.fill(); x.fillStyle = color('earth.snow'); dot(x, cx - rx * 0.3, ey - ry * 0.34, rx * 0.4); x.fill(); x.fillStyle = ink; };
    [-1, 1].forEach((s) => {
      const cx = s * ex - hw * 0.04 + glance[0] * er * 0.4, ey = fy + glance[1] * er * 0.3, rx = er * 0.64, ry = er * 0.98;
      if (blink && a.eyes !== 'happy' && a.eyes !== 'sleepy' && !(a.eyes === 'wink' && s > 0)){ x.beginPath(); x.moveTo(cx - rx, ey); x.lineTo(cx + rx, ey); x.stroke(); return; }
      if (a.eyes === 'dot') oval(cx, ey, rx, ry);
      if (a.eyes === 'wide') oval(cx, ey, rx * 1.12, ry * 1.12);
      if (a.eyes === 'happy' || (a.eyes === 'wink' && s > 0)){ x.beginPath(); x.arc(cx, ey + er * 0.45, er * 0.85, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); }
      if (a.eyes === 'wink' && s < 0) oval(cx, ey, rx, ry);
      if (a.eyes === 'sleepy'){ x.beginPath(); x.moveTo(cx - rx, ey); x.lineTo(cx + rx, ey); x.stroke(); }
      if (a.eyes === 'star'){ x.beginPath(); for (let k = 0; k < 10; k++){ const an = -Math.PI / 2 + k * Math.PI / 5, R = k % 2 ? er * 0.65 : er * 1.5; x.lineTo(cx + Math.cos(an) * R, ey + Math.sin(an) * R); } x.closePath(); x.fill(); }
      /* eyebrows only for an expression: both arched high for a gasp, one raised over the open eye for a wink */
      if (a.brow === 'up' || (a.brow === 'raise' && s < 0)){
        x.lineWidth = S * 0.014;
        const by0 = ey - ry * (a.brow === 'up' ? 2.05 : 1.85);
        x.beginPath(); x.moveTo(cx - rx * 1.2, by0 + er * 0.3); x.quadraticCurveTo(cx, by0 - er * 0.55, cx + rx * 1.2, by0 + er * 0.3);
        x.stroke();
      }
    });
    const my = fy + hh * 0.22, mx = -hw * 0.04;
    x.fillStyle = ink;
    /* while he talks the mouth opens and closes (a gasp or an "o" stays as it is) */
    const mouth = talk != null && a.mouth !== 'gasp' && a.mouth !== 'o' ? 'open' : a.mouth, k = talk != null && mouth === 'open' ? 0.3 + 0.7 * talk : 1;
    if (mouth === 'smile'){ x.beginPath(); x.arc(mx, my - S * 0.025, S * 0.052, Math.PI * 0.2, Math.PI * 0.8); x.stroke(); }
    if (mouth === 'grin'){ x.beginPath(); x.moveTo(mx - S * 0.065, my - S * 0.012); x.quadraticCurveTo(mx, my + S * 0.07, mx + S * 0.065, my - S * 0.012); x.closePath(); x.fill(); }
    if (mouth === 'open'){ x.beginPath(); x.moveTo(mx - S * 0.075, my - S * 0.03); x.quadraticCurveTo(mx, my - S * 0.015, mx + S * 0.075, my - S * 0.03); x.quadraticCurveTo(mx + S * 0.06, my + S * 0.075 * k, mx, my + S * 0.075 * k); x.quadraticCurveTo(mx - S * 0.06, my + S * 0.075 * k, mx - S * 0.075, my - S * 0.03); x.closePath(); x.fill(); x.save(); x.clip(); x.fillStyle = color('touch.bubblegum', 'light'); x.beginPath(); x.ellipse(mx, my + S * 0.08 * k, S * 0.036, S * 0.032 * k, 0, 0, 7); x.fill(); x.restore(); x.fillStyle = ink; }
    if (mouth === 'gasp'){ x.beginPath(); x.ellipse(mx, my + S * 0.015, S * 0.036, S * 0.056, 0, 0, 7); x.fill(); }
    if (mouth === 'o'){ x.beginPath(); x.ellipse(mx, my, S * 0.02, S * 0.028, 0, 0, 7); x.fill(); }
    /* Cubo's smirk: a lopsided smile, one corner up (it was the cat mouth, which read as a sideways "B" flashing by in How to play: owner, 2026-12-08) */
    if (mouth === 'smirk'){ x.beginPath(); x.moveTo(mx - S * 0.05, my - S * 0.012); x.quadraticCurveTo(mx + S * 0.01, my + S * 0.04, mx + S * 0.058, my - S * 0.045); x.stroke(); }
    if (mouth === 'cat'){ x.beginPath(); x.arc(mx - S * 0.022, my - S * 0.01, S * 0.022, 0, Math.PI); x.arc(mx + S * 0.022, my - S * 0.01, S * 0.022, 0, Math.PI); x.stroke(); }
    /* the tongue: clearly out (owner, 2026-12-02: it was tiny) - a big rounded tongue hanging from the smile, with its centre crease, the ink edge round it */
    if (mouth === 'tongue'){
      x.fillStyle = color('touch.bubblegum', 'light'); x.lineWidth = S * 0.011;
      x.beginPath(); x.moveTo(mx - S * 0.042 + S * 0.008, my + S * 0.012); x.lineTo(mx - S * 0.042 + S * 0.008, my + S * 0.05); x.quadraticCurveTo(mx + S * 0.008, my + S * 0.108, mx + S * 0.042 + S * 0.008, my + S * 0.05); x.lineTo(mx + S * 0.042 + S * 0.008, my + S * 0.012); x.closePath(); x.fill(); x.stroke();
      x.beginPath(); x.moveTo(mx + S * 0.008, my + S * 0.03); x.lineTo(mx + S * 0.008, my + S * 0.066); x.stroke();
      x.fillStyle = ink; x.lineWidth = S * 0.014;
      x.beginPath(); x.arc(mx, my - S * 0.025, S * 0.052, Math.PI * 0.2, Math.PI * 0.8); x.stroke();
    }
    if (a.extra === 'cheeks' || a.extra === 'freckles'){
      x.fillStyle = a.extra === 'cheeks' ? alpha('touch.bubblegum', 0.45) : a.shade;
      [-1, 1].forEach((s) => {
        if (a.extra === 'cheeks'){ x.beginPath(); x.ellipse(s * hw * 0.3 - hw * 0.04, my - S * 0.015, S * 0.028, S * 0.016, 0, 0, 7); x.fill(); }
        else for (let k = 0; k < 3; k++){ x.beginPath(); x.arc(s * hw * 0.3 - hw * 0.04 + (k - 1) * S * 0.014, my - S * 0.02 + (k % 2) * S * 0.008, S * 0.006, 0, 7); x.fill(); }
      });
    }
    if (a.extra === 'glasses'){ x.strokeStyle = ink; x.lineWidth = S * 0.012; [-1, 1].forEach((s) => { x.beginPath(); x.arc(s * ex - hw * 0.04, fy, S * 0.045, 0, 7); x.stroke(); }); x.beginPath(); x.moveTo(-ex + S * 0.045 - hw * 0.04, fy); x.lineTo(ex - S * 0.045 - hw * 0.04, fy); x.stroke(); }
  }

  /* on top: hair pieces (a tuft, a bob) and hats */
  const t2 = a.t2, t2s = toneT(a, 'shade'), t2l = toneT(a, 'light');
  if (a.top === 'tuft'){ x.fillStyle = a.shade; x.beginPath(); x.moveTo(-S * 0.04, hy + S * 0.01); x.quadraticCurveTo(-S * 0.02, hy - S * 0.09, S * 0.05, hy - S * 0.07); x.quadraticCurveTo(S * 0.01, hy - S * 0.03, S * 0.04, hy + S * 0.01); x.closePath(); x.fill(); }
  if (a.top === 'bob'){ x.fillStyle = t2s; rr(x, hx - S * 0.02, hy - S * 0.03, hw + S * 0.04, hh * 0.35, q); x.fill(); rr(x, hx - S * 0.02, hy, S * 0.06, hh * 0.75, S * 0.03); x.fill(); rr(x, hx + hw - S * 0.04, hy, S * 0.06, hh * 0.75, S * 0.03); x.fill(); }
  if (a.top === 'cap'){ x.fillStyle = t2; rr(x, hx - S * 0.01, hy - S * 0.05, hw + S * 0.02, S * 0.1, S * 0.05); x.fill(); x.fillStyle = t2s; rr(x, hx + hw * 0.45, hy + S * 0.025, hw * 0.7, S * 0.035, S * 0.02); x.fill(); }
  if (a.top === 'beanie'){ x.fillStyle = t2; rr(x, hx - S * 0.01, hy - S * 0.07, hw + S * 0.02, S * 0.12, S * 0.06); x.fill(); x.fillStyle = t2l; dot(x, 0, hy - S * 0.08, S * 0.035); x.fill(); x.fillStyle = t2s; x.fillRect(hx - S * 0.01, hy + S * 0.02, hw + S * 0.02, S * 0.03); }
  if (a.top === 'bow'){ x.fillStyle = t2; x.beginPath(); x.moveTo(hw * 0.25, hy - S * 0.01); x.lineTo(hw * 0.05, hy - S * 0.07); x.lineTo(hw * 0.05, hy + S * 0.05); x.closePath(); x.fill(); x.beginPath(); x.moveTo(hw * 0.25, hy - S * 0.01); x.lineTo(hw * 0.45, hy - S * 0.07); x.lineTo(hw * 0.45, hy + S * 0.05); x.closePath(); x.fill(); x.fillStyle = t2s; dot(x, hw * 0.25, hy - S * 0.01, S * 0.02); x.fill(); }
  if (a.top === 'crown'){ x.fillStyle = color('ui.gold'); x.beginPath(); x.moveTo(-hw * 0.3, hy + S * 0.01); x.lineTo(-hw * 0.3, hy - S * 0.07); x.lineTo(-hw * 0.15, hy - S * 0.03); x.lineTo(0, hy - S * 0.09); x.lineTo(hw * 0.15, hy - S * 0.03); x.lineTo(hw * 0.3, hy - S * 0.07); x.lineTo(hw * 0.3, hy + S * 0.01); x.closePath(); x.fill(); x.strokeStyle = ink; x.lineWidth = S * 0.008; x.stroke(); }
  if (a.top === 'phones'){ x.strokeStyle = t2; x.lineWidth = S * 0.025; x.beginPath(); x.arc(0, hy + hh * 0.3, hw * 0.58, Math.PI * 1.08, Math.PI * 1.92); x.stroke(); x.fillStyle = t2; rr(x, hx - S * 0.035, hy + hh * 0.3, S * 0.05, S * 0.1, S * 0.02); x.fill(); rr(x, hx + hw - S * 0.015, hy + hh * 0.3, S * 0.05, S * 0.1, S * 0.02); x.fill(); }
  if (a.top === 'ears'){ x.fillStyle = c; [-1, 1].forEach((s) => { rr(x, s * hw * 0.22 - S * 0.03, hy - S * 0.16, S * 0.06, S * 0.18, S * 0.03); x.fill(); }); x.fillStyle = a.light; [-1, 1].forEach((s) => { rr(x, s * hw * 0.22 - S * 0.015, hy - S * 0.14, S * 0.03, S * 0.12, S * 0.015); x.fill(); }); }
  if (a.top === 'flower'){ x.fillStyle = color('shade.card'); for (let k = 0; k < 5; k++){ const an = k / 5 * 6.283; x.beginPath(); x.arc(hw * 0.3 + Math.cos(an) * S * 0.028, hy - S * 0.01 + Math.sin(an) * S * 0.028, S * 0.022, 0, 7); x.fill(); } x.fillStyle = color('ui.gold'); x.beginPath(); x.arc(hw * 0.3, hy - S * 0.01, S * 0.018, 0, 7); x.fill(); }
  x.restore();
}
/* the look's second colour in a tone: as it is (the hoodie, the overalls), or toneT for what must not vanish into a white body (hats, cape) */
const toneRaw = (a, which) => color(a.c2n, which);
const toneT = (a, which) => color(a.t2n, which);

/* ---------- the body parts, in the character's own proportions ---------- */
/* the Chibi body (the owner's choice, decision 0042): the cube head is about 1.25 times the body's width, a short boxy torso with no neck, and
   straight block arms and legs (see the limbs below). All numbers are fractions of the head's size S; tot is the whole height. */
export const BODY = { tot: 0.875, bw: 0.37, bh: 0.28, r: 0.075, legLen: 0.19, legW: 0.17, legGap: 0.03, armLen: 0.255, armW: 0.11, armGap: 0.025, elbow: 0.0675, hand: 0.07, foot: 0.05, blockR: 0.03 };
const SIZE = (S) => ({ hw: S * 0.46, hh: S * 0.42, bw: S * BODY.bw, bh: S * BODY.bh });

/* the torso: origin at the middle of its top edge, bw wide, bh tall (it stretches to a player's real body in figure) */
function drawTorso(x, a, S, bw, bh){
  const c = a.c;
  x.save(); x.lineJoin = 'round'; x.lineCap = 'round';
  x.fillStyle = a.fit === 'plain' || a.fit === 'overalls' ? c : a.c2; rr(x, -bw / 2, 0, bw, bh, S * BODY.r); x.fill();
  x.save(); rr(x, -bw / 2, 0, bw, bh, S * BODY.r); x.clip();
  if (a.fit === 'stripes'){ x.fillStyle = c; for (let k = 0; k < 4; k++) x.fillRect(-bw / 2, bh * (k * 0.26 + 0.06), bw, bh * 0.12); }
  if (a.fit === 'dots'){ x.fillStyle = c; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++){ x.beginPath(); x.arc(-bw * 0.3 + i * bw * 0.3 + (j % 2) * bw * 0.08, bh * (0.2 + j * 0.3), S * 0.018, 0, 7); x.fill(); } }
  if (a.fit === 'stars'){ x.fillStyle = c; const r = S * 0.055; x.beginPath(); for (let k = 0; k < 10; k++){ const an = -Math.PI / 2 + k * Math.PI / 5, R = k % 2 ? r * 0.45 : r; x.lineTo(Math.cos(an) * R, bh * 0.45 + Math.sin(an) * R); } x.closePath(); x.fill(); }
  if (a.fit === 'overalls'){ x.fillStyle = a.c2; x.fillRect(-bw / 2, bh * 0.45, bw, bh); x.fillRect(-bw * 0.32, 0, bw * 0.14, bh * 0.5); x.fillRect(bw * 0.18, 0, bw * 0.14, bh * 0.5); }
  if (a.fit === 'hoodie'){ x.fillStyle = toneRaw(a, 'shade'); x.fillRect(-bw * 0.22, bh * 0.55, bw * 0.44, bh * 0.3); }
  if (STYLE !== 'soft2'){ x.fillStyle = alpha('shade.shadow', 0.18); x.fillRect(bw * 0.18, 0, bw * 0.4, bh); }
  x.restore();
  softShade(x, () => rr(x, -bw / 2, 0, bw, bh, S * BODY.r), -bw / 2, 0, bw, bh);
  x.strokeStyle = INK(); x.lineWidth = S * 0.016; rr(x, -bw / 2, 0, bw, bh, S * BODY.r); x.stroke();
  if (a.extra === 'scarf'){ x.fillStyle = a.c2 === c ? color('ui.gold') : a.t2; rr(x, -bw * 0.55, -S * 0.01, bw * 1.1, S * 0.05, S * 0.025); x.fill(); rr(x, bw * 0.1, S * 0.02, S * 0.05, S * 0.1, S * 0.02); x.fill(); }
  x.restore();
}
/* the cape: behind everything, hanging from the shoulders (origin: middle of the torso's top edge) */
function drawCape(x, a, S, bw, bh){
  if (a.extra !== 'cape') return;
  x.fillStyle = toneT(a, 'shade'); x.beginPath(); x.moveTo(-bw * 0.55, S * 0.02); x.lineTo(bw * 0.55, S * 0.02); x.lineTo(bw * 0.8, bh * 1.35); x.lineTo(-bw * 0.8, bh * 1.35); x.closePath(); x.fill();
  x.strokeStyle = INK(); x.lineWidth = S * 0.016; x.lineJoin = 'round'; x.stroke();
}
/* ---------- the arms and legs: straight blocks ----------
   An arm is a block 0.11 wide and 0.255 long hanging beside the torso with a small gap, ending in a light square hand; a leg is a block 0.17
   wide and 0.19 long with a slim gap between the two, ending in a dark square foot. No seam lines (smooth, owner 2026-11-25); where a pose needs it a limb
   bends at its elbow or knee and is drawn as two blocks sharing one outline. Angles are in degrees: 0 is straight
   down, plus is towards the right of the picture (so for the left arm, plus is inwards, over the body). */
const DEG = Math.PI / 180;
/* a limb: one block from its joint at the body (px, py), `top` reaching up behind the body, `reach` its length from the joint, w wide. When the two angles differ it bends
   at `elbow` (that far from the joint), round on the outside, still one shape with one outline and one light, so there is no line where it bends. `end` paints the
   hand or foot: { col, len }. */
export function limb(x, S, px, py, a1, a2, reach, elbow, top, w, fill, end){
  const bent = Math.abs(a1 - a2) >= 0.5, r = Math.min(S * BODY.blockR, w / 2), h = w / 2, fore = reach - elbow;
  const turned = (fn) => { x.save(); if (bent){ x.translate(0, elbow); x.rotate((a1 - a2) * DEG); } fn(bent ? fore : reach); x.restore(); };
  const shape = () => {
    if (!bent) return rr(x, -h, -top, w, reach + top, Math.min(r, (reach + top) / 2));
    x.beginPath(); x.roundRect(-h, -top, w, elbow + top, [r, r, 0, 0]);
    x.moveTo(h, elbow); x.arc(0, elbow, h, 0, Math.PI * 2);
    turned((y) => x.roundRect(-h, 0, w, y, [0, 0, Math.min(r, y), Math.min(r, y)]));
  };
  x.save(); x.translate(px, py); x.rotate(-a1 * DEG); x.strokeStyle = INK(); x.lineJoin = 'round';
  if (bent){ x.lineWidth = S * 0.032; shape(); x.stroke(); }      /* (under the colour, so only its outer half shows) */
  shape(); x.fillStyle = fill; x.fill();
  if (end){ x.save(); x.clip(); turned((y) => { x.fillStyle = end.col; x.fillRect(-h - 1, y - end.len, w + 2, end.len + 1); }); x.restore(); }
  softShade(x, shape, -h, -top, w, reach + top, 0.7);
  if (!bent){ x.lineWidth = S * 0.016; shape(); x.stroke(); }
  x.restore();
}
/* a bold motion arrow (the ink colour, rounded; the paper edge goes round it with the rest): from (px, py) along th, len long */
function motionArrow(x, S, px, py, th, len){
  const dx = Math.sin(th * DEG), dy = Math.cos(th * DEG), head = S * 0.085, hw = S * 0.1, tx = px + dx * len, ty = py + dy * len;
  x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = INK();
  x.lineWidth = S * 0.05; x.beginPath(); x.moveTo(px, py); x.lineTo(tx - dx * head * 0.6, ty - dy * head * 0.6); x.stroke();
  x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx - dx * head - dy * hw / 2, ty - dy * head + dx * hw / 2); x.lineTo(tx - dx * head + dy * hw / 2, ty - dy * head - dx * hw / 2); x.closePath(); x.fill();
  x.lineWidth = S * 0.02; x.stroke();
  x.restore();
}
/* where a hand is, for an arm drawn from the shoulder (sx, sy): the end of its forearm (the scrub card's marks go round it) */
function scrubHand(ar, sx, sy, S){
  const u = [Math.sin(ar.a1 * DEG), Math.cos(ar.a1 * DEG)], v = [Math.sin(ar.a2 * DEG), Math.cos(ar.a2 * DEG)], fs = ar.fs == null ? 1 : ar.fs;
  return [sx + (u[0] * 0.0675 + v[0] * 0.1325 * fs) * S, sy + (u[1] * 0.0675 + v[1] * 0.1325 * fs) * S];
}
/* the paddle in the paddle card: a wooden shaft through both hands, a T-grip at the top, the blade (an object colour) down in the water at the low end, a few drops flying */
function drawPaddle(x, rg, S, shx, shy){
  const hL = scrubHand(rg.arms[0], -shx, shy, S), hR = scrubHand(rg.arms[1], shx, shy, S), sg = rg.side || 1;
  const low = sg > 0 ? hR : hL, high = sg > 0 ? hL : hR, n = Math.hypot(low[0] - high[0], low[1] - high[1]) || 1;
  const ux = (low[0] - high[0]) / n, uy = (low[1] - high[1]) / n;            /* along the shaft, toward the blade */
  const top = [high[0] - ux * S * 0.1, high[1] - uy * S * 0.1], end = [low[0] + ux * S * (rg.dip ? 0.3 : 0.2), low[1] + uy * S * (rg.dip ? 0.3 : 0.2)];
  x.save(); x.lineCap = 'round';
  x.strokeStyle = INK(); x.lineWidth = S * 0.05; x.beginPath(); x.moveTo(top[0], top[1]); x.lineTo(end[0], end[1]); x.stroke();
  x.strokeStyle = color('earth.bark', 'light'); x.lineWidth = S * 0.03; x.beginPath(); x.moveTo(top[0], top[1]); x.lineTo(end[0], end[1]); x.stroke();
  x.save(); x.translate(top[0], top[1]); x.rotate(Math.atan2(uy, ux) + Math.PI / 2); x.fillStyle = color('earth.bark', 'light'); x.strokeStyle = INK(); x.lineWidth = S * 0.016;
  x.beginPath(); x.roundRect(-S * 0.06, -S * 0.02, S * 0.12, S * 0.04, S * 0.02); x.fill(); x.stroke(); x.restore();
  x.save(); x.translate(end[0], end[1]); x.rotate(Math.atan2(uy, ux) - Math.PI / 2); x.fillStyle = color('thing.orange'); x.strokeStyle = INK(); x.lineWidth = S * 0.018;
  x.beginPath(); x.ellipse(0, S * 0.07, S * 0.065, S * 0.13, 0, 0, Math.PI * 2); x.fill(); x.stroke(); x.restore();
  /* the splash: drops flying up off the blade, when it is in the water */
  if (rg.dip){
    x.fillStyle = color('sea.sunlit'); x.strokeStyle = INK(); x.lineWidth = S * 0.012;
    [[0.1, -0.02, 0.03], [0.2, -0.09, 0.024], [0.06, -0.14, 0.02]].forEach(([ox, oy, r], j) => { const f = ((rg.frame || 0) + j) % 2 * 0.02;
      x.beginPath(); x.arc(end[0] + sg * (ox + f) * S, end[1] + (oy - f) * S + S * 0.12, r * S, 0, Math.PI * 2); x.fill(); x.stroke(); });
  }
  x.restore();
}
/* a leg, hanging from the hip joint (hx, hy) at the bottom edge of the torso; s shortens it (a squat, a lifted foot); a1 the thigh, a2 the shin */
function drawLeg(x, a, S, hx, hy, a1, a2, s = 1){
  const L = S * BODY.legLen * s, w = S * BODY.legW;
  limb(x, S, hx, hy, a1, a2, L, L / 2, S * 0.03, w, a.fit === 'overalls' ? toneRaw(a, 'shade') : a.shade, { col: INK(), len: Math.min(S * BODY.foot, L * 0.4) });
}
/* an arm, hanging from the shoulder joint (sx, sy) (the middle of its top square); the left one is in shade */
function drawArm(x, a, S, sx, sy, a1, a2, left, fs = 1, back = false){
  const w = S * BODY.armW, hand = S * BODY.hand, elbow = S * BODY.elbow, full = S * BODY.armLen - w / 2, reach = fs === 1 ? full : elbow + (full - elbow) * fs;
  const sleeve = a.fit === 'hoodie' ? a.c2 : a.c, col = left ? (a.fit === 'hoodie' ? toneRaw(a, 'shade') : a.shade) : sleeve;
  /* seen from behind (owner, 2026-11-30: "weird that I can see his hands from behind"): the hands are in front of the body, so no pale hand at the arm's end - it ends in its own colour */
  limb(x, S, sx, sy, a1, a2, reach, elbow, w / 2, w, col, back ? null : { col: a.light, len: hand });
}

/* ---------- the edge around everything drawn ----------
   Only the outermost call draws it (a body's head is part of the body). By default it is a plain thick ink outline, which needs nothing
   but the canvas - this is what the creator kit carries into a game (the server's scan of a game's code keeps out anything that makes
   pictures as it runs). The app itself calls setPaperCut(fn) at startup (paper-cut.js) with the real thing: a thin cream paper edge and a
   soft shadow. fn(c, box, S, flat, scale, again): draw the figure with flat(canvas), which is the figure drawn flat. */
let depth = 0;
let cutter = null;
export function setPaperCut(fn){ cutter = fn; }
function plain(c, draw){ depth++; try { draw(c); } finally { depth--; } }
export function paper(c, box, S, draw, bare = false, again = true){
  const m = depth === 0 && c.getTransform ? c.getTransform() : null;
  if (!m || typeof m.a !== 'number' || bare) return plain(c, draw);
  const sc = Math.hypot(m.a, m.b) || 1, flat = (cc) => plain(cc, draw);
  /* again: this figure is likely to be drawn the same way again soon (a still, a portrait): false for one that is posed by the camera, which never repeats */
  if (cutter) return cutter(c, box, S, flat, sc, again);
  /* the plain outline: the figure drawn again and again around itself, each time with an ink shadow that has no blur */
  const e = S * 0.014 * sc;
  for (let i = 0; i < 8; i++){
    const an = i / 8 * Math.PI * 2;
    c.save(); c.shadowColor = INK(); c.shadowBlur = 0; c.shadowOffsetX = Math.cos(an) * e; c.shadowOffsetY = Math.sin(an) * e;
    flat(c); c.restore();
  }
  flat(c);
}

/* ---------- the sign over a player the camera can't see (0279): a crossed-out camera in a bubble, its tail at (x, y), s tall, edged in their colour ---------- */
export function awaySign(c, x, y, s, col){
  c.save(); c.translate(x, y - s * 0.75); c.scale(s, s); c.lineJoin = c.lineCap = 'round';
  c.fillStyle = color('shade.card'); c.strokeStyle = col; c.lineWidth = 0.09;
  c.beginPath(); c.roundRect(-0.68, -0.5, 1.36, 1, 0.3); c.moveTo(-0.16, 0.5); c.lineTo(0, 0.72); c.lineTo(0.16, 0.5); c.stroke(); c.fill();
  c.fillStyle = INK(); c.beginPath(); c.roundRect(-0.42, -0.24, 0.56, 0.48, 0.1); c.moveTo(0.2, -0.04); c.lineTo(0.42, -0.2); c.lineTo(0.42, 0.2); c.lineTo(0.2, 0.04); c.fill();
  for (const [name, w] of [['shade.card', 0.17], ['fav.red', 0.09]]){ c.strokeStyle = color(name); c.lineWidth = w; c.beginPath(); c.moveTo(-0.4, 0.33); c.lineTo(0.4, -0.33); c.stroke(); }
  c.restore();
}
/* (over a character S tall whose head's top is at y) */
/* (away: 'grey' is an empty place, nobody's: grey with no sign, ui/loading/join-in.js) */
const signOver = (c, look, x, y, S) => { if (look?.away && look.away !== 'grey') awaySign(c, x, y - S * 0.05, S * 0.34, color('fav.' + look.away)); };

/* ---------- the head ---------- */
/* opts.bare: no cream paper edge or shadow around it - just the black outline (the profile head on Home, owner 2026-11-23).
   opts.face: what is moving in the face right now, over the look's own: { blink, look: [x, y], eyes, mouth, brow } (see cubo-idle.js) */
export function head(c, x, y, r, look, t = 0, { back = false, bare = false, face = null } = {}){
  let a = resolve(look); const S = r * 2 / 0.46, { hw, hh } = SIZE(S);
  if (face){
    const o = {}; for (const k of ['eyes', 'mouth', 'brow']) if (face[k] !== undefined) o[k] = face[k];
    a = { ...a, ...o };
  }
  const was = live; if (face) live = { blink: !!face.blink, look: face.look || [0, 0], talk: null };
  try {
    /* what the child wears (0106): hats and glasses are drawn in the head's own frame, inside the paper cut (the box has room above for a hat, and for a wide brim) */
    const wear = wornOf(look), up = hatRoom(wear) ? S * 0.4 : 0, wide = hatRoom(wear) ? S * 0.2 : 0;
    c.save(); c.translate(x, y - hh / 2);
    paper(c, [-hw / 2 - S * 0.03 - wide, -S * 0.2 - up, hw + S * 0.06 + wide * 2, S * 0.2 + up + hh + S * 0.03], S, (cc) => { drawHead(cc, a, S, back, t); if (wear) drawHeadFront(cc, wear, S, back); }, bare);
    c.restore();
  } finally { live = was; }
}

/* ---------- the whole character ----------
   A pose is a rig, in units of the character's size S (y is down, 0 is the floor line), angles in degrees (see the limbs above):
   { yo: the body lifted (up is minus), k: how long the legs are (1 = standing, a squat is simply shorter legs), squash, rot: lean (radians),
     dx: sideways shiver, armsFront: arms drawn over the torso, legs: [left, right] of { a1: thigh, a2: shin, s: this leg's own length },
     arms: [left, right] of { a1: upper arm, a2: forearm } } */
const LG = (a1 = 0, a2 = a1, s = 1) => ({ a1, a2, s });
const AR = (a1 = 0, a2 = a1, fs = 1) => ({ a1, a2, fs });           /* fs: the forearm's length, 1 = full (a forearm swung away from the viewer is shorter) */
const Lp = (a, b, p) => a + (b - a) * p, P = (name, i) => FRAMES[name][i % 4][0];
const rig = (o) => ({ yo: 0, k: 1, legs: [LG(), LG()], arms: [AR(), AR()], ...o });
/* the same pose the other way round */
const mirror = (m) => ({ ...m, rot: m.rot && -m.rot, legs: [m.legs[1], m.legs[0]].map(l => ({ ...l, a1: -l.a1, a2: -l.a2 })), arms: [m.arms[1], m.arms[0]].map(r => ({ a1: -r.a1, a2: -r.a2 })) });
/* the moves with a hand-held arm (wave, cheer, reach): [left arm, right arm], null = hanging */
const ARMS = {
  stand: () => null,
  wave: (d, t) => d < 0 ? AR(-152 + Math.sin(t * 10) * 9) : null,
  cheer: (d) => AR(d * 142),
  reach: (d) => AR(d * 168)
};
/* the story's moves, drawn for this body: four stills that repeat, like the move cards' */
const MOVES = {
  /* a clear stride, seen from the front: one foot out and planted, the other stepping through, the arms swinging against the legs */
  march: (i) => {
    const A = rig({ legs: [LG(-9), LG(9)], arms: [AR(-24), AR(8)] });
    const B = rig({ legs: [LG(-3), LG(6, 6, 0.72)], arms: [AR(-8), AR(12)] });
    return [A, B, mirror(A), mirror(B)][i % 4];
  },
  /* a run, in four stills (each ~0.2 s): in the air with the front knee up and out and the foot under it, the back leg pushing off
     diagonally; then landing low on the front foot with the other leg trailing; then the same on the other side. The torso and head stay fully
     upright (no lean at all; the speed is in the legs, the arms and the bob), the arms are bent at the elbow and pump close to the body
     against the legs, and the body bobs up and down between the stills. */
  run: (i) => {
    const k = i % 4, air = k % 2 === 0, f = k < 2 ? 1 : -1;
    const legOf = (side) => { const front = side === f;
      return air ? (front ? LG(side * 68, side * -12) : LG(side * 25, side * 45)) : (front ? LG(side * 12) : LG(side * 30, side * 50)); };
    const armOf = (side) => { const fwd = side === -f;
      return air ? (fwd ? AR(side * 10, side * 68) : AR(side * 30, side * 22)) : AR(side * 20, side * 80); };
    return rig({ yo: air ? -0.04 : 0.004, legs: [legOf(-1), legOf(1)], arms: [armOf(-1), armOf(1)] });
  },
  /* off the ground, in four stills: the landing squash (the whole body squashes, feet apart), the take-off (legs stretched down together,
     arms up), the top (legs together, arms up in a V), the way down (legs reaching for the ground). The shadow stays on the grass. */
  jump: (i) => {
    if (i % 4 === 0) return rig({ yo: 0, k: 0.85, squash: 0.09, legs: [LG(-12), LG(12)], arms: [AR(-38), AR(38)] });
    if (i % 4 === 1) return rig({ yo: -0.2, legs: [LG(-2), LG(2)], arms: [AR(-150), AR(150)] });
    if (i % 4 === 2) return rig({ yo: -0.32, legs: [LG(-8, 4), LG(8, -4)], arms: [AR(-148), AR(148)] });
    return rig({ yo: -0.17, legs: [LG(-5), LG(5)], arms: [AR(-128), AR(128)] });
  },
  /* Tiny Dash's hop: the story's jump, with its landing squash made INSIDE the paper cut (a squashed canvas cannot use the kept cut: the first and last tenth of every hop cost 10 ms a runner) */
  hop: (i) => { const r = MOVES.jump(i); return r.squash ? { ...r, sqIn: true } : r; },
  /* a squat, from the front, in four stills (down, down, hold, hold): the legs simply get shorter (0.65 of their length at the bottom; the
     same straight blocks and feet, a touch wider apart), the torso comes down with them, and the arms come forward, slightly apart, over it */
  squat: (i) => {
    const p = [0.4, 0.8, 1, 1][i % 4];
    return rig({ k: 1 - 0.35 * p, armsFront: true, legs: [LG(-4 * p), LG(4 * p)], arms: [AR(36 * p), AR(-36 * p)] });
  },
  /* a clap: the hands come in over the chest until the hand ends touch, with a small burst over them */
  clap: (i) => { const p = P('clap', i); return rig({ sho: { x: Lp(0.265, 0.19, p), y: Lp(0.055, 0.1, p) }, armsFront: true, mark: p > 0.99 ? 'burst' : null, arms: [AR(Lp(-40, 55, p)), AR(Lp(40, -55, p))] }); },
  /* a hug: the arms come in and cross over the body, one over the other */
  hug: (i) => { const p = P('hug', i); return rig({ sho: { x: Lp(0.265, 0.1, p), y: Lp(0.055, 0.11, p) }, armsFront: true, arms: [AR(Lp(-50, 72, p)), AR(Lp(50, -72, p))] }); },
  /* a duck: the legs get shorter (as in the squat) so he drops low, the head sinks between the shoulders, both hands go up on his head (the arms
     bend at the elbow; his arms are short, so they reach the sides of his head), and a small arrow points down over him */
  duck: (i) => { const p = 0.3 + 0.7 * P('duck', i); return rig({ k: Lp(1, 0.55, p), headDrop: Lp(0, 0.16, p), armsOver: true, mark: 'down', arms: [AR(Lp(0, -150, p), Lp(0, 150, p)), AR(Lp(0, 150, p), Lp(0, -150, p))] }); },
  /* a crouch (Tiny Dash, ducking under a cart): much lower than the duck card's. Four stills (down, then held with a small breathing): the legs shrink to a
     third, the knees go out to the sides, the whole body squashes (a seventh shorter, a little wider), the head sinks between the shoulders and both arms
     come over the head, forearms folded across the top of it. The first still is the way down (about half) so it does not pop. */
  crouch: (i) => { const p = [0.55, 1, 0.96, 1][i % 4];
    return rig({ k: Lp(1, 0.36, p), squash: 0.15 * p, sqIn: true, headDrop: Lp(0, 0.2, p), armsOver: true,
      legs: [LG(Lp(0, -34, p), Lp(0, 12, p)), LG(Lp(0, 34, p), Lp(0, -12, p))],
      arms: [AR(Lp(0, -146, p), Lp(0, 158, p)), AR(Lp(0, 146, p), Lp(0, -158, p))] }); },
  /* a step sideways: one leg straight down, the other straight out at an angle, the arms out, and an arrow beside the leg that goes out */
  side: (i) => { const p = P('side', i); return rig({ rot: Lp(0, 0.05, p), mark: 'step', legs: [LG(0), LG(Lp(0, 30, p))], arms: [AR(-Lp(10, 74, p)), AR(Lp(10, 74, p))] }); },
  /* frozen: stiff and still, the arms a little out from the body. The only motion is a tiny shiver (about a pixel). When he shows it as a move to copy
     (arrows) he also gets a pale frost tint, ice sparkles round him and two short stillness ticks either side of his head - and no arrows, which mean "move" */
  /* flying flat out like a little plane, seen from above (show it with back: true): arms straight out, tipping a touch, the legs trailing. Nothing under him, so no shadow at his feet */
  soar: (i) => { const p = [0, 1, 0, -1][i % 4] * 3; return rig({ aloft: true, legs: [LG(-5), LG(5)], arms: [AR(-90 + p), AR(90 + p)] }); },
  freeze: (i) => rig({ dx: (i % 2 ? 1 : -1) * 0.006, mark: 'ice', frame: i, arms: [AR(-26), AR(26)] }),
  /* scrubbing a window with both hands: the arms come in over the chest and the forearms swing round in circles (four stills, a quarter of the circle each; the
     two hands go round the opposite ways, as hands washing a pane do), and little motion marks - a curved arrow round each hand and a few soap bubbles - say "round and round" */
  /* sweeping leaves with both arms: he bends over a little (the legs a touch shorter, the head down, leaning the way the arms go), the arms come in low over his front and swing across from
     one side to the other, both together, the forearms leading (four stills: wound up on the left, two on the way, through to the right - then it starts again, as a sweep does); motion
     marks along the ground ahead of him - three swoosh lines and a few little leaves tumbling - say "swoosh" */
  sweep: (i) => { const p = P('sweep', i), s = Lp(-1, 1, p);
    return rig({ k: 0.88, headDrop: 0.06, rot: 0.2 * s, sho: { x: 0.2, y: 0.15 }, armsFront: true, mark: 'sweep', frame: i, arms: [AR(38 * s, 92 * s, 0.95), AR(38 * s, 92 * s, 0.95)] }); },
  /* paddling a raft (White Water): standing, both hands on one paddle held across his front, the blade dipping on one side, then swung over to the other
     (four stills: dip left, across, dip right, across); the paddle is drawn under his hands, and a splash flies up where the blade is in the water */
  paddle: (i) => { const f = i % 4, sg = f === 0 ? -1 : f === 2 ? 1 : f === 1 ? 1 : -1, dip = f % 2 === 0;
    /* dip: the hand on the blade's side low toward it, the other high across (it holds the top grip); across: both hands at the chest, the paddle level */
    const up = dip ? [-sg * 130, -sg * 160] : [-sg * 70, -sg * 110], low = dip ? [sg * 35, sg * 55] : [sg * 70, sg * 110];
    const arms = sg > 0 ? [AR(up[0], up[1], 0.85), AR(low[0], low[1], 0.95)] : [AR(low[0], low[1], 0.95), AR(up[0], up[1], 0.85)];
    return rig({ k: dip ? 0.92 : 0.97, rot: (dip ? 0.16 : 0.05) * sg, sho: { x: 0.2, y: 0.12 }, armsFront: true, mark: 'paddle', frame: i, side: sg, dip, arms }); },
  /* steering a kart: both arms held out at the viewer (as the 3D Cubo shows it from the front: short, at the shoulders, the hands nearest), and the whole body leaning from side to side */
  steer: (i) => rig({ rot: Lp(-0.26, 0.26, P('steer', i)), sho: { x: 0.215, y: 0.1 }, armsFront: true, arms: [AR(180, 180, 0), AR(180, 180, 0)] }),
  scrub: (i) => { const a = P('scrub', i) * 2 * Math.PI, f = Math.cos(a), g = Math.sin(a);
    return rig({ sho: { x: 0.2, y: 0.09 }, armsFront: true, mark: 'scrub', frame: i, arms: [AR(-62 + 8 * g, 95 + 62 * f, 0.8 + 0.2 * g), AR(62 - 8 * g, -95 - 62 * f, 0.8 + 0.2 * g)] }); }
};
/* the other move cards (flap, clap, hug, lean, duck, dance, side) are drawn from the cards' own drawings (figure.js POSES): their arm and leg
   points give the angles of the blocks (the lengths are always the blocks' own) */
const aim = (p, q) => Math.atan2(q[0] - p[0], q[1] - p[1]) / DEG;
function fromCard(pose, p){
  const q = POSES[pose](p), U = 0.5, V = 0.435, sx = 0.215, sy = -0.385;
  const fx = (px) => px * U, fy = (py) => py * V - V * 0.7;
  const arms = q.arms.map((ar, i) => { const d = i ? 1 : -1, o = [d * sx, sy];
    const pts = ar.map(([px, py]) => [d * sx + (px * U - d * sx) * 0.8, sy + (sy + (py + 0.6) * V - sy) * 0.8]);
    return AR(aim(o, pts[0]), pts[1] ? aim(pts[0], pts[1]) : aim(o, pts[0])); });
  const m = rig({ rot: (q.lean || 0) * 0.35, arms, yo: (q.yOff || 0) * V * 0.43, armsFront: pose === 'clap' || pose === 'hug' || pose === 'duck' || pose === 'side' });
  if (q.legs){
    const L = BODY.legLen, reach = [];
    m.legs = q.legs.map(([kn, ft], i) => { const d = i ? 1 : -1, hip = [d * 0.1, -0.135 + m.yo], k = [fx(kn[0]) * 0.8, fy(kn[1]) * 0.43], f = [fx(ft[0]) * 0.8, fy(ft[1]) * 0.43];
      const cl = (v) => Math.max(-50, Math.min(50, v)), l = LG(cl(aim(hip, k)), cl(aim(k, f))); reach.push((Math.cos(l.a1 * DEG) + Math.cos(l.a2 * DEG)) * L / 2); return l; });
    /* the legs' own length decides how low the body sits: the lower foot is on the floor */
    m.yo = L - Math.max(...reach);
  }
  return m;
}
/* ---------- the stomp: running in place, as players really do it (Tiny Dash and its coach card; the story's `run` above is untouched) ----------
   Each step is four stills (a twelfth of a second each, so 3 steps a second at t in seconds; a faster run just hands in a faster t). One foot lifts
   straight up - the leg shortens, the knee is high, the foot stays under its hip - and comes straight down; the other stays planted. The body is up
   between steps and dips as the foot lands, with a small squash (5%) and a floor puff under that foot. The arms are tucked and pump close to the body, never across it: each
   elbow stays by the ribs (the upper arm 3 to 8 degrees out) and the forearm, bent forward and so drawn short, points up and a little out, so the fist rises and falls
   beside the chest and is never behind the torso. The arm
   opposite the lifting leg goes up (left knee up, right fist up), with a small sway sideways. Seen from the front (the card) or from behind (the runners): the same numbers. */
export const STOMP_RATE = 12;                       /* stills a second at the cadence of 3 steps a second */
const STOMP = { legs: [0.6, 0.3, 0.55, 1], k: [0.985, 1, 0.99, 0.93], squash: [0, 0, 0, 0.05], armUp: [0.65, 1, 0.8, 0.45], armDown: [0.35, 0.05, 0.2, 0.45] };
export function stompRig(t){
  const n = Math.max(0, t) * STOMP_RATE / 4, step = Math.floor(n), s = Math.min(3, Math.floor((n - step) * 4)), f = step % 2 ? 1 : -1;
  /* v: 0 the fist low, 1 high. Tucked (the owner, 2026-11-30: "chicken wings"): the elbow stays by the ribs (the upper arm hangs 3 to 8 degrees out) and the forearm,
     bent forward and so drawn short (0.6), points up and a little out (115 to 155 degrees from straight down), so the fist pumps beside the chest */
  /* (the owner, 2026-11-30: the bent arms still looked odd - "more rectangular"): each arm is one straight block, no elbow, hanging a little out from the body;
     pumping forward shows as the block getting shorter (seen from behind or in front, an arm swung toward or away from you looks shorter) and swinging out a touch */
  const arm = (d) => { const v = d === f ? STOMP.armDown[s] : STOMP.armUp[s]; const a = d * (7 + 9 * v); return AR(a, a, 1 - 0.38 * v); };
  const lift = (d) => d === f ? LG(d * 5 * (1 - STOMP.legs[s]), -d * 3 * (1 - STOMP.legs[s]), STOMP.legs[s]) : LG();
  /* the foot that has just come down (the last still of a step: full; the first of the next: the puff fading) */
  const puff = s === 3 ? { d: f, v: 1 } : s === 0 && step > 0 ? { d: -f, v: 0.4 } : null;
  return rig({ k: STOMP.k[s], squash: STOMP.squash[s], sqIn: true, puff, legs: [lift(-1), lift(1)], arms: [arm(-1), arm(1)] });
}
/* holding a bat in both hands (Big Swing, seen from behind): ready (up by the right shoulder), mid-swing (out to the left), the follow-through (up on the left); new names,
   used by no move card. The arm that reaches across the front of the body starts behind the torso (at: its own joint, in shares of his height from the feet). */
const BAT = {
  'bat-ready': () => rig({ arms: [{ ...AR(97), at: [0.15, -0.31] }, { ...AR(103), at: [0.19, -0.39] }] }),
  'bat-swing': () => rig({ rot: -0.05, arms: [{ ...AR(-94), at: [-0.235, -0.41] }, { ...AR(-90), at: [-0.16, -0.32] }] }),
  'bat-through': () => rig({ rot: 0.04, arms: [{ ...AR(-103), at: [-0.19, -0.39] }, { ...AR(-97), at: [-0.15, -0.31] }] })
};
export const BAT_POSES = Object.keys(BAT);
function rigOf(pose, t, idle){
  /* a pose of a game's own: a named one (of) with some of it changed - rot (leaning from the hips), yo (lower), k (shorter legs), squash..., and the limbs as
     [left, right], each [upper angle, lower angle, length] (degrees from straight down, plus to the right). Give the numbers in steps, so the paper cut can keep each drawing */
  if (typeof pose === 'object'){
    const { of = 'stand', arms, legs, ...rest } = pose, m = { ...rigOf(of, t), ...rest };
    if (arms) m.arms = arms.map(a => AR(...a));
    if (legs) m.legs = legs.map(l => LG(...l));
    return m;
  }
  if (pose === 'stomp') return stompRig(t);
  if (BAT[pose]) return BAT[pose]();
  if (pose in ARMS){
    const f = ARMS[pose];
    return rig({ arms: [f(-1, t) || AR(), f(1, t) || AR()] });
  }
  const i = frameAt(pose, t).i;
  if (MOVES[pose]) return MOVES[pose](i);
  if (POSES[pose]) return fromCard(pose, frameAt(pose, t).p);
  return rig({});
}
/* standing still he breathes: a gentle bob (about 2% of his height, every 2.5 s - the legs lengthen and shorten a little, the feet stay put)
   and a slight sway of the arms (not for the small portraits) */
function idleRig(t){
  const b = Math.sin(t * Math.PI * 2 / 2.5), sway = (d) => d * (1.5 + 2.2 * Math.sin(t * Math.PI * 2 / 2.5 + 1.3 + d));
  return rig({ k: 1 - 0.01 * b / BODY.legLen, arms: [AR(sway(-1)), AR(sway(1))] });
}

/* where an arm's arrow starts (S units, from the arm's joint): beside the arm on its outer side, but never touching the head (or the hat, hair or ears
   on it): if the outer side would, try the arm's other side, then slide it outward along the arm until it is clear (keeping a gap).
   head: { x0, x1, y0, y1 } in S units. */
const HAT_UP = { none: 0, tuft: 0.1, bob: 0.04, cap: 0.06, beanie: 0.11, bow: 0.08, crown: 0.1, phones: 0, ears: 0.17, flower: 0.05 };
function armArrow(a1, d, sx, sy, head){
  const u = [Math.sin(a1 * DEG), Math.cos(a1 * DEG)];
  let px = Math.cos(a1 * DEG), py = -Math.sin(a1 * DEG);
  if (Math.abs(px) < 0.45 ? py > 0 : px * d < 0){ px = -px; py = -py; }
  const off = BODY.armW / 2 + 0.09, len = BODY.armLen, m = 0.09;
  const at = (side, shift) => [sx + side * px * off + u[0] * shift, sy + side * py * off + u[1] * shift];
  const clear = ([x, y]) => { for (let k = 0; k <= 10; k++){ const f = k / 10, qx = x + u[0] * len * f, qy = y + u[1] * len * f;
    if (qx > head.x0 - m && qx < head.x1 + m && qy > head.y0 - m && qy < head.y1 + m) return false; } return true; };
  const tries = [[1, 0], [-1, 0]];
  for (let sh = 0.03; sh <= 0.45; sh += 0.03) tries.push([1, sh], [-1, sh]);
  for (const [side, shift] of tries){ const q = at(side, shift); if (clear(q)) return q; }
  return at(1, 0);
}
/* where a pose is drawn, in units of the character's size S measured from the middle of the feet's line (y is down): the box round all four of its
   drawings, with its arrows and marks, for the move cards to centre and size him by */
const boundsCache = new Map();
export function poseBounds(pose, arrows = true){
  const key = pose + arrows, hit = boundsCache.get(key); if (hit) return hit;
  let x0 = -0.3, x1 = 0.3, y0 = 0, y1 = 0.04;
  const add = (x, y, m = 0.06) => { x0 = Math.min(x0, x - m); x1 = Math.max(x1, x + m); y0 = Math.min(y0, y - m); y1 = Math.max(y1, y + m); };
  const dirOf = (a) => [Math.sin(a * DEG), Math.cos(a * DEG)], L = BODY.legLen, lx = (BODY.legGap + BODY.legW) / 2;
  for (let i = 0; i < (pose === 'stomp' ? 12 : 4); i++){
    const rg = rigOf(pose, pose === 'stomp' ? (i + 0.01) / STOMP_RATE : (i + 0.01) / 5), hipY = -L * rg.k + rg.yo, torsoTop = hipY - BODY.bh, headTop = torsoTop + 0.015 - 0.42 + (rg.headDrop || 0), m = rg.rot ? 0.05 : 0;
    add(-0.23, headTop, 0.04 + m); add(0.23, headTop, 0.04 + m); add(-0.185, torsoTop, 0.04 + m); add(0.185, hipY, 0.04 + m);
    [-1, 1].forEach((d, k) => {
      const lg = rg.legs[k], e = L * lg.s * rg.k / 2, q = dirOf(lg.a1), r = dirOf(lg.a2), p1 = [d * lx + q[0] * e, hipY + q[1] * e];
      add(p1[0], p1[1], 0.085); add(p1[0] + r[0] * e, p1[1] + r[1] * e, 0.085);
      const sx = d * (rg.sho ? rg.sho.x : 0.265), sy = torsoTop + (rg.sho ? rg.sho.y : 0.055), ar = rg.arms[k], u = dirOf(ar.a1), v = dirOf(ar.a2), el = 0.0675, hd = 0.1325;
      add(sx, sy, 0.06); add(sx + u[0] * el, sy + u[1] * el, 0.07); add(sx + u[0] * el + v[0] * hd, sy + u[1] * el + v[1] * hd, 0.07 + m);
      if (arrows && !rg.sho && Math.abs(ar.a1 - ar.a2) <= 1 && Math.abs(ar.a1) >= 55){
        const st = armArrow(ar.a1, d, sx, sy, { x0: -0.25, x1: 0.25, y0: headTop, y1: headTop + 0.42 });
        add(st[0], st[1], 0.05); add(st[0] + u[0] * BODY.armLen, st[1] + u[1] * BODY.armLen, 0.07 + m);
      }
    });
    if (arrows && rg.mark === 'down') add(0, headTop - 0.24, 0.07);
    if (arrows && rg.mark === 'ice'){ add(-0.46, -0.9, 0.07); add(0.46, 0, 0.07); add(0.4, headTop + 0.21, 0.05); }
    if (arrows && rg.mark === 'burst') add(0, torsoTop + 0.04, 0.05);
    if (arrows && rg.mark === 'scrub'){ [-1, 1].forEach((d, k) => { const h = scrubHand(rg.arms[k], d * (rg.sho ? rg.sho.x : 0.265), torsoTop + (rg.sho ? rg.sho.y : 0.055), 1); add(h[0], h[1], 0.13); }); add(-0.5, torsoTop - 0.06, 0.05); add(0.5, torsoTop - 0.08, 0.05); }
    if (rg.mark === 'paddle'){ add(-0.72, -0.4, 0.05); add(0.72, 0.1, 0.05); }
    if (arrows && rg.mark === 'sweep'){ add(0.55, -0.06, 0.06); add(0.68, -0.26, 0.06); }
    if (arrows && rg.mark === 'step') add(lx + L * Math.sin(rg.legs[1].a1 * DEG) + 0.17 + 0.16, -0.07, 0.07);
  }
  const b = { x0, x1, y0, y1 }; boundsCache.set(key, b); return b;
}

/* opts.arrows: he is showing a move to copy (a move card, a story beat that says "do this"): a bold arrow beside each straight, stretched-out arm
   (freeze, the arms-up V, a cheer, a reach, a flap), parallel to it, makes the reach read bigger than the stubby arms. Acting in a story beat has none. */
export function body(c, x, base, h, look, t = 0, pose = 'stand', { back = false, face: alive = null, still = false, arrows = false } = {}){
  /* (arms held out in front are only seen from the side: Cubo turned, 0250) */
  if (pose === 'armsout' && !back){
    c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.ellipse(x, base, h * 0.3, h * 0.04, 0, 0, Math.PI * 2); c.fill();
    const { p } = frameAt(pose, t); return sideBody(c, x, base, h, look, null, { reach: p, arrow: arrows && p ? BODY.armLen * (still ? 1 : 1 + 0.15 * Math.sin(Math.round(t * 12) / 12 * Math.PI * 3.2)) : 0 });
  }
  const a0 = resolve(look), S = h, { hh, bw, bh } = SIZE(S), wear = wornOf(look);
  /* (the arrows' pulse is drawn in steps of a twelfth of a second: no one can see the steps, and the same picture comes round again and again,
     so the paper cut keeps it) */
  const tq = Math.round(t * 12) / 12;
  const rg = pose === 'stand' && !still && !back ? idleRig(t) : rigOf(pose, t), a = arrows && rg.mark === 'ice' ? frost(a0) : a0;
  const hipY = -S * BODY.legLen * rg.k + rg.yo * S, torsoTop = hipY - bh, headTop = torsoTop + S * 0.015 - hh + (rg.headDrop || 0) * S, rot = rg.rot || 0, dx = (rg.dx || 0) * S;
  const lx = S * (BODY.legGap + BODY.legW) / 2, ax = bw / 2 + S * (BODY.armGap + BODY.armW / 2), ay = torsoTop + S * BODY.armW / 2;
  /* where the arms hang from: the torso's top corners, or (clap, hug) further in over the chest */
  const shx = rg.sho ? rg.sho.x * S : ax, shy = rg.sho ? torsoTop + rg.sho.y * S : ay;
  /* their shadow on the ground (outside the cut: it has no paper edge) */
  if (!rg.aloft){ c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.ellipse(x, base, S * 0.3, S * 0.04, 0, 0, Math.PI * 2); c.fill(); }
  /* a stomp's landing: the shadow pulses wider under the foot that came down, and two little puffs of dust go out from it (outside the cut, like the shadow) */
  if (rg.puff){
    const { d, v } = rg.puff, px = x + d * lx;
    c.fillStyle = alpha('shade.shadow', 0.2 * v); c.beginPath(); c.ellipse(px, base, S * (0.1 + 0.1 * v), S * 0.032, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = alpha('earth.snow', 0.55 * v);
    for (const o of [-1, 1]){ c.beginPath(); c.ellipse(px + o * S * (0.1 + 0.07 * v), base - S * 0.02, S * 0.024 * (0.6 + v), S * 0.016 * (0.6 + v), 0, 0, Math.PI * 2); c.fill(); }
  }
  c.save(); c.translate(x + dx, base);
  const sq = rg.squash || 0; if (sq && !rg.sqIn) c.scale(1 + sq * 0.7, 1 - sq);      /* (stomp and crouch squash inside the cut: a squashed canvas cannot use the kept cut, 10 ms instead of 0.3) */
  live = alive;
  const oar = rg.mark === 'paddle' ? 0.3 : 0;      /* (the paddle reaches out past his hands and down below his feet) */
  const room = hatRoom(wear) ? 0.36 : 0;      /* (a hat stands up over the head: the paper cut's box has room for it) */
  paper(c, [-S * (0.75 + oar), -S * (1.3 + room), S * (1.5 + 2 * oar), S * (1.34 + room + oar)], S, (cc) => {
    if (sq && rg.sqIn) cc.scale(1 + sq * 0.7, 1 - sq);
    const lean = () => { if (rot){ cc.translate(0, hipY); cc.rotate(rot); cc.translate(0, -hipY); } };
    cc.save(); lean(); cc.save(); cc.translate(0, torsoTop); drawCape(cc, a, S, bw, bh); if (wear) drawBackLayer(cc, wear, S); cc.restore(); cc.restore();
    [-1, 1].forEach((d, i) => { const l = rg.legs[i]; drawLeg(cc, a, S, d * lx, hipY, l.a1, l.a2, l.s * rg.k); });
    cc.save(); lean();
    const arms = () => [-1, 1].forEach((d, i) => { const r = rg.arms[i], [jx, jy] = r.at ? [r.at[0] * S, r.at[1] * S] : [d * shx, shy]; drawArm(cc, a, S, jx, jy, r.a1, r.a2, d < 0, r.fs, back); });
    if (!rg.armsFront && !rg.armsOver) arms();
    cc.save(); cc.translate(0, torsoTop); drawTorso(cc, a, S, bw, bh); cc.restore();
    if (rg.armsFront){ if (rg.mark === 'paddle') drawPaddle(cc, rg, S, shx, shy); arms(); }
    cc.save(); cc.translate(0, headTop); drawHead(cc, a, S, back, t); if (wear) drawHeadFront(cc, wear, S, back); cc.restore();
    if (wear){ cc.save(); cc.translate(0, torsoTop); drawTorsoFront(cc, wear, S, back); cc.restore(); }      /* (a neck piece follows the torso's lean, a hat or glasses the head) */
    if (rg.armsOver) arms();
    if (arrows) [-1, 1].forEach((d, i) => { const r = rg.arms[i];
      if (rg.sho || rg.mark === 'ice' || Math.abs(r.a1 - r.a2) > 1 || Math.abs(r.a1) < 55) return;
      /* beside the arm, not on its end: parallel to it, on its outer side (the upper side when it points straight out), one arm-width and a clear gap
         away, about the arm's own length, pointing the way the arm goes; never over the head or what he wears on it */
      const head = { x0: a.top === 'phones' ? -0.29 : -0.25, x1: a.top === 'phones' ? 0.29 : 0.25, y0: headTop / S - HAT_UP[a.top || 'none'], y1: headTop / S + 0.42 };
      const st = armArrow(r.a1, d, d * ax / S, ay / S, head), pulse = still ? 1 : 1 + 0.15 * Math.sin(tq * Math.PI * 2 * 1.6);
      motionArrow(cc, S, st[0] * S, st[1] * S, r.a1, S * BODY.armLen * pulse); });
    /* the move's own marks: a small burst over the clapping hands, a down arrow over a ducking head, a step arrow beside the leg that goes out */
    if (arrows && rg.mark){
      const pulse = still ? 1 : 1 + 0.15 * Math.sin(tq * Math.PI * 2 * 1.6);
      if (rg.mark === 'burst'){ cc.save(); cc.strokeStyle = INK(); cc.lineWidth = S * 0.025; cc.lineCap = 'round';
        for (const an of [-150, -120, -90, -60, -30]){ const u = [Math.cos(an * DEG), Math.sin(an * DEG)], r0 = S * 0.04 * pulse, r1 = S * (an === -90 ? 0.1 : 0.08) * pulse;
          cc.beginPath(); cc.moveTo(u[0] * r0, torsoTop + S * 0.12 + u[1] * r0); cc.lineTo(u[0] * r1, torsoTop + S * 0.12 + u[1] * r1); cc.stroke(); }
        cc.restore(); }
      if (rg.mark === 'ice'){ cc.save(); cc.strokeStyle = INK(); cc.lineWidth = S * 0.02; cc.lineCap = 'round'; cc.lineJoin = 'round';
        const hy = headTop + S * 0.21;
        for (const d of [-1, 1]) for (const o of [0.31, 0.37]){ cc.beginPath(); cc.moveTo(d * o * S, hy - S * 0.045); cc.lineTo(d * o * S, hy + S * 0.045); cc.stroke(); }
        [[-0.42, -0.86], [0.44, -0.44], [-0.45, -0.06], [0.45, -0.14]].forEach(([sx, sy], j) => { if ((j + (rg.frame || 0)) % 2) return;   /* ice sparkles, a different pair each drawing */
          const r = S * 0.045; cc.beginPath(); cc.moveTo(sx * S, sy * S - r * 1.5); cc.lineTo(sx * S + r, sy * S); cc.lineTo(sx * S, sy * S + r * 1.5); cc.lineTo(sx * S - r, sy * S); cc.closePath();
          cc.fillStyle = color('sea.sunlit'); cc.fill(); cc.lineWidth = S * 0.014; cc.stroke(); });
        cc.restore(); }
      if (rg.mark === 'scrub'){
        /* a curved arrow round each hand (going the way that hand goes) and a few soap bubbles drifting up beside him */
        cc.save(); cc.lineCap = 'round'; cc.lineJoin = 'round'; cc.strokeStyle = cc.fillStyle = INK();
        [-1, 1].forEach((d, k) => { const h = scrubHand(rg.arms[k], d * shx, shy, S), r0 = S * 0.088 * pulse, ph = (rg.frame || 0) * Math.PI / 2 * d, a0 = ph - 2.2, a1 = ph + 0.9;
          cc.lineWidth = S * 0.026; cc.beginPath(); cc.arc(h[0], h[1] - S * 0.02, r0, a0, a1, d > 0); cc.stroke();
          const ex = h[0] + Math.cos(a1) * r0, ey = h[1] - S * 0.02 + Math.sin(a1) * r0, tx = -Math.sin(a1) * (d > 0 ? -1 : 1), ty = Math.cos(a1) * (d > 0 ? -1 : 1), hd = S * 0.055, hw = S * 0.04;
          cc.beginPath(); cc.moveTo(ex + tx * hd, ey + ty * hd); cc.lineTo(ex - ty * hw, ey + tx * hw); cc.lineTo(ex + ty * hw, ey - tx * hw); cc.closePath(); cc.fill(); });
        cc.lineWidth = S * 0.014; cc.fillStyle = alpha('earth.snow', 0.85);
        [[-0.4, 0.1, 0.045], [-0.47, -0.04, 0.03], [0.42, 0.06, 0.04], [0.48, -0.08, 0.028], [0.36, -0.16, 0.022]].forEach(([bx, by, br], j) => { const up = ((rg.frame || 0) + j) % 4 * S * 0.012;
          cc.beginPath(); cc.arc(bx * S, torsoTop + by * S - up, br * S, 0, Math.PI * 2); cc.fill(); cc.stroke(); });
        cc.restore(); }
      if (rg.mark === 'sweep'){
        /* along the ground ahead of him: three swoosh lines (they grow as the sweep goes through) and a few little leaves tumbling over them */
        const g = [0, 0.4, 0.7, 1][(rg.frame || 0) % 4];
        if (g > 0){
          cc.save(); cc.lineCap = 'round'; cc.lineJoin = 'round'; cc.strokeStyle = INK();
          [[0.26, 0.3, -0.03, 0.026], [0.24, 0.24, -0.085, 0.022], [0.3, 0.17, -0.14, 0.018]].forEach(([x0, len, y0, lw]) => {
            const x1 = x0 + len * g * pulse; cc.lineWidth = S * lw; cc.beginPath(); cc.moveTo(x0 * S, y0 * S); cc.quadraticCurveTo((x0 + x1) / 2 * S, (y0 - 0.035) * S, x1 * S, (y0 - 0.01) * S); cc.stroke(); });
          cc.fillStyle = color('autumn.amber'); cc.lineWidth = S * 0.014;
          [[0.5, -0.17, 0.5, 1], [0.62, -0.1, -0.4, 0.85], [0.4, -0.24, 0.2, 0.7]].forEach(([fx, fy, rot, sc], j) => {
            cc.save(); cc.translate((fx * (0.6 + 0.4 * g) + ((rg.frame || 0) + j) % 2 * 0.015) * S, fy * S); cc.rotate(rot); cc.scale(S * 0.055 * sc, S * 0.055 * sc);
            cc.beginPath(); cc.moveTo(-1, 0); cc.quadraticCurveTo(0, -0.75, 1.1, 0); cc.quadraticCurveTo(0, 0.75, -1, 0); cc.fill(); cc.lineWidth = 0.28; cc.stroke(); cc.restore(); });
          cc.restore();
        }
      }
      if (rg.mark === 'down') motionArrow(cc, S, 0, headTop - S * 0.24, 0, S * 0.14 * pulse);
      if (rg.mark === 'step') motionArrow(cc, S, lx + S * BODY.legLen * Math.sin(rg.legs[1].a1 * DEG) + S * 0.17, -S * 0.07, 90, S * 0.16 * pulse);
    }
    cc.restore();
  });
  live = null;
  signOver(c, look, 0, headTop, S);
  c.restore();
}

/* ---------- Cubo: the blue one, doing one of the story's moves with the story's faces ----------
   pose: any move card's name (or stand, wave, cheer, reach); face: smile, grin, wow, wink, tongue, joy or smirk (default: the face that goes
   with that drawing of the move). Used by the story, the cover, pause and results screens and the creator library. */
const CUBO_FACE = { smile: ['dot', 'smile'], grin: ['dot', 'open'], wow: ['wide', 'gasp', 'up'], wink: ['wink', 'open', 'raise'], tongue: ['dot', 'tongue'], joy: ['happy', 'open'], smirk: ['dot', 'smirk'] };
export const CUBO_LOOKS = Object.fromEntries(Object.entries(CUBO_FACE).map(([k, [eyes, mouth, brow]]) => [k, { ...CUBO, face: { eyes, mouth, brow } }]));
/* a blink every 3 to 5 seconds, at random (the same random for the same moment), and gentle: a tenth of a second */
const rand = (k) => { const v = Math.sin(k * 12.9898 + 4.1414) * 43758.5453; return v - Math.floor(v); };
export function blinkAt(t){
  const u = ((t % 900) + 900) % 900;
  let at = 1 + rand(0) * 2;
  for (let k = 1; at < u && k < 400; k++){ const next = at + 3 + rand(k) * 2; if (u < at + 0.11) return true; at = next; if (u < at) return false; }
  return u >= at && u < at + 0.11;
}
/* Cubo in a child's colour (the closet, 0172): the same looks, one set per colour, made once (resolve's cache is keyed by the look object) */
const CUBO_IN = {};
/* (and what the child wears, 0175: a hat from the closet; one set per colour and hat) */
/* (wear: what he wears, a hat only or a whole outfit, { hat?, face?, neck?, back? }; kept by its items, so the same outfit is the same looks) */
const wearKey = (w) => (w ? ['hat', 'face', 'neck', 'back'].map(k => w[k] || '').join(',') : '');
const cuboLooksIn = (colour, wear = null) => (CUBO_IN[`${colour}|${wearKey(wear)}`] ||= Object.fromEntries(Object.entries(CUBO_LOOKS).map(([k, v]) => [k, { ...v, colour, ...(wearKey(wear).replace(/,/g, '') ? { wear: { ...wear } } : {}) }])));
/* opts.look: which way his eyes glance ([x, y], -1..1); opts.talk: true while the voice reads about him; opts.arrows: he is showing a move to copy (see body);
   opts.colour: a player colour's name ('green'): Cubo in that colour (none: his own blue); opts.hat: the hat he wears (an accessory id, 0175; none: no hat) */
export function cuboFigure(c, x, base, h, pose = 'stand', t = 0, face = null, { look = null, talk = false, arrows = false, colour = null, hat = null, wear = null } = {}){
  const f = face || (pose === 'squat' ? 'grin' : FRAMES[pose] ? frameAt(pose, t).face : 'smile');
  /* (the mouth and the glance in steps of a tenth: the same face comes round again, and the paper cut keeps it) */
  const m = talk ? Math.round((0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 2.4 + Math.sin(t * 1.7) * 1.5)) * 10) / 10 : null;
  const gl = look ? [Math.round(look[0] * 10) / 10, Math.round(look[1] * 10) / 10] : look;
  const w = wear || (hat ? { hat } : null);
  const LOOKS = (colour && colour !== 'sky') || wearKey(w).replace(/,/g, '') ? cuboLooksIn(colour || 'sky', w) : CUBO_LOOKS;
  body(c, x, base, h, LOOKS[f] || LOOKS.smile, t, pose, { face: { blink: blinkAt(t), look: gl, talk: m }, arrows });
}

/* Cubo's hello wave on Home and on the loading screen, in the same five drawings each time (his arm 9 degrees either way), eight a second, so the paper cut keeps them (toolbox/paper-cut.js) */
const WAVE = [0, 1, 2, 3, 4].map(k => ({ of: 'wave', arms: [[-152 + 9 * Math.sin(k / 5 * Math.PI * 2)], []] }));
export const helloWave = (t) => WAVE[Math.floor(Math.max(0, t) * 8) % 5];
/* where Cubo stands in his box on Home (w x h). On the loading screen he starts from there and grows into his place beside the window, big enough to teach from (0298) */
export const cuboSpot = (w, h) => ({ x: w / 2, base: h * 0.95, h: Math.min(w, h) * 0.86 });

/* ---------- a portrait: for tiles and name chips ---------- */
export function portrait(c, x, y, s, look, t = 0, { tile = true, bare = false, face = null } = {}){
  const a = resolve(look);
  c.save();
  if (tile){
    c.beginPath(); c.roundRect ? c.roundRect(x - s / 2, y - s / 2, s, s, s * 0.22) : c.rect(x - s / 2, y - s / 2, s, s);
    c.fillStyle = a.light; c.fill(); c.clip();
  }
  /* just the cube head, floating (owner, 2026-11-23: no shoulders peeking in at the bottom). A child wearing a hat gets the head a little smaller and lower, so the hat is in the picture too. */
  const wear = wornOf(look);
  if (hatRoom(wear)){
    const F = tile ? s / 2 : s / 2.4, q = F * 1.411;       /* F: half the frame; q: the head's size here (hat and head fill 0.92 of the frame) */
    head(c, x, y + q * 0.287, q * 0.4, look, t, { bare, face });
  } else head(c, x, y, s * 0.4, look, t, { bare, face });
  c.restore();
}

/* ---------- the character from joints ----------
   The same character on joints a game has worked out itself (cube-kid.js kidBody).
   j: { S, lean, shoulderL, elbowL, wristL, hipL, kneeL, ankleL, ... } in pixels; col: any colour; bare: no paper edge or shadow (a shape to cut out or fill). */
export function jointed(c, j, col, { bare = false, t = 0 } = {}){
  const S = j.S, { hh, bw, bh } = SIZE(S), a = { ...resolve(null), c: col, shade: tone(col, 'shade'), light: tone(col, 'light') };
  if (col === color('fav.grey')) a.eyes = 'sleepy';      /* (a player the camera can't see) */
  const part = (cc, p, q, r, over, top, w, fill, end) => {
    const d1 = Math.hypot(q.x - p.x, q.y - p.y), d2 = Math.hypot(r.x - q.x, r.y - q.y);
    limb(cc, S, p.x - ox, p.y - oy, Math.atan2(q.x - p.x, q.y - p.y) / DEG, Math.atan2(r.x - q.x, r.y - q.y) / DEG, d1 + d2 + over, d1, top, w, fill, end);
  };
  const ox = (j.hipL.x + j.hipR.x) / 2, oy = (j.hipL.y + j.hipR.y) / 2;
  /* its box: round the joints, and the head and body as they lean (the paper edge costs by the box's size, eight times over) */
  const cos = Math.cos(j.lean), sin = Math.sin(j.lean), up = S * 0.7, xs = [], ys = [];
  for (const n of ['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle']) for (const s of ['L', 'R']){ xs.push(j[n + s].x - ox); ys.push(j[n + s].y - oy); }
  for (const x of [-S * 0.23, S * 0.23]) for (const y of [-up, 0]){ xs.push(x * cos - y * sin); ys.push(x * sin + y * cos); }
  const pad = S * 0.12, x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad;
  c.save(); c.translate(ox, oy);
  paper(c, [x0, y0, Math.max(...xs) + pad - x0, Math.max(...ys) + pad - y0], S, (cc) => {
    for (const s of ['L', 'R']) part(cc, j['hip' + s], j['knee' + s], j['ankle' + s], 0, S * 0.03, S * BODY.legW, a.shade, { col: INK(), len: S * BODY.foot });
    for (const s of ['L', 'R']) part(cc, j['shoulder' + s], j['elbow' + s], j['wrist' + s], S * BODY.hand / 2, S * BODY.armW / 2, S * BODY.armW, s === 'L' ? a.shade : a.c, { col: a.light, len: S * BODY.hand });
    cc.rotate(j.lean); cc.translate(0, -bh); drawTorso(cc, a, S, bw, bh);
    cc.translate(0, S * 0.015 - hh); drawHead(cc, a, S, false, t);
  }, bare, false);
  c.restore();
}

/* ---------- the character as a player: posed by the camera ----------
   The character drawn where a player is, as a mirror: it takes only the DIRECTIONS of the player's limbs from the camera (the angles of
   their upper arms, forearms, thighs and shins, how much their torso leans, how their head tilts), never their lengths. It is always the
   Chibi character with its own fixed proportions (the same block arms and legs, which bend at their elbow and knee), sized from the
   player's head-to-hip span, standing on the floor line under the player (the lower ankle - so it lifts when they jump), with its hips over
   theirs. Only the drawing is done here: games use the real landmarks for hit points, and this changes none of that.
   lm: the pose landmarks (0..1, mirrored); lift: how far up to draw them (px). */
const NOSE = 0, L_EYE = 2, R_EYE = 5, L_SH = 11, R_SH = 12, L_EL = 13, R_EL = 14,
  L_WR = 15, R_WR = 16, L_HIP = 23, R_HIP = 24, L_KN = 25, R_KN = 26, L_AN = 27, R_AN = 28;
/* How much a joint is believed, 0 (a guess) to 1 (seen), by how sure the camera is of it. A share and never a yes or no: a joint that is
   half in view would flip between the two many times a second, and the whole figure would twitch with it. */
const sureOf = (k) => { const u = k ? Math.max(0, Math.min(1, ((k.v ?? k.visibility ?? 1) - 0.2) / 0.3)) : 0; return u * u * (3 - 2 * u); };
const mix = (a, b, u) => a + (b - a) * u, mix2 = (p, q, u) => [mix(p[0], q[0], u), mix(p[1], q[1], u)];
/* The body's frame in the picture (px): the shoulders, the hips (or a torso's length under the shoulders), the head-to-hip span D and the
   floor line (the lower ankle, or a little under the hips where the camera can't see the feet). Null without shoulders. */
export function bodyFrame(lm, W, H){
  if (!lm || !lm[L_SH] || !lm[R_SH]) return null;
  const P = (i) => [lm[i].x * W, lm[i].y * H], or = (i, fb) => { const u = sureOf(lm[i]); return u ? mix2(fb, P(i), u) : fb; };
  const ls = P(L_SH), rs = P(R_SH), sw = Math.hypot(ls[0] - rs[0], ls[1] - rs[1]);
  if (sw < 6) return null;
  const ms = mix2(ls, rs, 0.5), lh = or(L_HIP, [ls[0], ls[1] + sw * 1.5]), rh = or(R_HIP, [rs[0], rs[1] + sw * 1.5]), mh = mix2(lh, rh, 0.5);
  const nose = or(NOSE, [ms[0], ms[1] - sw * 0.8]);
  const D = Math.max(sw * 1.6, Math.min(sw * 4, Math.hypot(nose[0] - mh[0], nose[1] - mh[1])));
  const [up, low] = [L_AN, R_AN].map(i => [lm[i] ? P(i)[1] : 0, sureOf(lm[i])]).sort((a, b) => a[0] - b[0]);
  return { ls, rs, ms, lh, rh, mh, D, floor: mix(mix(mh[1] + D * 1.1, up[0], up[1]), low[0], low[1]) };
}
const RAISED_IN = 0.035;
export function figurePose(lm, W, H, lift = 0){
  const f = bodyFrame(lm, W, H);
  if (!f) return null;
  const { ls, rs, ms, lh, rh, mh, D } = f, P = (i) => [lm[i].x * W, lm[i].y * H];
  const lean = Math.max(-0.5, Math.min(0.5, Math.atan2(-(mh[0] - ms[0]), mh[1] - ms[1])));
  /* the size: from their head-to-hip span (the character's head centre to the bottom of its torso is 0.475 of its head size) */
  const S = D / 0.475, { bw, bh } = SIZE(S);
  /* which of their sides is on the left of the picture */
  const sl = ls[0] <= rs[0] ? -1 : 1;
  const cs = Math.cos(lean), sn = Math.sin(lean);
  const rot = (px, py) => [px * cs - py * sn, px * sn + py * cs];               /* the torso's own frame -> the picture (origin: the middle of the torso's bottom edge) */
  /* the way a limb points, from p to joint i, or `fb` as far as the joint is a guess or the limb points at the camera (too short in the picture to say which way) */
  const dir = (p, i, fb) => {
    const u = sureOf(lm[i]); if (!u) return fb;
    const q = P(i), dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1, k = u * Math.min(1, d / (D * 0.12)), v = mix2(fb, [dx / d, dy / d], k), n = Math.hypot(...v);
    return n > 1e-6 ? [v[0] / n, v[1] / n] : fb;
  };
  const second = (a, b, u) => { const k = sureOf(lm[a]); return k ? mix2(u, dir(P(a), b, u), k) : u; };      /* (a forearm or shin: it starts at a joint that may itself be a guess) */
  const ang = (u) => Math.atan2(u[0], u[1]) / DEG;
  /* the legs: two blocks each, pointing the way their thigh and shin do; the hips go where they must for the feet to be on the floor */
  const DOWN = [0, 1], LL = S * BODY.legLen, lw = S * (BODY.legGap + BODY.legW) / 2;
  const legs = [[L_HIP, L_KN, L_AN, lh, true], [R_HIP, R_KN, R_AN, rh, false]].map(([hi, ki, ai, h0, left]) => {
    const side = left ? sl : -sl, j = rot(side * lw, 0);
    const u = dir(h0, ki, DOWN), v = second(ki, ai, u), a1 = ang(u), a2 = ang(v);
    return { j, a1, a2, left, foot: j[1] + (Math.cos(a1 * DEG) + Math.cos(a2 * DEG)) * LL / 2 };
  });
  const ox = mh[0], oy = f.floor - lift - Math.max(legs[0].foot, legs[1].foot);
  /* the arms: an upper arm and a forearm along their angles, always the blocks' own length (the shoulder is at the top corner of the torso) */
  const sj = (side, x) => rot(side * (bw / 2 + S * x), -bh + S * BODY.armW / 2), beside = BODY.armGap + BODY.armW / 2;
  const arms = [[L_SH, L_EL, L_WR, ls, true], [R_SH, R_EL, R_WR, rs, false]].map(([si, ei, wi, s0, left]) => {
    const side = left ? sl : -sl, u = dir(s0, ei, dir(s0, wi, DOWN)), v = second(ei, wi, u);
    /* (a raised arm closes the gap to the body, or it floats beside the head: u[1] is 1 hanging, -1 straight up) */
    const j = sj(side, beside - RAISED_IN * (1 - u[1]) / 2);
    return { j, a1: ang(u), a2: ang(v), left };
  });
  const eyes = Math.min(sureOf(lm[L_EYE]), sureOf(lm[R_EYE])), tilt = eyes ? Math.atan2(P(R_EYE)[1] - P(L_EYE)[1], P(R_EYE)[0] - P(L_EYE)[0]) : 0;
  const tip = Math.abs(tilt) > Math.PI / 2 ? tilt - Math.sign(tilt) * Math.PI : tilt;
  return { S, ox, oy, lean, tip: tip * eyes, legs, arms };
}
export function figure(c, lm, W, H, look, t = 0, { lift = 0 } = {}){
  const at = figurePose(lm, W, H, lift);
  if (!at) return;
  const { S, ox, oy, lean, tip, legs, arms } = at, { hh, bw, bh } = SIZE(S), a = resolve(look), wear = wornOf(look);
  c.save(); c.translate(ox, oy);
  const room = hatRoom(wear) ? 0.4 : 0;
  paper(c, [-S, -S * (0.95 + room), S * 2, S * (1.4 + room)], S, (cc) => {
    cc.save();
    /* the cape, then the legs and feet, the arms, the torso, the head */
    cc.save(); cc.rotate(lean); cc.translate(0, -bh); drawCape(cc, a, S, bw, bh); if (wear) drawBackLayer(cc, wear, S); cc.restore();
    for (const l of legs) drawLeg(cc, a, S, l.j[0], l.j[1], l.a1, l.a2);
    for (const ar of arms) drawArm(cc, a, S, ar.j[0], ar.j[1], ar.a1, ar.a2, ar.left);
    cc.save(); cc.rotate(lean); cc.translate(0, -bh); drawTorso(cc, a, S, bw, bh); cc.restore();
    cc.save(); cc.rotate(lean); cc.translate(0, -bh - hh / 2 + S * 0.015); cc.rotate(tip * 0.8); cc.translate(0, -hh / 2); drawHead(cc, a, S, false, t); if (wear) drawHeadFront(cc, wear, S); cc.restore();
    if (wear){ cc.save(); cc.rotate(lean); cc.translate(0, -bh); drawTorsoFront(cc, wear, S); cc.restore(); }
    cc.restore();
  }, false, false);
  c.restore();
}

/* The whole character running to the right, turned a little towards us so his face shows (the 3D Cubo turned, and made 2D again: 0220, 0250).
   ph: the run's clock in radians, a step every PI (null: standing); rot: his lean; squash: 0..1; reach: how far both arms are held out in front of him, 0..1; arrow: how long the arrow over them is (0: none) */
export function sideBody(c, x, base, h, look, ph = null, { rot = 0, squash = 0, reach = 0, arrow = 0 } = {}){
  const a = resolve(look), S = h, wear = wornOf(look), { hw, hh, bw, bh } = SIZE(S), run = ph != null, q = Math.round((ph || 0) / (Math.PI / 8)) * Math.PI / 8;
  const sw = run ? Math.sin(q) : 0, cw = run ? Math.cos(q) : 0, tw = bw * 0.9, hipY = -S * (BODY.legLen * (run ? 0.97 : 1) + Math.abs(cw) * 0.035), top = hipY - bh;
  c.save(); c.translate(x, base);
  paper(c, [-S * 0.75, -S * (hatRoom(wear) ? 1.66 : 1.3), S * 1.5, S * (hatRoom(wear) ? 1.7 : 1.34)], S, (cc) => {
    cc.scale(1 + squash * 0.7, 1 - squash); cc.rotate(rot);
    /* (k: how far the leg is folded behind him on its way forward) */
    const leg = (s, k, dx) => { const t = s * 46; drawLeg(cc, a, S, dx, hipY, t, run ? t - 8 - 34 * Math.max(0, k) : t, 1); };
    const arm = (s, dx, far) => { const t = s * -42 + reach * (far ? 95 : 86); drawArm(cc, a, S, dx, top + S * BODY.armW / 2, t, run ? t + 48 : t, far); };
    const at = (dx, y, draw) => { cc.save(); cc.translate(dx, y); draw(); cc.restore(); };
    if (wear) at(0, top, () => drawBackLayer(cc, wear, S));
    arm(-sw, tw * 0.49, true); leg(-sw, -cw, S * 0.05); leg(sw, cw, -S * 0.05);
    at(0, top, () => { drawTorso(cc, a, S, tw, bh); if (wear) drawTorsoFront(cc, wear, S); });
    arm(sw, -tw * 0.36 + reach * tw * 0.6, false);
    if (arrow) motionArrow(cc, S, S * 0.32, top + S * 0.3, 90, S * arrow);
    at(S * 0.012, top + S * 0.015 - hh, () => {
      drawHead(cc, a, S, true, 0);
      /* the front of his head, a little darker, and the face on it */
      const edge = hw * 0.08, soft = hw * 0.05, ey = hh * 0.5, er = S * 0.05;
      const g = cc.createLinearGradient(edge - soft, 0, edge + soft, 0); g.addColorStop(0, alpha('shade.shadow', 0)); g.addColorStop(1, alpha('shade.shadow', 0.13));
      cc.save(); rr(cc, -hw / 2, 0, hw, hh, hw * 0.2); cc.clip(); cc.fillStyle = g; cc.fillRect(edge - soft, 0, hw, hh); cc.restore();
      for (const [ex, rx] of [[hw * 0.2, er * 0.58], [hw * 0.385, er * 0.48]]){
        cc.fillStyle = INK(); cc.beginPath(); cc.ellipse(ex, ey, rx, er * 0.98, 0, 0, Math.PI * 2); cc.fill();
        cc.fillStyle = color('earth.snow'); dot(cc, ex - rx * 0.3, ey - er * 0.33, rx * 0.4); cc.fill();
      }
      cc.strokeStyle = INK(); cc.lineWidth = S * 0.014; cc.lineCap = 'round'; cc.beginPath(); cc.arc(hw * 0.3, ey + hh * 0.2 - S * 0.022, S * 0.04, Math.PI * 0.2, Math.PI * 0.8); cc.stroke();
      if (wear){ drawHeadFront(cc, { hat: wear.hat }, S); cc.translate(hw * 0.29, 0); cc.scale(0.55, 1); drawHeadFront(cc, { face: wear.face }, S); }
    });
  });
  c.restore();
}

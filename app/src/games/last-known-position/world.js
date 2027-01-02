/* Last Known Position's world, drawn properly: a stylized, lit alien
   planet. The greybox (lkp-art.js) still draws anything a level doesn't
   give a `world` look to; a level with one (lkp-levels.js, palette.world)
   is drawn here instead.

   One sun, low on the left, lights everything: lit sides, shaded sides,
   warm rim light, long soft shadows. Far things fade into the haze.

     panorama   sky, sun, clouds, the ringed planet, mountains, the crashed
                ship and its smoke - painted once into a wide strip and
                slid across as the path turns (heading)
     ground     grass, rocks, flowers, glowing mushrooms, the pebbled path
                and its edge stones - all sliding past as the crew walk
     trees      faceted conifers along both sides
     finish     bloom (a blurred, brightened copy laid over), a warm/cool
                grade, a little grain - after everything else

   The path bends (lkp-art.js BEND): gentle curves, and now and then a
   sharp turn - all automatic, nothing for the players to do. A turn swings
   the panorama round. */
import { P, HORIZON, BEND, FOG, groundTop } from './art.js';
import { stamp, look, inView, dots } from './stamps.js';
import { vband, vbandIn, scaledTo, sprite, themeOn, aiOn, pic, drawPic, FRAME } from '../../../kit/index.js';

/* Strange Planet (the owner, 2026-12-12: "The last known position should be something referencing another planet or aliens" ... "Strange planet"): when the theme's pictures are here,
   the far ranges, the ringed planet and the clouds of the panorama are its painted pieces, and the woods are its painted mushroom trees, giant ferns and alien plants
   (PLANET_TREES: [slot, how tall, in the tree's own units (a code tree is about 620)]); else the code's own, as before. */
export const PLANET_TREES = [['mushroom-tree', 640], ['giant-fern', 380], ['alien-plant', 560], ['mushroom-tree', 560]];
/* giant ones along the path, on the wing and by the ship (0250); the glade keeps its own size, so the plants never hide the sleeping giant */
export const GIANT = 1.8;
const planetOn = () => themeOn('outer') && aiOn('planet-day') && PLANET_TREES.every(([id]) => aiOn(id));

/* Little helpers. */
/* ('#rrggbb', or the 'rgb(r,g,b)' that mix() gives) */
const hex = (h) => h[0] === '#' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : h.match(/\d+/g).slice(0, 3).map(Number);
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
export const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;
const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, 6.2832); c.fill(); };
/* A seeded random, so the world is the same every time. */
function rng(seed){ let s = seed % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
/* A hash of a whole number: 0..1. */
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* A soft glow, from a sprite painted once per colour: cheap to draw many
   of (shadowBlur isn't). */
const GLOWS = new Map();
export function glow(c, x, y, r, col, a = 1){
  let sp = GLOWS.get(col);
  if (sp === undefined){
    sp = canvasOf(64, 64);
    if (sp){ const g = sp.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, rgba(col, 0.9)); gr.addColorStop(0.35, rgba(col, 0.45)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    GLOWS.set(col, sp);
  }
  if (!sp) return;
  c.globalAlpha *= a; c.drawImage(sp, x - r, y - r, r * 2, r * 2); c.globalAlpha /= a;
}

/* Where the panorama is looking: 0 at the start; a sharp turn adds a
   quarter of the way round. (In panorama widths.) */
const VIEW = { heading: 0, target: 0, lastT: null };
export function turn(dir){ VIEW.target += dir * 0.28; }
export function resetView(){ VIEW.heading = VIEW.target = 0; VIEW.lastT = null; }

/* ---------- the panorama ---------- */

const PANO = { key: '', cv: null, w: 0, h: 0 };
const canvasOf = (w, h) => {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  if (!cv || !cv.getContext) return null;
  cv.width = Math.ceil(w); cv.height = Math.ceil(h);
  return cv.getContext('2d') ? cv : null;
};

/* Painted once for this size and look: 2.5 screens wide, seamless. */
function panorama(W, H, L){
  const painted = planetOn(), key = `${W}x${H}:${L.key}:${painted ? 'planet' : 'code'}`;
  if (PANO.key === key) return PANO;
  /* (PT: headroom over the top of the view, so the clouds aren't cut off
     when a camera looks up) */
  const PW = Math.round(W * 2.5), HY = HORIZON * H, PT = Math.round(H * 0.16), PH = Math.round(HY + H * 0.08);
  const cv = canvasOf(PW, PH + PT);
  Object.assign(PANO, { key, cv, w: PW, h: PH + PT, top: null, pt: PT });
  if (!cv) return PANO;
  const c = cv.getContext('2d');
  c.translate(0, PT);
  /* Sky. */
  const g = c.createLinearGradient(0, 0, 0, HY);
  L.sky.forEach((col, i) => g.addColorStop(i / (L.sky.length - 1), col));
  c.fillStyle = g; c.fillRect(0, -PT, PW, PH + PT);
  /* The sun, and its glow. */
  const sx = PW * 0.12, sy = HY * 0.42;
  const sg = c.createRadialGradient(sx, sy, 0, sx, sy, H * 0.75);
  sg.addColorStop(0, rgba(L.sun, 1)); sg.addColorStop(0.07, rgba(L.sun, 0.9)); sg.addColorStop(0.35, rgba(L.sun, 0.28)); sg.addColorStop(1, rgba(L.sun, 0));
  for (const dx of [0, PW]){ c.save(); c.translate(dx, 0); c.fillStyle = sg; c.fillRect(sx - H, -PT, H * 2, PH + PT); c.restore(); }
  c.fillStyle = '#faf5ea'; for (const dx of [0, PW]) circ(c, sx + dx, sy, H * 0.03);
  /* (the sky's top row, before the clouds and the blur: the sky above it,
     for a camera looking up) */
  PANO.top = canvasOf(PW, 1);  /* (row 0: the top of the headroom) */
  if (PANO.top) PANO.top.getContext('2d').drawImage(cv, 0, 0, PW, 1, 0, 0, PW, 1);
  if (painted) paintedRanges(c, PW, H, HY);
  else {
  /* The ringed planet, lit from the left. */
  const px = PW * 0.62, py = HY * 0.4, pr = H * 0.1;
  c.save(); c.globalAlpha = L.planetAlpha;
  const pg = c.createRadialGradient(px - pr * 0.5, py - pr * 0.3, pr * 0.1, px, py, pr * 1.05);
  pg.addColorStop(0, '#f7e9dd'); pg.addColorStop(0.6, L.planet[0]); pg.addColorStop(1, L.planet[1]);
  c.fillStyle = pg; circ(c, px, py, pr);
  c.strokeStyle = 'rgba(255,235,220,.55)'; c.lineWidth = H * 0.009; c.beginPath(); c.ellipse(px, py, pr * 1.85, pr * 0.4, -0.25, Math.PI * 0.95, Math.PI * 2.05); c.stroke();
  c.strokeStyle = 'rgba(255,235,220,.25)'; c.lineWidth = H * 0.004; c.beginPath(); c.ellipse(px, py, pr * 2.1, pr * 0.46, -0.25, Math.PI * 0.95, Math.PI * 2.05); c.stroke();
  c.restore();
  /* Clouds: long and soft, stretched by the wind - layered translucent
     washes, a cooler tone underneath (the painted house style). */
  const r = rng(101);
  for (let n = 0; n < 8; n++){
    /* (kept clear of the strip's two ends, so none is ever cut across where the copies meet) */
    const cx = (0.1 + 0.8 * (n + r() * 0.6) / 8) * PW, cy = HY * (0.1 + r() * 0.42), w = H * (0.35 + r() * 0.45);
    c.globalAlpha = 0.45; c.fillStyle = L.cloudShade;
    c.beginPath(); c.ellipse(cx + w * 0.04, cy + w * 0.05, w * 0.62, w * 0.09, 0, 0, 6.2832); c.fill();
    c.fillStyle = L.cloud;
    for (const [dx, dy, rx, ry, a] of [[0, 0, 0.7, 0.12, 0.5], [-0.12, -0.03, 0.45, 0.1, 0.7], [0.15, -0.05, 0.38, 0.09, 0.8], [0.02, -0.07, 0.28, 0.07, 0.9]]){
      c.globalAlpha = a; c.beginPath(); c.ellipse(cx + dx * w, cy + dy * w, rx * w, ry * w, 0, 0, 6.2832); c.fill();
    }
    c.globalAlpha = 1;
  }
  /* Mountains: three faceted ranges, the far ones hazed - seamless round
     the strip (whole waves of it). */
  const ridge = (x, seed, amp) => {
    let y = 0; for (const [f, a, ph] of [[3, 0.5, seed], [7, 0.3, seed * 2.1], [13, 0.2, seed * 3.7]]) y += a * Math.sin(x / PW * Math.PI * 2 * f + ph);
    return amp * (0.55 + 0.45 * y);
  };
  [[0.55, H * 0.2, 1.1], [0.32, H * 0.15, 2.3], [0.12, H * 0.09, 3.9]].forEach(([haze, amp, seed]) => {
    const lit = mix(L.hillLit, L.haze, haze), dark = mix(L.hillDark, L.haze, haze * 0.85);
    const step = H * (0.05 + haze * 0.05), pts = [];
    for (let x = -step; x <= PW + step; x += step) pts.push([x, HY - ridge(x, seed, amp)]);
    /* The range: lit from above, fading into the haze at its foot. */
    const top = Math.min(...pts.map(q => q[1]));
    const mg = c.createLinearGradient(0, top, 0, HY);
    mg.addColorStop(0, lit); mg.addColorStop(1, mix(L.hillLit, L.haze, Math.min(1, haze + 0.4)));
    c.fillStyle = mg; c.beginPath(); c.moveTo(pts[0][0], HY + 6); for (const [x, y] of pts) c.lineTo(x, y); c.lineTo(pts[pts.length - 1][0], HY + 6); c.closePath(); c.fill();
    /* Each peak: its far side in shade, a facet running down; its sunny
       edge caught in light. */
    for (let k = 1; k < pts.length - 1; k++){
      const [px, py] = pts[k];
      if (!(py < pts[k - 1][1] && py <= pts[k + 1][1])) continue;
      let e = k + 1; while (e < pts.length - 1 && pts[e + 1][1] >= pts[e][1]) e++;
      const [ex] = pts[e];
      c.fillStyle = dark; c.globalAlpha = 0.7;
      c.beginPath(); c.moveTo(px, py); for (let j = k + 1; j <= e; j++) c.lineTo(pts[j][0], pts[j][1]); c.lineTo(ex - (ex - px) * 0.1, HY + 6); c.lineTo(px + (ex - px) * 0.25, HY + 6); c.closePath(); c.fill();
      c.globalAlpha = 0.35; c.beginPath(); c.moveTo(px, py); c.lineTo(px + (ex - px) * 0.25, HY + 6); c.lineTo(px - step * 0.6, HY + 6); c.closePath(); c.fill();
      c.globalAlpha = 1;
      c.strokeStyle = rgba(L.rim, 0.55 * (1 - haze)); c.lineWidth = 2;
      let b0 = k - 1; while (b0 > 0 && pts[b0 - 1][1] >= pts[b0][1]) b0--;
      c.beginPath(); c.moveTo(pts[b0][0], pts[b0][1]); for (let j = b0 + 1; j <= k; j++) c.lineTo(pts[j][0], pts[j][1]); c.stroke();
    }
  });
  }
  /* The crashed ship on a far ridge, its light still blinking, its smoke
     rising - lit on the sun side. */
  const shx = PW * 0.3, shy = HY - H * 0.03;
  for (let k = 0; k < 12; k++){
    const x = shx + H * 0.08 + k * H * 0.018 + Math.sin(k * 0.8) * H * 0.012, y = shy - H * 0.06 - k * H * 0.032, rr = H * (0.02 + k * 0.007);
    c.fillStyle = rgba(L.smoke, 0.3 - k * 0.022); circ(c, x, y, rr);
    c.fillStyle = rgba(L.sun, 0.12 - k * 0.009); circ(c, x - rr * 0.3, y - rr * 0.2, rr * 0.6);
  }
  c.fillStyle = mix(L.ship, L.haze, 0.3);
  c.beginPath(); c.moveTo(shx, shy); c.lineTo(shx + H * 0.14, shy - H * 0.035); c.lineTo(shx + H * 0.19, shy); c.lineTo(shx + H * 0.02, shy + H * 0.02); c.fill();
  c.fillStyle = '#e0a184'; circ(c, shx + H * 0.13, shy - H * 0.018, H * 0.004);
  /* Haze along the horizon. */
  const hg = c.createLinearGradient(0, HY - H * 0.12, 0, HY + H * 0.02);
  hg.addColorStop(0, rgba(L.haze, 0)); hg.addColorStop(1, rgba(L.haze, 0.6));
  c.fillStyle = hg; c.fillRect(0, HY - H * 0.12, PW, PH);
  /* Soft focus: the distance a little blurred. */
  try {
    const cp = canvasOf(PW, PH + PT);
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (cp && 'filter' in c){ cp.getContext('2d').drawImage(cv, 0, 0); c.clearRect(0, 0, PW, PH + PT); c.filter = 'blur(3px)'; for (const dx of [-PW, 0, PW]) c.drawImage(cp, dx, 0); c.filter = 'none'; }
  } catch (e){ /* no blur: fine */ }
  return PANO;
}

/* the Strange Planet's sky pieces and ranges, across the panorama: the painted planet and clouds, then the far and middle strips, each repeated a whole
   number of times round the strip so its two ends still meet */
function paintedRanges(c, PW, H, HY){
  drawPic(c, 'planet-day', PW * 0.62, HY * 0.36, H * 0.2);
  for (const [id, fx, fy, h] of [['cloud-dino', 0.2, 0.3, 0.09], ['cloud-small', 0.45, 0.22, 0.06], ['cloud-dino', 0.78, 0.18, 0.07], ['cloud-small', 0.92, 0.34, 0.05]]) if (aiOn(id)) drawPic(c, id, PW * fx, HY * fy, H * h);
  for (const [id, h, sink] of [['layer-far@planet', 0.34, 0.03], ['layer-mid@planet', 0.24, 0.05]]){
    const im = pic(id); if (!im) continue;
    const want = H * h * im.width / im.height, n = Math.max(1, Math.round(PW / want)), w = PW / n, hh = w * im.height / im.width, y = HY + H * sink - hh;
    for (let k = 0; k < n; k++) c.drawImage(im, k * w, y, w + 1, hh);
  }
}

/* ---------- the whole corridor ---------- */

/* Everything behind the things on the path: the panorama, the ground, the
   path, the trees. z is how far along the crew are; alarm tints it red. */
/* bare: just the sky, the land and the grass - no path, no trees (a
   scene that places its own: the crash site, lkp-crashsite.js). */
/* How far above the screen's top the sky goes on - for a camera looking
   up (the opening) - and up there into space; and how far the world goes
   on past the screen's left edge (the opening's crash site, over there). */
export const SKY = { above: 0, wide: 0, far: null };
/* (SKY.far: something to draw far off in the sky, behind the land - a
   function (c, W, H, horizonY), or null) */
/* Places along the way kept clear of the trees by the path: { lane, d
   (how far along), r, and depth (along the way) if not round } - the
   crash site, the healing pond. */
export const CLEAR = [];
export function drawWorld(c, W, H, z, t, alarm, L, bare = false, above = SKY.above){
  /* Turns swing the view round, easing. */
  const dt = VIEW.lastT == null ? 0 : Math.min(0.1, Math.max(0, t - VIEW.lastT)); VIEW.lastT = t;
  VIEW.heading += (VIEW.target - VIEW.heading) * Math.min(1, dt * 2.5);
  autoQuality(dt);
  look(c);
  const HY = HORIZON * H;
  const pano = panorama(W, H, L);
  if (pano.cv){
    /* The curves drift the view a little too. */
    const off = ((VIEW.heading + BEND.curve * 0.04) % 1 + 1) % 1 * pano.w;
    /* (round the strip, as far as the view goes) */
    const copies = [-off]; if (pano.w - off < W) copies.push(pano.w - off); if (SKY.wide > off) copies.push(-off - pano.w);
    /* (leaving out its very edges, softened by the blur, so no seam shows
       where two copies meet) */
    for (const dx of copies) c.drawImage(pano.cv, 6, 0, pano.cv.width - 12, pano.cv.height, dx - 1, -pano.pt, pano.w + 2, pano.h);
    /* A camera looking up sees more sky: its top row, stretched on up. */
    if (above > 0){
      if (PANO.top) for (const dx of copies) c.drawImage(PANO.top, dx, -above, pano.w + 1, Math.max(1, above - pano.pt + 10));
      /* deepening to the top of the sky's colour, gently, so there's no edge */
      const top = Math.min(above, H * 0.35), sg = c.createLinearGradient(0, -top, 0, H * 0.06);
      sg.addColorStop(0, rgba(L.sky[0], 1)); sg.addColorStop(0.45, rgba(L.sky[0], 0.45)); sg.addColorStop(0.8, rgba(L.sky[0], 0.1)); sg.addColorStop(1, rgba(L.sky[0], 0));
      if (above > top){
        const sp = c.createLinearGradient(0, -top, 0, -Math.max(above, H * 2));
        sp.addColorStop(0, L.sky[0]); sp.addColorStop(0.3, '#4a597e'); sp.addColorStop(0.6, '#2c2f3e'); sp.addColorStop(1, '#2a2d3a');
        c.fillStyle = above > H ? sp : L.sky[0]; c.fillRect(-SKY.wide, -above, W + SKY.wide, above - top);
      }
      c.fillStyle = sg; c.fillRect(-SKY.wide, -top, W + SKY.wide, top + H * 0.06);
    }
  } else { c.fillStyle = L.sky[1]; c.fillRect(0, 0, W, HY); }
  /* The ground. */
  /* (its far edge: the horizon - higher with a rise ahead, lower with a dip) */
  const GY = Math.min(H * (HORIZON + 0.06), groundTop() * H);
  /* (a gradient over the lower half of the screen: baked once, see toolbox/draw-cache.js vband) */
  const groundStops = [[0, mix(L.ground[0], L.haze, 0.45 * FOG)], [0.3, L.ground[1]], [1, L.ground[2]]];
  if (!vband(c, -SKY.wide, GY + H * 0.005, W + SKY.wide * 2, H - GY + H * 0.1, GY, H, groundStops)){
    const gg = c.createLinearGradient(0, GY, 0, H);
    for (const [o, col] of groundStops) gg.addColorStop(o, col);
    c.fillStyle = gg; c.fillRect(-SKY.wide, GY + H * 0.005, W + SKY.wide * 2, H - GY + H * 0.1);
  }
  /* Grass, rocks, flowers, mushrooms: placed along the way, sliding past. */
  groundBits(c, W, H, z, L);
  /* Anything far off, on the land's far edge. */
  if (SKY.far) SKY.far(c, W, H, HY);
  /* The path. */
  if (!bare){ path(c, W, H, z, L); hedges(c, W, H, z, L); for (const g of ROAD.gaps) ravine(c, W, H, g.d - z, g.len, L, t); }
  /* Trees and glowing plants along both sides. */
  if (!bare) trees(c, W, H, z, L);
  /* The far end fades into the haze. */
  const hazeStops = [[0, rgba(L.haze, 0)], [0.45, rgba(L.haze, 0.75 * FOG)], [1, rgba(L.haze, 0)]];
  if (!vband(c, -SKY.wide, GY - H * 0.07, W + SKY.wide * 2, H * 0.15, GY - H * 0.07, GY + H * 0.08, hazeStops)){
    const fh = c.createLinearGradient(0, GY - H * 0.07, 0, GY + H * 0.08);
    for (const [o, col] of hazeStops) fh.addColorStop(o, col);
    c.fillStyle = fh; c.fillRect(-SKY.wide, GY - H * 0.07, W + SKY.wide * 2, H * 0.15);
  }
  if (alarm > 0){ c.fillStyle = `rgba(255,60,60,${0.06 * alarm})`; c.fillRect(0, 0, W, H); }
}

/* Where the road narrows: thick bushes crowding in from both sides,
   right up to its edges - nobody's getting through those. */
function hedges(c, W, H, z, L){
  const list = [];
  for (let n = 0; n < 90; n++){
    const rel = along(n, 1.0, 90, z); if (rel == null || rel < -0.08) continue;
    const hw = roadHalf(z + rel); if (hw > PATH_HALF - 0.12) continue;
    for (const side of [-1, 1]) for (const j of [0, 1, 2]) list.push({ rel: rel + j * 0.004, lane: side * (hw + 0.12 + j * 0.3 + hash(n * 3 + j) * 0.12), n: n * 3 + j });
  }
  list.sort((a, b) => b.rel - a.rel);
  for (const b of list){
    const p = P(b.lane, b.rel, W, H), r = H * (0.05 + hash(b.n + 700) * 0.03) * p.k, haze = Math.min(0.6 * FOG, Math.max(0, b.rel) * 0.8 * FOG);
    c.fillStyle = 'rgba(20,15,45,.3)'; c.beginPath(); c.ellipse(p.x, p.y, r * 1.2, r * 0.25, 0, 0, 6.2832); c.fill();
    c.fillStyle = mix(L.tree[1], L.haze, haze); circ(c, p.x, p.y - r * 0.8, r);
    c.fillStyle = mix(L.tree[0], L.haze, haze); circ(c, p.x - r * 0.3, p.y - r * 1.05, r * 0.72);
    c.fillStyle = mix(L.grass[0], L.haze, haze); circ(c, p.x - r * 0.45, p.y - r * 1.3, r * 0.32);
    if (hash(b.n + 701) < 0.3){ c.fillStyle = L.flowers[b.n % L.flowers.length]; circ(c, p.x + r * 0.3, p.y - r * 1.2, r * 0.12); }
  }
}

/* A gorge's far wall, from its grassy lip at `top` down to `bot`: slabs of
   the planet's purple rock, darker down, mushroom woods standing in the mist
   far below. The slabs stand at at(n) across the screen (n: -SLABS..SLABS). */
const SLABS = 16;
export function gorgeWall(c, W, top, bot, at, L, t){
  const span = Math.max(1, bot - top), wall = (col, end) => { const g = c.createLinearGradient(0, top, 0, bot); g.addColorStop(0, col); g.addColorStop(0.65, mix(col, L.crystal[2], 0.55)); g.addColorStop(1, end); return g; };
  const mist = mix(L.haze, L.glow, 0.25), shade = wall(mix(L.rock[1], L.crystal[2], 0.35), mist), faces = [wall(L.rock[0], mist), wall(mix(L.rock[0], L.rock[1], 0.5), mist)];
  c.fillStyle = shade; c.fillRect(0, top, W, span);
  for (let n = -SLABS; n < SLABS; n++){
    const x0 = at(n), w = at(n + 1) - x0; if (x0 > W || x0 + w < 0) continue;
    /* a slab, its foot lost in the mist, with a ledge or two across it */
    const h = span * (0.55 + 0.45 * hash(n + 920)), x = x0 + w * 0.12 * hash(n + 921);
    c.fillStyle = faces[n & 1]; c.beginPath(); c.moveTo(x, top); c.lineTo(x + w * 0.86, top); c.lineTo(x + w * 0.76, top + h * 0.9); c.lineTo(x + w * 0.45, top + h); c.lineTo(x + w * 0.1, top + h * 0.85); c.closePath(); c.fill();
    c.fillStyle = rgba(L.crystal[2], 0.25); c.beginPath(); c.moveTo(x + w * 0.62, top); c.lineTo(x + w * 0.86, top); c.lineTo(x + w * 0.76, top + h * 0.9); c.lineTo(x + w * 0.45, top + h); c.closePath(); c.fill();
    c.fillStyle = rgba(L.rim, 0.3); c.fillRect(x + w * 0.08, top + h * (0.25 + 0.3 * hash(n + 922)), w * 0.5, Math.max(1, span * 0.02));
  }
  /* the woods down there, and the mist drifting through them */
  for (let n = -SLABS; n < SLABS; n += 0.5){ const x = at(n + 0.3 * hash(n * 2 + 900)), h = span * (0.3 + 0.2 * hash(n * 2 + 901)); if (x > -h && x < W + h) drawPic(c, hash(n * 2 + 902) < 0.7 ? 'mushroom-tree' : 'alien-plant', x, bot - h * 0.32, h); }
  const g = c.createLinearGradient(0, bot - span * 0.5, 0, bot); g.addColorStop(0, rgba(mist, 0)); g.addColorStop(1, rgba(mist, 0.9)); c.fillStyle = g; c.fillRect(0, bot - span * 0.5, W, span * 0.5);
  for (let k = 0; k < 8; k++) glow(c, W * (hash(k + 910) * 1.2 - 0.1) + Math.sin(t * 0.2 + k) * W * 0.03, bot - span * (0.05 + hash(k + 911) * 0.15), span * 0.4, L.haze, 0.4);
  /* the lip: grass hanging over the edge in clumps */
  for (const [col, r] of [[L.ground[2], 0.62], [L.grass[0], 0.5]]){
    c.fillStyle = col;
    for (let n = -SLABS; n < SLABS; n += 0.5){ const x = at(n), w = at(n + 0.5) - x; if (x < W + w && x > -w * 2){ c.beginPath(); c.ellipse(x + w / 2, top, w * 0.62, Math.min(span * 0.16, w * r) * (0.6 + 0.5 * hash(n * 2 + 930)), 0, 0, Math.PI); c.fill(); } }
  }
}

/* A ravine right across the way, its near edge rel ahead, len deep: the
   path breaks off, and over the edge is the far wall, going on down. */
export function ravine(c, W, H, rel, len, L, t = 0){
  if (rel > 1.05 || rel + len < -0.15) return;
  const near = Math.max(-0.12, rel), far = Math.min(1.02, rel + len), bot = P(0, near, W, H).y;
  gorgeWall(c, W, P(0, far, W, H).y, bot, (n) => P(n * 0.55, far, W, H).x, L, t);
  /* the near edge: the ground breaking off, tufts along it; the path's own end glowing - hop as you reach it */
  if (rel > -0.12){
    const k = P(0, near, W, H).k, lh = H * 0.02 * k, a = P(-PATH_HALF, rel, W, H), b = P(PATH_HALF, rel, W, H);
    c.fillStyle = mix(L.ground[2], L.crystal[2], 0.35); c.fillRect(0, bot - lh * 0.4, W, lh * 0.8);
    c.fillStyle = L.grass[1];
    for (let n = -30; n < 30; n++){ const x = P(n * 0.16 + 0.05 * hash(n + 940), near, W, H).x, h = lh * (1 + hash(n + 941)); if ((x > a.x - h && x < b.x + h) || x < -h || x > W + h) continue; c.beginPath(); c.moveTo(x - h, bot + lh * 0.4); c.lineTo(x - h * 0.7, bot - h); c.lineTo(x - h * 0.15, bot - h * 0.2); c.lineTo(x + h * 0.1, bot - h * 1.5); c.lineTo(x + h * 0.4, bot - h * 0.2); c.lineTo(x + h, bot - h * 0.9); c.lineTo(x + h, bot + lh * 0.4); c.closePath(); c.fill(); }
    c.fillStyle = mix(L.path[1], L.crystal[2], 0.45); c.fillRect(a.x, bot - lh * 0.2, b.x - a.x, lh);
    c.strokeStyle = `rgba(255,224,102,${0.6 + 0.35 * Math.sin(t * 8)})`; c.lineWidth = Math.max(2, 7 * a.k); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
  }
}

/* Something placed along the way: the n-th of a repeating run `span`
   deep, at lane `lane` - where it is now (rel), or null if out of view. */
const along = (n, span, count, z) => {
  const d = (n / count) * span;
  const rel = ((d - z) % span + span) % span - 0.06;
  return rel > 1.02 ? null : rel;
};

/* A tuft of grass, three blades, h tall; k: how near; a flower on it, in the colour fl, or none. */
export function tuft(c, x, y, h, k, col, a, fl = ''){
  const thick = Math.round(Math.min(0.3, Math.max(1 / h, 3.24 * k / h)) * 20) / 20;      /* (its blades, against its height) */
  const was = c.globalAlpha; c.globalAlpha = was * a;
  stamp(c, ['tuft', col, thick, fl].join('|'), x, y, h, [0.8, 1.3, 0.8, 0.2], (g, s) => {
    g.strokeStyle = col; g.lineWidth = thick * s; g.beginPath();
    for (const dx of [-1, 0, 1]){ g.moveTo(dx * s * 0.2, 0); g.quadraticCurveTo(dx * s * 0.25, -s * 0.6, dx * s * 0.45 - s * 0.15, -s); }
    g.stroke();
    if (fl){ g.fillStyle = fl; circ(g, 0, -s, s * 0.18); }
  });
  c.globalAlpha = was;
}

function groundBits(c, W, H, z, L){
  const SPAN = 1.2;
  /* Grass tufts. */
  for (let n = 0; n < 220; n++){
    const rel = along(n, SPAN, 220, z); if (rel == null) continue;
    const side = hash(n) < 0.5 ? -1 : 1, lane = side * (1.25 + hash(n + 7) * 3.4), p = P(lane, rel, W, H);
    if (p.x < -40 || p.x > W + 40) continue;
    tuft(c, p.x, p.y, H * (0.012 + hash(n + 3) * 0.022) * p.k, p.k, L.grass[hash(n + 9) < 0.5 ? 0 : 1], 0.55 + 0.4 * Math.min(1, p.k));
  }
  /* Now and then, a patch: a field of flowers, or a ring of glowing
     mushrooms, off to one side. */
  for (let n = 0; n < 8; n++){
    const rel = along(n + 0.25, SPAN, 8, z); if (rel == null || rel < -0.05) continue;
    const side = hash(n + 4600) < 0.5 ? -1 : 1, lane = side * (2.2 + hash(n + 4601) * 1.6), kind = hash(n + 4602) < 0.6 ? 'flowers' : 'shrooms';
    if (CLEAR.some(q => Math.abs(lane - q.lane) < q.r + 0.6 && Math.abs(rel + z - q.d) < (q.depth ?? q.r * 0.3 + 0.12))) continue;
    const buds = [];
    for (let j = 0; j < 22; j++){
      const a = j * 2.4, rr = Math.sqrt((j + 0.5) / 22), p = P(lane + Math.cos(a) * rr * 0.9, rel + Math.sin(a) * rr * 0.06, W, H), k = p.k;
      if (kind === 'flowers'){ const h = H * 0.014 * k + 1; if (inView(p.x, p.y, h * 2)) buds.push([p.x, p.y, h, (n + j) % L.flowers.length]); }
      else if (j % 2 === 0){
        stamp(c, 'shroom', p.x, p.y, H * 0.01 * k + 1, [2.1, 3.1, 2.1, 1.1], (g, h) => {
          const w = h * 1.5;
          g.fillStyle = '#e9e4ea'; g.fillRect(-w * 0.1, -h, w * 0.2, h);
          glow(g, 0, -h, w * 1.4, L.glow, 0.6);
          g.fillStyle = L.glow; g.beginPath(); g.ellipse(0, -h, w * 0.5, w * 0.38, 0, Math.PI, 6.2832); g.fill();
        });
      }
    }
    if (!buds.length) continue;
    /* (the stems of a field at once, then the flowers a colour at a time) */
    c.strokeStyle = rgba(L.grass[1], 0.8); c.lineWidth = Math.max(1, buds[0][2] * 0.1); c.beginPath(); for (const [x, y, h] of buds){ c.moveTo(x, y); c.lineTo(x, y - h); } c.stroke();
    L.flowers.forEach((col, i) => { const of = buds.filter(b => b[3] === i); dots(c, col, of.length, (j) => { const [x, y, h] = of[j]; return [x, y - h, h * 0.35]; }); });
  }
  /* Rocks, flowers, glowing mushrooms. */
  for (let n = 0; n < 70; n++){
    const rel = along(n + 0.5, SPAN, 70, z); if (rel == null) continue;
    const side = hash(n + 50) < 0.5 ? -1 : 1, lane = side * (1.3 + hash(n + 51) * 3), p = P(lane, rel, W, H);
    if (p.x < -60 || p.x > W + 60) continue;
    const k = p.k, kind = hash(n + 52);
    if (kind < 0.4){
      stamp(c, 'rock', p.x, p.y, H * (0.008 + hash(n + 53) * 0.014) * k, [1, 0.8, 1.6, 0.4], (g, w) => {
        g.fillStyle = 'rgba(25,20,50,.3)'; g.beginPath(); g.ellipse(w * 0.5, w * 0.1, w * 1.1, w * 0.3, 0, 0, 6.2832); g.fill();
        g.fillStyle = L.rock[1]; g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w * 0.4, -w * 0.8); g.lineTo(w * 0.6, -w * 0.6); g.lineTo(w, 0); g.fill();
        g.fillStyle = L.rock[0]; g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w * 0.4, -w * 0.8); g.lineTo(-w * 0.1, 0); g.fill();
      });
    } else if (kind < 0.75){
      const col = L.flowers[n % L.flowers.length];
      stamp(c, 'flower|' + col, p.x, p.y, H * (0.02 + hash(n + 54) * 0.02) * k, [0.3, 1.25, 0.2, 0], (g, h) => {
        g.strokeStyle = rgba(L.grass[1], 0.9); g.lineWidth = Math.max(1, h * 0.067);
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-h * 0.1, -h * 0.6, -h * 0.05, -h); g.stroke();
        g.fillStyle = col; for (let j = 0; j < 5; j++){ const a = j / 5 * 6.2832; circ(g, -h * 0.05 + Math.cos(a) * h * 0.14, -h + Math.sin(a) * h * 0.14, h * 0.1); }
        g.fillStyle = '#e3cb90'; circ(g, -h * 0.05, -h, h * 0.08);
      });
    } else {
      stamp(c, 'glowcap', p.x, p.y, H * (0.012 + hash(n + 55) * 0.01) * k, [2.6, 3.6, 2.6, 1.6], (g, h) => {
        const w = h * 1.6;
        g.fillStyle = '#e9e4ea'; g.beginPath(); g.roundRect(-w * 0.12, -h, w * 0.24, h, w * 0.08); g.fill();
        glow(g, 0, -h, w * 1.6, L.glow, 0.8);
        g.fillStyle = L.glow; g.beginPath(); g.ellipse(0, -h + w * 0.05, w * 0.55, w * 0.42, 0, Math.PI, 6.2832); g.fill();
        g.fillStyle = 'rgba(255,255,255,.6)'; circ(g, -w * 0.2, -h - w * 0.18, w * 0.07);
      });
    }
  }
}

/* The path: darker than the ground, worn into two tracks, pebbled, stones
   along its edges - following the bends. */
export const PATH_HALF = 1.15;
/* The road's own changes along the way: where it narrows or widens
   (spans: { d0, d1, half } - from d0 to d1 it's half lanes either side,
   easing in and out over EASE), and where a ravine cuts right across it
   (gaps: { d, len }). In how far along (d), like the things. */
export const ROAD = { spans: [], gaps: [], surfaces: [] };
/* (surfaces: { d0, d1, kind } - stretches where the path is something
   else: 'flag' (old flagstones, a ruin's), 'moss' (a mossy track),
   'boards' (a boardwalk over boggy ground); dirt everywhere else. Each
   blends in and out over SURF_EASE.) */
const SURF_EASE = 0.08;
const surfK = (sf, d) => Math.min(ramp((d - sf.d0) / SURF_EASE), ramp((sf.d1 - d) / SURF_EASE));
export function surfaceAt(d){
  for (const sf of ROAD.surfaces){ const k = surfK(sf, d); if (k > 0) return { kind: sf.kind, k }; }
  return { kind: 'dirt', k: 1 };
}
const EASE = 0.12;
const ramp = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
export function roadHalf(d){
  let hw = PATH_HALF;
  for (const sp of ROAD.spans){
    const k = Math.min(ramp((d - sp.d0) / EASE + 1), ramp((sp.d1 - d) / EASE + 1));
    if (k > 0) hw += (sp.half - PATH_HALF) * k;
  }
  return hw;
}
export const inRavine = (d, pad = 0) => ROAD.gaps.some(g => d > g.d - pad && d < g.d + g.len + pad);
function path(c, W, H, z, L){
  const N = 40, Ls = [], Rs = [];
  for (let i = 0; i <= N; i++){ const rel = -0.1 + 1.1 * Math.pow(i / N, 1.6), hw = roadHalf(z + rel); Ls.push(P(-hw, rel, W, H)); Rs.push(P(hw, rel, W, H)); }
  const HY = HORIZON * H;
  const pathStops = [[0, mix(L.path[0], L.haze, 0.4 * FOG)], [1, L.path[1]]];
  c.beginPath();
  Ls.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); for (let i = N; i >= 0; i--) c.lineTo(Rs[i].x, Rs[i].y);
  c.closePath();
  /* (the path's shape filled with a gradient: the baked gradient laid down through the shape, see toolbox/draw-cache.js vband) */
  if (!vbandIn(c, -W, HY, W * 3, H - HY + 1, HY, H, pathStops)){
    const pg = c.createLinearGradient(0, HY, 0, H);
    for (const [o, col] of pathStops) pg.addColorStop(o, col);
    c.fillStyle = pg; c.fill();
  }
  /* The stretches where it's something else: flagstones, moss, boards. */
  c.save(); c.beginPath(); Ls.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); for (let i = N; i >= 0; i--) c.lineTo(Rs[i].x, Rs[i].y); c.closePath(); c.clip();
  for (const sf of ROAD.surfaces) surface(c, W, H, z, L, sf);
  c.restore();
  /* Worn tracks (on the dirt). */
  for (const tx of [-0.5, 0.5]){
    c.fillStyle = 'rgba(40,30,70,.12)'; c.beginPath();
    for (let i = 0; i <= N; i++){ const rel = -0.1 + 1.1 * Math.pow(i / N, 1.6), q = P(tx - 0.18, rel, W, H); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); }
    for (let i = N; i >= 0; i--){ const rel = -0.1 + 1.1 * Math.pow(i / N, 1.6), q = P(tx + 0.18, rel, W, H); c.lineTo(q.x, q.y); }
    c.fill();
  }
  /* Pebbles. */
  /* (ten along the way at a time, each colour of them filled at once) */
  const PEBBLES = ['rgba(30,20,60,.25)', mix(L.path[0], '#fefdfb', 0.3), mix(L.path[1], '#302e2c', 0.15)];
  for (let n0 = 0; n0 < 150; n0 += 10){
    const some = [];
    for (let n = n0; n < n0 + 10; n++){
      const rel = along(n + 0.3, 1.0, 150, z); if (rel == null || surfaceAt(z + rel).kind !== 'dirt') continue;
      const q = P((hash(n + 200) * 2 - 1) * 1.05, rel, W, H), r = H * (0.002 + hash(n + 201) * 0.005) * q.k + 0.5; if (inView(q.x, q.y, r * 2)) some.push([q.x, q.y, r, hash(n + 202) < 0.5 ? 1 : 2]);
    }
    if (some.length) PEBBLES.forEach((col, i) => {
      c.fillStyle = col; c.beginPath();
      for (const [x, y, r, k] of some) if (!i){ c.moveTo(x + r * 1.5, y + r * 0.3); c.ellipse(x + r * 0.5, y + r * 0.3, r, r * 0.5, 0, 0, 6.2832); } else if (k === i){ c.moveTo(x + r, y); c.ellipse(x, y, r, r * 0.6, 0, 0, 6.2832); }
      c.fill();
    });
  }
  /* Bits along the dirt, kept to the sides (the middle's for what's
     coming): fallen leaves, little puddles with the sky in them, cracks,
     glowing seed-pods. */
  pathBits(c, W, H, z, L);
  /* Its edges: soft - grass spilling over in clumps here, stones there. */
  for (let n = 0; n < 40; n++){
    const rel = along(n, 1.0, 40, z); if (rel == null) continue;
    for (const side of [-1, 1]){
      const q = P(side * (roadHalf(z + rel) + 0.02), rel, W, H), r = H * 0.012 * q.k + 0.5;
      if (hash(n * 2 + (side > 0 ? 1 : 0) + 4400) < 0.55){
        /* a clump of grass, leaning over the edge */
        const haze = Math.round(Math.max(0, rel) * 4) / 5 * FOG, v = n % 4;
        stamp(c, ['clump', side, v, haze].join('|'), q.x, q.y, H * 0.028 * q.k + 1, [1.7, 1.1, 1.7, 0.4], (g, h) => {
          const r = h * 0.43;
          g.fillStyle = mix(L.ground[1], L.haze, haze); g.beginPath(); g.ellipse(-side * r * 0.6, 0, r * 2.4, r * 0.7, 0, 0, 6.2832); g.fill();
          g.strokeStyle = mix(L.grass[0], L.haze, haze); g.lineWidth = Math.max(1, h * 0.107);
          g.beginPath(); for (let j = -3; j <= 3; j++){ const bx = -side * r * 0.4 + j * r * 0.55; g.moveTo(bx, 0); g.quadraticCurveTo(bx - side * h * 0.2, -h * 0.6, bx - side * h * (0.35 + 0.1 * (j & 1)), -h * (0.7 + 0.3 * hash(v + j + 4410))); } g.stroke();
        });
        continue;
      }
      stamp(c, 'edge-stone', q.x, q.y, r, [1.1, 1, 1.7, 0.6], (g, s) => {
        g.fillStyle = 'rgba(30,25,60,.3)'; g.beginPath(); g.ellipse(s * 0.6, s * 0.2, s * 1.1, s * 0.4, 0, 0, 6.2832); g.fill();
        g.fillStyle = L.rock[1]; g.beginPath(); g.ellipse(0, -s * 0.3, s * 1.1, s * 0.7, 0, 0, 6.2832); g.fill();
        g.fillStyle = L.rock[0]; g.beginPath(); g.ellipse(-s * 0.35, -s * 0.55, s * 0.6, s * 0.35, 0, 0, 6.2832); g.fill();
      });
    }
  }
}

/* A stretch of the path that's something else (ROAD.surfaces), drawn
   over the dirt, inside the path's edges: old flagstones, a mossy track,
   or a boardwalk - fading in and out at its ends, hazing far off. */
function surface(c, W, H, z, L, sf){
  const r0 = Math.max(-0.12, sf.d0 - z), r1 = Math.min(1.02, sf.d1 - z); if (r1 <= r0) return;
  const quad = (a0, a1, b0, b1, col) => { const p = [P(a0, b0, W, H), P(a1, b0, W, H), P(a1, b1, W, H), P(a0, b1, W, H)]; c.fillStyle = col; c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); c.closePath(); c.fill(); };
  const fade = (rel) => surfK(sf, z + rel) * (1 - Math.min(0.7 * FOG, Math.max(0, rel) * 0.8 * FOG));
  const HW = 1.6;
  if (sf.kind === 'trampled'){
    /* off the trail, where something huge came through: the ground
       flattened bare, pressed-down grass in patches, twigs and leaves
       scattered, and now and then a great round dent in the earth */
    /* (the bare earth in one wash, coming in and going out softly) */
    const y0 = P(0, r0, W, H).y, y1 = P(0, r1, W, H).y, g = c.createLinearGradient(0, y0, 0, y1), earth = mix('#80715f', L.path[1], 0.25);
    for (let j = 0; j <= 60; j++){ const rel = r0 + (r1 - r0) * j / 60; g.addColorStop(Math.max(0, Math.min(1, (P(0, rel, W, H).y - y0) / (y1 - y0 || 1))), rgba(earth, 0.95 * fade(rel))); }
    c.fillStyle = g; c.fillRect(-SKY.wide, Math.min(y0, y1), W + SKY.wide * 2, Math.abs(y0 - y1));
    const R = 0.05, first = Math.floor((z + r0 - sf.d0) / R);
    for (let k = first; ; k++){
      const d = sf.d0 + k * R, rel = d - z; if (rel > r1) break; if (rel + R < r0) continue;
      const a = fade(rel + R / 2); if (a <= 0.02) continue;
      for (let j = 0; j < 4; j++){
        const h = hash(k * 7 + j + 5310), lane = (h * 2 - 1) * HW * 0.9, q = P(lane, rel + R * hash(k + j + 5320), W, H);
        if (h < 0.3){ c.fillStyle = rgba(mix(L.grass[1], '#767e65', 0.4), 0.7 * a); c.beginPath(); c.ellipse(q.x, q.y, H * 0.05 * q.k, H * 0.012 * q.k, 0, 0, 6.2832); c.fill(); }
        else if (h < 0.7){ c.strokeStyle = rgba('#625548', 0.8 * a); c.lineWidth = Math.max(1, H * 0.004 * q.k); c.beginPath(); c.moveTo(q.x - H * 0.02 * q.k, q.y); c.lineTo(q.x + H * 0.02 * q.k, q.y - H * 0.004 * q.k); c.stroke(); }
        else if (h > 0.96){ c.fillStyle = rgba('#665a4e', 0.45 * a); c.beginPath(); c.ellipse(q.x, q.y, H * 0.11 * q.k, H * 0.025 * q.k, 0, 0, 6.2832); c.fill(); }
      }
    }
    return;
  }
  if (sf.kind === 'flag'){
    /* rows of old stones, the joints between offset row to row, moss in some */
    const R = 0.055, first = Math.floor((z + r0 - sf.d0) / R);
    for (let k = first; ; k++){
      const d = sf.d0 + k * R, rel = d - z; if (rel > r1) break; if (rel + R < r0) continue;
      const a = fade(rel + R / 2); if (a <= 0.02) continue;
      const off = (k % 2) * 0.25;
      for (let ln = -HW - off; ln < HW; ln += 0.5){
        const shade = hash(k * 13 + Math.round(ln * 4) + 5000);
        quad(ln + 0.025, ln + 0.475, rel + 0.004, rel + R - 0.004, rgba(mix('#c1bcc8', '#9c98a6', shade), 0.95 * a));
        if (shade < 0.25) quad(ln + 0.06, ln + 0.22, rel + R * 0.55, rel + R - 0.006, rgba('#93ac8d', 0.55 * a));
      }
    }
    return;
  }
  if (sf.kind === 'boards'){
    /* planks across, on two runners, a post either side now and then */
    const R = 0.022, first = Math.floor((z + r0 - sf.d0) / R);
    for (let k = first; ; k++){
      const d = sf.d0 + k * R, rel = d - z; if (rel > r1) break; if (rel + R < r0) continue;
      const a = fade(rel + R / 2); if (a <= 0.02) continue;
      const shade = hash(k + 5100), wood = mix(mix(L.wood || '#bfac91', L.path[0], 0.15), '#8a7867', shade * 0.3);
      quad(-HW, HW, rel, rel + R, rgba(wood, 0.95 * a));
      quad(-HW, HW, rel + R - 0.003, rel + R, rgba('#4a4041', 0.5 * a));
      if (k % 9 === 0) for (const sd of [-1, 1]){ const q = P(sd * (roadHalf(d) - 0.04), rel, W, H), w = H * 0.012 * q.k + 1, h = H * 0.05 * q.k; c.fillStyle = rgba('#6e5b49', a); c.fillRect(q.x - w / 2, q.y - h, w, h); c.fillStyle = rgba('#87725c', a); c.fillRect(q.x - w / 2, q.y - h, w, w * 0.6); }
    }
    return;
  }
  /* moss: a soft green track, darker clumps */
  for (let k = 0; k < 40; k++){
    const rel = r0 + (r1 - r0) * hash(k + 5200); const a = fade(rel); if (a <= 0.02) continue;
    const ln = (hash(k + 5201) * 2 - 1) * 1.2, q = P(ln, rel, W, H), rr = H * (0.03 + hash(k + 5202) * 0.05) * q.k;
    c.fillStyle = rgba(mix(L.grass[1], L.ground[1], 0.4), 0.5 * a); c.beginPath(); c.ellipse(q.x, q.y, rr * 2, rr * 0.5, 0, 0, 6.2832); c.fill();
  }
  quad(-HW, HW, r0, r1, rgba(L.grass[1], 0.28));
}

/* Little things lying on the dirt path, to the sides: fallen leaves
   (pink and amber - the trees here are odd), small puddles with the sky
   in them, cracks, a glowing seed-pod now and then. Flat on the ground,
   low-key: never mistaken for something to dodge or catch. */
function pathBits(c, W, H, z, L){
  for (let n = 0; n < 60; n++){
    const rel = along(n + 0.6, 1.0, 60, z); if (rel == null || surfaceAt(z + rel).kind !== 'dirt') continue;
    const side = hash(n + 5300) < 0.5 ? -1 : 1, lane = side * (0.6 + hash(n + 5301) * 0.45), q = P(lane, rel, W, H), k = q.k; if (!inView(q.x, q.y, H * 0.07 * k)) continue;
    const haze = Math.round(Math.max(0, rel) * 4) / 4 * 0.7 * FOG, kind = hash(n + 5302);
    if (kind < 0.4){
      /* a leaf */
      const l = H * 0.0075 * k + 1, a = hash(n + 5303) * 6.28;
      c.fillStyle = rgba(mix(['#c6a780', '#bc9986', '#ad9f77'][n % 3], L.haze, haze), 0.85);
      c.save(); c.translate(q.x, q.y); c.scale(1, 0.45); c.rotate(a); c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, -l * 0.55, l, 0); c.quadraticCurveTo(0, l * 0.55, -l, 0); c.fill(); c.restore();
    } else if (kind < 0.6){
      /* a puddle, the sky in it */
      stamp(c, 'puddle|' + haze, q.x, q.y, H * (0.03 + hash(n + 5304) * 0.03) * k + 2, [1.1, 0.3, 1.1, 0.3], (g, w) => {
        g.fillStyle = rgba(mix(L.path[1], '#4f4857', 0.25), 0.6); g.beginPath(); g.ellipse(0, 0, w * 1.08, w * 0.3, 0, 0, 6.2832); g.fill();
        g.fillStyle = rgba(mix(mix(L.sky[1], L.path[1], 0.55), L.haze, haze), 0.55); g.beginPath(); g.ellipse(0, 0, w, w * 0.25, 0, 0, 6.2832); g.fill();
        g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(-w * 0.3, -w * 0.06, w * 0.3, w * 0.035, 0, 0, 6.2832); g.fill();
      });
    } else if (kind < 0.85){
      /* a crack */
      const w = H * 0.03 * k + 2;
      c.strokeStyle = rgba(mix(L.path[1], '#413a49', 0.4), 0.55 * (1 - haze)); c.lineWidth = Math.max(1, H * 0.002 * k);
      c.beginPath(); c.moveTo(q.x - w, q.y); c.lineTo(q.x - w * 0.3, q.y + w * 0.08); c.lineTo(q.x + w * 0.2, q.y - w * 0.05); c.lineTo(q.x + w, q.y + w * 0.06); c.moveTo(q.x - w * 0.3, q.y + w * 0.08); c.lineTo(q.x - w * 0.2, q.y + w * 0.2); c.stroke();
    } else {
      /* a glowing seed-pod */
      stamp(c, 'pod|' + haze, q.x, q.y, H * 0.005 * k + 1, [4, 5, 4, 3], (g, r) => { glow(g, 0, -r, r * 4, L.glow, 0.5 * (1 - haze)); g.fillStyle = mix(L.glow, '#fefdfb', 0.4); g.beginPath(); g.ellipse(0, -r, r * 1.2, r, 0, 0, 6.2832); g.fill(); });
    }
  }
}

/* Signs of something huge having come through the woods, beside the path
   (lane, rel, d along the way): the ground flattened in a broad swathe,
   mushroom trees snapped and knocked over. */
export function worldTrail(c, W, H, lane, rel, L, d){
  const p = P(lane, rel, W, H); if (p.x < -W * 0.6 || p.x > W * 1.6) return;
  const haze = Math.min(0.6 * FOG, Math.max(0, rel) * 0.8 * FOG);
  /* the flattened swathe, running away from the path */
  const q0 = P(lane - Math.sign(lane) * 0.4, rel - 0.06, W, H), q1 = P(lane + Math.sign(lane) * 2.4, rel + 0.12, W, H);
  c.save();
  c.fillStyle = mix(mix(L.ground[2], '#757c5f', 0.35), L.haze, haze); c.globalAlpha = 0.7;
  c.beginPath(); c.moveTo(q0.x, q0.y + H * 0.02 * q0.k); c.quadraticCurveTo((q0.x + q1.x) / 2, (q0.y + q1.y) / 2 + H * 0.03 * p.k, q1.x, q1.y); c.lineTo(q1.x, q1.y - H * 0.01 * q1.k); c.quadraticCurveTo((q0.x + q1.x) / 2, (q0.y + q1.y) / 2 - H * 0.02 * p.k, q0.x, q0.y - H * 0.02 * q0.k); c.closePath(); c.fill();
  /* flattened grass, all lying the same way */
  c.globalAlpha = 0.6; c.strokeStyle = mix(L.grass[0], L.haze, haze); c.lineWidth = Math.max(1, H * 0.002 * p.k);
  for (let k = 0; k < 18; k++){ const u = k / 17, x = q0.x + (q1.x - q0.x) * u + Math.sin(k * 7) * W * 0.01 * p.k, y = q0.y + (q1.y - q0.y) * u + Math.cos(k * 5) * H * 0.008 * p.k; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sign(lane) * W * 0.02 * p.k, y - H * 0.003 * p.k); c.stroke(); }
  c.restore();
  /* the trees it knocked down, lying away from the path, and a snapped stump (the far ones first) */
  for (const [id, dl, dr, h] of [['tree-fallen', 1.5, 0.1, 0.36], ['tree-stump', 0.1, 0.08, 0.16], ['tree-fallen', 0.8, 0, 0.34]]){
    if (inRavine(d + dr, 0.06)) continue;
    const q = P(lane + Math.sign(lane) * dl, rel + dr, W, H), hh = H * h * q.k;
    c.fillStyle = 'rgba(20,15,45,.22)'; c.beginPath(); c.ellipse(q.x, q.y - hh * 0.04, hh * (id === 'tree-stump' ? 0.5 : 1), hh * 0.1, 0, 0, 6.2832); c.fill();
    drawPic(c, id, q.x, q.y - hh / 2, hh, { flip: lane < 0 });
  }
}

/* A long soft shadow, cast away from the sun. */
export function cast(c, x, y, w, len, alpha = 0.35){
  c.save(); c.translate(x, y); c.rotate(0.12);
  const g = c.createLinearGradient(0, 0, len, 0); g.addColorStop(0, `rgba(25,20,55,${alpha})`); g.addColorStop(1, 'rgba(25,20,55,0)');
  c.fillStyle = g; c.beginPath(); c.ellipse(len * 0.45, 0, len * 0.55, w, 0, 0, 6.2832); c.fill();
  c.restore();
}

/* Faceted conifers along both sides, far to near; a glowing bulb plant by
   some. */
function trees(c, W, H, z, L){
  const SPAN = 1.4, N = 12, list = [];
  for (let n = 0; n < N; n++){
    const rel = along(n, SPAN, N, z); if (rel == null || rel < -0.06) continue;
    for (const side of [-1, 1]){
      const lane = side * (1.8 + hash(n * 2 + (side > 0 ? 1 : 0)) * 1.6);
      if (CLEAR.some(q => Math.abs(lane - q.lane) < q.r + 0.9 && Math.abs(rel + z - q.d) < (q.depth ?? q.r * 0.3 + 0.12))) continue;
      if (Math.abs(lane) < roadHalf(rel + z) + 0.45 || inRavine(rel + z, 0.05)) continue;
      list.push({ rel, lane, n, side });
    }
  }
  list.sort((a, b) => b.rel - a.rel);
  /* (no tree stands mostly behind a nearer one: as it goes behind, it fades out, and fades back as the two part - the layout check,
     2026-12-17, found two mushroom trees one on top of the other where the walk stopped) */
  const box = list.map(tr => treeBox(W, H, tr.lane, tr.rel, tr.n));
  for (let i = 0; i < list.length; i++){
    let cov = 0;
    if (box[i]) for (let k = i + 1; k < list.length; k++) if (box[k]) cov = Math.max(cov, overlap(box[i], box[k]));
    const a = Math.min(1, Math.max(0, (BEHIND.gone - cov) / (BEHIND.gone - BEHIND.from)));
    if (a > 0) tree(c, W, H, list[i].lane, list[i].rel, L, list[i].n, a);
  }
}
/* a tree further back than another starts to fade when this share of the smaller of the two is covered, and is gone at `gone` */
export const BEHIND = { from: 0.35, gone: 0.5 };
/* a giant tree sliding off the side fades as less of its width shows: `from` this share, gone at `gone` (0250) */
export const LEAVING = { from: 0.65, gone: 0.45 };
const shownOf = (b, W) => (Math.min(b.x1, W) - Math.max(b.x0, 0)) / (b.x1 - b.x0);
/* how much of the smaller of two boxes the other covers, 0..1 */
export function overlap(a, b){
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  if (w <= 0 || h <= 0) return 0;
  return (w * h) / Math.max(1e-6, Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0)));
}
/* where a painted Strange Planet tree lands on the screen, as tree() draws it (null for the code trees, or one not drawn) */
function treeBox(W, H, lane, rel, n){
  if (!planetOn()) return null;
  const p = P(lane, rel, W, H), s = H * 0.0011 * p.k * (0.85 + hash(n + 300) * 0.4);
  const [id, tall] = PLANET_TREES[Math.floor(hash(n + 303) * PLANET_TREES.length) % PLANET_TREES.length], im = pic(id);
  if (!im) return null;
  const h = tall * GIANT * s * (kindOf(n) === 'bush' ? 0.55 : 1), w = h * im.width / im.height;
  return { x0: p.x - w / 2, x1: p.x + w / 2, y0: p.y - h, y1: p.y };
}

export function tree(c, W, H, lane, rel, L, n = 0, alpha = 1){
  const p = P(lane, rel, W, H), s = H * 0.0011 * p.k * (0.85 + hash(n + 300) * 0.4), haze = Math.min(0.7 * FOG, Math.max(0, rel) * 0.9 * FOG);
  if (p.x < -200 * s * 3 - SKY.wide || p.x > W + 200 * s * 3) return;
  const b = treeBox(W, H, lane, rel, n), a = alpha * (b ? Math.min(1, Math.max(0, (shownOf(b, W) - LEAVING.gone) / (LEAVING.from - LEAVING.gone))) : 1);
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a;
  cast(c, p.x, p.y, 26 * s, 380 * s);
  treeKind(c, p.x, p.y, planetOn() ? s * GIANT : s, kindOf(n), L, haze, n);
  if (hash(n + 301) < 0.4){
    const bx = p.x - 130 * s; c.strokeStyle = mix('#7c7289', L.haze, haze); c.lineWidth = 6 * s;
    c.beginPath(); c.moveTo(bx, p.y); c.quadraticCurveTo(bx - 30 * s, p.y - 110 * s, bx - 6 * s, p.y - 200 * s); c.stroke();
    glow(c, bx - 6 * s, p.y - 210 * s, 60 * s + 4, L.bulb, 0.9); c.fillStyle = mix(L.bulb, '#fefdfb', 0.5); circ(c, bx - 6 * s, p.y - 210 * s, 16 * s + 1);
  }
  c.restore();
}

/* The kinds of tree, so the woods aren't all one - and it's another
   planet, so some aren't like ours: faceted pines, tall firs, round
   broadleaf trees, pale birches, pink blossom trees, low bushes; and
   mushroom-capped trees with glowing spots, curling spiral trees,
   stalks of floating balloon-pods, branching coral fronds, and umbrella
   trees trailing glowing strands - which, for tree number n. */
export const TREE_KINDS = ['pine', 'fir', 'round', 'blossom', 'puff', 'spiral', 'pine', 'balloon', 'coral', 'umbrella', 'round', 'birch', 'puff', 'bush', 'pine', 'coral'];
export const kindOf = (n) => TREE_KINDS[Math.floor(hash(n + 302) * TREE_KINDS.length) % TREE_KINDS.length];
/* A tree of a kind, its foot at (x, y), s its scale (about 620 s tall). */
export function treeKind(c, x, y, s, kind, L, haze = 0, n = 0){
  const col = (k) => mix(k, L.haze, haze);
  c.fillStyle = 'rgba(20,15,45,.4)'; c.beginPath(); c.ellipse(x, y, (kind === 'bush' ? 90 : 70) * s, 16 * s, 0, 0, 6.2832); c.fill();
  if (planetOn()){
    /* the painted Strange Planet woods: faded toward the haze with distance, the way the code trees are */
    const [id, tall] = PLANET_TREES[Math.floor(hash(n + 303) * PLANET_TREES.length) % PLANET_TREES.length], h = tall * s * (kind === 'bush' ? 0.55 : 1);
    c.save(); c.globalAlpha = 1 - haze * 0.55; drawPic(c, id, x, y - h / 2, h, { flip: hash(n + 304) < 0.5 }); c.restore();
    return;
  }
  const trunk = (h, w = 18, a = L.trunk[0], b = L.trunk[1]) => { c.fillStyle = col(a); c.fillRect(x - w / 2 * s, y - h * s, w * s, h * s); c.fillStyle = col(b); c.fillRect(x - w / 2 * s, y - h * s, w / 3 * s, h * s); };
  /* a soft round clump of leaves: dark under, light on top */
  const clump = (cx, cy, r, dark, light) => {
    c.fillStyle = col(dark); c.beginPath(); c.arc(x + cx * s, y + cy * s, r * s, 0, 6.2832); c.fill();
    c.fillStyle = col(light); c.beginPath(); c.arc(x + (cx - r * 0.18) * s, y + (cy - r * 0.2) * s, r * 0.78 * s, 0, 6.2832); c.fill();
  };
  if (kind === 'pine' || kind === 'fir'){
    const tiers = kind === 'fir' ? [[80, -380, -150], [66, -500, -300], [52, -610, -430], [36, -700, -550], [20, -760, -660]] : [[120, -360, -150], [98, -470, -270], [70, -560, -390], [40, -620, -500]];
    trunk(160);
    const dark = kind === 'fir' ? mix(L.tree[0], '#37463e', 0.35) : L.tree[0], light = kind === 'fir' ? mix(L.tree[1], '#476054', 0.3) : L.tree[1];
    for (const [w, top, bot] of tiers){
      c.fillStyle = col(dark); c.beginPath(); c.moveTo(x, y + top * s); c.lineTo(x - w * s, y + bot * s); c.lineTo(x + 6 * s, y + (bot + 18) * s); c.fill();
      c.fillStyle = col(light); c.beginPath(); c.moveTo(x, y + top * s); c.lineTo(x + w * s, y + bot * s); c.lineTo(x + 6 * s, y + (bot + 18) * s); c.fill();
      c.strokeStyle = rgba(L.rim, 0.55 * (1 - haze)); c.lineWidth = 2 * s + 0.5; c.beginPath(); c.moveTo(x, y + top * s); c.lineTo(x - w * s, y + bot * s); c.stroke();
    }
    return;
  }
  if (kind === 'round'){
    trunk(230, 22);
    clump(-70, -300, 95, '#5c7b60', '#799a74'); clump(70, -310, 90, '#5c7b60', '#799a74'); clump(0, -400, 115, '#678869', '#8bac82');
    return;
  }
  if (kind === 'birch'){
    trunk(330, 16, '#e7e4dd', '#cac5bc');
    c.fillStyle = col('#4b4742'); for (let k = 0; k < 6; k++) c.fillRect(x - 8 * s + (k % 2) * 6 * s, y - (60 + k * 45) * s, 9 * s, 4 * s);
    for (const [cx, cy, r] of [[-40, -360, 70], [40, -390, 72], [0, -460, 80]]) clump(cx, cy, r, '#879e6b', '#adc18b');
    return;
  }
  if (kind === 'blossom'){
    trunk(200, 20);
    for (const [cx, cy, r] of [[-70, -270, 80], [70, -280, 78], [0, -360, 100]]) clump(cx, cy, r, '#c795a4', '#e5bac6');
    c.fillStyle = col('#f9e7ea'); for (let k = 0; k < 9; k++) circ(c, x + (hash(n * 9 + k) - 0.5) * 220 * s, y - (240 + hash(n * 7 + k) * 180) * s, 7 * s + 0.5);
    return;
  }
  if (kind === 'puff'){
    /* a mushroom tree: a pale fat stalk, a great domed cap, glowing spots */
    c.fillStyle = col('#eae2d5'); c.beginPath(); c.moveTo(x - 26 * s, y); c.quadraticCurveTo(x - 14 * s, y - 200 * s, x - 30 * s, y - 330 * s); c.lineTo(x + 30 * s, y - 330 * s); c.quadraticCurveTo(x + 14 * s, y - 200 * s, x + 26 * s, y); c.fill();
    c.fillStyle = col('#9b6a8a'); c.beginPath(); c.ellipse(x, y - 330 * s, 170 * s, 120 * s, 0, Math.PI, 0); c.closePath(); c.fill();
    c.fillStyle = col('#bb86a6'); c.beginPath(); c.ellipse(x - 20 * s, y - 360 * s, 120 * s, 80 * s, 0, Math.PI, 0); c.closePath(); c.fill();
    c.fillStyle = col('#79506c'); c.fillRect(x - 170 * s, y - 334 * s, 340 * s, 10 * s);
    for (const [dx, dy] of [[-90, -360], [-30, -410], [50, -380], [110, -350], [0, -350]]){ glow(c, x + dx * s, y + dy * s, 26 * s + 2, L.bulb, 0.8 * (1 - haze)); c.fillStyle = col('#f3edcd'); circ(c, x + dx * s, y + dy * s, 9 * s + 0.5); }
    return;
  }
  if (kind === 'spiral'){
    /* a curling tree: a twisting trunk ending in a spiral of leaves */
    c.strokeStyle = col(L.trunk[0]); c.lineWidth = 20 * s; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - 60 * s, y - 150 * s, x + 70 * s, y - 260 * s, x, y - 380 * s); c.stroke();
    c.strokeStyle = col('#639688'); c.lineWidth = 34 * s;
    c.beginPath(); for (let k = 0; k <= 40; k++){ const a = k / 40 * Math.PI * 3.4, r = (120 - k * 2.6) * s; const px = x + Math.cos(a) * r, py = y - 470 * s + Math.sin(a) * r * 0.8; k ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
    c.strokeStyle = col('#9cd0b8'); c.lineWidth = 12 * s; c.stroke();
    return;
  }
  if (kind === 'balloon'){
    /* thin stalks, each with a round floating pod at the top, glowing */
    for (const [dx, h, r, colr] of [[-50, 420, 60, '#e1b785'], [30, 520, 72, '#e3a38f'], [80, 360, 48, '#e6cd9b']]){
      c.strokeStyle = col('#7b8b6f'); c.lineWidth = 7 * s; c.beginPath(); c.moveTo(x + dx * 0.3 * s, y); c.quadraticCurveTo(x + dx * 0.8 * s, y - h * 0.5 * s, x + dx * s, y - h * s); c.stroke();
      glow(c, x + dx * s, y - (h + r * 0.6) * s, r * 1.8 * s, colr, 0.5 * (1 - haze));
      c.fillStyle = col(colr); c.beginPath(); c.ellipse(x + dx * s, y - (h + r * 0.6) * s, r * 0.8 * s, r * s, 0, 0, 6.2832); c.fill();
      c.fillStyle = col('#f6edd9'); c.beginPath(); c.ellipse(x + (dx - r * 0.25) * s, y - (h + r * 0.95) * s, r * 0.22 * s, r * 0.3 * s, -0.4, 0, 6.2832); c.fill();
    }
    return;
  }
  if (kind === 'coral'){
    /* branching fronds, like coral on land: teal and violet */
    c.lineCap = 'round';
    const branch = (bx, by, a, len, w, d) => {
      const ex = bx + Math.sin(a) * len, ey = by - Math.cos(a) * len;
      c.strokeStyle = col(d % 2 ? '#9d8bc4' : '#67a7a1'); c.lineWidth = w; c.beginPath(); c.moveTo(bx, by); c.lineTo(ex, ey); c.stroke();
      if (d < 3){ branch(ex, ey, a - 0.45, len * 0.72, w * 0.7, d + 1); branch(ex, ey, a + 0.4, len * 0.7, w * 0.7, d + 1); }
      else { c.fillStyle = col('#d4caee'); circ(c, ex, ey, w * 0.9); }
    };
    branch(x, y, -0.15, 200 * s, 26 * s, 0); branch(x, y, 0.35, 150 * s, 20 * s, 1);
    return;
  }
  if (kind === 'umbrella'){
    /* a tall thin trunk, a flat wide canopy, glowing strands hanging down */
    trunk(420, 14, '#6c637a', '#8a819b');
    c.fillStyle = col('#538378'); c.beginPath(); c.ellipse(x, y - 430 * s, 210 * s, 55 * s, 0, 0, 6.2832); c.fill();
    c.fillStyle = col('#73aa9b'); c.beginPath(); c.ellipse(x - 10 * s, y - 450 * s, 180 * s, 36 * s, 0, 0, 6.2832); c.fill();
    c.strokeStyle = col('#b6e1d6'); c.lineWidth = 3 * s + 0.5;
    for (let k = 0; k < 9; k++){ const sx = x + (k - 4) * 44 * s, len = (80 + hash(n * 11 + k) * 120) * s; c.beginPath(); c.moveTo(sx, y - 405 * s); c.quadraticCurveTo(sx + 10 * s, y - 405 * s + len * 0.5, sx, y - 405 * s + len); c.stroke(); glow(c, sx, y - 405 * s + len, 14 * s + 1, '#b6e1d6', 0.8 * (1 - haze)); }
    return;
  }
  /* a bush: low, round, a few berries */
  clump(-50, -70, 60, '#5c7b60', '#799a74'); clump(45, -65, 58, '#5c7b60', '#799a74'); clump(0, -110, 70, '#678869', '#8bac82');
  c.fillStyle = col('#ca8187'); for (let k = 0; k < 5; k++) circ(c, x + (hash(n * 5 + k) - 0.5) * 140 * s, y - (60 + hash(n * 3 + k) * 80) * s, 7 * s + 0.5);
}

/* ---------- the finish ---------- */

const FX = { small: null, blur: null, grain: null, grade: null, gradeKey: '' };
/* Over everything on the path, before the HUD: bloom, a warm/cool grade
   a little grain. Works on the canvas's own pixels, as
   cheaply as it can: the bloom is blurred tiny and blown back up; the
   grade is painted once and laid over. */
export function finish(c, W, H, L, parts = FINISH){
  const cv = c.canvas;
  if (!cv || !cv.width || typeof c.drawImage !== 'function') return;
  const cw = cv.width, ch = cv.height;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  if (parts.bloom){
    const sw = Math.max(16, Math.round(cw / 10)), sh = Math.max(9, Math.round(ch / 10));
    if (!FX.small || FX.small.width !== sw || FX.small.height !== sh){ FX.small = canvasOf(sw, sh); FX.blur = canvasOf(sw, sh); }
    if (FX.small && FX.blur){
      const s = FX.small.getContext('2d'), b = FX.blur.getContext('2d');
      s.globalCompositeOperation = 'copy'; s.drawImage(cv, 0, 0, sw, sh);
      b.globalCompositeOperation = 'copy'; try { b.filter = 'blur(3px) saturate(1.4)'; } catch (e){} b.drawImage(FX.small, 0, 0); try { b.filter = 'none'; } catch (e){}
      c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.2; c.imageSmoothingEnabled = true;
      c.drawImage(FX.blur, 0, 0, cw, ch);
      c.globalAlpha = 1;
    }
  }
  if (parts.grade){
    /* Warm where the sun is, cool away from it:
       painted once at a small size, laid over. */
    const key = `${L.key}`;
    if (FX.gradeKey !== key){
      FX.grade = canvasOf(320, 180); FX.gradeKey = key;
      if (FX.grade){
        const g2 = FX.grade.getContext('2d');
        const g = g2.createLinearGradient(0, 0, 320, 180); g.addColorStop(0, rgba(L.warm, 0.12)); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, rgba(L.cool, 0.03));
        g2.fillStyle = g; g2.fillRect(0, 0, 320, 180);
      }
    }
    /* (the little picture, stretched to the screen once and kept at screen size, laid down unscaled) */
    if (FX.grade){ const big = scaledTo('lkp-grade-' + key, FX.grade, cw, ch); if (big) c.drawImage(big, 0, 0); else c.drawImage(FX.grade, 0, 0, cw, ch); }
  }
  /* (no grain on the painted Strange Planet look: the painted house style is clean, kit rule 7, as Pop Party's painted meadow; the code world keeps it) */
  if (parts.grain && !planetOn()){
    /* a faint paper grain (as Pop Party's): light and warm-dark flecks */
    if (!FX.grain){
      const n = canvasOf(256, 256);
      if (n){ const nc = n.getContext('2d'); let sd = 3; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        for (let k = 0; k < 256 * 256 / 9; k++){ nc.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(60,40,20,.06)'; nc.fillRect(r() * 256, r() * 256, 1, 1); }
        FX.grain = c.createPattern(n, 'repeat'); }
    }
    if (FX.grain){ c.fillStyle = FX.grain; c.fillRect(0, 0, cw, ch); }
  }
  c.restore();
}
/* Which finishing touches are on (all, unless the machine struggles). */
/* (no bloom in the painted house style: flat colour, nothing glowing
   over everything) */
export const FINISH = { bloom: false, grade: true, grain: true };
/* If frames are coming slowly (under ~40 a second, for a few seconds),
   drop the costliest touch; then the next. Never back on (no flicker). */
const QUALITY = { slow: 0, steps: 0 };
function autoQuality(dt){
  if (!dt) return;
  QUALITY.slow = dt > Math.max(1 / 40, FRAME.ms / 1000 * 1.4) ? QUALITY.slow + dt : Math.max(0, QUALITY.slow - dt * 0.5);     /* (well over the frame the app means to draw: 60 a second unless the game asks for 30) */
  if (QUALITY.slow > 3){
    QUALITY.slow = 0; QUALITY.steps++;
    if (FINISH.bloom) FINISH.bloom = false; else if (FINISH.grain) FINISH.grain = false; else if (FINISH.grade) FINISH.grade = false;
  }
}

/* ---------- things on the path ---------- */

/* Debris from lane a to b: a fallen crystal rock, faceted and lit. Slide
   round it. */
export function worldBlocker(c, W, H, rel, a, b, L, seed = 0){
  const l = P(a, rel, W, H), r = P(b, rel, W, H), h = H * 0.17 * l.k;
  cast(c, r.x - (r.x - l.x) * 0.2, l.y, h * 0.25, h * 2.2, 0.35);
  const mid = (l.x + r.x) / 2, peak = l.x + (r.x - l.x) * (0.35 + hash(seed) * 0.3);
  c.fillStyle = L.crystal[1]; c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(l.x + (r.x - l.x) * 0.12, l.y - h * 0.7); c.lineTo(peak, l.y - h); c.lineTo(r.x - (r.x - l.x) * 0.1, l.y - h * 0.6); c.lineTo(r.x, l.y); c.closePath(); c.fill();
  c.fillStyle = L.crystal[0]; c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(l.x + (r.x - l.x) * 0.12, l.y - h * 0.7); c.lineTo(peak, l.y - h); c.lineTo(mid - (r.x - l.x) * 0.05, l.y); c.closePath(); c.fill();
  c.fillStyle = L.crystal[2]; c.beginPath(); c.moveTo(peak, l.y - h); c.lineTo(r.x - (r.x - l.x) * 0.1, l.y - h * 0.6); c.lineTo(mid + (r.x - l.x) * 0.15, l.y - h * 0.35); c.closePath(); c.fill();
  c.strokeStyle = rgba(L.rim, 0.75); c.lineWidth = Math.max(1, 3 * l.k); c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(l.x + (r.x - l.x) * 0.12, l.y - h * 0.7); c.lineTo(peak, l.y - h); c.stroke();
}

/* A mushroom tree fallen across part of the path, a to b (lanes), its cap
   toward the middle. Lean round it. */
export function worldFallen(c, W, H, rel, a, b){
  const l = P(a, rel, W, H), r = P(b, rel, W, H), w = (r.x - l.x) * 1.1, im = pic('tree-fallen'), h = im ? w * im.height / im.width : 0, x = (l.x + r.x) / 2;
  c.fillStyle = 'rgba(20,15,45,.3)'; c.beginPath(); c.ellipse(x, l.y - h * 0.04, w * 0.52, h * 0.12, 0, 0, 6.2832); c.fill();
  drawPic(c, 'tree-fallen', x, l.y - h / 2, h, { flip: a + b > 0 });
}

/* A fallen trunk across the whole path at head height, propped on two
   boulders. Duck under it. */
export function worldBeam(c, W, H, rel, L){
  /* A fallen tree across the path at head height, resting on a mossy
     boulder at each side: duck under it. */
  const l = P(-PATH_HALF - 0.15, rel, W, H), r = P(PATH_HALF + 0.15, rel, W, H), k = l.k;
  const top = l.y - H * 0.36 * k, bot = l.y - H * 0.25 * k, th = bot - top, mid = (top + bot) / 2;
  /* its shadow, a soft band across the path under it */
  c.fillStyle = 'rgba(25,20,55,.22)'; c.beginPath(); c.ellipse((l.x + r.x) / 2, l.y + th * 0.1, (r.x - l.x) * 0.52, th * 0.45, 0, 0, 6.2832); c.fill();
  /* the rocks it rests on: a big boulder and a smaller one on it, at
     each side, from the ground up to its middle */
  const lump = (x, y, w, h, seed) => {
    const g = c.createLinearGradient(x - w, y - h, x + w * 0.6, y);
    g.addColorStop(0, mix(L.rock[0], '#fefdfb', 0.1)); g.addColorStop(1, mix(L.rock[1], '#302e2c', 0.2));
    c.fillStyle = g; c.beginPath();
    for (let k = 0; k <= 16; k++){
      const a = Math.PI + k / 16 * Math.PI, f = 1 + 0.12 * Math.sin(a * 3 + seed) + 0.06 * Math.sin(a * 5 + seed * 2);
      c.lineTo(x + Math.cos(a) * w * f, y + Math.sin(a) * h * f);
    }
    c.closePath(); c.fill();
    c.fillStyle = rgba(L.grass[0], 0.85); c.beginPath(); c.ellipse(x - w * 0.15, y - h * 0.92, w * 0.5, h * 0.18, -0.1, Math.PI, 0); c.fill();
  };
  for (const [x, sd] of [[l.x, 1], [r.x, 4]]){
    const h = l.y - mid, w = th * 1.35;
    c.fillStyle = 'rgba(25,20,55,.3)'; c.beginPath(); c.ellipse(x, l.y, w * 1.15, w * 0.25, 0, 0, 6.2832); c.fill();
    lump(x, l.y, w, h * 0.62, sd);
    lump(x + w * 0.1 * (sd > 2 ? -1 : 1), l.y - h * 0.55, w * 0.68, h * 0.47, sd + 2);
  }
  /* the trunk: round, lit from above, bark running along it */
  const x0 = l.x - th * 0.9, x1 = r.x + th * 0.9;
  const g = c.createLinearGradient(0, top, 0, bot);
  g.addColorStop(0, mix(L.trunk[1], '#fefdfb', 0.25)); g.addColorStop(0.45, L.trunk[1]); g.addColorStop(1, mix(L.trunk[0], '#302e2c', 0.25));
  c.fillStyle = g; c.beginPath(); c.roundRect(x0, top, x1 - x0, th, th / 2); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = Math.max(1, th * 0.06); c.lineCap = 'round';
  for (let i = 0; i < 14; i++){
    const x = x0 + (x1 - x0) * (i + 0.5) / 14, y = top + th * (0.3 + 0.4 * hash(i + 610)), len = (x1 - x0) * (0.03 + 0.04 * hash(i + 611));
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y + th * 0.04); c.stroke();
  }
  /* a couple of leafy twigs still growing off it, and the cut end */
  for (const f of [0.27, 0.7]){
    const x = x0 + (x1 - x0) * f;
    c.strokeStyle = L.trunk[1]; c.lineWidth = Math.max(1, th * 0.12); c.beginPath(); c.moveTo(x, top + th * 0.2); c.quadraticCurveTo(x + th * 0.2, top - th * 0.3, x + th * 0.55, top - th * 0.5); c.stroke();
    for (let k = 0; k < 4; k++){ c.fillStyle = L.grass[k % 2]; c.beginPath(); c.ellipse(x + th * (0.35 + 0.15 * k), top - th * (0.35 + 0.1 * (k % 2)), th * 0.2, th * 0.1, -0.5 + k * 0.4, 0, 6.2832); c.fill(); }
  }
  c.fillStyle = L.wood; c.beginPath(); c.ellipse(x1 - th * 0.12, mid, th * 0.2, th * 0.47, 0, 0, 6.2832); c.fill();
  c.strokeStyle = mix(L.wood, L.trunk[0], 0.45); c.lineWidth = Math.max(1, th * 0.04);
  c.beginPath(); c.ellipse(x1 - th * 0.12, mid, th * 0.1, th * 0.26, 0, 0, 6.2832); c.stroke();
  /* moss along the top, and a few leafy strands hanging down */
  c.fillStyle = rgba(L.grass[0], 0.95);
  for (let i = 0; i < 9; i++){ const x = x0 + (x1 - x0) * (0.08 + 0.84 * hash(i + 620)); c.beginPath(); c.ellipse(x, top + th * 0.08, (x1 - x0) * 0.04, th * 0.16, 0, Math.PI, 0); c.fill(); }
  c.strokeStyle = rgba(L.grass[1], 0.9); c.lineWidth = Math.max(1, th * 0.07);
  for (let i = 0; i < 7; i++){
    const x = x0 + (x1 - x0) * (0.12 + 0.76 * hash(i + 630)), len = th * (0.5 + 0.7 * hash(i + 631));
    c.beginPath(); c.moveTo(x, bot - th * 0.1); c.quadraticCurveTo(x + th * 0.15, bot + len * 0.5, x - th * 0.05, bot + len); c.stroke();
    c.fillStyle = L.grass[0]; c.beginPath(); c.ellipse(x - th * 0.05, bot + len, th * 0.1, th * 0.06, 0.5, 0, 6.2832); c.fill();
  }
}

/* A ditch across part of the path, lane a to b: dark, its near lip lit.
   Hop over it. */
export function worldGap(c, W, H, rel, a, b, L){
  const d = 0.045;
  const l0 = P(a, rel + d, W, H), r0 = P(b, rel + d, W, H), l1 = P(a, rel - d * 0.4, W, H), r1 = P(b, rel - d * 0.4, W, H);
  const g = c.createLinearGradient(0, l0.y, 0, l1.y); g.addColorStop(0, '#312e3b'); g.addColorStop(1, '#3c3746');
  c.fillStyle = g; c.beginPath(); c.moveTo(l0.x, l0.y); c.lineTo(r0.x, r0.y); c.lineTo(r1.x, r1.y); c.lineTo(l1.x, l1.y); c.closePath(); c.fill();
  /* the far wall, catching light */
  c.fillStyle = rgba(L.path[0], 0.7); c.beginPath(); c.moveTo(l0.x, l0.y); c.lineTo(r0.x, r0.y); c.lineTo(r0.x, r0.y + (l1.y - l0.y) * 0.25); c.lineTo(l0.x, l0.y + (l1.y - l0.y) * 0.25); c.closePath(); c.fill();
  c.strokeStyle = rgba(L.rim, 0.9); c.lineWidth = Math.max(1.5, 4 * l1.k); c.beginPath(); c.moveTo(l1.x, l1.y); c.lineTo(r1.x, r1.y); c.stroke();
}

/* A log rolling across the path at lane, rel, turned `spin` radians:
   seen end on - its cut end towards us, rings in it, the bark running
   back - and dust kicked up beside it. */
export function worldLog(c, W, H, lane, rel, L, spin = 0){
  /* A round log, lying along the path and rolling across it: its cut end
     towards us, the bark running back to its far end. */
  const LEN = 0.13, R = 0.075;
  const p = P(lane, rel, W, H), r = H * R * p.k, b = P(lane, rel + LEN, W, H), rb = H * R * b.k;
  const n0 = { x: p.x, y: p.y - r }, n1 = { x: b.x, y: b.y - rb };
  /* the shadow under it, along its length */
  c.fillStyle = 'rgba(20,15,40,.35)'; c.beginPath(); c.moveTo(p.x - r * 1.1, p.y); c.lineTo(b.x - rb, b.y); c.lineTo(b.x + rb, b.y); c.lineTo(p.x + r * 1.1, p.y); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(p.x, p.y, r * 1.1, r * 0.22, 0, 0, 6.2832); c.fill();
  /* the body: the two ends, and the sides between (their outline as one) */
  const dx = n1.x - n0.x, dy = n1.y - n0.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
  const g = c.createLinearGradient(n0.x - r, 0, n0.x + r, 0); g.addColorStop(0, mix(L.trunk[1], '#fefdfb', 0.15)); g.addColorStop(0.6, L.trunk[1]); g.addColorStop(1, L.trunk[0]);
  c.fillStyle = g;
  circ(c, n1.x, n1.y, rb);
  c.beginPath(); c.moveTo(n0.x + nx * r, n0.y + ny * r); c.lineTo(n1.x + nx * rb, n1.y + ny * rb); c.lineTo(n1.x - nx * rb, n1.y - ny * rb); c.lineTo(n0.x - nx * r, n0.y - ny * r); c.closePath(); c.fill();
  /* the bark: lines running along it, turning with it */
  c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = Math.max(1, r * 0.06);
  for (let k = 0; k < 6; k++){
    const a = spin + k * 1.047, cs = Math.cos(a); if (Math.sin(a) > 0.2) continue;
    c.beginPath(); c.moveTo(n0.x + cs * r * 0.95, n0.y + Math.sin(a) * r * 0.95); c.lineTo(n1.x + cs * rb * 0.95, n1.y + Math.sin(a) * rb * 0.95); c.stroke();
  }
  /* the cut end: rings, turning */
  c.fillStyle = L.wood; circ(c, n0.x, n0.y, r);
  c.strokeStyle = mix(L.wood, L.trunk[0], 0.45); c.lineWidth = Math.max(1, r * 0.07);
  for (const k of [0.75, 0.5, 0.27]){ c.beginPath(); c.arc(n0.x, n0.y, r * k, spin, spin + 5.2); c.stroke(); }
  c.strokeStyle = L.trunk[0]; c.lineWidth = Math.max(1.5, r * 0.14); c.beginPath(); c.arc(n0.x, n0.y, r * 0.95, 0, 6.2832); c.stroke();
  /* a knot, going round with it */
  c.fillStyle = mix(L.trunk[0], L.wood, 0.3); circ(c, n0.x + Math.cos(spin) * r * 0.55, n0.y + Math.sin(spin) * r * 0.55, r * 0.09);
}

/* An energy crystal: a glowing cyan hex gem, turning. */
export function worldCrystal(c, x, y, s, t = 0){
  const spin = 0.55 + 0.45 * Math.abs(Math.cos(t * 2.5));
  c.save(); c.translate(x, y); c.scale(spin, 1);
  glow(c, 0, 0, s * 2.4, '#8bdade', 0.75);
  const hx = (rad) => { c.beginPath(); for (let k = 0; k < 6; k++){ const a = k * Math.PI / 3 + Math.PI / 6; c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } c.closePath(); };
  c.fillStyle = '#5298a6'; hx(s * 1.1); c.fill();
  c.fillStyle = '#96d7e1'; c.beginPath(); c.moveTo(0, -s * 1.1); c.lineTo(-s * 0.95, -s * 0.55); c.lineTo(-s * 0.95, s * 0.55); c.lineTo(0, 0); c.fill();
  c.fillStyle = '#ebf6f6'; c.beginPath(); c.moveTo(0, -s * 1.1); c.lineTo(s * 0.95, -s * 0.55); c.lineTo(0, 0); c.lineTo(-s * 0.95, -s * 0.55); c.fill();
  c.restore();
}

/* A spring: a long pool of glowing healing water along the path, len
   deep - rocks round its edge, ripples, bubbles rising. Run along it. */
export function worldFountain(c, W, H, rel, lane, t, len, L){
  const n = 14, half = 0.32, from = Math.max(-0.08, rel), to = rel + len;
  if (to < -0.08 || from > 1.05) return;
  const edge = (side, out = 0) => { const pts = []; for (let i = 0; i <= n; i++){ const r = from + (to - from) * i / n, e = Math.sin(Math.PI * Math.min(1, Math.max(0, (r - rel) / len))) ** 0.35; pts.push(P(lane + side * (half * e + out), r, W, H)); } return pts; };
  const shape = (out) => { const a = edge(-1, out), b = edge(1, out); c.beginPath(); a.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); for (let i = b.length - 1; i >= 0; i--) c.lineTo(b[i].x, b[i].y); c.closePath(); };
  const near = P(lane, from, W, H), farP = P(lane, to, W, H);
  c.fillStyle = L.rock[1]; shape(0.06); c.fill();
  const g = c.createLinearGradient(0, farP.y, 0, near.y); g.addColorStop(0, mix(L.water, L.haze, 0.3)); g.addColorStop(0.5, L.water); g.addColorStop(1, '#487d8c');
  c.fillStyle = g; shape(0); c.fill();
  /* light on the water, rippling down its length */
  c.strokeStyle = 'rgba(255,255,255,.45)';
  for (let k = 0; k < 5; k++){
    const u = ((t * 0.35 + k / 5) % 1), r = rel + len * u; if (r < from) continue;
    const q = P(lane, r, W, H), w = (P(lane + half * 0.7, r, W, H).x - q.x);
    c.lineWidth = Math.max(1, 2 * q.k); c.beginPath(); c.ellipse(q.x, q.y, Math.abs(w), Math.abs(w) * 0.12, 0, 0, 6.2832); c.stroke();
  }
  glow(c, (near.x + farP.x) / 2, (near.y + farP.y) / 2, Math.abs(near.y - farP.y) * 0.8 + H * 0.05 * near.k, L.water, 0.45);
  /* bubbles rising all along it */
  c.fillStyle = 'rgba(210,255,255,.9)';
  for (let k = 0; k < 14; k++){
    const r = rel + len * ((k * 0.37) % 1); if (r < from || r > 1) continue;
    const q = P(lane + (((k * 0.61) % 1) - 0.5) * half, r, W, H), u = (t * 0.6 + k / 14) % 1;
    circ(c, q.x, q.y - u * H * 0.12 * q.k, (H * 0.004 * (1 - u * 0.6)) * q.k + 0.5);
  }
}

/* Where the path turns off: the way it was going, carrying straight on -
   the main path, on ahead past the turning - from the corner (rel) on,
   while the way they're taking bends away (lkp-art.js BEND: the corner's
   bend undone, so this stays straight). */
export function worldStraightOn(c, W, H, L, z, a = 1){
  if (a <= 0 || BEND.corner == null || BEND.corner > 1) return;
  const c0 = BEND.corner, N = 24, Ls = [], Rs = [], ruts = [[], []];
  c.save(); c.globalAlpha *= a;
  for (let i = 0; i <= N; i++){
    const rel = c0 + (0.98 - c0) * (i / N), off = -BEND.dir * (rel - c0) * (rel - c0) * 70 * BEND.sharp;
    const half = PATH_HALF + (roadHalf(z + c0) - PATH_HALF) * (1 - i / N) ** 3;   /* (as wide as the road at the corner, then its own width) */
    Ls.push(P(-half + off, rel, W, H)); Rs.push(P(half + off, rel, W, H));
    [-1, 1].forEach((d, k) => { ruts[k][i] = P(d * half * 0.55 + off, rel, W, H); ruts[k][2 * N + 1 - i] = P(d * half * 0.2 + off, rel, W, H); });
  }
  /* (coming in softly from the path they're on) */
  const y0 = Ls[0].y, y1 = Ls[N].y, near = mix(L.path[0], L.path[1], Math.max(0, Math.min(1, (y0 / H - HORIZON) / (1 - HORIZON)))), pg = c.createLinearGradient(0, y0, 0, y1);
  pg.addColorStop(0, rgba(near, 0)); pg.addColorStop(0.3, near); pg.addColorStop(0.8, mix(L.path[0], L.haze, 0.4 * FOG)); pg.addColorStop(1, rgba(mix(L.path[0], L.haze, 0.4 * FOG), 0));      /* (and lost in the haze at its far end) */
  c.fillStyle = pg; c.beginPath();
  Ls.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); for (let i = N; i >= 0; i--) c.lineTo(Rs[i].x, Rs[i].y);
  c.closePath(); c.fill();
  /* worn in two tracks, as the path they're on */
  const rg = c.createLinearGradient(0, y0, 0, y1); rg.addColorStop(0, rgba(L.trunk[0], 0)); rg.addColorStop(0.3, rgba(L.trunk[0], 0.2)); rg.addColorStop(0.8, rgba(L.trunk[0], 0));
  c.fillStyle = rg; for (const r of ruts){ c.beginPath(); r.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); c.closePath(); c.fill(); }
  /* its edge stones */
  for (let i = 4; i <= N; i++) for (const q of [Ls[i], Rs[i]]){ c.fillStyle = mix('#9d98a6', L.haze, Math.min(0.7, i / N)); circ(c, q.x, q.y, H * 0.006 * q.k + 0.5); }
  c.restore();
}

/* A footprint of the giant's, pressed deep into the ground at lane, rel:
   a great rounded hollow, three toe-dents at its front, the earth pushed up
   round its rim - some with water lying in them, the sky in it. */
export function footprint(c, W, H, lane, rel, t, L, wet = false, n = 0){
  if (!L) return;
  const p = P(lane, rel, W, H), w = (P(lane + 0.7, rel, W, H).x - p.x), h = w * 0.32, haze = Math.min(0.6 * FOG, Math.max(0, rel) * 0.8 * FOG);
  if (p.x < -w * 2 || p.x > W + w * 2) return;
  c.save();
  /* the pushed-up rim, then the hollow */
  c.fillStyle = mix(mix(L.path[1], '#bdb29b', 0.3), L.haze, haze); c.beginPath(); c.ellipse(p.x, p.y, w * 1.08, h * 1.12, 0, 0, 6.2832); c.fill();
  c.fillStyle = mix(L.trunk[0], L.haze, haze); c.beginPath(); c.ellipse(p.x, p.y + h * 0.05, w, h, 0, 0, 6.2832); c.fill();
  for (const d of [-1, 0, 1]){ c.beginPath(); c.ellipse(p.x + d * w * 0.6, p.y - h * 0.95, w * 0.26, h * 0.34, 0, 0, 6.2832); c.fill(); }
  if (wet){
    /* water lying in it, the sky in the water, rings */
    c.fillStyle = mix(mix(L.water, L.sky[2], 0.45), L.haze, haze); c.beginPath(); c.ellipse(p.x, p.y + h * 0.1, w * 0.86, h * 0.8, 0, 0, 6.2832); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = Math.max(1, H * 0.003 * p.k);
    const u = (t * 0.3 + n * 0.37) % 1; c.globalAlpha = 1 - u; c.beginPath(); c.ellipse(p.x + w * 0.2, p.y + h * 0.1, w * 0.3 * (0.3 + u), h * 0.25 * (0.3 + u), 0, 0, 6.2832); c.stroke();
    c.globalAlpha = 1; c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(p.x - w * 0.3, p.y, w * 0.25, h * 0.08, 0, 0, 6.2832); c.fill();
  }
  c.restore();
}

/* A creek right across the way at rel: a band of quick shallow water, the
   sky in it, pebbles under it, damp banks either side - and every so often
   a fish leaping over it in an arc, from one bank to the other. */
export function creek(c, W, H, rel, t, L){
  if (!L) return;
  const r0 = rel - 0.025, r1 = rel + 0.025, N = 30, lanes = Array.from({ length: N + 1 }, (_, k) => -8 + 16 * k / N);
  const wob = (ln, side) => 0.006 * Math.sin(ln * 1.3 + side * 2);
  const band = (out) => { c.beginPath(); lanes.forEach((ln, k) => { const q = P(ln, Math.max(-0.14, r0 + wob(ln, 0) - out), W, H); k ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); }); for (let k = N; k >= 0; k--){ const q = P(lanes[k], r1 + wob(lanes[k], 1) + out, W, H); c.lineTo(q.x, q.y); } c.closePath(); };
  c.save();
  c.fillStyle = mix(L.ground[0], '#d7e4d4', 0.35); band(0.008); c.fill();
  const near = P(0, r0, W, H), far = P(0, r1, W, H), g = c.createLinearGradient(0, far.y, 0, near.y + 1);
  g.addColorStop(0, mix(L.sky[2], L.water, 0.45)); g.addColorStop(1, mix(L.water, '#48747d', 0.4));
  c.fillStyle = g; band(0); c.fill();
  c.save(); band(0); c.clip();
  /* glints, running along it */
  c.fillStyle = 'rgba(255,255,255,.35)';
  for (let k = 0; k < 16; k++){ const ln = ((hash(k + 1990) * 16 + t * 0.8) % 16) - 8, q = P(ln, rel + (hash(k + 1991) - 0.5) * 0.04, W, H), w = W * 0.03 * q.k; c.beginPath(); c.ellipse(q.x, q.y, w, Math.max(1, w * 0.06), 0, 0, 6.2832); c.fill(); }
  c.restore();
  /* fish leaping across, one after another */
  for (let k = 0; k < 3; k++){
    const u = (t * 0.45 + k / 3) % 1, from = (k % 2 ? 1 : -1) * 2.2, ln = from * (1 - 2 * u), q = P(ln, rel, W, H), hgt = Math.sin(u * Math.PI) * H * 0.12 * q.k, s = H * 0.035 * q.k;
    c.save(); c.translate(q.x, q.y - hgt); c.rotate((k % 2 ? 1 : -1) * Math.cos(u * Math.PI) * 0.7); c.scale(k % 2 ? -1 : 1, 1);
    c.fillStyle = mix('#9ecdd3', L.water, 0.3); c.beginPath(); c.ellipse(0, 0, s, s * 0.4, 0, 0, 6.2832); c.fill();
    c.beginPath(); c.moveTo(-s * 0.8, 0); c.lineTo(-s * 1.4, -s * 0.4); c.lineTo(-s * 1.4, s * 0.4); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(s * 0.1, -s * 0.12, s * 0.5, s * 0.1, 0, 0, 6.2832); c.fill();
    c.restore();
    if (u < 0.08 || u > 0.92){ c.strokeStyle = 'rgba(230,255,255,.6)'; c.lineWidth = Math.max(1, H * 0.003 * q.k); c.beginPath(); c.ellipse(q.x, q.y, s * 1.2, s * 0.3, 0, 0, 6.2832); c.stroke(); }
  }
  c.restore();
}

/* A meadow seen side on, the whole valley beyond it: where Zubu picks the crew up, and where the ship lies (ride.js, home.js). Its grass
   starts at MEADOW down the screen; fall: how far it's dropped away below, 0..1 (taking off). */
export const MEADOW = 0.6;
export function worldMeadowSide(c, W, H, t, L, fall = 0){
  const y = H * (MEADOW + fall), top = (x) => y - H * 0.03 * Math.sin(x / W * 3.4 - 0.2);
  worldOverlook(c, W, H, H, t, L, 1, 0);
  if (y > H * 1.05) return;
  const g = c.createLinearGradient(0, y - H * 0.03, 0, y + H * 0.4);
  L.ground.forEach((col, k) => g.addColorStop(k / 2, col));
  c.fillStyle = g; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += W / 24) c.lineTo(x, top(x)); c.lineTo(W, H); c.closePath(); c.fill();
  c.lineCap = 'round';
  for (let k = 0; k < 130; k++){
    const v = hash(k + 41), x = W * hash(k + 40), py = top(x) + (H - y) * v * v, l = H * (0.008 + 0.028 * v);
    if (k % 6 === 0){ c.fillStyle = L.flowers[k % L.flowers.length]; c.beginPath(); c.arc(x, py, l * 0.3, 0, 6.2832); c.fill(); continue; }
    c.strokeStyle = L.grass[k % 2]; c.lineWidth = Math.max(1, l * 0.12); c.beginPath(); for (const d of [-0.35, 0.35]){ c.moveTo(x, py); c.lineTo(x + d * l, py - l); } c.stroke();
  }
}

/* ---------- the lookout ---------- */

/* Up high, at the start: the whole of the planet laid out below. Far
   blue mountain ranges, snow on the nearest; a river coming out of the
   distance, winding wide across the valley and pouring over a cliff in
   a waterfall into a lake, and on out of it; rolling hills of every
   kind - deep teal woods, yellow-green meadows, pink blossom groves -
   red layered mesas, purple crystal outcrops glowing, giant mushroom
   trees, mist in the hollows, tiny herds grazing, birds; and away on
   the horizon the faint glow of the Star Core. Everything above the
   edge (px down the screen); a: how much; t: time, for the slow drift
   of it all; dx: sliding it aside. */
const hx2 = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * Math.max(0, Math.min(1, k))).toString(16).padStart(2, '0')).join(''); };
export function worldOverlook(c, W, H, edge, t, L, a = 1, dx = 0){
  if (a <= 0.001) return;
  c.save(); c.globalAlpha = a; c.beginPath(); c.rect(0, 0, W, edge); c.clip(); c.translate(Math.round(dx), 0);      /* (whole pixels: a picture laid between two of them is a blend of all of it) */
  const hz = H * 0.4, X0 = -W * 0.2, WW = W * 1.4;
  /* where something is in the valley: u across (0..1 of the screen), v from the horizon (0) to the bottom (1); how hazy there */
  const Y = (v) => hz + (H - hz) * Math.pow(v, 1.5), X = (u) => W * u, Hz = (v) => 0.6 * (1 - v);
  const col = (k, v) => hx2(k, L.haze, Hz(v));

  /* ---- the sky: deep up top, warm low down; a great ringed planet, two little moons, clouds of every kind ---- */
  /* (the sky, the sun's glow and the great ringed world never change: painted once into one picture of that strip of the screen and laid down whole) */
  const paintSky = (g) => {
    g.translate(-X0, 0);
    const sg = g.createLinearGradient(0, 0, 0, hz); sg.addColorStop(0, L.sky[0]); sg.addColorStop(0.35, L.sky[0]); sg.addColorStop(0.7, L.sky[1]); sg.addColorStop(0.9, L.sky[2]); sg.addColorStop(1, L.sky[3]);
    g.fillStyle = sg; g.fillRect(X0, 0, WW, hz + 2);
    g.fillStyle = sunGlow(g); g.fillRect(X0, 0, WW, hz + 2);
    /* a great pale world in the sky: teal and peach, swirled, a thin ring standing nearly upright round it */
    { const px = W * 0.82, py = H * 0.13, pr = H * 0.07;
      g.save(); g.translate(px, py); g.rotate(0.5);
      g.strokeStyle = 'rgba(255,236,220,.3)'; g.lineWidth = pr * 0.05; g.beginPath(); g.ellipse(0, 0, pr * 0.35, pr * 1.65, 0, Math.PI * 0.5, Math.PI * 1.5); g.stroke();
      const pg = g.createRadialGradient(-pr * 0.4, -pr * 0.4, pr * 0.1, 0, 0, pr); pg.addColorStop(0, '#e0eee7'); pg.addColorStop(0.6, '#a3c6bd'); pg.addColorStop(1, '#8999b8'); g.fillStyle = pg; g.beginPath(); g.arc(0, 0, pr, 0, 6.2832); g.fill();
      g.save(); g.beginPath(); g.arc(0, 0, pr, 0, 6.2832); g.clip();
      g.strokeStyle = 'rgba(255,214,190,.55)'; g.lineWidth = pr * 0.14; g.lineCap = 'round';
      for (const [y, b] of [[-0.45, 0.25], [0.1, -0.3], [0.55, 0.2]]){ g.beginPath(); g.moveTo(-pr, y * pr); g.bezierCurveTo(-pr * 0.3, (y - b) * pr, pr * 0.3, (y + b) * pr, pr, y * pr); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(pr * 0.25, pr * 0.05, pr * 0.16, pr * 0.1, 0.3, 0, 6.2832); g.fill();
      g.fillStyle = 'rgba(40,40,110,.25)'; g.beginPath(); g.arc(pr * 0.35, pr * 0.3, pr, 0, 6.2832); g.arc(0, 0, pr, 0, 6.2832, true); g.fill('evenodd');
      g.restore();
      g.strokeStyle = 'rgba(255,236,220,.5)'; g.lineWidth = pr * 0.05; g.beginPath(); g.ellipse(0, 0, pr * 0.35, pr * 1.65, 0, -Math.PI * 0.5, Math.PI * 0.5); g.stroke();
      g.restore();
      for (const [mx, my, mr] of [[0.66, 0.07, 0.012], [0.71, 0.18, 0.007]]){ g.fillStyle = '#f4eff7'; g.beginPath(); g.arc(W * mx, H * my, H * mr, 0, 6.2832); g.fill(); g.fillStyle = 'rgba(150,130,200,.4)'; g.beginPath(); g.arc(W * mx + H * mr * 0.35, H * my, H * mr * 0.8, 0, 6.2832); g.fill(); } }
  };
  const sunGlow = (g) => { const sun = g.createRadialGradient(W * 0.18, hz * 0.85, 0, W * 0.18, hz * 0.85, H * 0.55); sun.addColorStop(0, 'rgba(255,240,215,.9)'); sun.addColorStop(1, 'rgba(255,240,215,0)'); return sun; };
  const skyPic = sprite('lkp-overlook-sky|' + [W, H, hz, ...L.sky].join('|'), WW, hz + 2, paintSky);
  if (skyPic) c.drawImage(skyPic, X0, 0);
  else { c.save(); paintSky(c); c.restore(); }
  /* (the fill colour left as the plain drawing leaves it: the sun's glow; later drawing relies on it) */
  c.fillStyle = sunGlow(c);
  /* (a few stars still out, high up) */
  if (L.stars !== false) { c.fillStyle = 'rgba(255,255,255,.7)'; for (let k = 0; k < 26; k++){ const x = W * hash(k + 900), y = H * 0.18 * hash(k + 901); if (x < W * 0.35 || Math.hypot(x - W * 0.82, y - H * 0.13) < H * 0.12) continue; c.globalAlpha = a * (0.3 + 0.5 * Math.abs(Math.sin(t * 0.8 + k))); c.beginPath(); c.arc(x, y, 1 + hash(k + 902) * 1.5, 0, 6.2832); c.fill(); } }
  c.globalAlpha = a;
  /* the little moon riding the great world's ring */
  { const pr = H * 0.07; c.save(); c.translate(W * 0.82, H * 0.13); c.rotate(0.5);
    const ma = t * 0.05; c.fillStyle = '#faf1e9'; c.beginPath(); c.arc(Math.cos(ma) * pr * 0.35, Math.sin(ma) * pr * 1.65, pr * 0.1, 0, 6.2832); c.fill();
    c.restore(); }
  /* wispy streaks, high */
  for (let k = 0; k < 4; k++){ const x = X0 + ((k * 0.31 + t * 0.002) % 1) * WW, y = H * (0.05 + 0.06 * k), w = W * (0.14 + 0.06 * (k % 2)); c.fillStyle = `rgba(255,236,250,${0.28 - 0.04 * k})`; c.beginPath(); c.ellipse(x, y, w, H * 0.006, -0.03, 0, 6.2832); c.fill(); }
  /* long soft clouds, stretched by the wind (the painted house style) */
  for (const [u, v, r] of [[0.08, 0.25, 0.06], [0.42, 0.3, 0.045], [0.58, 0.18, 0.035], [0.95, 0.31, 0.055]]){
    const x = X0 + ((u + 0.2 + t * 0.002) % 1.4) * W, y = H * v, w = H * r * 7;
    c.globalAlpha = a * 0.45; c.fillStyle = L.cloudShade; c.beginPath(); c.ellipse(x + w * 0.04, y + w * 0.05, w * 0.62, w * 0.09, 0, 0, 6.2832); c.fill();
    c.fillStyle = L.cloud;
    for (const [dx, dy, rx, ry, k] of [[0, 0, 0.7, 0.12, 0.5], [-0.12, -0.03, 0.45, 0.1, 0.7], [0.15, -0.05, 0.38, 0.09, 0.8], [0.02, -0.07, 0.28, 0.07, 0.9]]){
      c.globalAlpha = a * k; c.beginPath(); c.ellipse(x + dx * w, y + dy * w, rx * w, ry * w, 0, 0, 6.2832); c.fill();
    }
  }
  c.globalAlpha = a;

  /* ---- the land ---- */
  const LK = { u: 0.5, v: 0.4 };
  const rx = (v) => v < LK.v ? 0.66 + 0.05 * Math.sin(v * 24) * (1 - v / LK.v) - (0.66 - LK.u) * (v / LK.v) : LK.u - (v - LK.v) * 0.5 + 0.08 * Math.sin((v - LK.v) * 12);
  const rw = (v) => W * (0.003 + 0.045 * Math.pow(v, 1.4));
  const x = X(LK.u), y = Y(LK.v), lw = W * 0.13, lh = H * 0.05;
  /* (nothing on it moves but the glints, the reeds, the herds and the mist: the rest is painted once and laid down whole) */
  const top = Math.floor(hz - H * 0.12), landPic = sprite('lkp-overlook-land|' + [W, H, L.haze, ...L.ground, ...L.tree, L.hillLit, L.hillDark].join('|'), WW, H - top, (g) => { g.translate(-X0, -top); overlookLand(g, W, H, L, { hz, X0, WW, X, Y, Hz, col, LK, rx, rw, x, y, lw, lh }); });
  if (landPic) c.drawImage(landPic, X0, top); else overlookLand(c, W, H, L, { hz, X0, WW, X, Y, Hz, col, LK, rx, rw, x, y, lw, lh });
  /* the glints on the river, running down it (under the lake, none) */
  c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath();
  for (const [v0, v1] of [[0.005, LK.v], [LK.v, 1.02]]) for (let k = 0; k < 24; k++){
    const v = v0 + (v1 - v0) * ((k / 24 + t * 0.01) % 1), gx = X(rx(v)) + rw(v) * 0.4 * Math.sin(k * 3.1), gy = Y(v), r = rw(v) * 0.35;
    if (Math.hypot((gx - x) / lw, (gy - y) / lh) > 1){ c.moveTo(gx + r, gy); c.ellipse(gx, gy, r, Math.max(0.6, rw(v) * 0.05), 0, 0, 6.2832); }
  }
  c.fill();
  /* reeds round the shore, away from where the river comes in and goes out */
  c.strokeStyle = col('#708863', LK.v); c.lineWidth = 2; c.lineCap = 'round';
  for (let k = 0; k < 16; k++){ const a = [0.05, 0.12, 0.2, 0.36, 0.42, 0.55, 0.6, 0.66, 0.9, 0.95][k % 10] * 6.2832 + (k > 9 ? 0.15 : 0), px = x + Math.cos(a) * lw * 1.06, py = y + Math.sin(a) * lh * 1.06, l = H * 0.02; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.sin(t + k) * 2, py - l); c.stroke(); c.fillStyle = col('#897662', LK.v); c.fillRect(px - 1.5, py - l - 4, 3, 6); }
  /* tiny herds grazing on the meadows, drifting */
  for (const [u, v, n] of [[0.86, 0.24, 12], [0.12, 0.05, 8]]){ c.fillStyle = col('#8780b6', v); c.beginPath(); for (let k = 0; k < n; k++){ const x = X(u) + (hash(k + n) - 0.5) * W * 0.05 + Math.sin(t * 0.2 + k) * 2, y = Y(v) - H * 0.01 + (hash(k * 3 + n) - 0.5) * H * 0.012; c.moveTo(x + H * 0.0035 * (1 + v), y); c.ellipse(x, y, H * 0.0035 * (1 + v), H * 0.0025 * (1 + v), 0, 0, 6.2832); } c.fill(); }
  /* mist lying in the hollows */
  for (const [u, v, w] of [[0.3, 0.1, 0.3], [0.75, 0.18, 0.2], [0.55, 0.36, 0.16]]){ const x = X(u), y = Y(v), mg = c.createRadialGradient(x, y, 0, x, y, W * w); mg.addColorStop(0, rgba(L.haze, 0.4)); mg.addColorStop(1, rgba(L.haze, 0)); c.fillStyle = mg; c.beginPath(); c.ellipse(x, y, W * w, H * 0.025, 0, 0, 6.2832); c.fill(); }
  /* birds: a flock, and a few on their own */
  c.strokeStyle = 'rgba(60,50,90,.55)'; c.lineWidth = Math.max(1, H * 0.0018);
  c.beginPath(); for (let k = 0; k < 12; k++){ const fx = k < 8 ? 0.4 + 0.012 * (k % 4) + ((t * 0.006) % 1) : (k * 0.13 + t * 0.008) % 1, x = X0 + fx * WW, y = H * (k < 8 ? 0.33 - 0.01 * Math.floor(k / 4) + 0.006 * (k % 2) : 0.18 + 0.04 * Math.sin(k * 2 + t * 0.2)), w = H * 0.006, f = Math.sin(t * 6 + k) * w * 0.6; c.moveTo(x - w, y - f); c.lineTo(x, y); c.lineTo(x + w, y - f); } c.stroke();
  c.restore();
  /* the ridge's edge they're stood at: grass, rocks, the land falling away */
  if (a > 0.05 && edge < H){
    c.save(); c.globalAlpha = a;
    c.fillStyle = hx2(L.ground[1], '#514c5c', 0.25); c.beginPath(); c.moveTo(0, edge + H * 0.01);
    for (let k = 0; k <= 30; k++) c.lineTo(W * k / 30, edge - H * 0.006 * Math.abs(Math.sin(k * 1.7)) - H * 0.004);
    c.lineTo(W, edge + H * 0.02); c.lineTo(0, edge + H * 0.02); c.closePath(); c.fill();
    for (let k = 0; k < 9; k++){ const x = W * hash(k + 600), r = H * (0.008 + 0.01 * hash(k + 601)); c.fillStyle = hx2('#9d98a6', L.haze, 0.1); c.beginPath(); c.ellipse(x, edge, r * 1.4, r, 0, Math.PI, 6.2832); c.fill(); }
    c.restore();
  }
}

/* The still part of the lookout's land (worldOverlook gives where things are). */
function overlookLand(c, W, H, L, { hz, X0, WW, X, Y, Hz, col, LK, rx, rw, x, y, lw, lh }){
  /* ---- the valley floor ---- */
  const valleyStops = [[0, hx2('#adc8a8', L.haze, 0.55)], [0.5, hx2('#96b898', L.haze, 0.2)], [1, L.ground[1]]];
  if (!vband(c, X0, hz, WW, H, hz, H, valleyStops)){
    const pg = c.createLinearGradient(0, hz, 0, H); for (const [o, col] of valleyStops) pg.addColorStop(o, col);
    c.fillStyle = pg; c.fillRect(X0, hz, WW, H);
  }
  /* ---- far off: a sea on the horizon, an island out in it; low hazy hills ---- */
  c.fillStyle = hx2('#bdd5e0', L.haze, 0.4); c.beginPath(); c.moveTo(W * 0.2, hz); c.lineTo(W * 0.64, hz); c.quadraticCurveTo(W * 0.6, hz + H * 0.03, W * 0.42, hz + H * 0.035); c.quadraticCurveTo(W * 0.25, hz + H * 0.03, W * 0.2, hz); c.fill();
  c.fillStyle = 'rgba(255,255,255,.4)'; for (let k = 0; k < 10; k++) c.fillRect(W * (0.26 + 0.32 * hash(k + 700)), hz + H * 0.004 + H * 0.022 * hash(k + 701), W * 0.025, 1.5);
  { const ix = W * 0.43, iy = hz + H * 0.012, iw = W * 0.05;
    c.fillStyle = hx2('#dcd3b7', L.haze, 0.5); c.beginPath(); c.ellipse(ix, iy, iw * 1.1, H * 0.006, 0, 0, 6.2832); c.fill();
    c.fillStyle = hx2('#8f96a4', L.haze, 0.5); c.beginPath(); c.moveTo(ix - iw, iy); c.quadraticCurveTo(ix - iw * 0.6, iy - H * 0.03, ix - iw * 0.1, iy - H * 0.035); c.quadraticCurveTo(ix + iw * 0.5, iy - H * 0.02, ix + iw, iy); c.closePath(); c.fill();
    c.fillStyle = hx2(L.tree[1], L.haze, 0.5); for (let k = 0; k < 6; k++){ c.beginPath(); c.arc(ix - iw * 0.6 + k * iw * 0.22, iy - H * (0.03 + 0.006 * Math.sin(k * 2)), H * 0.009, 0, 6.2832); c.fill(); }
    c.fillStyle = hx2('#ede5d7', L.haze, 0.5); c.fillRect(ix + iw * 0.45, iy - H * 0.04, H * 0.003, H * 0.025); }
  /* low hills along the far edge (no great ranges: just a soft line), one snowy peak far to the right */
  c.fillStyle = hx2(L.hillDark, L.haze, 0.62); c.beginPath(); c.moveTo(W * 0.55, hz + 2);
  for (let k = 0; k <= 24; k++){ const x = W * 0.55 + (WW - W * 0.75) * k / 24; c.lineTo(x, hz - H * 0.035 * (0.4 + 0.6 * Math.abs(Math.sin(k * 0.8 + 1.3)))); }
  c.lineTo(X0 + WW, hz + 2); c.closePath(); c.fill();
  { const px = W * 0.92, base = hz; c.fillStyle = hx2(L.hillLit, L.haze, 0.5); c.beginPath(); c.moveTo(px - W * 0.1, base); c.lineTo(px, base - H * 0.1); c.lineTo(px + W * 0.12, base); c.closePath(); c.fill();
    c.fillStyle = hx2(L.hillDark, L.haze, 0.5); c.beginPath(); c.moveTo(px, base - H * 0.1); c.lineTo(px + W * 0.12, base); c.lineTo(px + W * 0.02, base); c.closePath(); c.fill();
    c.fillStyle = hx2('#fefdfb', L.haze, 0.3); c.beginPath(); c.moveTo(px, base - H * 0.1); c.lineTo(px - W * 0.022, base - H * 0.078); c.lineTo(px - W * 0.006, base - H * 0.082); c.lineTo(px + W * 0.012, base - H * 0.074); c.lineTo(px + W * 0.024, base - H * 0.079); c.closePath(); c.fill(); }

  /* soft patches of different ground: lighter meadow, darker moss */
  for (const [u, v, w, k] of [[0.2, 0.15, 0.25, '#bccfa0'], [0.75, 0.32, 0.3, '#83a38b'], [0.45, 0.55, 0.35, '#b3caa3'], [0.1, 0.6, 0.25, '#90b193']]){ c.fillStyle = col(k, v); c.beginPath(); c.ellipse(X(u), Y(v), W * w, H * 0.04 * (1 + v * 2), 0, 0, 6.2832); c.fill(); }

  /* the river: out of the distance, winding wider as it comes, over the falls into the lake, and on out of it */
  const river = (v0, v1, part = 'all') => {
    const n = 40, Ls = [], Rs = [];
    for (let k = 0; k <= n; k++){ const v = v0 + (v1 - v0) * k / n, x = X(rx(v)), y = Y(v), w = rw(v); Ls.push([x - w, y, w]); Rs.push([x + w, y, w]); }
    if (part !== 'water'){ c.fillStyle = col('#dcd3b7', v0); c.beginPath(); Ls.forEach(([x, y, w], k) => k ? c.lineTo(x - w * 0.35, y) : c.moveTo(x, y)); for (let k = n; k >= 0; k--) c.lineTo(Rs[k][0] + Rs[k][2] * 0.35, Rs[k][1]); c.closePath(); c.fill(); }
    if (part === 'banks') return;
    const wg = c.createLinearGradient(0, Y(v0), 0, Y(v1)); wg.addColorStop(0, hx2('#d0e9ef', L.haze, 0.3)); wg.addColorStop(1, '#5997a7');
    c.fillStyle = wg; c.beginPath(); Ls.forEach(([x, y], k) => k ? c.lineTo(x, y) : c.moveTo(x, y)); for (let k = n; k >= 0; k--) c.lineTo(Rs[k][0], Rs[k][1]); c.closePath(); c.fill();
  };
  /* a mound: a rounded rise of meadow, flowers on it */
  const mound = (u, v, w, base, lit, fl) => {
    const x = X(u), y = Y(v), ww = W * w, hh = ww * 0.3;
    c.fillStyle = col(base, v); c.beginPath(); c.moveTo(x - ww * 1.2, y + hh * 1.5); c.bezierCurveTo(x - ww * 0.8, y - hh * 0.6, x - ww * 0.3, y - hh, x + ww * 0.1, y - hh); c.bezierCurveTo(x + ww * 0.6, y - hh * 0.9, x + ww, y - hh * 0.2, x + ww * 1.2, y + hh * 1.5); c.closePath(); c.fill();
    c.fillStyle = col(lit, v); c.beginPath(); c.moveTo(x - ww * 0.9, y + hh * 0.1); c.bezierCurveTo(x - ww * 0.6, y - hh * 0.7, x - ww * 0.2, y - hh * 0.95, x + ww * 0.15, y - hh * 0.85); c.quadraticCurveTo(x - ww * 0.3, y - hh * 0.3, x - ww * 0.9, y + hh * 0.1); c.fill();
    for (let k = 0; k < 12; k++){ const fx = (hash(u * 99 + k) - 0.5) * 1.6, r = ww * 0.012 * (1 + hash(k + v)); c.fillStyle = col(fl[k % fl.length], v); c.beginPath(); c.arc(x + fx * ww * 0.7, y - hh * (0.8 - 0.6 * fx * fx) + hh * 0.3 * hash(k + u), r, 0, 6.2832); c.fill(); }
  };
  /* a forest: a wide sweep of woods, the canopy packed close - dark under, lit tops - its edge ragged */
  const forest = (u0, u1, v0, v1) => {
    for (let r = 0; r < 6; r++){
      const v = v0 + (v1 - v0) * r / 5, y = Y(v), n = 22;
      for (let k = 0; k < n; k++){
        const u = u0 + (u1 - u0) * (k + hash(r * 50 + k) * 0.7) / n, rr = H * (0.007 + 0.022 * v) * (0.8 + 0.5 * hash(r * 9 + k));
        if (hash(r * 77 + k) < 0.25) continue;
        c.fillStyle = col('#6a606f', v); c.fillRect(X(u) - rr * 0.08, y - rr * 0.4, rr * 0.16, rr * 0.6);
        c.fillStyle = col(r % 2 ? '#426168' : '#4b6e6a', v); c.beginPath(); c.arc(X(u), y - rr * 0.6, rr, 0, 6.2832); c.fill();
        c.fillStyle = col(k % 3 ? '#629284' : '#7bb3a7', v); c.beginPath(); c.arc(X(u) - rr * 0.3, y - rr * 0.95, rr * 0.6, 0, 6.2832); c.fill();
        if (k % 5 === 0){ c.fillStyle = col('#4b6e6a', v); c.beginPath(); c.moveTo(X(u) + rr * 0.6, y); c.lineTo(X(u) + rr, y - rr * 2.6); c.lineTo(X(u) + rr * 1.4, y); c.closePath(); c.fill(); }
      }
    }
  };
  /* a mushroom grove: giant mushrooms of every size and colour, close together */
  const grove = (u0, u1, v0, v1) => {
    const caps = [['#b77594', '#f9e7ec'], ['#cd9074', '#f4ebd3'], ['#997ebb', '#ebe1f3'], ['#c78ba5', '#fcf5f5']];
    for (let k = 0; k < 22; k++){
      const v = v0 + (v1 - v0) * hash(k + 300), u = u0 + (u1 - u0) * hash(k + 301), z = H * (0.012 + 0.05 * v) * (0.5 + hash(k + 302)), [cap, dot] = caps[k % 4];
      const x = X(u), y = Y(v);
      c.fillStyle = col('#ede5d7', v); c.fillRect(x - z * 0.1, y - z * 1.6, z * 0.2, z * 1.6);
      c.fillStyle = col(cap, v); c.beginPath(); c.ellipse(x, y - z * 1.6, z * (0.7 + 0.4 * hash(k + 303)), z * 0.42, 0, Math.PI, 6.2832); c.fill();
      c.fillStyle = col(dot, v); for (let j = 0; j < 4; j++){ c.beginPath(); c.arc(x + (j - 1.5) * z * 0.32, y - z * 1.75 - (j % 2) * z * 0.1, z * 0.07, 0, 6.2832); c.fill(); }
    }
  };
  /* purple crystals sticking up out of the ground, glowing */
  const crystals = (u, v, s) => {
    const x = X(u), y = Y(v), z = H * s;
    const gl = c.createRadialGradient(x, y - z, 0, x, y - z, z * 3); gl.addColorStop(0, `rgba(220,170,255,${0.5 * (1 - Hz(v))})`); gl.addColorStop(1, 'rgba(220,170,255,0)'); c.fillStyle = gl; c.fillRect(x - z * 3, y - z * 4, z * 6, z * 6);
    for (const [ox, hh, lean] of [[0, 2.2, 0], [-0.5, 1.4, -0.3], [0.55, 1.6, 0.25], [0.25, 1, 0.1]]){ c.fillStyle = col('#a88cc9', v); c.beginPath(); c.moveTo(x + ox * z - z * 0.25, y); c.lineTo(x + ox * z + lean * z, y - hh * z); c.lineTo(x + ox * z + z * 0.25, y); c.closePath(); c.fill(); c.fillStyle = col('#e3d5f1', v); c.beginPath(); c.moveTo(x + ox * z - z * 0.1, y); c.lineTo(x + ox * z + lean * z, y - hh * z); c.lineTo(x + ox * z, y); c.closePath(); c.fill(); }
  };

  /* far to near - everything kept off the river's way */
  forest(0.74, 1.05, 0.03, 0.15);
  mound(0.1, 0.06, 0.1, '#9eb88f', '#bccfa0', ['#f3eccf', '#f3d1e2']);
  grove(-0.02, 0.28, 0.14, 0.32);
  mound(0.88, 0.26, 0.11, '#aec090', '#ced9ad', ['#f3eccf', '#d7eff1', '#ecdcb2']);
  crystals(0.36, 0.2, 0.016);
  forest(0.76, 1.1, 0.42, 0.52);
  mound(0.03, 0.64, 0.12, '#87a684', '#abc59c', ['#f3eccf', '#f3d1e2', '#d7eff1']);
  crystals(0.93, 0.5, 0.028);
  /* the river, and the lake it runs into and out of: their banks and shore first, then the water over both, so it all runs together */
  const shore = (k) => { c.beginPath(); for (let q = 0; q < 40; q++){ const a = q / 40 * 6.2832, r = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5 + 2) + 0.05 * Math.sin(a * 9); const px = x + Math.cos(a) * lw * r * k, py = y + Math.sin(a) * lh * r * k; q ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath(); };
  river(0.005, LK.v, 'banks'); river(LK.v, 1.02, 'banks');
  c.fillStyle = col('#dcd3b7', LK.v); shore(1.12); c.fill();
  river(0.005, LK.v, 'water'); river(LK.v, 1.02, 'water');
  c.fillStyle = col('#abd3db', LK.v); shore(1.0); c.fill();
  const lg = c.createLinearGradient(0, y - lh, 0, y + lh); lg.addColorStop(0, '#abd3db'); lg.addColorStop(1, '#588da1'); c.fillStyle = lg; shore(0.8); c.fill();
  c.fillStyle = 'rgba(255,255,255,.45)'; for (const [ox, oy, w] of [[-0.35, -0.2, 0.25], [0.2, 0.1, 0.18], [-0.05, 0.35, 0.12]]){ c.beginPath(); c.ellipse(x + ox * lw, y + oy * lh, lw * w, lh * 0.06, 0, 0, 6.2832); c.fill(); }
}

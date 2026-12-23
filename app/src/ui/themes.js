/* THEMES (the owner, 2026-12-11: "Perhaps the next step is to create asset 'themes'? For example, this screenshot I'm looking at could be
   a 'Spring' theme. Then we create new games, we could use existing themes?"). A theme is a named background any game draws in one line:
   its sky (code), its painted clouds, its layered land strips (ui/layered-ground.js) and the shared trees standing among them, muted so
   they sit behind the play. Each piece is a shared art slot, so swapping one picture swaps it in every game on that theme.

   drawTheme(c, W, H, name, o) draws it and returns false when its pictures aren't there (the game then draws its own code art).
   o.t: the time (the clouds drift); o.sky / o.clouds: false leaves them out (a game with its own sky and weather, Pop Party's day); o.trees: the game's own tree spots instead of the theme's ([x, h, sink, flip]: x and h shares of W
   and H, sink how far the foot is below the hilltop, share of H), [] for none.
   themeOn(name): are its pictures ready? */
import { color, alpha } from '../games/assets/palette.js';
import { aiOn, pic, drawPic, treeAt, chosen } from './art-slots.js';
import { drawLayer, ridgeAt } from './layered-ground.js';
import { sprite, vband, newCanvas } from './draw-cache.js';
import { lightLand, lightPic, litCloud, mist, DAYLIGHT } from './sunlight.js';

/* The trees on Spring's, Autumn's and Winter's rise ([x, height, sink, flip]): a grove at the left, one far off alone, a smaller grove right of the middle and one at the
   edge, in mixed sizes with open hill between (the owner, 2026-12-21: an even row "looks too planned and too evenly spaced") */
const GROVES = [[0.03, 0.2, 0.03, false], [0.1, 0.15, 0.04, true], [0.158, 0.12, 0.045, false], [0.33, 0.09, 0.045, true], [0.6, 0.14, 0.04, true], [0.668, 0.2, 0.03, false], [0.735, 0.12, 0.045, true], [0.955, 0.18, 0.035, false]];

export const THEMES = {
  /* Spring: Apple Catch's meadow (2026-12-11): a soft far ridge, the trees along one gentle rise, a plain meadow in front */
  spring: {
    sky: ['sky.clear', 'sky.horizon'],
    clouds: [['cloud-puffy', 0.25, 0.3, 0.11, 0], ['cloud-long', 0.62, 0.38, 0.045, 2], ['cloud-small', 0.84, 0.26, 0.06, 4]],
    /* [slot, bottom, height (shares of H), shift (which stretch of the strip), wide (stretched sideways)] */
    far: ['layer-far', 0.66, 0.3, 0.1, 1.5], mid: ['layer-mid', 0.8, 0.28, 0.55, 1.5], near: ['layer-near', 1.0, 0.3, 0.3, 1.5],
    tree: 'tree-green',
    trees: GROVES
  },
  /* Autumn: Spring's hills with their greens turned to fall colours (the owner, 2026-12-11: "and then an autumn theme and leaf pile will be in that
     one"; the '@autumn' copies of the strips, recoloured: straw far hills, amber middle hills, a golden meadow in front), the autumn trees muted along
     the rise. (A strip may also take a 6th and 7th entry: a palette colour laid over it and how much.) */
  autumn: {
    light: { tone: ['autumn.amber', [0.1, 0.3, 0.3]], edge: 'sky.sunGlow', cool: 'autumn.rust' },
    sky: ['sky.clear', 'sky.horizon'],
    clouds: [['cloud-puffy', 0.25, 0.3, 0.11, 0], ['cloud-long', 0.62, 0.38, 0.045, 2], ['cloud-small', 0.84, 0.26, 0.06, 4]],
    far: ['layer-far@autumn', 0.66, 0.3, 0.1, 1.5], mid: ['layer-mid@autumn', 0.8, 0.28, 0.55, 1.5], near: ['layer-near@autumn', 1.0, 0.3, 0.3, 1.5],
    tree: 'autumn-tree',
    trees: GROVES
  },
  /* Winter: the same hills under snow (the owner, 2026-12-11: "pips way home and snowman rescue are winter themes"; the '@winter' copies of the strips,
     turned white with pale blue shade), a softer winter sky, and snowy pines along the rise */
  winter: {
    light: { tone: ['sky.mid', [0, 0, 0]], edge: 'earth.snow', cool: 'dusk.deep' },
    sky: ['sky.clear', 'sky.horizon'],
    clouds: [['cloud-puffy', 0.25, 0.3, 0.11, 0], ['cloud-long', 0.62, 0.38, 0.045, 2], ['cloud-small', 0.84, 0.26, 0.06, 4]],
    far: ['layer-far@winter', 0.66, 0.3, 0.1, 1.5, 'sky.mid', 0.3], mid: ['layer-mid@winter', 0.8, 0.28, 0.55, 1.5], near: ['layer-near@winter', 1.0, 0.3, 0.3, 1.5],
    tree: 'pine-snow',
    trees: GROVES
  },
  /* Summer: Keep It Up's beach (the owner, 2026-12-11: "next we need a summer theme and keep it up can be in that one"): the beach sky, the same
     painted clouds, a calm sea from the horizon (0.54) and the sand from the shore (0.7); no trees (the palms were out of place, the owner) */
  summer: {
    light: { tone: ['sky.mid', [0, 0, 0]], folds: false, edge: 'sky.sun', glow: 'earth.snow', cool: 'earth.clay' },
    sky: ['sky.clear', 'beach.skyLow'],
    clouds: [['cloud-puffy', 0.14, 0.24, 0.1, 0], ['cloud-long', 0.6, 0.34, 0.04, 2], ['cloud-small', 0.4, 0.14, 0.05, 4]],
    far: null, mid: ['layer-sea', 0.77, 0.23, 0, 1.2], near: ['layer-sand', 1.0, 0.32, 0.2, 1.2],
    tree: null, trees: []
  },
  /* Outer World (the owner, 2026-12-13: "only combine pterry flight and Dino valley as 'outer world' theme", meaning Dino Valley with Strange Planet; mock-up
     OK'd): one faraway place for Lost Alien Ship, Last Known Position and Pterry Flight. Its side-on set is Strange Planet's (below); Dino Valley's eggs,
     mossy rocks and volcanoes join it as pieces, and Pterry Flight's 3D wears its far hills, planet and mushroom trees (games/ptero-flight/sky-3d.js).
     Strange Planet: Lost Alien Ship and Last Known Position (the owner, 2026-12-12: "I want it to still look familiar to earth, but it has a bit of an alien/dino feel to it. Think of it being
     like Dino valley + alien creatures + robots + alien plants"; strange-planet-v2 batch, hills set 1): Spring's hill shapes as a prehistoric valley with gentle volcanoes and mushroom-tree
     ridges, a pale ringed planet in the day sky, a cloud with a tiny pterosaur, and the coral mushroom trees muted along the rise. Its creatures, robot and plants are separate pieces
     ('alien-critter-1..3', 'friendly-robot', 'dino-long', 'dino-round', 'rock-dino', 'giant-fern', 'alien-plant') a game places itself. */
  outer: {
    light: { tone: ['sky.mid', [0, 0, 0]], edge: 'sky.sunGlow', cool: 'dusk.deep' },
    sky: ['sky.clear', 'sky.horizon'],
    clouds: [['planet-day', 0.8, 0.17, 0.16, 1], ['cloud-dino', 0.3, 0.24, 0.07, 0], ['cloud-small', 0.58, 0.32, 0.05, 3]],
    far: ['layer-far@planet', 0.66, 0.3, 0.1, 1.5], mid: ['layer-mid@planet', 0.8, 0.28, 0.55, 1.5], near: ['layer-near@planet', 1.0, 0.3, 0.3, 1.5],
    tree: 'mushroom-tree',
    trees: [[0.08, 0.2, 0.035, false], [0.33, 0.15, 0.04, true], [0.62, 0.19, 0.035, false], [0.9, 0.17, 0.04, true]]
  }
};
/* PLACES: a theme's own hills made into a different place for one game, so the Spring games don't all look alike (the owner, 2026-12-21: "All the
   spring games are start to look too similar"; he picked these, all outdoors): a sky at its own hour, the hills tinted to match, its own trees, and one
   or two shared pieces that say where it is. Drawn by name like a theme: drawTheme(c, W, H, 'farm'), or new Scene({ place: 'farm' }).
   tint(col, [far, mid, near]): a palette colour laid over the hills, and how much of it. haze: [colour, how much] over the trees. stars: how many.
   props: [slot, x (share of W), foot, height (shares of H), flip], standing on the meadow; 'cottage' is the house front with its roof on. */
const S = THEMES.spring, tint = (col, amt) => Object.fromEntries(['far', 'mid', 'near'].map((k, i) => [k, [...S[k], col, amt[i]]]));
const PLACES = {
  /* Apple Catch: the orchard at noon */
  orchard: { ...S, sky: ['fav.sky', 'beach.skyLow'] },
  /* Save the Harvest: a farm late in the afternoon (its house clear of the big tree and the goal bar) */
  farm: { ...S, light: { tone: ['meadow.sunny', [0.1, 0.3, 0.4]], edge: 'sky.sunGlow' }, sky: ['earth.peach', 'sky.sun'], ...tint('touch.sunflower', [0.4, 0.38, 0.2]),
    trees: [[0.03, 0.2, 0.03, false]],
    props: [['cottage', 0.78, 0.72, 0.17], ...[0, 1, 2, 3, 4, 5, 6, 7].map(k => ['fence-panel', 0.07 + k * 0.125, 0.76, 0.081])] },
  /* Garden Grow: a hill of blossom bushes at sunrise (none behind the goal bar) */
  blossom: { ...S, light: { tone: ['meadow.sunny', [0.1, 0.35, 0.45]] }, sky: ['dusk.rose', 'sky.sun'], ...tint('touch.sunflower', [0.22, 0.14, 0.06]), trees: [],
    props: [['blossom-bush', 0.07, 0.72, 0.17], ['blossom-bush', 0.19, 0.69, 0.1, true], ['blossom-bush', 0.64, 0.69, 0.09], ['blossom-bush', 0.84, 0.73, 0.18, true]] },
  /* Sleepy Bear: bedtime under the moon */
  bedtime: { ...S, light: { tone: ['night.hills', [0.4, 0.45, 0.6]], edge: 'shade.light', glow: 'shade.light', cool: 'night.sky', mist: 'night.dusk' }, sky: ['night.sky', 'night.dusk'], clouds: [['moon', 0.76, 0.17, 0.17, 0]], stars: 40, ...tint('night.hills', [0.75, 0.62, 0.5]), haze: ['night.hills', 0.7],
    trees: [[0.03, 0.2, 0.03, false], [0.1, 0.15, 0.04, true], [0.955, 0.18, 0.035, false]] },
  /* Stack It High: a hilltop at sunset, the sun going down beside the tower behind low hills (the trees clear of the spare blocks) */
  hilltop: { ...S, light: { tone: ['meadow.sunny', [0, 0.15, 0.25]], edge: 'earth.peach', glow: 'earth.peach', cool: 'dusk.deep', mist: 'dusk.rose' }, sky: ['dusk.deep', 'dusk.rose'], clouds: [['sun', 0.68, 0.66, 0.24, 0], ['cloud-puffy', 0.16, 0.42, 0.1, 0], ['cloud-long', 0.8, 0.5, 0.045, 2]],
    far: ['layer-far', 0.88, 0.24, 0.1, 1.5, 'dusk.deep', 0.3], mid: ['layer-mid', 0.96, 0.2, 0.55, 1.5, 'dusk.deep', 0.22], near: ['layer-near', 1, 0.42, 0.3, 1.5, 'earth.peach', 0.12],
    trees: [[0.36, 0.12, 0.03, false], [0.405, 0.085, 0.04, true]] },
  /* Move Train: a grassy shore, a rowing boat out on the sea */
  seaside: { ...S, light: { tone: ['meadow.sunny', [0, 0, 0.5]], folds: false, glow: 'earth.snow' }, sky: ['sky.clear', 'beach.skyLow'], far: null, mid: ['layer-sea', 0.72, 0.22, 0, 1.2], near: ['layer-near', 0.74, 0.3, 0.3, 1.5], tree: null, props: [['boat', 0.2, 0.57, 0.05]] },
  /* Mirror Me: an evening show, the first stars out */
  evening: { ...S, light: { tone: ['meadow.sunny', [0, 0.1, 0.15]], edge: 'dusk.rose', glow: 'dusk.rose', cool: 'night.sky', mist: 'dusk.rose' }, sky: ['night.dusk', 'dusk.rose'], clouds: [], stars: 24, ...tint('dusk.deep', [0.45, 0.45, 0.4]), haze: ['dusk.deep', 0.5] }
};
const themeOf = (name) => THEMES[name] || PLACES[name];
const needs = (th) => [th.far, th.mid, th.near].filter(Boolean).map(l => l[0]).concat(th.tree ? [th.tree] : [], (th.props || []).map(p => p[0] === 'cottage' ? 'house-front' : p[0]));
/* the height below which the theme's land is opaque (the first strip's bottom): a sky behind it need not be painted past that */
export const fullBelow = (name, H) => (themeOf(name).far || themeOf(name).mid)[1] * H;
/* every picture the theme draws, its clouds and its wide trees too (to load: art-slots.js loadArt) */
export const themeArt = (name) => { const th = themeOf(name); return [...needs(th), ...th.clouds.map(c => c[0]), th.tree + '-wide'].filter(chosen); };
export const themeOn = (name) => !!themeOf(name) && needs(themeOf(name)).every(id => aiOn(id));

/* how a background tree is muted: `grey` of its colour taken out, then `haze` of the sky's horizon colour laid over it */
export const MUTE = { grey: 0, haze: 0.08 };
const muted = new Map();
function mutedOf(im, [haze, amt] = ['sky.horizon', MUTE.haze], flip = false){
  let mine = muted.get(im); if (!mine) muted.set(im, mine = {});
  const key = haze + flip; let cv = mine[key];
  if (!cv){
    cv = newCanvas(im.width, im.height); if (!cv) return null;
    const g = cv.getContext && cv.getContext('2d'); if (!g) return null;
    const paint = () => { g.save(); if (flip){ g.translate(cv.width, 0); g.scale(-1, 1); } g.drawImage(im, 0, 0); g.restore(); };   /* (turned round first, so the light always falls from the left) */
    paint();
    g.globalCompositeOperation = 'saturation'; g.globalAlpha = MUTE.grey; g.fillStyle = color('sky.horizon'); g.fillRect(0, 0, cv.width, cv.height);
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = amt; g.fillStyle = color(haze); g.fillRect(0, 0, cv.width, cv.height);
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; paint();
    lightPic(g, cv.width, cv.height, alpha('meadow.sunlit', 0.28), alpha('meadow.shade', 0.5));
    mine[key] = cv;
  }
  return cv;
}
const strip = (c, W, H, [id, bottom, h, shift, wide, tint, amt]) => drawLayer(c, W, H, id, bottom, h, { shift, wide, tint: tint && color(tint), amt });
/* the same strip with the sun on it (k: 0 far, 1 middle, 2 front) */
const lit = (c, W, H, k, s, light) => lightLand(c, W, H, k, g => strip(g, W, H, s), x => ridgeAt(s[0], W, H, x, s[1], s[2], { shift: s[3], wide: s[4] }), light);

function prop(c, W, H, [id, x, foot, h, flip]){
  if (id !== 'cottage'){ drawPic(c, id, x * W, (foot - h / 2) * H, h * H, { flip }); return; }
  const front = pic('house-front'), roof = pic('house-roof'), fh = h * H * 0.6, w = fh * front.width / front.height, X = x * W, eave = foot * H - fh;
  c.drawImage(front, X - w / 2, eave, w, fh);
  if (!roof) return;
  c.save(); c.beginPath(); c.moveTo(X - w * 0.56, eave + fh * 0.04); c.lineTo(X - w * 0.42, eave - h * H * 0.4); c.lineTo(X + w * 0.42, eave - h * H * 0.4); c.lineTo(X + w * 0.56, eave + fh * 0.04); c.closePath(); c.clip();
  const s = h * H * 0.5; for (let rx = X - w * 0.56; rx < X + w * 0.56; rx += s) c.drawImage(roof, rx, eave - h * H * 0.42, s, s);
  c.restore();
}
export function drawTheme(c, W, H, name, o = {}){
  const th = themeOf(name); if (!th || !themeOn(name)) return false;
  const t = o.t || 0;
  if (o.sky !== false){
    /* (a gradient over the screen: baked once into a strip, ui/draw-cache.js vband; only down to where the first strip's bottom fill takes over, the land is opaque below that; all of it with a moving camera or no land) */
    const stops = [[0, color(th.sky[0])], [1, color(th.sky[1])]], to = o.cam || o.strips === false ? H : fullBelow(name, H);
    if (!vband(c, 0, 0, W, to, 0, H * 0.62, stops)){
      const g = c.createLinearGradient(0, 0, 0, H * 0.62);
      for (const [k, col] of stops) g.addColorStop(k, col);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
  }
  /* o.cam(c, near): a 2.5D camera (Pop Party 2.5D): moves the canvas for a layer as near as `near` (0 the sky, 1 the stage) before it is drawn, so the layers slide past each other */
  const at = (near, draw) => { if (!o.cam) return draw(); c.save(); o.cam(c, near); draw(); c.restore(); };
  for (let i = 0; i < (th.stars || 0); i++){   /* (scattered over the upper half, twinkling slowly) */
    c.fillStyle = alpha('night.star', 0.35 + 0.25 * Math.sin(t + i));
    c.beginPath(); c.arc(i * 0.618 % 1 * W, i * 0.377 % 0.5 * H, (1.2 + i % 3) * H / 1080, 0, 7); c.fill();
  }
  if (o.clouds !== false) at(0.05, () => { for (const [id, x, y, h, ph] of th.clouds){
    const im = pic(id), cx = W * x + Math.sin(t * 0.04 + ph) * W * 0.02, w = H * h * im.width / im.height;
    c.drawImage(id.startsWith('cloud') ? litCloud(im) : im, cx - w / 2, H * (y - h / 2), w, H * h);
  } });
  if (o.strips === false) return true;   /* just the sky and its clouds (a game drawing its own ground) */
  if (th.far) at(0.25, () => strip(c, W, H, th.far));
  /* the trees stand along a strip's hilltops (the middle one unless the theme says), their feet a little below: muted and behind it (Spring's), or
     bright and in front of the last strip (a beach's palms, say) */
  const trees = (c) => {
    const on = th[th.treesOn || 'mid'], [sid, sb, sh, ss, sw] = on;
    for (const [i, [x, h, sink, flip]] of (o.trees || th.trees).entries()){
      const id = treeAt(th.tree, i), tree = pic(id), mt = !th.bright && tree && mutedOf(tree, th.haze, flip);
      const tH = h * H, tW = tH * tree.width / tree.height, cx = x * W;
      const foot = ridgeAt(sid, W, H, cx, sb, sh, { shift: ss, wide: sw }) + sink * 0.7 * H;
      if (!mt){ drawPic(c, id, cx, foot - tH / 2, tH, { flip }); continue; }
      c.drawImage(mt, cx - tW / 2, foot - tH, tW, tH);
    }
  };
  const land = (g) => {
    if (th.far){ lit(g, W, H, 0, th.far, th.light); mist(g, W, ridgeAt(th.mid[0], W, H, W / 2, th.mid[1], th.mid[2], { shift: th.mid[3], wide: th.mid[4] }) + H * 0.05, H * 0.14, th.light); }
    if (th.tree && !th.bright) trees(g);
    lit(g, W, H, 1, th.mid, th.light);
    lit(g, W, H, 2, th.near, th.light);
    if (th.tree && th.bright) trees(g);
    for (const p of th.props || []) prop(g, W, H, p);
  };
  /* The land does not move (unless a 2.5D camera moves it): painted once at the screen's own pixels and laid down whole (ui/draw-cache.js),
     the clouds above drifting behind it as before. The key holds all that changes the picture: the theme, the size, the trees and which
     paintings have loaded. */
  if (!o.cam && drawLand(c, W, H, name, o.trees, th, land)) return true;
  if (th.far) at(0.25, () => strip(c, W, H, th.far));
  if (th.tree && !th.bright) at(0.45, () => trees(c));
  at(0.5, () => strip(c, W, H, th.mid));
  at(0.75, () => strip(c, W, H, th.near));
  if (th.tree && th.bright) at(0.8, () => trees(c));
  return true;
}
const treesKey = new WeakMap();
function drawLand(c, W, H, name, trees, th, land){
  if (!c.drawImage || !c.getTransform) return false;
  const tr = c.getTransform();
  if (tr.b || tr.c || !(tr.a > 0) || Math.abs(tr.a - tr.d) > 1e-6) return false;      /* (turned or squashed: drawn the long way) */
  const k = tr.a, pw = Math.round(W * k), ph = Math.round(H * k);
  let tk = 'd'; if (trees){ tk = treesKey.get(trees); if (!tk){ tk = JSON.stringify(trees); treesKey.set(trees, tk); } }
  const pics = [...needs(th), th.tree + '-wide'].map(id => { const im = pic(id); return im && im.width ? (im.src || id) : '-'; }).join(',');
  const s = sprite(`theme|${name}|${pw}x${ph}|${tk}|${pics}`, pw, ph, (g) => { g.scale(k, k); land(g); });
  if (!s) return false;
  c.drawImage(s, 0, 0, W, H);
  return true;
}

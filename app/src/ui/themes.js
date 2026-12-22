/* THEMES (the owner, 2026-12-11: "Perhaps the next step is to create asset 'themes'? For example, this screenshot I'm looking at could be
   a 'Spring' theme. Then we create new games, we could use existing themes?"). A theme is a named background any game draws in one line:
   its sky (code), its painted clouds, its layered land strips (ui/layered-ground.js) and the shared trees standing among them, muted so
   they sit behind the play. Each piece is a shared art slot, so swapping one picture swaps it in every game on that theme.

   drawTheme(c, W, H, name, o) draws it and returns false when its pictures aren't there (the game then draws its own code art).
   o.t: the time (the clouds drift); o.sky / o.clouds: false leaves them out (a game with its own sky and weather, Pop Party's day); o.trees: the game's own tree spots instead of the theme's ([x, h, sink, flip]: x and h shares of W
   and H, sink how far the foot is below the hilltop, share of H), [] for none.
   themeOn(name): are its pictures ready? */
import { color } from '../games/assets/palette.js';
import { aiOn, pic, drawPic, treeAt } from './art-slots.js';
import { drawLayer, ridgeAt } from './layered-ground.js';
import { sprite, vband, newCanvas } from './draw-cache.js';

/* The trees on Spring's, Autumn's and Winter's rise ([x, height, sink, flip]): a grove at the left, one far off alone, a smaller grove right of the middle and one at the
   edge, in mixed sizes with open hill between (the owner, 2026-12-21: an even row "looks too planned and too evenly spaced") */
const GROVES = [[0.03, 0.2, 0.03, false], [0.1, 0.15, 0.04, true], [0.158, 0.12, 0.045, false], [0.33, 0.09, 0.045, true], [0.6, 0.14, 0.04, true], [0.668, 0.2, 0.03, false], [0.735, 0.12, 0.045, true], [0.955, 0.18, 0.035, false]];

export const THEMES = {
  /* Spring: Apple Catch's meadow (2026-12-11): a soft far ridge, the trees along one gentle rise, a plain meadow in front */
  spring: {
    sky: ['sky.high', 'sky.horizon'],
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
    sky: ['sky.high', 'sky.horizon'],
    clouds: [['cloud-puffy', 0.25, 0.3, 0.11, 0], ['cloud-long', 0.62, 0.38, 0.045, 2], ['cloud-small', 0.84, 0.26, 0.06, 4]],
    far: ['layer-far@autumn', 0.66, 0.3, 0.1, 1.5], mid: ['layer-mid@autumn', 0.8, 0.28, 0.55, 1.5], near: ['layer-near@autumn', 1.0, 0.3, 0.3, 1.5],
    tree: 'autumn-tree',
    trees: GROVES
  },
  /* Winter: the same hills under snow (the owner, 2026-12-11: "pips way home and snowman rescue are winter themes"; the '@winter' copies of the strips,
     turned white with pale blue shade), a softer winter sky, and snowy pines along the rise */
  winter: {
    sky: ['sky.mid', 'sky.horizon'],
    clouds: [['cloud-puffy', 0.25, 0.3, 0.11, 0], ['cloud-long', 0.62, 0.38, 0.045, 2], ['cloud-small', 0.84, 0.26, 0.06, 4]],
    far: ['layer-far@winter', 0.66, 0.3, 0.1, 1.5, 'sky.mid', 0.3], mid: ['layer-mid@winter', 0.8, 0.28, 0.55, 1.5], near: ['layer-near@winter', 1.0, 0.3, 0.3, 1.5],
    tree: 'pine-snow',
    trees: GROVES
  },
  /* Summer: Keep It Up's beach (the owner, 2026-12-11: "next we need a summer theme and keep it up can be in that one"): the beach sky, the same
     painted clouds, a calm sea from the horizon (0.54) and the sand from the shore (0.7); no trees (the palms were out of place, the owner) */
  summer: {
    sky: ['beach.sky', 'beach.skyLow'],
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
    sky: ['sky.high', 'sky.horizon'],
    clouds: [['planet-day', 0.8, 0.17, 0.16, 1], ['cloud-dino', 0.3, 0.24, 0.07, 0], ['cloud-small', 0.58, 0.32, 0.05, 3]],
    far: ['layer-far@planet', 0.66, 0.3, 0.1, 1.5], mid: ['layer-mid@planet', 0.8, 0.28, 0.55, 1.5], near: ['layer-near@planet', 1.0, 0.3, 0.3, 1.5],
    tree: 'mushroom-tree',
    trees: [[0.08, 0.2, 0.035, false], [0.33, 0.15, 0.04, true], [0.62, 0.19, 0.035, false], [0.9, 0.17, 0.04, true]]
  }
};
/* PLACES: a theme made into a different place for one game, so the Spring games don't all look alike (the owner, 2026-12-21: "All the spring games are
   start to look too similar"). Drawn by name like a theme: drawTheme(c, W, H, 'orchard'). */
const PLACES = {
  orchard: { ...THEMES.spring, sky: ['fav.sky', 'beach.skyLow'] }   /* Apple Catch: a bright noon */
};
const themeOf = (name) => THEMES[name] || PLACES[name];
const needs = (th) => [th.far, th.mid, th.near].filter(Boolean).map(l => l[0]).concat(th.tree ? [th.tree] : []);
/* the height below which the theme's land is opaque (the first strip's bottom): a sky behind it need not be painted past that */
export const fullBelow = (name, H) => (themeOf(name).far || themeOf(name).mid)[1] * H;
export const themeOn = (name) => !!themeOf(name) && needs(themeOf(name)).every(id => aiOn(id));

/* how a background tree is muted: `grey` of its colour taken out, then `haze` of the sky's horizon colour laid over it */
export const MUTE = { grey: 0.45, haze: 0.35 };
const muted = new Map();
function mutedOf(im){
  let cv = muted.get(im);
  if (!cv){
    cv = newCanvas(im.width, im.height); if (!cv) return null;
    const g = cv.getContext && cv.getContext('2d'); if (!g) return null;
    g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'saturation'; g.globalAlpha = MUTE.grey; g.fillStyle = color('sky.horizon'); g.fillRect(0, 0, cv.width, cv.height);
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = MUTE.haze; g.fillStyle = color('sky.horizon'); g.fillRect(0, 0, cv.width, cv.height);
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0);
    muted.set(im, cv);
  }
  return cv;
}
const strip = (c, W, H, [id, bottom, h, shift, wide, tint, amt]) => drawLayer(c, W, H, id, bottom, h, { shift, wide, tint: tint && color(tint), amt });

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
  if (o.clouds !== false) at(0.05, () => { for (const [id, x, y, h, ph] of th.clouds) drawPic(c, id, W * x + Math.sin(t * 0.04 + ph) * W * 0.02, H * y, H * h); });
  if (o.strips === false) return true;   /* just the sky and its clouds (a game drawing its own ground) */
  if (th.far) at(0.25, () => strip(c, W, H, th.far));
  /* the trees stand along a strip's hilltops (the middle one unless the theme says), their feet a little below: muted and behind it (Spring's), or
     bright and in front of the last strip (a beach's palms, say) */
  const trees = (c) => {
    const on = th[th.treesOn || 'mid'], [sid, sb, sh, ss, sw] = on;
    for (const [i, [x, h, sink, flip]] of (o.trees || th.trees).entries()){
      const id = treeAt(th.tree, i), tree = pic(id), mt = !th.bright && tree && mutedOf(tree);
      const tH = h * H, tW = tH * tree.width / tree.height, cx = x * W;
      const foot = ridgeAt(sid, W, H, cx, sb, sh, { shift: ss, wide: sw }) + sink * 0.7 * H;
      if (!mt){ drawPic(c, id, cx, foot - tH / 2, tH, { flip }); continue; }
      c.save(); c.translate(cx, foot - tH / 2); if (flip) c.scale(-1, 1); c.drawImage(mt, -tW / 2, -tH / 2, tW, tH); c.restore();
    }
  };
  const land = (g) => {
    if (th.far) strip(g, W, H, th.far);
    if (th.tree && !th.bright) trees(g);
    strip(g, W, H, th.mid);
    strip(g, W, H, th.near);
    if (th.tree && th.bright) trees(g);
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

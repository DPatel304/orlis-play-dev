/* Ninja Course's pictures, seen side-on, one picture that every runner shares: up from the grass through one world after another (WORLDS below; 0270) on decks joined by rope bridges, with holes to
   leap over, ninja stars to duck, ropes and vines to swing on, flags and slides. What stands where is the endless trail's (track.js); the drawers of the things themselves are art.js; the runner is
   the three-quarter cube character (figure-side.js).

   The look keeps the 2D kit's rules (0038, 0041, 0069, 0074): palette by name only, a thin ink edge on the characters only, the players the boldest things, the obstacles in the object colours (0078)
   and wood. Nothing can be fallen off: every gap has a net under it. Everything that repeats is baked once and copied (docs/draw-speed.md); the moving things are a few shapes each.

   A runner is RUNNER x k tall, the walkway runs at 0.72 of the height, and k (ZOOM) is how near the camera is: 0.6 for one runner, 0.55 for two to four (0178: big enough on a TV). */
import { PLAYER_COLORS, awaySign, unseen, color, alpha, sprite, crew, body, CUBO, themeOn, drawLayer, THEMES, drawPic, drawSun, clamp, sfx } from '../../../kit/index.js';
import { drawSide } from './figure-side.js';
import * as A from './art.js';
import { HOLD } from './track.js';
/* where the sun is across the sky (a share of the width): right of the middle, between the hint words and the clock, so it is never behind the badges in the corner */
const SUN_X = 0.74;

export const PXU = 760;               /* pixels for each u of the course, at the one-player scale: how fast the ground rushes by (420 until 2026-12-08, 600 until 0221's faster run) */
export const RUNNER = 285;            /* the runner's size S (it stands 0.875 S tall) */
const ZOOM = { one: 0.6, pack: 0.55 }, GROUND_Y = 0.72;
const TAU = Math.PI * 2;
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const PR = (name, c, f) => f();      /* (a part of a lane, named: the draw profile of tools/draw-bench.mjs --profile reads the callers by line) */

/* a picture baked once under `key` (w x h, with the anchor (ox, oy) where the drawing's own origin goes) and copied to (x, y); with no canvas to bake on, it is drawn directly */
function blit(c, key, w, h, ox, oy, x, y, paint){
  const s = sprite(key, w, h, (g) => { g.translate(ox, oy); paint(g); });
  if (s) c.drawImage(s, Math.round(x - ox), Math.round(y - oy));
  else { c.save(); c.translate(x, y); paint(c); c.restore(); }
}
/* the picture's own measures: every size is in the 1920 x 1080 picture's pixels times k; u is how big the real picture is next to that one */
function metrics(G, W, H){
  const u = H / 1080, zoom = G.kShare || (G.seatList().length === 1 ? ZOOM.one : ZOOM.pack), k = zoom * u, gy = Math.round(H * (G.gyShare || GROUND_Y));
  const kv = Math.min(zoom, (gy / u - 14) / 380) * u;             /* the backdrop's vertical scale */
  return { k, u, gy, kv, S: RUNNER * k, px: PXU * k, w: W, h: H, y0: 0, y1: H };
}
const LEVEL = 150;                    /* one level of the walkway up, in pixels at k 1 */

/* ---------- the camera: one picture for everyone (0127) ---------- */
/* The camera rides with the runners: the front one stands LEAD_X across the screen (further over for each friend behind). When the run is over it
   pans slowly back, the whole scene with it, until everyone is in the middle for the cheer.
   Up and down it follows the walkway a little behind, looking a little ahead. */
const LEAD_X = 0.28, MORE_X = 0.062, PAN = 105;   /* (PAN: pixels a second in the 1920 x 1080 picture) */
function camera(G, dt = 0){
  const at = (x) => G.track.levelAt(x);
  let h = 0.35 * (at(G.x) + at(G.tail)) + 0.3 * at(G.x + 2);
  const more = G.seatList().length - 1, cam = G._cam || (G._cam = { h, back: 0 });
  cam.A = G.sxShare || LEAD_X + MORE_X * more;
  if (G.endT != null) cam.back = Math.min(1920 * Math.max(0, 0.5 + 0.04 * more - cam.A), cam.back + PAN * dt);
  const { k, px } = metrics(G, 1920, 1080);
  cam.x = G.x - cam.back / px;
  /* (somebody who fell between the walls stands far below his friends: low enough to have him in the picture too) */
  if (G.endT != null) for (const i of G.seatList()){ const s = G.track.segAt(G.R[i].at); if (s.kind === 'wall') h = Math.min(h, at(s.x0) + 0.2 * 1080 / (LEVEL * k)); }
  cam.h += (h - cam.h) * Math.min(1, dt * 6);
  return cam;
}
/* where seat i stands in the pack (0 the furthest back): a step down the picture for each, so four on one walkway are not one on top of another */
const depthOf = (G, i) => { const s = G.seatList(), n = s.length; return n > 1 ? (s.indexOf(i) - (n - 1) / 2) : 0; };
const DEPTH = 18;                    /* (pixels at k 1) */
/* where runner i's feet are in the 1920 x 1080 picture (the game's effects: a puff, confetti) */
function screenOf(G, i){
  const cam = G._cam || camera(G), { k, gy, px } = metrics(G, 1920, 1080), at = G.R[i].at;
  return { sx: 1920 * cam.A + (at - cam.x) * px, gy: gy - (G.track.levelAt(at) - cam.h) * LEVEL * k + depthOf(G, i) * DEPTH * k, k };
}

/* ---------- the backdrop: from the grass up into giant trees (0270) ---------- */
/* Everything stands at its own height (level 0 is the grass), so the grass and its bushes sink out of the picture as the trail climbs, and the leaves grow thicker. */
const TRUNK = 480;                    /* a trail tree's width at k 1: about a deck's own; its top is never seen */
const GARDEN = [['blossom-bush', 170], ['hedge-clump', 120], ['blossom-bush', 210], ['mossy-rock', 90], ['blossom-bush', 150], ['reeds', 170], ['hedge-clump', 140]];
/* THE WORLDS (0270), one after the other (track.js says when); the last has no end. The far things fade from one to the next, the trail's own come with the trail. What is left out is 0.
     sky: top and bottom, or `pic` over it; sun: how low it is (0 to 1); air: the small clouds; woods: the forest and the hills; banks: the cloud banks below; stars: the moon and stars; land: the cube planet's
     own hills; tree: the painted tree whose leaves they wear; without one, `under` is what the decks rest on, and `friend` who floats there; tones: the forest's two rows; deep: the shade far below */
const GREEN = { sun: 0, air: 1, woods: 1, tree: 'tree-green-wide', tones: ['spring.far', 'spring.ridge'], deep: 'meadow.shade' };
const SPACE = { sky: ['space.deep', 'space.glow'], pic: 'planet-sky', dark: 1, under: ['planet-boulder', 330, 620, 200], deep: 'space.deep' };
const WORLDS = [
  { ...GREEN, sky: ['sky.clear', 'sky.horizon'] },
  { ...GREEN, sky: ['sky.high', 'meadow.haze'], sun: 0.1 },
  { ...GREEN, sky: ['dusk.rose', 'sky.sunGlow'], sun: 0.7, deep: 'autumn.rust', tree: 'autumn-tree-wide', tones: ['earth.peach', 'earth.clay'] },
  { sky: ['sky.clear', 'sky.bright'], sun: 0.2, air: 1, banks: 1, under: ['cloud-puffy', 520, 1500, 170], friend: 'sky-jelly', deep: 'sky.bright' },
  { sky: ['night.farHills', 'night.dusk'], dark: 1, air: 1, banks: 0.85, stars: 1, under: ['cloud-puffy', 520, 1500, 170, 0.72], friend: 'sky-jelly', deep: 'night.hills' },
  { ...SPACE, friend: 'zubu-front' },
  { ...SPACE, land: 1, under: null, friend: 'zubu-front' }
];
const worldOf = (n) => WORLDS[Math.min(n, WORLDS.length - 1)], worldAt = (G, x) => worldOf(G.track.worldAt(x));
/* the forest behind: rows of trunks, the furthest first: [share of the walkway's speed, px between two, width, how much of its colour lies over the leaves] */
const FOREST = [[0.18, 420, 80, 0.62], [0.4, 760, 170, 0.4]];
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };
/* a clump of leaves about h tall round (x, y): the crown of a painted tree, baked in a few sizes, `haze` ([colour, how much]) over it */
function leaves(c, tree, x, y, h, flip, haze){
  h = Math.max(20, Math.round(h / 30) * 30); if (!themeOn('spring')) return;
  blit(c, `nc:leaves:${tree}:${h}:${flip}:${haze}`, Math.ceil(1.24 * h), h, 0.62 * h, h / 2, x, y, (g) => {
    drawPic(g, tree, 0, 0.31 * h, 1.62 * h, { flip });
    if (haze){ g.globalCompositeOperation = 'source-atop'; g.fillStyle = alpha(...haze); g.fillRect(-h, -h, 2 * h, 2 * h); }
  });
}
function backdrop(c, G, M, cam, t){
  const { w: W, h: H, gy, kv, k } = M, X = M.X, up = cam.h, lv = LEVEL * k, ground = gy + up * lv, gr = G.track;
  const at = G.track.worldAt(cam.x + 0.8, 4), n0 = Math.floor(at), turn = at - n0, now = worldOf(n0), next = worldOf(n0 + 1), mix = (f) => (now[f] || 0) + ((next[f] || 0) - (now[f] || 0)) * turn;
  const faded = (a, f) => { if (a <= 0) return; c.save(); c.globalAlpha *= a; f(); c.restore(); };
  PR('sky', c, () => { for (const [world, a] of [[now, 1], [next, turn]]) faded(a, () => blit(c, `nc:sky:${world.sky}:${themeOn('spring')}:${Math.round(W)}x${Math.round(H)}`, W, H, 0, 0, 0, 0, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, color(world.sky[0])); gr.addColorStop(0.8, color(world.sky[1])); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (world.pic) return drawPic(g, world.pic, W / 2, H / 2, H, { w: W });
    if (!world.dark) return A.warmLight(g, W, H, SUN_X * W, 150);
    g.fillStyle = color('night.star'); for (let q = 0; q < 130; q++){ g.globalAlpha = 0.4 + 0.6 * hash(q + 0.3); g.beginPath(); g.arc(W * hash(q), H * 0.8 * hash(q + 0.7), (1.5 + 3 * hash(q + 0.9) ** 3) * M.u, 0, TAU); g.fill(); }
  })); });
  PR('sun', c, () => {
    faded(1 - mix('dark'), () => { c.translate(SUN_X * W, (90 + 420 * mix('sun')) * M.u); drawSun(c, (52 + 40 * Math.min(1, mix('sun'))) * kv, { spin: t * 0.08 }); });
    faded(mix('stars'), () => drawPic(c, 'moon', 0.6 * W, 190 * M.u, 210 * kv));
  });
  /* the cube planet, far off in space and coming nearer */
  if (n0 === 5){ const h = H * (0.07 + 0.38 * gr.through(cam.x) ** 1.5) * (1 + turn); PR('cube', c, () => faded(1 - turn, () => drawPic(c, 'cube-planet', 0.47 * W, 0.34 * H, h, { rot: 0.12 * Math.sin(t * 0.15) }))); }
  const span = W + 500;
  PR('clouds', c, () => faded(mix('air'), () => THEMES.spring.clouds.forEach(([id], q) => drawPic(c, id, (((0.3 + 0.31 * q) * W + t * (5 + q) - cam.x * M.px * 0.04) % span + span) % span - 250, H * (0.24 - 0.05 * (q % 2)) + Math.min(90, up * 3) * M.u, (90 + 15 * q) * kv))));
  /* the hills, sinking slowly */
  const hills = (id, bottom, h, par, lit) => drawLayer(c, W, 1, id, bottom, h, { wide: 1.5, shift: cam.x * M.px * par / (h * 12) + 0.3, lit });
  PR('hills', c, () => faded(mix('woods'), () => { const low = up * lv * 0.12; hills('layer-far', gy - 170 * kv + low, 300 * kv, 0.08, 0.15); const floor = gy - 60 * kv + low * 1.5; hills('layer-mid', floor, 280 * kv, 0.14, 0.5); c.fillStyle = color('spring.hill'); c.fillRect(0, floor - 1, W, H - floor + 1); }));
  PR('forest', c, () => faded(mix('woods'), () => FOREST.forEach(([par, gap, wide, haze], row) => {
    const step = gap * kv, at = cam.x * M.px * par, foot = gy - 60 * kv + up * lv * par;
    for (let j = Math.floor(at / step) - 1; j * step - at < W + step; j++){
      const x = (j + 0.5 * hash(j + par)) * step - at, w = wide * kv * (0.8 + 0.4 * hash(j * 3 + par));
      /* (one tree after another turns to the next world's colours) */
      const world = next.woods && (hash(j * 11 + par) < turn || !now.woods) ? next : now, tone = world.tones[row];
      /* (a rounded foot in a little shade, for when the trail climbs and it can be seen) */
      if (foot < H){ c.fillStyle = alpha('meadow.deep', 0.18); c.beginPath(); c.ellipse(x, foot, w * 0.95, w * 0.2, 0, 0, TAU); c.fill(); c.fillStyle = color(tone); c.beginPath(); c.ellipse(x, foot - 1, w / 2, w * 0.16, 0, 0, TAU); c.fill(); }
      c.fillStyle = color(tone); c.fillRect(x - w / 2, 0, w, Math.min(H, foot)); c.fillStyle = alpha('meadow.deep', 0.16); c.fillRect(x + w * 0.15, 0, w * 0.35, Math.min(H, foot));
      /* (its leaves: a clump every few levels, from a little way up) */
      const each = 3.2 * lv, q0 = Math.floor((foot - H) / each) - 1;
      for (let q = Math.max(1, q0); foot - q * each > -each; q++) leaves(c, world.tree, x + (hash(j * 7 + q) - 0.5) * 2.6 * w, foot - (q + 0.6 * hash(j + q * 5)) * each, w * (1.8 + hash(j * 5 + q)), q % 2 === 1, [tone, haze]);
    }
  })));
  /* on the cube planet: its own hills */
  PR('land', c, () => faded(mix('land'), () => { hills('layer-far@planet', gy + 20 * kv, 520 * kv, 0.08); hills('layer-mid@planet', gy + 200 * kv, 760 * kv, 0.25); c.fillStyle = color('meadow.leaf'); c.fillRect(0, gy + 199 * kv, W, H); }));
  /* the banks of cloud below, rising as the woods go */
  const banks = mix('banks'); if (banks > 0) PR('banks', c, () => { for (const [par, gap, h, y, a] of [[0.12, 330, 190, 0.66, 0.55], [0.3, 460, 300, 0.82, 0.8], [0.6, 620, 420, 1, 1]]) faded(a, () => {
    const step = gap * kv, at2 = cam.x * M.px * par;
    for (let j = Math.floor(at2 / step) - 1; j * step - at2 < W + step; j++) drawPic(c, j % 2 ? 'cloud-puffy' : 'cloud-small', (j + 0.3 * hash(j)) * step - at2, H * (y + (1 - banks) * 0.9) + 40 * hash(j + 2) * kv, h * kv * (0.85 + 0.3 * hash(j + 1)), { flip: j % 3 === 0 });
  }); });
  if (ground - 260 * k < H) PR('ground', c, () => faded(2 - at, () => {
    hills('layer-near', ground + 2, 330 * k, 1, 0.3);
    c.fillStyle = color('meadow.grass'); c.fillRect(0, ground, W, H - ground); c.fillStyle = color('meadow.lawn'); c.fillRect(0, ground, W, 16 * k);
    const step = 420 * k, at = cam.x * M.px;
    /* (from one step beyond the left edge: M.sx is how far in the runners are) */
    for (let j = Math.floor((at - M.sx) / step) - 2; j * step - at < W + step; j++){ const [id, h] = GARDEN[((j % 7) + 7) % 7]; drawPic(c, id, (j + 0.6 * hash(j)) * step - at + M.sx, ground - (26 + h / 2) * k, h * k, { flip: j % 2 === 0 }); if (j % 3 === 0) drawPic(c, GARDEN[((j % 5) + 5) % 5][0], (j + 0.5) * step * 1.25 - at * 1.25 + M.sx, ground + 330 * k, 230 * k); }
  }));
  /* the trail's trees: each deck is round one */
  const vis0 = cam.x - (M.sx + 900) / M.px, vis1 = cam.x + (W - M.sx + 900) / M.px, tw = Math.round(TRUNK * k), th = Math.round(700 * k), foot = Math.min(H, ground - 0.7 * tw);
  PR('trees', c, () => gr.trees.forEach((tx) => {
    if (tx < vis0 || tx > vis1) return;
    const x = X(tx), { tree, under } = worldAt(G, tx);
    if (under){ const [id, h, w, y, a] = under; return drawPic(c, id, x, M.Y(tx) + y * k, h * k, { w: w * k, alpha: a, flip: Math.round(tx) % 2 === 0 }); }
    if (!tree) return blit(c, `nc:block:${tw}`, Math.ceil(1.6 * tw), Math.ceil(5 * tw), 0.8 * tw, 0, x, M.Y(tx) + 20 * k, (g) => A.blocks(g, 1.3 * tw, 5));
    for (let y0 = Math.round(ground) % th - th; y0 < foot; y0 += th){ c.save(); c.beginPath(); c.rect(x - tw, 0, 2 * tw, foot + 1); c.clip(); blit(c, `nc:trunk:${tw}`, tw, th, 0, 0, x - tw / 2, y0, (g) => A.trunk(g, tw, th)); c.restore(); }
    if (ground - tw < H && at < 2) A.roots(c, x, ground, tw);
    /* leaves round it, over the runners' heads and under their feet: none by the grass, thick high up */
    const lev = gr.levelAt(tx), many = Math.round(7 * smooth((lev - 1) / 14));
    for (let q = 0; q < many; q++){ const n = Math.round(tx * 10) + q * 17, side = q % 2 ? 1 : -1, h = (360 + 260 * hash(n)) * k; leaves(c, tree, x + side * (180 + 520 * hash(n + 3)) * k, M.Y(tx) + (q % 3 === 1 ? 330 + 260 * hash(n + 5) : -620 - 420 * hash(n + 5)) * k, h, q % 4 < 2); }
  }));
  /* the shade far below, once the grass is gone */
  const deep = 0.55 * smooth((up - 3) / 8);
  if (deep) PR('deep', c, () => { for (const [world, a] of [[now, 1 - turn], [next, turn]]){ const gr2 = c.createLinearGradient(0, H * 0.72, 0, H); gr2.addColorStop(0, alpha(world.deep, 0)); gr2.addColorStop(1, alpha(world.deep, deep * a)); c.fillStyle = gr2; c.fillRect(0, H * 0.72, W, H * 0.28); } });
  PR('treehouses', c, () => treehouses(c, G, M, t));
  PR('owls', c, () => owls(c, G, M, t));
  /* the walkway: the decks, and the bridges and the vines' gaps between them */
  PR('walkway', c, () => {
    const d = 62 * k;
    for (const s of gr.segs){
      if (s.x1 < vis0 - 1 || s.x0 > vis1 + 1 || s.kind === 'ground') continue;
      const ya = M.Y(s.x0), yb = M.Y(s.x1), x0 = X(s.x0), x1 = X(s.x1);
      if (s.kind === 'deck') blit(c, `nc:deck:${Math.round(x1 - x0)}:${k.toFixed(2)}`, Math.ceil(x1 - x0 + 30 * k), Math.ceil(d + 30 * k), 0, 10 * k, x0, ya, (g) => A.deck(g, 0, x1 - x0, 0, d, k));
      else if (s.kind === 'pond') A.pond(c, x0, x1, ya, k);
      else if (s.kind === 'slide') A.slide(c, x0, x1, ya, yb, k);
      else if (s.kind === 'wall') A.walls(c, x0, X(s.x0 + NEAR), x1, ya, yb, k);
      else if (s.kind === 'hole') A.hole(c, x0, x1, ya, k);
      else if (s.kind === 'vine') A.safetyNet(c, x0, x1, ya, yb, k, 210);
      else {
        /* a rope bridge, or the plank ramp: baked level, and turned to run up or down a slope */
        const len = Math.hypot(x1 - x0, yb - ya), ramp = s.kind === 'ramp';
        c.save(); c.translate(x0, ya); c.rotate(Math.atan2(yb - ya, x1 - x0));
        blit(c, `nc:${s.kind}:${Math.round(len)}:${k.toFixed(2)}`, Math.ceil(len), Math.ceil(260 * k), 0, 100 * k, 0, 0, (g) => ramp ? A.deck(g, 0, len, 0, 40 * k, k) : A.ropeBridge(g, 0, len, 0, k));
        c.restore();
      }
    }
  });
}
/* the owls, each on a branch of its tree: they blink, and stretch their wings as the runners go by */
const PERCH = 550;                    /* the branch above the walkway (at k 1): up among the leaves */
function owls(c, G, M, t){
  const k = M.k;
  for (const [tx] of G.track.owls){
    if (!near(M, tx) || !worldAt(G, tx).tree) continue;
    const x = M.X(tx), y = M.Y(tx) - PERCH * k, d = past(G, tx);
    c.fillStyle = color('earth.bark'); c.beginPath(); c.roundRect(x + 200 * k, y - 4 * k, 290 * k, 22 * k, 11 * k); c.fill();
    A.owl(c, x + 400 * k, y - 2 * k, 130 * k, (t % 4.3) < 0.15 ? 1 : 0, Math.sin(clamp((d + 1) / 2.5, 0, 1) * Math.PI));
  }
}

/* ---------- the sights along the trail (0221): nothing to do but run past them, and they answer ---------- */
/* `past` is how far the front runner is beyond a place (u): what a sight does is read from it, so nothing is kept */
const past = (G, x) => G.x - x;
const near = (M, x, m = 400) => M.X(x) > -m && M.X(x) < M.w + m;
/* treehouses up in the crowns, each with a friend on its porch who hops as the runners go by */
function treehouses(c, G, M, t){
  const k = M.k;
  for (const [tx, id, h] of G.track.houses){
    if (!near(M, tx, 500)) continue;
    /* (past the trees somebody floats there instead) */
    const { friend } = worldAt(G, tx);
    if (friend){ drawPic(c, friend, M.X(tx), M.Y(tx) - (640 + 40 * Math.sin(t * 1.4 + tx)) * k, 300 * k); continue; }
    const x = M.X(tx), y = M.Y(tx) - 560 * k, d = past(G, tx), hop = d > -1.6 && d < 1.2 ? Math.abs(Math.sin(t * 7)) * 34 * k : 0;
    A.treehouse(c, x - 40 * k, y, 300 * k, k);
    A.deck(c, x - 230 * k, x + 490 * k, y, 34 * k, k);
    drawPic(c, id, x + 385 * k, y - h * k / 2 - 4 * k - hop, h * k);
  }
}
/* strings of little flags from tree to tree over the runners' heads, a bell in the middle of each that rings as they pass under */
const STRING = 430, PENNANTS = ['thing.orange', 'earth.snow', 'thing.teal', 'ui.gold'];
function strings(c, G, M, t){
  const k = M.k;
  for (const [a, b] of G.track.strings){
    if (M.X(b) < -50 || M.X(a) > M.w + 50) continue;
    const xa = M.X(a), xb = M.X(b), ya = M.Y(a) - STRING * k, yb = M.Y(b) - STRING * k, sag = 70 * k, n = Math.round((xb - xa) / (75 * k));
    const at = (u) => [xa + (xb - xa) * u, ya + (yb - ya) * u + sag * 4 * u * (1 - u)];
    c.strokeStyle = color('autumn.hay'); c.lineWidth = Math.max(2, 5 * k); c.beginPath(); c.moveTo(xa, ya); c.quadraticCurveTo((xa + xb) / 2, (ya + yb) / 2 + 2 * sag, xb, yb); c.stroke();
    for (let q = 1; q < n; q++){
      const [x, y] = at(q / n), w = 22 * k, sway = Math.sin(t * 2.4 + q) * 6 * k;
      c.fillStyle = color(PENNANTS[q % 4]); c.beginPath(); c.moveTo(x - w, y); c.lineTo(x + w, y); c.lineTo(x + sway, y + 48 * k); c.closePath(); c.fill();
    }
    const [bx, by] = at(0.5), d = past(G, (a + b) / 2), h = 100 * k;
    c.save(); c.translate(bx, by); c.rotate(d > 0 ? Math.sin(d * 14) * Math.exp(-d) * 0.7 : Math.sin(t * 1.5) * 0.05); drawPic(c, 'bell', 0, h / 2, h); c.restore();
  }
}
/* bluebirds on the rails that fly up as the runners come, and heaps of leaves they run through */
function trailside(c, G, M, t){
  const k = M.k;
  for (const x of G.track.birds){
    if (worldAt(G, x).pic) continue;                                           /* (no birds in space) */
    const u = Math.max(0, past(G, x) + 0.8), px = M.X(x) + u * 420 * k;
    if (u < 3 && near(M, x)) bird(c, px, M.Y(x) - 105 * k - u * u * 260 * k, 38 * k, u ? Math.sin(t * 34) : 1);
  }
  for (const x of G.track.leaves){
    if (!near(M, x, 700)) continue;
    const d = past(G, x), w = 230 * k, y = M.Y(x), flat = d > 0 ? 0.45 : 1;
    c.save(); c.translate(M.X(x), y); c.scale(1, flat); blit(c, `nc:heap:${k.toFixed(2)}`, Math.ceil(w + 40), Math.ceil(95 * k + 40), w / 2 + 20, 95 * k + 20, 0, 0, (g) => A.leafPile(g, 0, 0, w, 80 * k)); c.restore();
    if (d > 0 && d < 1.6) for (let q = 0; q < 14; q++){
      const up = 1.5 + (q * 7 % 5) * 0.35, lx = M.X(x) + ((q * 5 % 14) / 14 - 0.35) * 420 * k * (0.4 + d), ly = y - (up * d - 1.15 * d * d) * 260 * k;
      if (ly > y) continue;
      c.save(); c.translate(lx, ly); c.rotate(q + d * 6); c.fillStyle = color(q % 3 ? 'autumn.amber' : 'autumn.rust'); c.beginPath(); c.ellipse(0, 0, 17 * k, 9 * k, 0, 0, TAU); c.fill(); c.restore();
    }
  }
}
/* the friends waiting at the leaf pile, who jump for joy when somebody lands in it */
/* the bells ring and the leaves crunch as the front runner reaches them */
function sightSounds(G){
  const x = past(G, 0), was = G._sightX ?? x, met = (at) => was < at && x >= at; G._sightX = x;
  if (G.track.strings.some(([a, b]) => met((a + b) / 2))) sfx.chime?.();
  if (G.track.leaves.some(met)) sfx.crunch?.();
}

/* ---------- the things on the way ---------- */
/* the painted bluebird, s about half its height: wings up and down in turn while it flies */
const bird = (c, x, y, s, flap) => drawPic(c, flap < 0 ? 'bluebird-down' : 'bluebird-up', x, y, s * 2);
/* the ninja's stars: over his head until he throws, then spinning back at a standing runner's head, in front of everyone */
function stars(c, G, M, t){
  for (const o of G.track.obstacles){
    if (o.k !== 'star' || o.x > G.x + HOLD) continue;
    const q = G.star(o); if (near(M, q.x)) A.ninjaStar(c, M.X(q.x), M.Y(q.x) - q.up * M.S, 0.42 * M.S, -t * 11, !q.held);
  }
}
/* the vine across the gap: its branch, the anchor, and where the hands hold it at u (0..1) of the swing. HAND: the hands' height above the feet with the arms up (S) */
const HAND = 0.86, HAND_DX = -0.1;      /* (the stubby arms reach about the top of the big head: the vine meets the near hand there) */
function vineOf(M, o){
  /* the hands sail from the take-off edge to the landing one in a shallow dip (a long vine from high up: the swing never drops into the net) */
  const k = M.k, mid = (o.x + o.x1) / 2, ax = M.X(mid), ay = Math.min(M.Y(o.x), M.Y(o.x1)) - (o.k === 'pond' ? 1500 : 820) * k;
  const p0 = [M.X(o.x) + 0.1 * M.S, M.Y(o.x) - HAND * M.S], p1 = [M.X(o.x1) - 0.05 * M.S, M.Y(o.x1) - HAND * M.S];       /* (where the hands are at take-off and landing) */
  const at = (u) => { const s = smooth(u); return [p0[0] + (p1[0] - p0[0]) * s, p0[1] + (p1[1] - p0[1]) * s + Math.sin(Math.PI * s) * (o.k === 'pond' ? -45 : 70) * k]      /* (over a pond a little up, so the feet stay dry) */; };
  return { ax, ay, at, mid };
}
function vines(c, G, M, t, hands){
  for (const o of G.track.obstacles){
    if (o.move !== 'reach') continue;
    const v = vineOf(M, o); if (v.ax < -500 || v.ax > M.w + 500) continue;
    const held = hands.filter(h => h.o === o), [rx, ry] = v.at(0.12 + 0.08 * Math.sin(t * 1.3)), tx = G.track.trees.filter(x => x <= o.x).pop();
    /* (over a pond a plain rope, tied somewhere far up in the trees) */
    if (o.k === 'pond'){ for (const h of held.length ? held : [{ x: rx, y: ry }]) A.rope(c, v.ax, v.ay, h.x, h.y, M.k); continue; }
    const { tree, air } = worldAt(G, o.x);
    if (!tree) drawPic(c, air ? 'cloud-small' : 'planet-boulder', v.ax, v.ay, 200 * M.k);
    else if (tx != null) A.branch(c, M.X(tx), v.ax + 50 * M.k, v.ay, M.k);
    for (const h of held) A.vine(c, v.ax, v.ay, h.x, h.y, M.k, 0);
    if (!held.length) A.vine(c, v.ax, v.ay, rx, ry + 40 * M.k, M.k, 0.3 * Math.sin(t * 1.3));
  }
}
/* ---------- the runners ---------- */
/* THE FIGURES ARE BAKED. drawSide (kit2d/figure-side.js) makes the paper edge afresh every call: about 16 ms at the one-player size in software canvas, and a lane draws two figures (the runner
   and the ghost), four lanes eight: far over Pop Party's cost (docs/draw-speed.md). So each pose is drawn once into a small picture, a still of its cycle (the run's eight, as the figure's own
   stop-motion; the jump's sixteen...), and copied at a whole pixel (0.1 ms). The ghost is the same picture at 50%: the figure and its edge are one layer, as the figure's own ghost is. The ground
   shadow, the puffs and the stars of a stumble are in the still. A still is cut to its pose's box (S units from the feet: [left, right, top, bottom]); a box that is
   too small would clip, so tools/ninja-course-built-shots.mjs shows every pose. */
const NO_SHADOW = ['swing', 'slide', 'leap'];
const STEPS = { run: 8, jump: 10, duck: 8, stumble: 6, stand: 1, swing: 10, slide: 4, cheer: 1, leap: 8 };
/* the boxes are the measured extent of every still of the pose (the union over its frames, with the paper edge, the shadow and the effects) and 0.04 S more: the run's is 0.87 x 1.12 S */
const BOX = { run: [-0.34, 0.53, -1.01, 0.11], stand: [-0.32, 0.39, -0.95, 0.1], jump: [-0.43, 0.61, -1.49, 0.1], duck: [-0.32, 0.73, -0.87, 0.11], stumble: [-0.42, 1.04, -1.22, 0.19], swing: [-0.5, 0.72, -1.3, 0.14], slide: [-0.6, 0.6, -1.15, 0.14], cheer: [-0.6, 0.6, -1.15, 0.14], leap: [-0.6, 0.7, -1.2, 0.16] };
const FIGS = new Map(); let figBytes = 0;
const BAKE = { n: 0, max: 1 };       /* (stills made this frame: one at most in play, so no frame is slow; a pose not yet made borrows its nearest made one for a frame) */
const FIG_CAP = 64 * 1024 * 1024, canBake = () => typeof document !== 'undefined' && !!document.createElement;
/* (the figure's paper edge needs a real canvas to cut on: a page has one, a headless test's stand-in does not, and then the figure is left out) */
let cutOK = null;
const canCut = () => cutOK != null ? cutOK : (cutOK = typeof OffscreenCanvas !== 'undefined' || (canBake() && typeof document.createElement('canvas').getContext === 'function'));
const lookKey = (look) => JSON.stringify(look);
/* a seat's look and its key, made once a frame (the crew makes a new object each time it is asked) */
function lookOf(G, i){ const c = G._lk || (G._lk = { at: -1, v: [] }); if (c.at !== G.idle){ c.at = G.idle; c.v.length = 0; } return c.v[i] || (c.v[i] = (() => { const look = crew.lookOf(i); return { look, key: lookKey(look) }; })()); }
function figSprite(S, look, key0, pose, fi, h){
  const steps = STEPS[pose] || 1, key = `${Math.round(S)}|${key0}|${pose}|${fi}|${h.toFixed(2)}`;
  let e = FIGS.get(key);
  if (e){ FIGS.delete(key); FIGS.set(key, e); return e; }
  if (!canBake()) return null;
  if (BAKE.n >= BAKE.max){                                  /* (budget spent: the nearest still of this pose that is made, for this frame) */
    for (let d = 1; d < steps; d++) for (const f2 of [fi - d, fi + d]){ const near = FIGS.get(`${Math.round(S)}|${key0}|${pose}|${(f2 + steps) % steps}|${h.toFixed(2)}`); if (near) return near; }
  }
  BAKE.n++;
  const [x0, x1, y0, y1] = BOX[pose] || BOX.run, w = Math.ceil((x1 - x0) * S), hh = Math.ceil((y1 - y0) * S), cv = document.createElement('canvas');
  cv.width = w; cv.height = hh;
  const g = cv.getContext && cv.getContext('2d'); if (!g) return null;
  g.translate(-x0 * S, -y0 * S);
  drawSide(g, 0, 0, S, look, pose, 0, { p: pose === 'stand' ? undefined : fi / steps, h, shadow: !look.tint && !NO_SHADOW.includes(pose) });
  if (look.tint){ g.globalCompositeOperation = 'source-atop'; g.fillStyle = alpha(look.tint, 0.78); g.fillRect(x0 * S, y0 * S, w, hh); }
  e = { cv, ox: -x0 * S, oy: -y0 * S, bytes: w * hh * 4 };
  FIGS.set(key, e); figBytes += e.bytes;
  while (figBytes > FIG_CAP && FIGS.size > 1){ const [k0, old] = FIGS.entries().next().value; FIGS.delete(k0); figBytes -= old.bytes; }
  return e;
}
/* the stills a seat's runner is likely to need, in the order to make them (a few a frame at the start, so no frame in play has to make one): the run first */
function warmList(){ const out = []; for (const [pose, n] of [['run', 8], ['stand', 1], ['jump', 10], ['duck', 5], ['swing', 10], ['slide', 4], ['leap', 8], ['stumble', 6]]) for (let f = 0; f < n; f++) out.push([pose, f]); return out; }

/* the ninja everyone chases, and the copies he leaves: see-through white ones, gold when it is time (`tint`: the picture painted over in that colour) */
/* (his face and hands are Cubo's own blue: he is Cubo, dressed up) */
const CUBO_BLUE = 'fav.' + CUBO.colour, NINJA_LOOK = { ninja: { suit: ['night.hills', 'night.sky'], skin: CUBO_BLUE, band: 'thing.scarlet' } };
const [NINJA, MARK, LIT] = [NINJA_LOOK, { ...NINJA_LOOK, tint: 'earth.snow' }, { ...NINJA_LOOK, tint: 'ui.gold' }].map(look => ({ look, key: lookKey(look) }));

/* between the walls: from the edge on to the far wall, back to the near one, over the top; feet on each wall for a moment before the next jump; a fall is down to the deck, each to a spot of his own. Where, which way he faces, and how he leans */
const NEAR = 0.5, LEAN = [0, -62, 62, 0], AIR = 0.8;       /* (u from the edge to the near wall; degrees; the share of each jump in the air) */
function wallPlace(M, { seg, u, fall }){
  const n = Math.min(2, Math.floor(u * 3)), f = smooth(clamp((u * 3 - n) / AIR, 0, 1)), foot = M.Y(seg.x0), rise = foot - M.Y(seg.x1);
  const xs = [M.X(seg.x0), M.X(seg.x1), M.X(seg.x0 + NEAR), M.X(seg.x1) + 0.1 * M.S], x = xs[n] + (xs[n + 1] - xs[n]) * f, y = foot - rise * (n + f) / 3 - Math.sin(Math.PI * f) * 0.35 * M.S;
  const lean = LEAN[n] * (1 - smooth(f * 2)) + LEAN[n + 1] * smooth(f * 2 - 1), s = smooth(fall), low = M.X(seg.x0 + (seg.x1 - seg.x0) * clamp(u, 0.12, 0.88));
  return { x: x + (low - x) * s, base: y + (foot - y) * s, lean: lean * (1 - s), dir: n === 1 && !fall ? -1 : 1 };
}
/* where a runner is drawn: { x, base (the feet), lean, dir, hand: where the hands hold a vine } */
function placeOf(M, look){
  if (look.wall) return wallPlace(M, look.wall);
  if (!look.vine) return { x: M.X(look.x), dir: look.dir, base: M.Y(look.x) + look.dip * NET_DIP * M.k - (look.up || 0) * M.S, lean: look.pose === 'slide' ? Math.atan2(M.Y(look.x + 0.1) - M.Y(look.x), 0.1 * M.px) / RAD : 0 };
  const [hx, hy] = vineOf(M, look.vine).at(look.p);
  return { x: hx - HAND_DX * M.S, base: hy + HAND * M.S, hand: { o: look.vine, x: hx, y: hy } };
}
const NET_DIP = 120, RAD = Math.PI / 180;                  /* how far down into a net a runner goes for each `dip` (pixels at k 1) */
/* one figure: a child's, the ninja's or a copy's (`who`: { look, key }); a = how solid */
function figure(c, G, who, M, { x, base, lean = 0, dir = 1 }, { pose, p, t }, a = 1){
  const S = M.S, q = pose === 'run' ? (t / 0.54) % 1 : pose === 'slide' ? (t / 0.7) % 1 : p, steps = STEPS[pose], fi = Math.min(steps - 1, Math.floor(clamp(q, 0, 0.9999) * steps)), h = 0.62;
  const e = figSprite(S, who.look, who.key, pose, fi, h);
  if (pose === 'run' && G.speed > 1.9) A.speedLines(c, x - S * (0.5 + 0.06 * Math.sin(t * 23)), base - S * 0.42, S * 0.42, 3, S * 0.17, 0.6);
  c.save(); c.globalAlpha *= a; c.translate(Math.round(x), Math.round(base)); if (lean) c.rotate(lean * RAD); if (dir < 0) c.scale(-1, 1);
  if (e) c.drawImage(e.cv, Math.round(-e.ox), Math.round(-e.oy));
  else if (canCut()) drawSide(c, 0, 0, S, who.look, pose, t, { p: pose === 'stand' ? undefined : fi / steps, h, shadow: !NO_SHADOW.includes(pose) });
  c.restore();
}
function runner(c, G, i, M, pl, look){
  if (look.pose === 'cheer') return body(c, pl.x, pl.base, M.S, crew.lookOf(i), look.t, 'cheer');
  figure(c, G, lookOf(G, i), M, pl, look);
  if (unseen(i)) awaySign(c, pl.x, pl.base - M.S * 1.1, M.S * 0.34, PLAYER_COLORS[i]);
}

/* ---------- the picture ---------- */
function drawScene(G, c, W, H){
  const M = metrics(G, W, H), t = G.idle, seats = G.seatList(), cam = G._cam || camera(G);
  BAKE.n = 0;
  M.sx = W * cam.A;
  M.X = (x) => M.sx + (x - cam.x) * M.px;
  M.Y = (x) => M.gy - (G.track.levelAt(x) - cam.h) * LEVEL * M.k;
  PR('backdrop', c, () => backdrop(c, G, M, cam, t));
  /* the start flags in the players' colours, and the big flags along the way */
  seats.forEach((i, j) => { const x = 0.9 - 0.35 * j; if (near(M, x, 80)) A.flag(c, M.X(x), M.Y(x), 150 * M.k, 0.5 + 0.3 * Math.sin(t * 3 + j), 'fav.' + crew.colourNames()[i]); });
  for (const f of G.track.flags) if (near(M, f.x)) A.flag(c, M.X(f.x), M.Y(f.x), 420 * M.k, 0.4 + 0.3 * Math.sin(t * 3 + f.x), f.met ? 'thing.teal' : 'thing.orange');
  /* the furthest anybody has been (at the edge, when that was in a gap) */
  const at = G.track.segAt(G.far), best = ['hole', 'vine', 'wall'].includes(at.kind) ? at.x0 - 0.05 : G.far;
  if (G.far && near(M, best)) A.flag(c, M.X(best), M.Y(best), 420 * M.k, 0.4 + 0.3 * Math.sin(t * 3), 'ui.gold');
  PR('sights', c, () => { strings(c, G, M, t); trailside(c, G, M, t); });
  /* the runners, the furthest back first, the vines they hold behind them, and the stars in front */
  const runs = seats.map(i => { const look = G.look(i), pl = placeOf(M, look); if (!pl.hand) pl.base += depthOf(G, i) * DEPTH * M.k; return { i, look, pl }; });
  const ninja = G.ninja(), ahead = placeOf(M, ninja);
  PR('vines', c, () => vines(c, G, M, t, [ahead, ...runs.map(r => r.pl)].filter(pl => pl.hand).map(pl => pl.hand)));
  PR('ninja', c, () => {
    for (const m of G.marks()) if (near(M, m.x)) figure(c, G, m.lit ? LIT : MARK, M, placeOf(M, m), m, m.lit ? 1 : 0.7);
    figure(c, G, NINJA, M, ahead, ninja);
  });
  for (const { i, look, pl } of runs) PR('runner', c, () => runner(c, G, i, M, pl, look));
  PR('water', c, () => { for (const s of G.track.segs) if (s.kind === 'pond' && near(M, (s.x0 + s.x1) / 2, 900)) A.pond(c, M.X(s.x0), M.X(s.x1), M.Y(s.x0), M.k, true); });
  PR('stars', c, () => stars(c, G, M, t));
  if (BAKE.n < BAKE.max) warmStep(G, 1);      /* (nothing had to be made this frame: make the next of the queue) */
}
/* the start (How to play, Ready Set): make a few stills a frame, for every child, the ninja and the copies he leaves */
const NINJA_WARM = [['run', 8], ['jump', 10], ['duck', 8], ['slide', 4], ['swing', 10], ['leap', 8]], MARK_WARM = [['jump', 5], ['leap', 2], ['duck', 4], ['cheer', 0]];
function warmStep(G, n = 1){
  const q = G._figWarm || (G._figWarm = { at: 0, list: [
    ...G.seatList().flatMap(i => { const look = crew.lookOf(i), who = { look, key: lookKey(look) }; return warmList().map(([pose, f]) => [who, pose, f]); }),
    ...NINJA_WARM.flatMap(([pose, k]) => Array.from({ length: k }, (_, f) => [NINJA, pose, f])), ...[MARK, LIT].flatMap(who => MARK_WARM.map(([pose, f]) => [who, pose, f]))] });
  for (; n > 0 && q.at < q.list.length; n--){ const [who, pose, f] = q.list[q.at++]; BAKE.n = 0; figSprite(metrics(G, G.W, G.H).S, who.look, who.key, pose, f, 0.62); }
  BAKE.n = BAKE.max;
}
export const art = {
  drawScene, screenOf, warmStep,
  step(G, dt){ camera(G, dt); if (G.seats) sightSounds(G); },
  /* a tool's: everything made now (the draw bench times the round as it plays once everything is made) */
  warm(G){ G._figWarm = null; warmStep(G, 0); while (G._figWarm.at < G._figWarm.list.length) warmStep(G, 64); }
};

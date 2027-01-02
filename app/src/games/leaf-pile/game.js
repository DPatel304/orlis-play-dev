/* Leaf Pile: an autumn afternoon, rebuilt to the Game Brief (docs/games/leaf-pile.md; owner approved 2026-12-02; the look stills are docs/leaf-pile/mock/ and docs/leaf-pile/game/).
   The more leaves go in, the taller the pile and the further the camera pulls back (zoomFor): from a heap by the trees to a mountain over them.
   Leaves lie all over the grass and keep drifting down from the trees; sweep them with your hands into the pile in the middle. The pile grows with every leaf, and at
   the end everyone JUMPS IN: the pile bursts into the air and rains down all over you.

   A 90 SECOND ROUND (a short round, 0079). The schedule (SCHEDULE below; `timeline()` for the pacing checker is made from the same list):
     0:00  warm-up      leaves on the grass, a few drifting down; sweep them in                   0:12 a little flurry of leaves drifts down
     0:20  gust         a gust of wind scatters the leaves sideways (blowing 0:22-0:28)           0:35 a squirrel darts through and kicks a few leaves out of the pile
     0:45  leaf shower  the big tree shakes and leaves rain down                                  0:58 another little flurry
     1:10  big pile     the pile is huge; Cubo's countdown (a recording, 0085) starts at 1:16.9: "THREE! TWO! ONE! JUUUMP!", one word a second, the numerals 3, 2, 1 on screen
     1:20  JUMP IN!     everyone jumps; the pile bursts high and rains down for the rest of the round; celebration (no hedgehog: owner, 2026-12-08)
   The computer's voice is never used (0082). NO CUBO IN LEAF PILE (the owner, 2026-12-12): not along the bottom, not on move cards, not his voice. The countdown is the
   numerals with a rising beep on each (sfx.readyBeep), on the same timing as his recording had (COUNTDOWN_WORDS); the recording (audio/cues.js) is no longer played.
   The song has no sections and the game does not follow it (0084).

   EACH PLAYER'S OWN COUNT of the leaves they swept in is the number on their score pill (decision 0083: scoreStyle 'face', like Pop Party). Every leaf counts one. (The golden leaf, worth 5, was taken out (owner, 2026-12-07): it is a cozy game.)
   NOTHING EVER TAKES AWAY: the squirrel's kicked leaves come out of the pile (its size) and are never taken off anyone's count. Stepping out of the camera's view never stops the
   game (0083): the round plays on, and a leaf swept in by someone who has left is simply nobody's.

   Sweeping is a hand moving through the leaves: a leaf the hand passes over is pushed the way it was going (it flips and flutters as it goes). The leaves lie low, so it's a game of
   bending down and swooshing your arms - with a gentle pull toward the pile once a leaf is nearly there, so the youngest's sweeps land. A bigger sweep (more leaves at once) sounds
   crunchier; a leaf landing on the pile makes a small burst and the pile wobbles.

   Where a leaf lies depends on who is going to sweep it: each player has a reach band - from just above their hips to about mid-thigh, worked out from their own landmarks (so a grown-up
   sweeps at hip height and a child, lower down, at theirs), and leaves land, and settle, in the band of the player they are nearest to. The gust only slides leaves sideways, never
   up or down the lawn, and never past the edges, so a leaf is never blown out of anyone's reach. Nothing to lose: no clock pressure, no wrong moves. First person: the players are their hands. */
import {
  color, alpha, Juice, tuned, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, COUNTDOWN_WORDS, JumpWatch, HOP, Scene, rgbOf,
  Avatars, MomentSlot, aiOn, pic, drawPic, treeAt, drawTinted, drawTheme, themeOn, sprite, clamp } from '../../../kit/index.js';
import { leaf, LEAF_COLS, star4, squirrel, windStreaks, leafFlip, landBurst, burstLeaves, bigTree, countdownNumeral, rng } from './leaf-fx.js';
import { cover } from './cover.js';

/* (the leaf itself is drawn by the kit's leaf-fx.js; the covers and the asset library still take it from here) */
export { leaf };
/* the leaf pile alone, k (0 to 1) how big, for the cover: the game's own pile close up, standing still */
export const drawPile = (c, W, H, k) => heap(c, W, H, { hw: (0.0525 + k * 0.54) * H, top: (0.0325 + k * 0.575) * H, size: 1 + k * 0.7, edge: 24 + Math.round(k * 60) });

/* the round: 90 s, a short round (0079). Sweeping goes on until SWEEP_END; then it's "Jump in!" (it bursts when everyone present has jumped, or after JUMP_WAIT s), and the leaves
   rain down until the round ends (FINALE s in all) */
export const ROUND = 90, SWEEP_END = 80, JUMP_WAIT = 3, FINALE = ROUND - SWEEP_END;
/* the painted trees, back to front: where each foot stands (screen shares, on the field: up on the far hills a tree seemed to float, the owner, 2026-12-10) and how tall it is
   (in 900ths of the screen's height). The big one in front, and three more a little further back: five looked repetitive, so two of the four are the wide tree (the owner, 2026-12-21) */
export const TREES = [[0.47, 0.715, 275], [0.7, 0.755, 355], [0.92, 0.73, 305], [0.22, 0.83, 500]].map(([x, y, tall]) => ({ x, y, tall }));
/* (z: the camera's zoom, 1 close up; the lawn's depth shrinks less than its width, like the hills behind: landZoom) */
export function drawTrees(c, W, H, sway = 0, z = 1, trees = TREES){
  const U = H / 900 * z;
  for (const [i, { x, y, tall }] of trees.entries()){
    const tp = pic(treeAt('autumn-tree', i + 1)), k = tall / 500, h = U * tall, w = h * tp.width / tp.height, sx = W * (PILE.x + (x - PILE.x) * z);
    if (sx < -w || sx > W + w) continue;
    c.save(); c.translate(sx, H * (PILE.y + (y - PILE.y) * landZoom(z)));
    c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.ellipse(26 * k * U, 4 * k * U, 150 * k * U, 20 * k * U, 0, 0, Math.PI * 2); c.fill();
    c.rotate(sway); c.drawImage(tp, -w / 2, 6 * k * U - h, w, h); c.restore();
  }
}
/* the Autumn theme's far trees here ([x, h, sink, flip], toolbox/themes.js): a pale wood a little way back over the hill, none touching another and none right behind a near tree's trunk
   (the owner, 2026-12-21: "6 more trees") */
export const AUTUMN_TREES = [[0.012, 0.14, 0.05, false], [0.1, 0.13, 0.055, true], [0.165, 0.11, 0.05, false], [0.345, 0.15, 0.05, true], [0.41, 0.12, 0.05, false], [0.535, 0.13, 0.055, true],
  [0.595, 0.12, 0.05, false], [0.645, 0.14, 0.055, true], [0.775, 0.12, 0.05, false], [0.845, 0.14, 0.055, true], [0.988, 0.15, 0.05, false]];
/* the pile is one pile for the whole game. Its size follows how many leaves are in it: GROW leaves make it about two thirds of its biggest (TALLEST, in screen heights as seen close up),
   and it is still growing long after. A little of it is always there as the round goes on (PILE_FLOOR of the biggest by PILE_BY seconds), so a lone child's pile still looks like a pile */
export const GROW = 600, TALLEST = 6, PILE_FLOOR = 0.01, PILE_BY = 60;
/* where the pile sits (screen fractions), and how far its pull reaches */
export const PILE = { x: 0.5, y: 0.86 }, PULL = 0.34, GLIDE = 0.5;
/* THE CAMERA PULLS BACK AS THE PILE GROWS (the owner, 2026-12-23: "zoom out as the pile gets bigger", and a very tall pile, up to ten times today's). A pile `tall` screen heights high is seen at zoomFor(tall):
   close up (1) while it is small, then so that it always fits, filling a little more of the picture the taller it is (never above FRAME). The trees shrink with it, the hills hardly (they are far
   away, and the leaves lie in front of them), the hands not at all and the loose leaves only a little (leafZoom): they are still to be swept */
const FRAME = 0.7;
export const zoomFor = (tall) => Math.min(1, FRAME / (tall + 0.5));
const landZoom = (z) => z ** 0.12, leafZoom = (z) => z ** 0.2;
/* the trees that come into the picture from the sides as the camera pulls back, each a little further out, over the lawn and up the hill behind the pile (smaller the further back) */
const WOOD = Array.from({ length: 34 }, (_, i) => {
  const back = 1 - i * 0.382 % 1;
  return { x: PILE.x + (i % 2 ? 1 : -1) * (0.78 + i * 0.12 + (i * 0.618 % 1) * 0.12), y: 0.84 - 0.18 * back, tall: (330 + (i * 0.71 % 1) * 170) * (1 - 0.45 * back) };
}).sort((a, b) => a.y - b.y);
/* a flurry (0:12 and 0:58): this many ordinary leaves drift down from the trees at once, near the players, with no words and no bonus */
export const FLURRY = 18;
/* a sweep: a hand moving at least this fast (screen widths a second) within REACH (screen heights) of a leaf pushes it */
export const SWEEP_SPEED = 0.3, REACH = 0.09;
/* A sweep is one gentle push, not a swat: a leaf is pushed once (then not again for SWEEP_GAP seconds, however long the hand stays over it), at most MAX_SLIDE screen widths a second
   whatever the hand's speed, nudged toward the pile (STEER: how much of the push goes toward it), and only when the hand is going the pile's way. It slides along the ground
   (hopping a little as it goes) - never up into the air. */
export const SWEEP_GAP = 0.5, MAX_SLIDE = 0.6, STEER = 0.5;
/* where leaves lie when nobody is there to say (the start, or an empty room), and the most a swept leaf can wander */
const GROUND_TOP = 0.7, GROUND_BOTTOM = 0.9;
export const MAX_LEAVES = 300;
const LAWN = 0.69, WANDER_TOP = LAWN, WANDER_BOTTOM = 0.92;
/* leaves lie, and are blown, no nearer the sides than this (a hand starts a sweep a little way outside the leaf, so it has to be in the picture): at the very edges they drift back in */
const EDGE = 0.12;
/* (a place that is too near a side is folded back in, not stacked up against the side) */
const inside = (x) => clamp(x < EDGE ? 2 * EDGE - x : x > 1 - EDGE ? 2 * (1 - EDGE) - x : x, EDGE, 1 - EDGE);
/* a player's reach band, as a share of their torso (shoulder to hip): from a little above the hips to about mid-thigh */
export const BAND = [-0.1, 0.3];
/* how fast a lying leaf slides sideways-in-depth toward the band of the player it is nearest to (screen heights a second) */
const SETTLE = 0.05;
/* how often a leaf comes down from the trees (seconds between, a range), in the ordinary way and in the leaf shower */
export const FALL = [0.13, 0.33], SHOWER_FALL = [0.043, 0.083];
/* the gust: it starts to show at GUST_WARN, blows from GUST_AT for GUST_LEN seconds (a bell: soft, hardest in the middle, soft); a lying leaf's top speed from it (screen widths a second), how far it carries a leaf (a range, screen widths), and the sides it never carries one into */
export const GUST_WARN = 20, GUST_AT = 22, GUST_LEN = 6, GUST_SPEED = 0.16, GUST_SIDE = 0.2, GUST_FAR = [0.05, 0.3];
/* the shower: the big tree shakes from SHOWER_AT to SHOWER_END (full shake for most of it), leaves rain down all that time */
export const SHOWER_AT = 45, SHOWER_END = 67;
/* the squirrel: it runs across the lawn for SQ_SECS, kicks SQ_KICK leaves (at most) out of the pile as it passes it */
export const SQ_SECS = 3.4, SQ_KICK = 21;
/* Cubo's countdown (a recording over the music): the cue starts at COUNT_AT, so that the word JUMP is heard at SWEEP_END exactly; the numerals 3, 2 and 1 show from each word for NUM_SECS */
export const COUNT_AT = SWEEP_END - COUNTDOWN_WORDS[3], NUM_SECS = 0.95;
/* the card for the jump comes up this long before it (the countdown builds) */
export const JUMP_CARD_AT = SWEEP_END - 2.5;

/* (the words when the pile is big enough: the move card shows a jump while they're up) */
const LEAF = 'fallenleaf', JUMP_IN = 'JUMP IN!';

export default {
  id: 'leaf-pile', moods: ['move', 'versus'], unit: 'leaves', name: 'Leaf Pile', stars: 1, accent: color('autumn.amber'), secs: ROUND,
  theme: 'autumn',   /* its theme (toolbox/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  moves: ['sweep', 'jump'],
  cover,
  create(n){ return new LeafPile(n); },
  /* the pacing checker's timeline of this round (src/games/pacing.js; `node tools/pacing-check.mjs leaf-pile`) */
  timeline(){ return timeline(); }
};

/* ----------------------------------------------------------------------------------------------------------------------------------------
   THE SCHEDULE (0079, 0070). Every surprise has its time, so no stretch is ever more than 15 s without one. Randomness is only in WHERE things come up (and which way the wind
   blows), never in whether. This one list is the single source of truth: the game runs from it, and `timeline()` (for the pacing checker) is made from it too.
   The gust is announced at 0:20 (the stage starts: the streaks show) and blows from 0:22; the countdown is not a surprise of its own (it is the build to JUMP IN).
   ---------------------------------------------------------------------------------------------------------------------------------------- */
export const SCHEDULE = [
  { at: 12, kind: 'flurry' },
  { at: GUST_AT, kind: 'gust' },
  { at: 35, kind: 'squirrel' },
  { at: SHOWER_AT, kind: 'shower' },
  { at: 58, kind: 'flurry' },
  { at: 70, kind: 'bigpile' }
];
/* the words of the round, and when (the first are the game's, the rest ride along with SCHEDULE; each is up for a few seconds) */
/* (big moments, 0092: the lettering of Finished!, smaller, with a warning sound; a hint stays in the small bubble. `warn: false` where a sound of its own comes with it.
   Moments here: "Get ready to jump!", JUMP IN! and the squirrel. Hints: "Sweep to the pile!", "What a pile!", "Wheee!".
   The flurries, the gust and the leaf shower have no words (owner, 2026-12-07): the falling leaves, the shaking tree and the wind's streaks and whoosh say it.) */
const WORDS = [
  { at: 75.2, text: 'Get ready to jump!', icon: LEAF, moment: true }
];
/* (at GUST_WARN the wind picks its way, as its streaks start to show) */
const EVENTS = [...SCHEDULE, { at: GUST_WARN, kind: 'gustWarn' }, ...WORDS.map(w => ({ at: w.at, kind: 'words', w }))].sort((a, b) => a.at - b.at);
/* the stages (the brief's table), for the tests and the stills tool; the pacing zones below are the checker's (a zone lasts 25-35 s; 0:00-0:20 is too short to be one) */
export const STAGES = [
  { id: 'warm-up', t0: 0, t1: 20 }, { id: 'gust', t0: 20, t1: 45 }, { id: 'leaf-shower', t0: 45, t1: 70 }, { id: 'big-pile', t0: 70, t1: 80 }, { id: 'jump-in', t0: 80, t1: 90 }
];
export const ZONES = [
  { id: 'warm-up-and-gust', t0: 0, t1: 35, kind: 'zone', energy: 'warm' },
  { id: 'squirrel-and-shower', t0: 35, t1: 70, kind: 'zone', energy: 'build' },
  { id: 'big-pile-and-countdown', t0: 70, t1: SWEEP_END, kind: 'setpiece', energy: 'peak', main: true },
  { id: 'jump-in', t0: SWEEP_END, t1: ROUND, kind: 'finale', energy: 'finale' }
];
export function timeline(){
  const moments = [], cues = [];
  /* sweeping is the main move, asked all the time: an action every 4 s, cued 2 s ahead (the card at the start, the leaves themselves after that) */
  for (let t = 4; t <= SWEEP_END - 4; t += 4){ moments.push({ t, move: 'sweep', kind: 'action' }); cues.push({ t: t - 2, move: 'sweep' }); }
  for (const e of SCHEDULE) moments.push({ t: e.at, move: e.kind, kind: 'surprise' });
  /* the jump: the card comes up 2.5 s ahead, with Cubo's countdown; JUMP IN! is the celebration (nobody has to sweep in it) */
  moments.push({ t: SWEEP_END, move: 'jump', kind: 'action' }); cues.push({ t: JUMP_CARD_AT, move: 'jump' });
  moments.push({ t: SWEEP_END, move: 'celebrate', kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'sweep', extra: ['jump'] }, cues };
}

export const AUTUMN = {
  ground: {
    hills: ['autumn.straw', 'autumn.hay', 'autumn.hay'].map(n => rgbOf(color(n))),
    leaf: rgbOf(color('autumn.amber')), leafLit: rgbOf(color('ui.gold', 'shade')), leafShade: rgbOf(color('autumn.amber', 'shade')), trunk: rgbOf(color('earth.bark')),
    grass: [rgbOf(color('autumn.hay')), rgbOf(color('autumn.straw'))],
    farPeak: rgbOf(color('earth.sand', 'shade')), nearPeak: rgbOf(color('earth.sand', 'shade'))
  },
  /* the leaves in the air are autumn colours, by name (object colours, never a player's: 0078) */
  petals: LEAF_COLS
};
const COLS = LEAF_COLS;

/* where a player's hands can sweep without bending: { top, bottom } in screen heights, from their own body (null if we can't tell).
   Hip and shoulder landmarks give the torso; with no landmarks (the mouse), the centre and scale do. */
export function bandOf(p){
  if (!p || !p.present) return null;
  let hip = null, torso = null;
  const lm = p.lm, ok = (k) => k && (k.v ?? 1) > 0.3;
  if (lm && ok(lm[23]) && ok(lm[24]) && ok(lm[11]) && ok(lm[12])){
    hip = (lm[23].y + lm[24].y) / 2; torso = hip - (lm[11].y + lm[12].y) / 2;
  } else if (p.centre && p.scale){
    torso = p.scale / 2.4; hip = p.centre.y + torso / 2;
  }
  if (hip == null || !(torso > 0.02)) return null;
  /* (never above the lawn: a leaf lying at a tall player's hips hung in the sky) */
  const down = Math.max(0, LAWN - hip - BAND[0] * torso);
  return { top: hip + BAND[0] * torso + down, bottom: Math.max(hip + BAND[1] * torso + down, LAWN + 0.13), x: p.centre ? p.centre.x : 0.5 };
}

const bell = (t, a, b) => t <= a || t >= b ? 0 : Math.sin(Math.PI * (t - a) / (b - a));
/* the heap's outline: its height (0..1 of the pile's height) at u, -1 (left foot) to 1 (right foot). Soft slopes and a wide foot (a bell, not a half disc), the peak a little left
   of the middle, and a few lumps along the top; never above 1, and 0 at both feet */
export const heapAt = (u) => {
  if (u <= -1 || u >= 1) return 0;
  const w = 2 * Math.pow((u + 1) / 2, 0.82) - 1, b = Math.pow(1 - w * w, 1.35), lump = 0.045 * Math.sin(u * 7.3 + 2.7) + 0.06 * Math.sin(u * 15.7 + 2.1);
  return clamp(b * (0.93 + lump) / 1.02, 0, 1);
};

/* the Autumn theme with the camera pulled back to z: its sky and clouds stay, its hills (painted once) shrink a little toward the pile's foot, with their mirror image on either side to fill
   the picture, and its far wood fades into them; the front lawn stays. False when the painted art isn't there */
function drawLand(c, W, H, t, z){
  const k = c.getTransform?.()?.a || 1, w = W * k, h = H * k, y = PILE.y, s = landZoom(z), wood = clamp(2 * z - 1, 0, 1);
  const land = (trees) => sprite('leaf-pile-land|' + [W, H, k, trees.length], w, h, (g) => { g.scale(k, k); drawTheme(g, W, H, 'autumn', { sky: false, clouds: false, trees }); });
  const bare = z < 1 && themeOn('autumn') && aiOn('autumn-tree-wide') && land([]);
  if (!bare) return drawTheme(c, W, H, 'autumn', { t, trees: AUTUMN_TREES });
  drawTheme(c, W, H, 'autumn', { t, strips: false });
  for (const [im, a] of [[bare, 1], [wood && land(AUTUMN_TREES), wood]]) if (a) for (const side of [-1, 1, 0]){
    c.save(); c.globalAlpha = a; c.translate(W * (0.5 + side * s), H * y); c.scale(side ? -s : s, s);
    c.drawImage(im, 0, 0, w, h * y, -W / 2 - 1, -H * y, W + 2, H * y + 2); c.restore();
  }
  c.drawImage(bare, 0, h * y, w, h * (1 - y), 0, H * y, W, H * (1 - y));
  return true;
}

/* a square of leaves that repeats, for a tall pile's body, each with a soft shadow under it (null without the painted leaf) */
const TILE = 640;
const leafTile = () => aiOn('leaf') ? sprite('leaf-pile-tile', TILE, TILE, (g) => {
  g.fillStyle = COLS[4]; g.fillRect(0, 0, TILE, TILE);
  const R = rng(8);
  for (let i = 0; i < 230; i++){
    const x = R() * TILE, y = R() * TILE, rot = R() * 6.28, h = 80 + R() * 30, col = COLS[[0, 4, 0, 3, 0, 4, 1][i % 7]];
    for (const dx of [-TILE, 0, TILE]) for (const dy of [-TILE, 0, TILE]){
      g.globalAlpha = 0.3; drawTinted(g, 'leaf', color('earth.bark'), x + dx + 3, y + dy + 6, h, { rot });
      g.globalAlpha = 1; drawTinted(g, 'leaf', col, x + dx, y + dy, h, { rot });
    }
  }
}) : null;

/* A heap of leaves standing at the pile's place, half its width at the foot (hw) and its height (top) in pixels. Its outline is a raked heap, not a dome (owner, 2026-12-10: "it looks too
   round"): wide at the foot with soft slopes, a peak a little off the middle, lumps along the top, and `edge` leaves of `size` along it (every fourth one along the foot). Close up its body is the painted pile; far off
   (`far` 0 to 1) that turns into many small leaves with the light from the left */
function heap(c, W, H, { hw, top, size, edge, far = 0, wob = 0, bounce = 0 }){
  const cx = PILE.x * W, cy = PILE.y * H, r = hw / 1.5, U = H / 900, lift = top + bounce, foot = hw * 0.07;      /* (foot: how far its front bulges toward us, or it stands on a ruler) */
  /* (a light soft shadow under it: it was a heavy dark one) */
  c.fillStyle = alpha('shade.shadow', 0.07); c.beginPath(); c.ellipse(cx + r * 0.15, cy + r * 0.06, hw * 1.08, r * 0.24, 0, 0, 6.2832); c.fill();
  c.save(); c.translate(cx, cy); c.scale(1 + wob, 1 - wob * 0.8);
  c.save(); c.beginPath(); c.moveTo(-hw, 2);
  for (let i = 0; i <= 64; i++){ const u = -1 + i / 32; c.lineTo(u * hw, -lift * heapAt(u)); }
  c.quadraticCurveTo(0, foot * 2, -hw, 2); c.closePath();
  const tile = far > 0 && leafTile(), pile = aiOn('leaf-pile');
  if (!pile && !tile){ c.fillStyle = COLS[4]; c.fill(); }
  if (pile && !(tile && far === 1)){
    /* (the picture is a half disc, taller than the heap everywhere inside it; its last tenth is loose leaves under the dome: that strip goes below the foot, out of the cut) */
    const ph = top * 1.4;
    c.save(); c.clip(); drawTinted(c, 'leaf-pile', COLS[0], 0, 2 - ph * 0.4, ph, { sx: (hw * 2.1) / (ph * 1024 / 446) }); c.restore();
  }
  if (tile){
    const light = c.createLinearGradient(-hw, 0, hw, 0);
    light.addColorStop(0, alpha('sky.sunGlow', 0.28)); light.addColorStop(0.45, alpha('sky.sunGlow', 0)); light.addColorStop(0.5, alpha('shade.shadow', 0)); light.addColorStop(1, alpha('shade.shadow', 0.3));
    c.globalAlpha = far;
    c.save(); c.scale(size * U, size * U); c.fillStyle = c.createPattern(tile, 'repeat'); c.fill(); c.restore();
    c.fillStyle = light; c.fill();
  }
  c.restore();
  /* the leaves along its edge, some a little past it, so the outline is leaves and not a smooth line (the same scatter every frame, evenly spread, and each stays where it is as more come in between) */
  let sd = 0x2f6e2b1; const R = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const band = 0.22 * Math.min(1, size);
  for (let i = 0; i < edge; i++){
    const u = ((i * 0.618034 % 1) * 2 - 1) * 0.96, x = u * hw, y = -lift * (i % 4 ? heapAt(u) * (1 + band * (R() - 0.636)) : -foot / lift * (1 - u * u)), rot = R() * 6.28, sz = (1.15 + R() * 0.5) * size * U, col = COLS[i % COLS.length];
    if (!drawTinted(c, 'leaf', col, x, y, sz * 50, { rot })) leaf(c, x, y, sz, rot, col);
  }
  c.restore();
}

class LeafPile {
  /* is that player standing in their place now (a player who has left has no place to credit) */
  _here(i){ return i >= 0 && i < this.players && !!(pose.players[i] && pose.players[i].present); }
  _present(){ const out = []; for (let i = 0; i < this.players; i++) if (this._here(i) && pose.players[i].centre) out.push(i); return out; }
  constructor(players){
    this.k = tuned('leaf-pile');           /* (the owner's tuning sliders, Settings > Tuning: read once a round; the defaults are the numbers this file always had) */
    this.players = players;
    this.score = Array.from({ length: MAX_PLAYERS }, () => 0);      /* each player's own count */
    this.swept = Array.from({ length: MAX_PLAYERS }, () => 0);      /* leaves (for the playtest; never shown) */
    this.leaves = []; this.bands = []; this.bandBy = [];
    this.pile = 0; this.piles = 0; this.peak = 0; this.finale = 0; this.kS = 0;      /* (piles: 1 once it has burst; kS: the size it is drawn at, eased) */
    /* the lawn at the start: the tuned number for one player (46), more for more of the people who are here (each extra person adds 0.4 of that: more hands, more leaves for them to find) */
    for (let i = 0, n = Math.round(this.k.leaves * (0.6 + 0.4 * Math.max(1, this._present().length))); i < n; i++) this._leaf(true);
    this.ready = 0;             /* seconds since JUMP IN! (0: not yet, or already burst) */
    this.jumped = new Set();
    this.burstT = 0; this.burstAge = 99;
    this.fallT = 1;
    this.ev = 0; this.cued = false;
    this.t = 0; this.over = false;
    this.gustDir = 1; this.wind = 0; this.windVis = 0; this.shake = 0;
    this.sq = null; this.wob = 0;
    this.bursts = []; this.swooshes = []; this.hp = {}; this.sound = { land: 0, hand: {} };
    this.j = new Juice();
    this.jumps = new JumpWatch(HOP);
    this.scene = new Scene(AUTUMN);
    this.scene.rainbowAt = SWEEP_END;         /* (the one rainbow of the round comes with JUMP IN!: it was at a random time) */
    this.avatars = new Avatars();

    this.say = { icon: LEAF, text: 'Sweep to the pile!', t: 0 };
    this.moment = new MomentSlot();
    this.numeral = null;
  }

  /* the bands of the players here now */
  _bands(){
    this.bands = []; this.bandBy = [];
    for (let i = 0; i < this.players; i++){ const b = bandOf(pose.players[i]); this.bandBy[i] = b; if (b) this.bands.push(b); }
    return this.bands;
  }
  /* the band of a leaf's own player (the one it came down for), or of whoever is nearest to x (if anyone is here) */
  _bandAt(x, own = -1){
    const bs = this.bands.length ? this.bands : this._bands();
    if (own >= 0 && this.bandBy[own]) return this.bandBy[own];
    let best = null, d = 9;
    for (const b of bs){ const k = Math.abs(b.x - x); if (k < d){ d = k; best = b; } }
    return best;
  }
  /* a height to lie at, in the reach band of the player the leaf is for */
  _restY(x, own = -1){
    const b = this._bandAt(x, own);
    return b ? b.top + Math.random() * (b.bottom - b.top) : GROUND_TOP + Math.random() * (GROUND_BOTTOM - GROUND_TOP);
  }

  /* a leaf: lying on the grass (onGround), or falling from the trees. Gives it back (null when the lawn is full and there is nobody to make room for). */
  _leaf(onGround, x = EDGE + (1 - 2 * EDGE) * Math.random(), y = null, own = -1){
    if (this.leaves.length >= MAX_LEAVES){
      /* full: the lying leaf furthest from anyone playing makes way */
      const here = pose.players.slice(0, this.players).filter(p => p && p.present && p.centre).map(p => p.centre.x);
      if (!here.length) return null;
      let worst = -1, far = -1;
      this.leaves.forEach((L, n) => { if (L.air) return; const d = Math.min(...here.map(hx => Math.abs(L.x - hx))); if (d > far){ far = d; worst = n; } });
      if (worst < 0) return null;
      this.leaves.splice(worst, 1);
    }
    /* (beside the pile, however wide it is by now, not inside it) */
    const clear = Math.max(0.12, this._pileR() * 9 / 16 + 0.02), away = Math.abs(x - PILE.x) < clear ? (x < PILE.x ? -clear : clear) : 0;
    const L = {
      x: inside(x + away), y: y ?? (onGround ? this._restY(x + away, own) : -0.05),
      vx: 0, vy: 0, rot: Math.random() * 6.28, spin: 0, s: 0.8 + Math.random() * 0.5,
      col: COLS[(Math.random() * COLS.length) | 0], air: !onGround, rest: onGround ? 0 : this._restY(x + away, own),
      ph: Math.random() * 6.28, who: -1, own, z: 0, zv: 0, fl: Math.random() * 6.28, noPile: 0, cool: 0
    };
    this.leaves.push(L);
    return L;
  }

  /* ---- the schedule ---- */
  _events(){
    const t = this.t;
    /* (a stage jumped to - a test, a leap in time - does not fire everything it passed: only what is just due) */
    while (this.ev < EVENTS.length && EVENTS[this.ev].at <= t){ const e = EVENTS[this.ev++]; if (t - e.at < 1.5) this._fire(e); }
    /* Cubo's countdown: a recording that starts at COUNT_AT (the shell's song player plays it over the music; silent when it can't) */
    if (!this.cued && t >= COUNT_AT){
      this.cued = true;
      /* (no recording: Leaf Pile has no Cubo at all, not even his voice (the owner, 2026-12-12); the countdown is the numerals and a beep on each) */
    }
  }
  _fire(e){
    if (e.kind === 'words'){ if (e.w.moment) this.moment.say(e.w.text, { warn: e.w.warn !== false }); else this._say(e.w.icon, e.w.text); return; }
    if (e.kind === 'gustWarn'){ this.gustDir = Math.random() < 0.5 ? -1 : 1; return; }
    if (e.kind === 'flurry'){ this._flurry(); sfx.leafSweep?.(3, 0.3); }
    else if (e.kind === 'gust'){ sfx.gust?.(); }
    else if (e.kind === 'squirrel'){ this.sq = { t: 0, dir: Math.random() < 0.5 ? -1 : 1, kicked: false }; sfx.chitter?.(); }
    else if (e.kind === 'shower'){ sfx.leafSweep?.(12, 0.9); sfx.whoosh?.(); }
    else if (e.kind === 'bigpile'){ this._say(LEAF, 'What a pile!'); sfx.twinkle?.(); this.wob = 1; }
  }
  _say(icon, text){ this.say = { icon, text, t: 0 }; }

  /* a flurry: a handful of ordinary leaves drift down together near the players who are here, each into its player's reach band (a gentle surprise: no words, no bonus) */
  _flurry(){
    const here = this._present();
    for (let k = 0; k < FLURRY; k++){
      const who = here.length ? here[k % here.length] : -1;
      const x = who >= 0 ? clamp(pose.players[who].centre.x + (Math.random() - 0.5) * 0.3, 0.12, 0.88) : 0.2 + Math.random() * 0.6;
      const L = this._leaf(false, x, -0.05 - Math.random() * 0.15, who);
      if (L) L.vy = 0.03 + Math.random() * 0.05;
    }
  }

  /* ---- the gust, the shower and the squirrel, in time ---- */
  _weather(dt){
    const t = this.t;
    this.wind = bell(t, GUST_AT, GUST_AT + GUST_LEN);                                    /* how hard it blows now, 0..1 */
    this.windVis = bell(t, GUST_WARN + 0.5, GUST_AT + GUST_LEN + 2.5);                    /* how much of it shows (the streaks), a little longer either side */
    const ramp = clamp((t - SHOWER_AT) / 1.2, 0, 1), fade = clamp((SHOWER_END - t) / 5, 0, 1);
    this.shake = t >= SHOWER_AT && t < SHOWER_END ? ramp * fade : 0;
    /* the squirrel runs; as it passes the pile it kicks a few leaves out (the pile gets smaller; nobody's count does) */
    const q = this.sq;
    if (q){
      q.t += dt;
      q.x = q.dir > 0 ? -0.12 + 1.24 * q.t / SQ_SECS : 1.12 - 1.24 * q.t / SQ_SECS;
      if (!q.kicked && (q.dir > 0 ? q.x >= PILE.x - 0.06 : q.x <= PILE.x + 0.06)){ q.kicked = true; this._kick(q.dir); }
      if (q.t >= SQ_SECS) this.sq = null;
    }
  }
  _kick(dir){
    const n = Math.max(3, Math.min(SQ_KICK, Math.round(this.pile * 0.2)));
    this.pile = Math.max(0, this.pile - n);
    for (let k = 0; k < n; k++){
      const L = this._leaf(false, PILE.x + (Math.random() - 0.5) * 0.06, PILE.y - 0.08);
      if (!L) continue;
      L.noPile = 1.3; L.vx = dir * (0.08 + Math.random() * 0.4) + (Math.random() - 0.5) * 0.2; L.vy = -0.3 - Math.random() * 0.35; L.spin = (Math.random() - 0.5) * 12;
    }
    sfx.leafSweep?.(8, 0.8);
    this.j.kick(3);
  }

  step(dt, W, H){
    this.t += dt; this.say.t += dt; this.moment.step(dt);
    this.j.step(dt);
    if (this.t >= ROUND) this.over = true;
    const aspect = W / H;
    this._bands();
    this._events();
    this._weather(dt);

    /* leaves keep drifting down from the trees (a rain of them in the shower) */
    this.fallT -= dt;
    while (this.fallT <= 0){
      const shower = this.shake > 0, [a, b] = shower ? SHOWER_FALL : FALL;
      /* they come down near someone who's playing, within reach (in the shower, some all over, from the big tree's side too) */
      const here = this._present();
      /* (the gust shakes more leaves down too; more people, more leaves: each one still gets a good share, though not twice as many for twice the people) */
      this.fallT += (a + Math.random() * (b - a)) * (this.wind > 0.05 ? 0.5 : 1) / Math.sqrt(Math.max(1, here.length));
      const who = here.length ? here[(Math.random() * here.length) | 0] : -1;
      const wide = shower && Math.random() < 0.4;
      const near = who >= 0 && !wide ? pose.players[who].centre.x + (Math.random() + Math.random() - 1) * 0.2 : EDGE + (1 - 2 * EDGE) * Math.random();
      const L = this._leaf(false, inside(near), shower ? 0.12 + Math.random() * 0.2 : null, wide ? -1 : who);
      if (L && shower){ L.vx = 0.04 + Math.random() * 0.06; L.s *= 1.1; }
    }

    /* hands sweeping */
    const hands = [];
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      if (!p || !p.present) continue;
      for (const [side, h] of pose.mouse.active ? [['r', p.hands.right]] : [['l', p.hands.left], ['r', p.hands.right]]) if (h && h.speed > this.k.speed) hands.push([i, h, i + side]);
    }
    const pushed = {};
    for (const L of this.leaves){
      if (L.inPile) continue;
      if (L.cool > 0) L.cool -= dt;
      for (const [i, h, key] of hands){
        const dx = (L.x - h.x) * aspect, dy = L.y - h.y;
        if (dx * dx + dy * dy > this.k.reach * this.k.reach) continue;
        /* once per sweep, and only the way in: children sweep back and forth, and the way out does nothing */
        if (L.cool > 0) continue;
        const toward = Math.sign(PILE.x - L.x);
        if (!h.vx || Math.sign(h.vx) !== toward) continue;
        const speed = Math.min(MAX_SLIDE, Math.abs(h.vx) * 0.9);
        /* the hand's way, bent toward the pile */
        const px = (PILE.x - L.x) * aspect, py = PILE.y - L.y, d = Math.hypot(px, py) || 1;
        const ux = (1 - STEER) * toward + STEER * (px / d), uy = STEER * (py / d), n = Math.hypot(ux, uy) || 1;
        L.vx = (ux / n) * speed; if (!L.air) L.vy = (uy / n) * speed;     /* (a leaf still fluttering down keeps falling) */
        L.cool = SWEEP_GAP;
        L.spin = (Math.random() - 0.5) * 8; L.who = i;
        L.zv = Math.max(L.zv, 0.3 + 0.5 * speed);                           /* (it hops up off the grass a little, and flips) */
        pushed[key] = (pushed[key] || 0) + 1;
      }
    }
    /* the sound of a sweep: crunchier the more leaves it pushed at once (a hand makes one a tenth of a second at most) */
    for (const [key, n] of Object.entries(pushed)){
      const cd = this.sound.hand[key] || 0;
      if (cd <= 0){ sfx.leafSweep?.(n, 0.6); this.sound.hand[key] = 0.1; }
    }
    for (const key of Object.keys(this.sound.hand)) this.sound.hand[key] -= dt;
    this.sound.land -= dt;
    /* a soft swoosh trails each hand that is sweeping (drawing only) */
    for (const [, h, key] of hands){
      const p = this.hp[key];
      if (p && Math.hypot((h.x - p.x) * aspect, h.y - p.y) < 0.4) this.swooshes.push({ x0: p.x, y0: p.y, x1: h.x, y1: h.y, age: 0 });
    }
    this.hp = {}; for (const [, h, key] of hands) this.hp[key] = { x: h.x, y: h.y };
    for (const s of this.swooshes) s.age += dt;
    this.swooshes = this.swooshes.filter(s => s.age < 0.28);

    /* the leaves move: falling ones flutter down; pushed ones slide and slow; the gust slides the lying ones sideways */
    const dir = this.gustDir, w = this.wind;
    for (const L of this.leaves){
      if (L.inPile) continue;
      if (L.noPile > 0) L.noPile -= dt;
      if (w > 0.01){
        /* (it only pushes along the lawn, and it makes the leaf nobody's: a leaf the wind carries in is not anyone's sweep. Each leaf is carried only so far - its own share of GUST_FAR, a
           little or a lot - and never into the sides (GUST_SIDE): a leaf is never blown out of reach, and they land spread over the lawn, not in a line against a wall) */
        if (L.gb == null) L.gb = GUST_FAR[0] + (GUST_FAR[1] - GUST_FAR[0]) * ((L.ph * 7.31) % 1);
        const room = dir > 0 ? L.x < 1 - GUST_SIDE : L.x > GUST_SIDE;
        if (L.gb > 0 && room){
          const f = 0.6 + 0.8 * ((L.ph * 3.17) % 1);
          L.vx += dir * w * f * GUST_SPEED * 1.9 * dt * (L.air ? 0.5 : 1);
          L.gb -= Math.abs(L.vx) * dt;
          if (!L.air){ L.who = -1; L.zv = Math.max(L.zv, w * 0.35 * (0.5 + 0.5 * Math.sin(this.t * 7 + L.ph))); L.spin += dir * w * dt * 4; }
        }
      } else if (this.t > GUST_AT + GUST_LEN && L.gb != null) L.gb = null;
      if (L.air){
        L.vy += 0.35 * dt; L.vy = Math.min(L.vy, 0.16);
        L.x += (L.vx + Math.sin(this.t * 2 + L.ph) * 0.03) * dt; L.y += L.vy * dt;
        L.vx *= Math.pow(0.4, dt);
        L.rot += (L.spin || 1.5) * dt;
        L.fl += (5 + Math.abs(L.spin || 1.5) * 0.8) * dt;
        if (L.y >= L.rest && L.vy > 0){ L.y = L.rest; L.air = false; L.vy = 0; }
      } else {
        /* (it slides along the lawn: little up or down it - but once it is near the pile and on its way to it, it glides down into it, so a grown-up's leaves, lying higher up the picture, get there too) */
        const near = Math.hypot((PILE.x - L.x) * aspect, PILE.y - L.y) < PULL;
        L.x += L.vx * dt; L.y += L.vy * dt * (near ? GLIDE : 0.15);
        L.vx *= Math.pow(0.15, dt); L.vy *= Math.pow(0.15, dt); L.rot += L.spin * dt; L.spin *= Math.pow(0.1, dt);
        L.y = Math.min(WANDER_BOTTOM, Math.max(WANDER_TOP, L.y));
        const sp = Math.hypot(L.vx, L.vy);
        if (sp > 0.04 || L.z > 0) L.fl += (3 + sp * 22) * dt;
        /* a hop off the grass, and back down */
        if (L.zv > 0 || L.z > 0){ L.z += L.zv * dt; L.zv -= 2.4 * dt; if (L.z <= 0){ L.z = 0; L.zv = 0; } }
        /* a leaf lying still, away from the pile, settles into the reach band of the player it is nearest to */
        const b = this._bandAt(L.x, L.own);
        if (b && sp < 0.05 && Math.hypot((PILE.x - L.x) * aspect, PILE.y - L.y) > PULL * 0.6){
          const to = L.y < b.top ? b.top : L.y > b.bottom ? b.bottom : L.y;
          L.y += Math.max(-SETTLE * dt, Math.min(SETTLE * dt, to - L.y));
        }
      }
      /* never blown out of reach: the sides are a wall, and leaves at the very edges drift back in, where hands can reach them */
      if (L.x < 0.03 || L.x > 0.97){ L.x = Math.min(0.97, Math.max(0.03, L.x)); L.vx = -L.vx * 0.3; }
      if (!L.air && (L.x < EDGE || L.x > 1 - EDGE)) L.x += (L.x < 0.5 ? 1 : -1) * 0.05 * dt;
      /* nearly there: a gentle pull in, so a toddler's sweep lands */
      const px = (PILE.x - L.x) * aspect, py = PILE.y - L.y, d = Math.hypot(px, py);
      const moving = Math.hypot(L.vx, L.vy) > 0.05;
      if (moving && d < PULL && !L.air && !(w > 0.01)){ L.vx += (px / aspect) * dt * 2.5; L.vy += py * dt * 2.5; }
      /* lying right beside the pile: it creeps in by itself (the pile gathers what's at its edge - nobody's sweep, so nobody's count) */
      else if (!L.air && d < PULL * 0.6 && !(w > 0.01) && !(L.noPile > 0)){ L.x += (px / aspect) / d * 0.05 * dt; L.y += py / d * 0.05 * dt; }
      /* in! */
      if (!this.ready && !this.piles && !(L.noPile > 0) && d < this._pileR()) this._joins(L, W, H);
    }
    this.leaves = this.leaves.filter(L => !L.inPile);
    /* leaves come back down after a burst; keep the lawn stocked (not while the leaves are still raining down from the jump) */
    if (!this.piles) while (this.leaves.length < 18) this._leaf(true);

    /* JUMP IN!: now, at last (after Cubo's JUMP). Ready to jump in: whoever jumps; a little wait, then it bursts anyway */
    if (!this.ready && !this.piles && this.t >= SWEEP_END) this._full();
    if (this.ready){
      this.ready += dt;
      for (const i of this.jumps.step(dt, pose.players, this.players)){ this.jumped.add(i); sfx.spring?.(i * 3); }
      const here = pose.players.slice(0, this.players).filter(p => p.present).length;
      if ((here && this.jumped.size >= here) || this.ready > JUMP_WAIT) this._burst();
    } else this.jumps.step(dt, pose.players, this.players);
    this.burstT = Math.max(0, this.burstT - dt);
    /* after the burst, the leaves rain down for a long time; the round ends when its time does (ROUND) */
    if (this.piles){
      this.finale += dt; this.burstAge += dt;
      if (!this.wheee && this.finale >= 1.6){ this.wheee = true; this._say(LEAF, 'Wheee!'); }
      /* more leaves from the sky for a few seconds (a long rain) */
      if (this.finale < 5 && Math.random() < dt * 42){ const L = this._leaf(false, Math.random(), -0.05); if (L){ L.vx = (Math.random() - 0.5) * 0.1; L.spin = (Math.random() - 0.5) * 6; } }
    }

    /* the pile's size (drawn): eases to what it should be, and wobbles as it grows */
    const target = this._k();
    this.kS += (target - this.kS) * Math.min(1, dt * 3);
    this.wob = Math.max(0, this.wob - dt * 2.2);
    this.peak = Math.max(this.peak, this.pile);
    for (const b of this.bursts) b.age += dt;
    this.bursts = this.bursts.filter(b => b.age < 0.6);

    /* the numerals: 3, 2, 1 each on Cubo's word, JUMP! on the last */
    const since = this.t - COUNT_AT; this.numeral = null;
    for (let n = 0; n < 4; n++){
      const u = since - COUNTDOWN_WORDS[n];
      if (u >= 0 && u < NUM_SECS) this.numeral = { text: n < 3 ? String(3 - n) : 'JUMP!', age: u, last: n === 3 };
      if (u >= 0 && !(this.beeped & (1 << n))){ this.beeped = (this.beeped || 0) | (1 << n); if (u < 0.5) sfx.readyBeep?.(n + 1); }    /* 3, 2, 1 rising, JUMP the highest and longest */
    }


    this.scene.step(dt, { t: this.t, p: 0.65 + 0.3 * Math.min(1, this.t / ROUND), storm: false, wind: 0.01 + 0.05 * this.windVis, joy: this.ready || this.piles ? 1 : 0.4, look: 0.5, rainbow: false });
    this.avatars.step(dt, this.players);
  }
  /* "Finished!": nothing scores now, but the world stays alive */
  holdStep(dt){ this.t += dt; this.j.step(dt); }

  /* a leaf joins the pile: its sweeper's count goes up by one, the pile wobbles, a small burst and a soft landing */
  _joins(L, W, H){
    L.inPile = true;
    this.pile += 1;
    /* the point goes to whoever swept it in, if they are still here: a player who has left has no place to credit (it is dropped) */
    if (L.who >= 0 && this._here(L.who)){
      this.score[L.who] += 1; this.swept[L.who]++; this.avatars.hit(L.x, L.y, L.who);
    }
    this.wob = Math.min(1.2, this.wob + 0.4);
    if (this.bursts.length < 8) this.bursts.push({ x: L.x, y: L.y, age: 0, seed: (this.pile * 7 + 3) % 29 + 1, big: false });
    if (this.sound.land <= 0){ sfx.leafLand?.(this._k()); this.sound.land = 0.07; }
    this._milestone();
  }

  /* how big the pile is, 0 to 1: a little with every leaf (slower at first, so four pairs of hands don't build a mountain in five seconds), never quite full (and never nothing, once the round has got going) */
  _k(){ return Math.max(1 - Math.exp(-((this.pile / GROW) ** 1.3)), PILE_FLOOR * Math.min(1, this.t / PILE_BY)); }
  /* how tall the pile is close up (screen heights, eased), how far the camera has pulled back for it, and how tall that makes it on screen */
  get tall(){ return 0.035 + this.kS * TALLEST; }
  get zoom(){ return this.stay || zoomFor(this.tall); }      /* (stay: where the camera was at the jump; it holds there while the leaves rain, or the trees swell back) */
  get seen(){ return this.tall * this.zoom; }
  /* how far from its middle a leaf has to be to count as in (screen heights) */
  _pileR(){ return 0.04 + 0.28 * Math.min(1, this.seen / 0.6); }
  /* (the words as the pile grows were today's; the brief's banners are on the schedule now) */
  _milestone(){}
  _full(){
    this.ready = 0.001; this.jumped.clear();
    this.moment.say(JUMP_IN, { warn: false });          /* (Cubo has just said JUMP, and the fanfare plays) */
    sfx.tada?.(0);
  }
  /* everyone jumped in: the pile bursts, and comes down all over */
  _burst(){
    this.stay = this.zoom; this.piles++; this.ready = 0; this.burstT = 1.5; this.burstAge = 0; this.finale = 0;
    const n = Math.min(Math.max(this.pile, 60), 240);
    for (let k = 0; k < n; k++){
      const L = this._leaf(false, PILE.x + (Math.random() - 0.5) * 0.1, PILE.y - 0.02);
      if (!L) break;
      L.noPile = 99; L.vx = (Math.random() - 0.5) * 1.4; L.vy = -0.5 - Math.random() * 0.6; L.spin = (Math.random() - 0.5) * 14;
    }
    this.peak = Math.max(this.peak, this.pile); this.pile = 0;
    sfx.hooray?.(); sfx.leafBurst?.();
    this.j.kick(10);
    this.wheee = false; this._say(LEAF, JUMP_IN);           /* (JUMP IN! is up as it bursts; "Wheee!" comes a moment after) */
  }

  draw(c, W, H){
    const U = H / 900;
    /* the AI art pilot (the art slots, toolbox/art-slots.js): Apple Catch's orchard backdrop, its greens turned autumn, in place of the painted scene's back */
    /* the shared Autumn theme first (the owner, 2026-12-11), its trees kept clear of the big one on the left */
    const z = this.zoom, painted = drawLand(c, W, H, this.t, z);
    if (!painted) this.scene.drawBack(c, W, H);
    /* the trees (they shake in the leaf shower) */
    const sway = Math.sin(this.t * 30) * this.shake * 0.014;
    if (pic('autumn-tree')){ drawTrees(c, W, H, sway, z, WOOD); drawTrees(c, W, H, sway, z); }
    else bigTree(c, W * 0.30, H * 0.70, U * 1.1, { shake: this.shake, t: this.t, trunk: 200 });
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    /* (no Cubos along the bottom in Leaf Pile: the owner, 2026-12-12: "leaf pile shouldn't show cubo - remove him". The players are their hands) */
    /* leaves on the ground behind the pile, the pile, then the rest */
    const sorted = [...this.leaves].sort((a, b) => a.y - b.y);
    for (const L of sorted) if (!L.air && L.y < PILE.y) this._drawLeaf(c, L, W, H, U);
    this._pile(c, W, H);
    for (const L of sorted) if (!L.air && L.y >= PILE.y) this._drawLeaf(c, L, W, H, U);
    const q = this.sq;
    if (q) this._squirrel(c, W, H, U, q);
    this.scene.drawFront(c, W, H, painted);
    for (const L of this.leaves) if (L.air) this._drawLeaf(c, L, W, H, U);
    /* the big burst of JUMP IN! (its first moments: leaves thrown high; the ones that stay are the real ones above) */
    if (this.burstAge < 1.5){
      const k = this.burstAge * 0.8, a = 1 - clamp((this.burstAge - 0.4) / 0.7, 0, 1);
      c.save(); c.globalAlpha = a; burstLeaves(c, W, H, PILE.x * W, 0.8 * H, { n: 45, k, seed: 9, height: 1.05 }); c.restore();
      landBurst(c, PILE.x * W, 0.86 * H, 3 * U, Math.min(0.9, this.burstAge * 0.8), 5);
    }
    for (const b of this.bursts) landBurst(c, b.x * W, b.y * H, (b.big ? 1.6 : 1) * U * 0.9 * leafZoom(z), 0.9 * b.age / 0.6, b.seed);
    /* the soft swooshes behind the sweeping hands */
    if (this.swooshes.length){
      c.save(); c.lineCap = 'round';
      for (const s of this.swooshes){
        const f = 1 - s.age / 0.28, mx = (s.x0 + s.x1) / 2 * W, my = (s.y0 + s.y1) / 2 * H - 14;
        for (const [o, a, k] of [[0, 0.5, 1], [-14, 0.28, 0.7], [14, 0.28, 0.7]]){
          c.strokeStyle = alpha('earth.snow', a * f); c.lineWidth = 11 * k * U * f + 2; c.beginPath(); c.moveTo(s.x0 * W, s.y0 * H + o); c.quadraticCurveTo(mx, my + o, s.x1 * W, s.y1 * H + o * 0.4); c.stroke();
        }
      }
      c.restore();
    }
    if (shook) c.restore();
    /* the gust: long curling streaks across the picture */
    if (this.windVis > 0.02) windStreaks(c, W, H, { t: this.t * 0.9, n: 9, k: this.windVis, seed: 6, dir: this.gustDir, top: 0.24 });
    /* Cubo's countdown on screen: the numeral lands on the word */
    const n = this.numeral;
    if (n){
      const land = Math.max(0, 1 - n.age / 0.25), pop = 1 + (n.last ? 0.2 : 0.28) * land * land, out = clamp((NUM_SECS - n.age) / 0.18, 0, 1);
      c.save(); c.globalAlpha = out; countdownNumeral(c, W, H, n.text, { y: 0.36, size: n.last ? 0.22 : 0.34, pop }); c.restore();
    }
    this.j.draw(c, H);
    this.avatars.drawMitts(c, W, H, this.players);
  }

  /* one leaf, as it is now: lying flat (and bigger than today's, in autumn colours), or flipping and fluttering while it is pushed, blown or falling */
  _drawLeaf(c, L, W, H, U){
    const s = L.s * U * 1.45 * leafZoom(this.zoom), x = L.x * W, y = (L.y - L.z) * H;
    const sp = Math.hypot(L.vx, L.vy);
    if (aiOn('leaf')){ drawTinted(c, 'leaf', L.col, x, y, s * 50, { rot: L.rot + 1.5708, sy: L.air || L.z > 0.002 || sp > 0.06 ? Math.cos(L.fl) : 1 }); return; }
    if (L.air || L.z > 0.002 || sp > 0.06) leafFlip(c, x, y, s, L.rot, L.col, { flip: Math.cos(L.fl), trail: L.vy < -0.35 ? Math.min(30, -L.vy * 40) * U : 0, dx: L.vx || 0.01, dy: L.vy });
    else leaf(c, x, y, s, L.rot, L.col, true);           /* (lying where it can be swept: the ink edge of a touchable, 0038) */
  }

  /* the pile as the camera sees it: growing and wobbling as leaves land (a tall one wobbles less), bouncing when it's ready; the taller, the steeper, its leaves smaller and more of them */
  _pile(c, W, H){
    const z = this.zoom, size = 1.2 * z ** 0.5, top = this.seen * H;
    heap(c, W, H, { hw: top * (0.8 + 0.7 * Math.exp(-5 * this.tall)), top, size, edge: Math.round(12 + 60 / size), far: clamp((1 - z) * 4, 0, 1),
      wob: this.wob * 0.05 * z * Math.sin(this.t * 24), bounce: this.ready ? Math.abs(Math.sin(this.t * 6)) * H * 0.008 : 0 });
  }

  /* the squirrel running through, in front of the pile: speed lines and a puff of dust behind it, a sparkle where it kicks */
  _squirrel(c, W, H, U, q){
    const x = q.x * W, y = H * 0.965, dir = q.dir, hop = 26 * Math.abs(Math.sin(q.t * 9));
    c.save(); c.lineCap = 'round'; c.strokeStyle = alpha('earth.snow', 0.7); c.lineWidth = 6 * U;
    for (const [dx, dy, l] of [[0, 0, 150], [-20, -36, 110], [-6, 30, 90], [-40, -70, 70]]){ const sx = x - dir * (210 + dx) * U, sy = y - 0.065 * H + dy * U; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - dir * l * U, sy); c.stroke(); }
    c.restore();
    if (aiOn('squirrel-run')) drawPic(c, 'squirrel-run', x, y - U * 70 - hop * U, U * 150, { flip: dir < 0 });
    else squirrel(c, x, y, U * 1.45, { dir, t: q.t, hop, style: 'a' });
    if (q.kicked && q.t < 1.9 + 0.1){ const f = clamp((q.t - 1.0) / 0.9, 0, 1); if (f < 1){ star4(c, W * (PILE.x + dir * 0.17), H * 0.8, 20 * (1 - f), color('earth.snow'), 0.2); star4(c, W * (PILE.x - dir * 0.1), H * 0.75, 14 * (1 - f), color('sky.sunGlow'), 0.5); } }
  }

  /* How to play (0091): the first move and words, shown on the start screen (the jump card still comes later in the round) */
  howTo(){ return { move: 'sweep', text: 'Sweep to the pile!', icon: LEAF, steps: [{ move: 'sweep', text: 'Sweep to the pile!', secs: 3 }, { move: 'jump', text: 'Jump in!', secs: 2.8 }] }; }
  /* the loading screen's moments (0298): sweeping, and then the jump into a big pile */
  teach(n){ if (n){ this.pile = 60; this.kS = this._k(); this._full(); } return n > 0; }
  needs(){ return this.over || this.piles ? null : this.ready ? 'jump' : 'sweep'; }
  /* the words, and each player's own count: the shell draws the score pills (a face and a number: 0083) */
  hud(){ return { score: this.score, showLives: false, scoreStyle: 'face', words: this.say, moment: this.moment.spec }; }
  /* arms go up a lot (and in the jump); Back on the remote still pauses */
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

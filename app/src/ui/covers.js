/* Game covers, like a games console's: one big picture of the game, and its
   name on it in a bold title.

   The built-in games each have their own cover art - a poster moment drawn
   from the game's own pieces (its balloons, its bear, its whale). Any other
   game gets a picture of itself instead, zoomed in below the words a game
   shows while it plays. The title goes on top in one of five styles: all
   cream with a dark outline (one family), each with its own tilt, layout
   and a touch of the game's colour. */
import { assets } from '../games/assets/index.js';
import { color, alpha } from '../games/assets/palette.js';
import { poster } from './posters.js';
import { aiOn, pic, drawPic, drawRecoloured } from './art-slots.js';
import { drawTheme, themeOn } from './themes.js';
import { drawSun } from '../games/assets/props.js';
import { VW as SH_W, VH as SH_H, TREE as SH_TREE, BASKET as SH_BASKET, SPRING_TREES as SH_TREES } from '../games/save-the-harvest/game.js';
import { field as bfField, view as bfView, project as bfProject, HOME_CAM, MOUND_Z } from '../games/big-swing/ballfield.js';
import { Scene } from '../games/pop-party-scene.js';
import { drawLook, objectColours } from '../games/balloon-look.js';
import { bearHead } from '../games/sleepy-bear/game.js';
import { whale, background, hotAir } from '../games/sky-painter/game.js';
import { leaf, AUTUMN, AUTUMN_TREES, TREE_AT, TREE_TALL, PILE, drawPile } from '../games/leaf-pile/game.js';
import { LEAF_COLS } from '../games/leaf-pile/leaf-fx.js';
import { drawBlock } from '../games/stack-it-high/game.js';
import tinyDash from '../games/tiny-dash/game.js';
import ninjaCourse from '../games/ninja-course/game.js';
import { coverArt as strikeAPoseArt } from '../games/strike-a-pose/art.js';
import { coverArt as mirrorMeArt } from '../games/mirror-me/art.js';
import { coverArt as lostAlienShipArt } from '../games/lost-alien-ship/art.js';
import { coverArt as snowmanRescueArt } from '../games/snowman-rescue/art.js';
import { raft as wwRaft, raftWake as wwWake, gem as wwGem, rubberDuck as wwDuck, beachBall as wwBall, swimRing as wwRing } from '../kit2d/raft.js';
import { crocE as wwCroc } from '../games/white-water/croc-ideas.js';
import { riverWorld } from '../kit2d/rowing.js';
import { party as gbParty, drawSocket as gbSocket, drawSolidPad as gbPad, drawSnake as gbSnake, smallBurst as gbBurst, flyPoint as gbFly, SPOT_R as GB_SPOT_R } from '../games/glow-beats/glow-party.js';
import { bear as bsBear } from '../games/big-swing/animal-team.js';
import { ballpark as bsPark, batter as bsBatter, ball as bsBall, trail as bsTrail, burst as bsBurst, swoosh as bsSwoosh, sparkle as bsSparkle } from '../games/big-swing/ballpark.js';
import { cover as mtCover } from '../games/move-train/art.js';
import { rocketSky, rocket, smokeTrail } from '../kit2d/rocket.js';
import { beachScene, sunPose, bakedBall, ballShadow, seagull } from '../games/keep-it-up/beach.js';
import { hat } from '../games/keep-it-up/game.js';
import { drawOrb } from '../ui/handfeel.js';
import { PLAYER_COLORS } from '../tracking/pose-shared.js';
import { GENERIC } from './crew.js';
import { normalizeLook } from './look.js';
const GENERIC_LOOK = (i) => normalizeLook(GENERIC[i % GENERIC.length]);   /* the four generic players, for a cover's riders */
import { cuboFigure, body as charBody } from './avatar-art.js';
import { ground as ppGround, plane as ppPlane, paintDrop as ppDrop, bigBalloon as ppBalloon, gloomBalloon as ppGloom, gloomKite as ppKite, cloud as ppCloud, splat as ppSplat } from '../games/paint-plane/art.js';
import { zoneAt as ppZoneAt } from '../games/paint-plane/game.js';
import * as PW from '../games/pips-way-home/art.js';
import { flower as ggFlower, rainCloud as ggCloud, drop as ggDrop } from './garden.js';
import { hedgehog as hhHog, paws as hhPaws, dizzyStars as hhDizzy, dugEarth as hhEarth, garden as hhGarden } from './hedgehog.js';
import { apple as acApple, basketBack as acBasketBack, basketFront as acBasketFront, orchardBack as acOrchard, canopy as acCanopy, frontGrass as acGrass } from '../games/apple-catch/art.js';

const hash = (i, k = 1) => (((i + 1) * 2654435761 * k) % 4294967296) / 4294967296;
/* a seeded random sequence (for scatters that shouldn't line up) */
const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const TAU = Math.PI * 2;

/* Pterry, big, from behind (the cover's, and the pop-out's): (x, y) the middle of the body, `span` the wing half-span, H the height the proportions follow, `rot` a tilt */
export function pterry(c, x, y, span, H, rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot);
  for (const side of [-1, 1]){
    c.fillStyle = '#e9915b'; c.beginPath(); c.moveTo(side * span * 0.06, 0);
    c.quadraticCurveTo(side * span * 0.6, -H * 0.2, side * span * 1.05, -H * 0.06);
    c.quadraticCurveTo(side * span * 0.8, H * 0.02, side * span * 0.7, H * 0.09);
    c.quadraticCurveTo(side * span * 0.4, H * 0.02, side * span * 0.25, H * 0.1);
    c.quadraticCurveTo(side * span * 0.12, H * 0.06, side * span * 0.06, H * 0.1); c.closePath(); c.fill();
    c.strokeStyle = '#2d6a78'; c.lineWidth = H * 0.012; c.lineCap = 'round';
    c.beginPath(); c.moveTo(side * span * 0.06, 0); c.quadraticCurveTo(side * span * 0.6, -H * 0.2, side * span * 1.05, -H * 0.06); c.stroke();
  }
  c.fillStyle = '#2d6a78'; c.beginPath(); c.ellipse(0, H * 0.04, span * 0.13, H * 0.1, 0, 0, TAU); c.fill();
  c.fillStyle = '#7cc6c0'; c.beginPath(); c.ellipse(0, H * 0.07, span * 0.07, H * 0.06, 0, 0, TAU); c.fill();
  c.fillStyle = '#2d6a78'; c.beginPath(); c.ellipse(0, -H * 0.09, span * 0.07, H * 0.06, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-span * 0.03, -H * 0.12); c.lineTo(0, -H * 0.22); c.lineTo(span * 0.05, -H * 0.11); c.closePath(); c.fill();
  c.restore();
}

/* ---------- the art: W x H, no words ----------
   Any shape: the hero is 16:9, the Discover banner and the old tiles 16:10, and Home's and All games' tiles are square (0100). Each is drawn from H (and W) so the composition holds in a square.
   `o.vacant` (0100): the cover without the piece that steps out of it on a lit tile (the game's `popout` recipe, below): Rocket Race without its big rocket, Sky Painter without its hot-air balloon,
   Keep It Up without its big ball (its shadow stays), Pterry Flight without Pterry. */
const ART = {
  'pop-party': (c, W, H) => {
    poster({ id: 'pop-party' })(c, W, H, 1.2);
    /* a balloon popping, front and centre */
    const x = W * 0.6, y = H * 0.42, cols = [...objectColours(), color('earth.snow')];
    for (let i = 0; i < 46; i++){
      const a = hash(i, 3) * TAU, d = H * (0.08 + hash(i, 5) * 0.26);
      c.save(); c.translate(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8); c.rotate(a * 2);
      c.fillStyle = cols[i % cols.length]; c.fillRect(-H * 0.012, -H * 0.006, H * 0.024, H * 0.012); c.restore();
    }
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = H * 0.008; c.lineCap = 'round';
    for (let i = 0; i < 10; i++){ const a = i / 10 * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * H * 0.05, y + Math.sin(a) * H * 0.05); c.lineTo(x + Math.cos(a) * H * 0.1, y + Math.sin(a) * H * 0.1); c.stroke(); }
  },
  'last-known-position': (c, W, H) => poster({ id: 'last-known-position' })(c, W, H, 2),
  'sky-painter': (c, W, H, o = {}) => {
    background(c, W, H, 'whale');
    /* broad strokes of paint, still wet */
    const strokes = [['#ff7aa8', 0.08, 0.7, 0.3, 0.42], ['#ffd25a', 0.05, 0.4, 0.28, 0.2], ['#79b3aa', 0.12, 0.88, 0.42, 0.72], ['#a98bff', 0.2, 0.18, 0.46, 0.08]];
    c.lineCap = 'round';
    for (const [col, x0, y0, x1, y1] of strokes){
      c.strokeStyle = col; c.globalAlpha = 0.85; c.lineWidth = H * 0.07;
      c.beginPath(); c.moveTo(W * x0, H * y0); c.quadraticCurveTo(W * (x0 + x1) / 2, H * (Math.min(y0, y1) - 0.12), W * x1, H * y1); c.stroke();
    }
    c.globalAlpha = 1;
    if (!o.vacant) hotAir(c, W * 0.14, H * 0.3, H / 1500, false);
    whale(c, W * 0.6, H * 0.5, H / 560, false, 0.6);
  },
  /* Tiny Dash: three tiny runners dashing over the rug of a giant playroom, balls rolling at them, sweets falling (the game's own scene, 9.4 seconds into a round played perfectly) */
  'tiny-dash': (c, W, H) => {
    const g = tinyDash.create(3); g.auto = true; g.warp(9.4);
    const s = H / 1080; c.save(); c.translate((W - 1920 * s) / 2, 0); c.scale(s, s); g.draw(c, 1920, 1080); c.restore();
  },
  /* Ninja Course: the treetop trail close up, the runner mid-jump over a log with the see-through ghost a stride ahead (the game's own scene, played perfectly to 14.15 s, no HUD, at 0103's close-up scale) */
  'ninja-course': (c, W, H) => {
    /* (a ghost a stride ahead: positions over time, as the game keeps them) */
    const ghost = { v: 1, time: 70, hz: 10, s: Array.from({ length: 720 }, (_, k) => [Math.round((k / 10 * 1.2 + 1.1) * 100) / 100, 0, 0]) };
    const g = ninjaCourse.create(1, { store: { raceOf: () => ghost, save: () => ({}), board: () => [], addBoard: () => [], load: () => null } }); g.auto = true; g.autoRun = 0.9; g.noHud = true; g.sxShare = 0.4; g.gyShare = 0.6; g.kShare = 1; g.warp(14.15);
    /* a wide tile shows the whole scene; a square one is the runner, the hurdle and the ghost close up */
    const wide = W / H > 1.4, s = H / 1080, tx = wide ? (W - 1920 * s) / 2 : W * 0.3 - 768 * s, ty = 0;
    c.save(); c.translate(tx, ty); c.scale(s, s); g.draw(c, 1920, 1080); c.restore();
  },
  /* Toy Works (strike-a-pose): a finished toy robot in the hole of a big tester, its lights green, another tester coming down the belt behind */
  'strike-a-pose': (c, W, H) => strikeAPoseArt(c, W, H),
  /* Mirror Me: Cubo's cut-out on the podium between two fairground mirrors, a pink and a green kid copying his pose, their outlines glowing gold */
  'mirror-me': (c, W, H) => mirrorMeArt(c, W, H),
  /* Lost Alien Ship: the ship come down crooked in a back garden at dusk, Zib waving, a loose plug glowing (the game's own pieces) */
  'lost-alien-ship': (c, W, H) => lostAlienShipArt(c, W, H),
  /* Pip's Way Home: the icy shore, Pip the baby penguin waving from a little iceberg, Mum flapping on the ice, two children cheering (the game's own pieces) */
  'pips-way-home': (c, W, H) => {
    const s = H / 1080, LW = W / s;
    c.save(); c.scale(s, s); PW.begin(c, LW);
    PW.polarSky(0); PW.farIce(1080 * 0.48); PW.iceSheet(-40, LW * 0.5, 1080 * 0.64, 500);
    PW.iceSheet(LW * 0.6, LW * 0.84, 1080 * 0.62, 70); PW.glow(LW * 0.72, 1080 * 0.48, 260, 'ui.gold', 0.4);
    PW.pip(LW * 0.72, 1080 * 0.63, 260, { pose: 'wave', face: 'happy' });
    PW.penguin(LW * 0.33, 1080 * 0.86, 380, { pose: 'flap', face: 'happy' });
    [0, 1].forEach((i, k) => { const x = LW * (k ? 0.9 : 0.12), feet = 1080 * 0.99; charBody(c, x, feet, 360, GENERIC_LOOK(i), 0, 'cheer', { still: true }); });
    c.restore();
  },
  /* Snowman Rescue: the finished snowman come alive in the snowy village square, dancing, the sun peeking from behind a cloud (the game's own pieces) */
  'snowman-rescue': (c, W, H) => snowmanRescueArt(c, W, H),
  /* Apple Catch: the orchard, two children's characters holding the one wicker basket, an apple dropping in, a golden apple and another falling from the canopy (the game's own pieces) */
  'apple-catch': (c, W, H) => {
    acOrchard(c, W, H, 0, 0);
    acApple(c, W * 0.7, H * 0.36, H * 0.05, 'ui.gold', { face: true, glow: 1, tilt: 0.2 });
    acApple(c, W * 0.3, H * 0.44, H * 0.045, 'thing.orange', { face: true, tilt: -0.3 });
    acCanopy(c, W, H, 0, 0);
    const h = H * 0.42, cx = W * 0.5, feet = H * 0.99, step = h * 0.5, top = feet - h * 0.34, bw = h * 1.28, d = h * 0.27;
    [0, 1].forEach((i, k) => { const x = cx + (k - 0.5) * step; c.save(); c.translate(x, feet); c.rotate(k ? 0.08 : -0.05); c.translate(-x, -feet); charBody(c, x, feet, h, GENERIC_LOOK(i), 0.9, 'hug', { face: { blink: false, look: [0.2, -0.8] } }); c.restore(); });
    acBasketBack(c, cx, top, bw, d);
    acApple(c, cx - bw * 0.16, top, H * 0.045, 'thing.scarlet', { tilt: -0.3 }); acApple(c, cx + bw * 0.14, top - H * 0.005, H * 0.045, 'thing.orange', { tilt: 0.3 });
    acBasketFront(c, cx, top, bw, d);
    acApple(c, cx, top - h * 0.78, H * 0.05, 'thing.scarlet', { face: true, joy: true, tilt: 0.15 });
    acGrass(c, W, H);
  },
  /* White Water: all rapids: one orange raft with four riders, a paddle each, in fast white water, a friendly crocodile in a party hat, a beach ball, a swim ring, a rubber duck and gems ahead */
  'white-water': (c, W, H) => {
    riverWorld(c, W, H, 0.4, { t: 1, rapids: 1, lanes: [] });
    const s = H * 0.62, cx = W * 0.73, cy = H * 0.5;
    wwCroc(c, W * 0.3, H * 0.2, Math.min(W * 0.36, H * 0.75) / 1.4, { t: 2 });
    wwBall(c, W * 0.52, H * 0.46, H * 0.07, 1, 1, { rot: 0.4 }); wwRing(c, W * 0.9, H * 0.18, H * 0.065, 1, 1, { rot: 0.2 });
    wwGem(c, W * 0.14, H * 0.52, H * 0.042, 1, 0); wwGem(c, W * 0.22, H * 0.84, H * 0.042, 1, 1); wwGem(c, W * 0.6, H * 0.1, H * 0.042, 1, 2);
    wwDuck(c, W * 0.38, H * 0.66, H * 0.07, 1);
    wwWake(c, cx, cy, s, 0.8, 0.5, 1);
    wwRaft(c, cx, cy, s, { riders: [0, 1, 2, 3].map(i => ({ tint: PLAYER_COLORS[i], look: GENERIC_LOOK(i), ang: [0.7, -0.6, -0.7, 0.6][i], lean: 0.6, wob: 0, cheer: 0 })), tilt: 0.14, t: 1 });
  },
  /* Big Swing: the ballpark from behind the plate: a batter mid-swing in the middle, the ball flying off over the balloons with a streak, the bear on the mound */
  'big-swing': (c, W, H) => {
    /* the game's own field from its home camera (kit2d/ballfield.js), the bear on the mound where the game puts him (aligned with the game, the owner 2026-12-12) */
    const v = bfView({ P: HOME_CAM.P.slice(), T: HOME_CAM.T.slice(), f: HOME_CAM.f }, W, H);
    bfField(c, v, { t: 1 });
    const m = bfProject(v, [0, 0, MOUND_Z]);
    if (m) bsBear(c, m.x, m.y, m.s * 2.6, { toss: 0.8, ball: false, t: 1 });
    const h = Math.min(H * 0.55, W * 0.45), x = Math.max(W * 0.52, h * 1.2), base = H * 0.98;
    bsTrail(c, x - h * 0.75, base - h * 0.5, W * 0.62, H * 0.12, W * 0.86, H * 0.2, H * 0.03, PLAYER_COLORS[1]);
    bsBall(c, W * 0.86, H * 0.2, H * 0.035, 0, 0.6);
    for (const [dx, dy] of [[-0.05, -0.03], [0.04, -0.05], [0.05, 0.03]]) bsSparkle(c, W * 0.86 + dx * H, H * 0.2 + dy * H, H * 0.016, color('earth.snow'));
    bsBurst(c, x - h * 0.8, base - h * 0.48, H * 0.06, PLAYER_COLORS[1], 0.2);
    bsSwoosh(c, x, base - h * 0.45, h, PLAYER_COLORS[1], 0.1);
    bsBatter(c, x, base, h, GENERIC_LOOK(1), 'bat-swing', 0);
  },
  /* Glow Beats: the glow party on its straight, flat road with posts and arches; the eight faint sockets, orange hex pads landed on some of them (a hit bursting in a player's colour), one pad flying in small
     down the road and a snake hold: a head with its orange tail running back toward the end of the road (the fly-in design, 2026-12-09) */
  'glow-beats': (c, W, H) => {
    gbParty(c, W, H, { t: 0.12, grid: { bpm: 120, firstBeat: 0.026 }, reduced: false, wild: 0.8, calm: 0, moon: 1,
      road: { D: 40.35, s: 1, arches: [{ z: 1.6, kind: 'arch', a: 1, ci: 0 }, { z: 3.5, kind: 'arch', a: 1, ci: 1 }, { z: 6.4, kind: 'arch', a: 1, ci: 2 }, { z: 10.5, kind: 'arch', a: 1, ci: 0 }] } });
    const R = H * GB_SPOT_R, at = (fx, fy) => [W * fx, H * fy];
    for (const [fx, fy] of [[0.4325, 0.21], [0.5675, 0.21], [0.4325, 0.86], [0.5675, 0.86], [0.10, 0.38], [0.10, 0.62], [0.90, 0.38], [0.90, 0.62]]) gbSocket(c, ...at(fx, fy), R);
    gbSnake(c, W, H, 0.5675, 0.21, R, 1, 0.3, [0.45, 0.62, 0.8]);
    gbPad(c, ...at(0.5675, 0.21), R);
    gbPad(c, ...at(0.90, 0.38), R); gbBurst(c, ...at(0.90, 0.38), R, PLAYER_COLORS[1], 0.4);
    gbPad(c, ...at(0.90, 0.62), R); gbBurst(c, ...at(0.90, 0.62), R, PLAYER_COLORS[3], 0.45);
    const [fx, fy] = gbFly(W, H, 0.4325, 0.86, 0.45); gbPad(c, fx, fy, R * 0.45);
    gbPad(c, ...at(0.4325, 0.21), R); gbBurst(c, ...at(0.4325, 0.21), R, PLAYER_COLORS[0], 0.35);
  },
  /* Paint Plane: two planes over the half-lit town, grey glum balloons and kites, two already burst into colour and smiling, the Big Balloon half coloured (the game's own pieces) */
  'paint-plane': (c, W, H) => {
    const s = H, cx = W / 2;
    ppGround(c, W, H, 1.2, ppZoneAt, (z, w) => w < 0.7 ? 1 : 0);
    ppBalloon(c, cx, s * 0.24, s * 0.12, { painted: 4, mood: 0.6, t: 1 });
    ppGloom(c, cx - s * 0.42, s * 0.45, s * 0.05, { id: 0, painted: true }); ppSplat(c, cx - s * 0.42, s * 0.45, s * 0.06, 0.3, PLAYER_COLORS[0]);
    ppGloom(c, cx + s * 0.4, s * 0.38, s * 0.05, { id: 2 }); ppKite(c, cx + s * 0.16, s * 0.5, s * 0.045, { id: 1, painted: true });
    ppKite(c, cx - s * 0.2, s * 0.36, s * 0.045, { id: 3 }); ppCloud(c, cx + s * 0.62, s * 0.55, s * 0.06);
    for (const [i, dx] of [[0, -0.22], [3, 0.22]]){
      for (let k = 0; k < 3; k++) ppDrop(c, cx + dx * s, s * (0.7 - k * 0.08), s * 0.011, PLAYER_COLORS[i]);
      ppPlane(c, cx + dx * s, s * 0.86, s * 0.1, { tint: PLAYER_COLORS[i], look: { ...GENERIC_LOOK(i), colour: ['sky', 'green', 'yellow', 'pink'][i] }, tilt: dx * 0.3, t: 0.3 });
    }
  },
  /* Move Train: the toy train in the meadow, Cubo on the cab roof showing a move, carriages with their move cards and a few stars in the players' colours (the title is the cover's) */
  'move-train': (c, W, H) => { mtCover(c, W, H, PLAYER_COLORS); },
  /* Tumble Town: the candy town mid-tumble: a row of towers tipping like dominoes, a volcano erupting, the peppermint ball with the child's band bowling in, a gold cupcake bursting */
  'tumble-town': (c, W, H) => { ttCover(c, W, H, PLAYER_COLORS[1]); },
  /* Hedgehog Hollow: the garden clearing from above, a golden hedgehog with its crown up behind a mossy rock in the middle, a dizzy one beside it (the game's own pieces) */
  'hedgehog-hollow': (c, W, H) => {
    c.fillStyle = color('meadow.grass'); c.fillRect(0, 0, W, H); hhGarden(c, W, H);
    for (const [x, y, rh, gold, mood] of [[0.36, 0.86, 0.3, false, 'dizzy'], [0.6, 0.98, 0.38, true, 'up']]){
      const rw = rh * H * 496 / 310, fy = y * H - rh * H * 0.85, hx = x * W - 0.27 * rh * H, sh = 0.75 * rh * H;
      hhEarth(c, x * W, y * H, rw);
      c.save(); c.beginPath(); c.rect(0, 0, W, fy); c.clip(); hhHog(c, hx, fy, sh, { up: 1, mood, gold, t: 0.3 }); c.restore();
      drawPic(c, 'mossy-rock', x * W, y * H - rh * H / 2, rh * H);
      hhPaws(c, hx, fy, sh, { up: 1 }); if (mood === 'dizzy') hhDizzy(c, hx, fy, sh, 0.6);
    }
  },
  'leaf-pile': (c, W, H) => {
    /* the game's own picture (aligned with the game, the owner 2026-12-12): the Autumn theme, the painted autumn tree on the left, the painted pile and a jump bursting out of it */
    if (themeOn('autumn') && aiOn('autumn-tree')){
      drawTheme(c, W, H, 'autumn', { t: 0, trees: AUTUMN_TREES });
      const U = H / 900, tp = pic('autumn-tree'), th = U * TREE_TALL * 1.1, tw = th * tp.width / tp.height, fx = W * TREE_AT.x, fy = H * TREE_AT.y;
      c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.ellipse(fx + 26 * U, fy + 4 * U, 150 * U, 20 * U, 0, 0, TAU); c.fill();
      c.drawImage(tp, fx - tw / 2, fy + 6 * U - th, tw, th);
      c.save(); c.translate(W * 0.18, 0); drawPile(c, W, H, 0.4); c.restore();
      const r = seeded(11), cols = LEAF_COLS, px = W * (PILE.x + 0.18);
      for (let i = 0; i < 26; i++){ const a = -Math.PI * (0.2 + r() * 0.6), d = 0.15 + Math.pow(r(), 0.7) * 0.4; leaf(c, px + Math.cos(a) * d * W * 0.4, H * 0.7 + Math.sin(a) * d * H * 0.9, H / (420 + r() * 300), r() * TAU, cols[i % cols.length]); }
      return;
    }
    const s = new Scene(AUTUMN); s.step(1 / 60, { t: 2, p: 0.4, storm: false, wind: 0.01, joy: 0.6, look: 0.5, rainbow: false });
    s.drawBack(c, W, H); s.drawFront(c, W, H);
    const cols = ['#d9853b', '#ecb35a', '#a9522f', '#c9682e', '#e2a03f'];
    /* the pile, and a jump into it: leaves everywhere */
    const r = seeded(11);
    for (let i = 0; i < 170; i++){ const a = r() * Math.PI, d = Math.sqrt(r()); leaf(c, W * (0.62 + Math.cos(a) * d * 0.3), H * (0.98 - Math.sin(a) * d * 0.2), H / 280, r() * TAU, cols[i % cols.length]); }
    /* (a burst going up from the pile) */
    for (let i = 0; i < 80; i++){ const a = -Math.PI * (0.15 + r() * 0.7), d = 0.1 + Math.pow(r(), 0.7) * 0.55; leaf(c, W * 0.62 + Math.cos(a) * d * W * 0.5, H * 0.84 + Math.sin(a) * d * H * 1.15, H / (200 + r() * 260), r() * TAU, cols[(i + 2) % cols.length]); }
  },
  /* Garden Grow: a cloud raining on a row of flowers opening, the sun peeking out */
  'garden-grow': (c, W, H) => {
    if (!drawTheme(c, W, H, 'spring', { t: 0, clouds: false })){ c.fillStyle = color('sky.high'); c.fillRect(0, 0, W, H); }
    c.save(); c.translate(W * 0.84, H * 0.2); drawSun(c, H * 0.08); c.restore();
    const cols = ['touch.cherry', 'touch.sunflower', 'touch.grape', 'touch.bubblegum', 'touch.tangerine', 'touch.skyBlue'], r = seeded(5);
    for (let i = 0; i < 26; i++) ggDrop(c, W * (0.2 + r() * 0.32), H * (0.3 + r() * 0.42), H * 0.013, false);
    ggCloud(c, W * 0.36, H * 0.2, W * 0.36, 1, '#5392ea');
    for (const [x, y, st, h, k] of [[0.08, 0.84, 2, 0.3, 0], [0.2, 0.96, 2, 0.42, 1], [0.34, 0.9, 1, 0.36, 2], [0.47, 0.98, 2, 0.46, 3], [0.62, 0.9, 2, 0.36, 4], [0.76, 0.97, 0, 0.36, 5], [0.9, 0.9, 2, 0.38, 0]])
      ggFlower(c, W * x, H * y, st, H * h, cols[k], { sway: (k - 3) * 0.02 });
  },
  'sleepy-bear': (c, W, H) => {
    const s = new Scene(); s.step(1 / 60, { t: 3, p: 0.3, storm: false, wind: 0, joy: 0.5, look: 0.5, rainbow: false });
    s.drawBack(c, W, H);
    /* (the owner, 2026-12-12: "The thumbnail for sleepy bear looks out of date": the game's painted cave on its hill, the bear peeking out with one eye, and its notes) */
    if (['bear-cave', 'bear-peek'].every(id => aiOn(id))){
      const cave = pic('bear-cave'), ch = H * 0.62, cw = ch * cave.width / cave.height, cx = W * 0.56, top = H * 0.74 - ch;
      drawPic(c, 'bear-cave', cx, top + ch / 2, ch, { w: cw });
      const mouthH = ch * 0.32; drawPic(c, 'bear-peek', cx, top + ch * 0.8 - mouthH * 0.575, mouthH * 1.15);
      s.drawFront(c, W, H);
      c.fillStyle = color('dusk.deep');
      for (const [x, y, k] of [[0.16, 0.3, 1], [0.28, 0.16, 0.8], [0.38, 0.36, 0.9], [0.86, 0.2, 0.8]]){
        const r = H * 0.026 * k; c.beginPath(); c.ellipse(W * x, H * y, r * 1.2, r, -0.4, 0, TAU); c.fill();
        c.fillRect(W * x + r * 0.9, H * y - r * 4.2, r * 0.38, r * 4.2);
      }
      return;
    }
    /* the bear's hill, close up, and the bear wide awake */
    c.fillStyle = '#7fae63'; c.beginPath(); c.ellipse(W * 0.6, H * 0.98, W * 0.5, H * 0.7, 0, Math.PI, TAU); c.fill();
    c.fillStyle = '#3a2f2a'; c.beginPath(); c.ellipse(W * 0.6, H * 0.72, W * 0.2, H * 0.27, 0, Math.PI, TAU); c.fill();
    bearHead(c, W * 0.6, H * 0.5, H / 560, { eye: 1, wake: 1, grumble: 0 }, 1);
    s.drawFront(c, W, H);
    c.fillStyle = '#5b6fb0';
    for (const [x, y, k] of [[0.18, 0.3, 1], [0.3, 0.18, 0.8], [0.4, 0.38, 0.9], [0.26, 0.52, 0.7]]){
      const r = H * 0.022 * k; c.beginPath(); c.ellipse(W * x, H * y, r * 1.2, r, -0.4, 0, TAU); c.fill();
      c.fillRect(W * x + r, H * y - r * 4, r * 0.35, r * 4);
    }
  },
  /* the new games' covers: drawn from shapes and emoji, no other game's code */
  'animal-gym': (c, W, H) => {
    const s = new Scene(); s.step(1 / 60, { t: 3, p: 0.35, storm: false, wind: 0, joy: 1, look: 0.5, rainbow: true });
    s.drawBack(c, W, H); s.drawFront(c, W, H);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    assets.draw(c, 'giraffe', W * 0.58, H * 0.46, H * 0.5);
    assets.draw(c, 'bunny', W * 0.8, H * 0.7, H * 0.22); assets.draw(c, 'frog', W * 0.36, H * 0.74, H * 0.22);
    assets.draw(c, 'elephant', W * 0.2, H * 0.5, H * 0.18); assets.draw(c, 'penguin', W * 0.9, H * 0.46, H * 0.18);
    c.fillStyle = '#fff6c8';
    for (const [x, y, r] of [[0.7, 0.14, 0.03], [0.4, 0.2, 0.02], [0.86, 0.3, 0.02]]){
      c.beginPath(); for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, q = k % 2 ? r * 0.35 : r; c.lineTo(W * x + Math.cos(a) * q * H, H * y + Math.sin(a) * q * H); } c.closePath(); c.fill();
    }
  },
  'rocket-race': (c, W, H, o = {}) => {
    /* three rockets (the first three player colours) racing up through the sky to the stars, the big one in front with its smoke behind it */
    rocketSky(c, W, H, 'space');
    for (const [i, x, y, s, fl] of [[2, 0.2, 0.34, 0.24, 0.8], [3, 0.74, 0.3, 0.26, 0.9], [0, 0.45, 0.5, 0.5, 1]]){
      smokeTrail(c, W * x, H * y, H * s, 6, 1.7, i + 1);
      if (o.vacant && i === 0) continue;
      rocket(c, W * x, H * y, H * s, PLAYER_COLORS[i], { flame: fl, t: 0.2 * i, tilt: [0.12, -0.1, 0.05][[2, 3, 0].indexOf(i)] });
    }
  },
  'keep-it-up': (c, W, H, o = {}) => {
    /* the sunny beach (sun in its hat, sandcastle, sea), a seagull gliding over it, and three beach balls in the air at lively angles, the big one in front;
       two hands (player colours) have just batted them up */
    beachScene(c, W, H, { warm: 0.4 });
    const sp = sunPose(W, H, null), R = sp.r;
    hat(c, sp.x, sp.y - R * 0.9, R, 0.06);
    seagull(c, W * 0.3, H * 0.2, H * 0.26, 0.55, 1);
    const ball = (x, y, r, spin, rot, gone) => { ballShadow(c, x, H * 0.8, r, 0.8); if (!gone) bakedBall(c, x, y, r, spin, rot); };
    ball(W * 0.15, H * 0.4, H * 0.1, 1.1, -0.5);
    ball(W * 0.88, H * 0.36, H * 0.115, 2.4, 0.6);
    ball(W * 0.52, H * 0.4, H * 0.24, 0.6, 0.3, o.vacant);
    /* the orbs, a hand each, under the balls they just hit */
    for (const [i, x, y, vx, vy] of [[0, 0.3, 0.64, 0.5, -1.2], [3, 0.76, 0.6, -0.4, -1.1]])
      drawOrb(c, W, H, { x, y, vx, vy, speed: Math.hypot(vx, vy), t: 0.3 * i }, PLAYER_COLORS[i], { phase: i });
    /* a few sparkles */
    c.fillStyle = color('sky.sunGlow');
    for (const [px, py, pr] of [[0.1, 0.1, 0.03], [0.7, 0.16, 0.022], [0.38, 0.68, 0.02]]){
      c.beginPath(); for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, q = k % 2 ? pr * 0.35 : pr; c.lineTo(W * px + Math.cos(a) * q * H, H * py + Math.sin(a) * q * H); } c.closePath(); c.fill();
    }
  },
  'ptero-flight': (c, W, H, o = {}) => {
    /* a sunset sky, far mountains, a smoking volcano and a pterodactyl gliding over the trees */
    const g = c.createLinearGradient(0, 0, 0, H * 0.62); g.addColorStop(0, '#6a4f9b'); g.addColorStop(1, '#ffb56b'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const sun = c.createRadialGradient(W * 0.22, H * 0.46, H * 0.02, W * 0.22, H * 0.46, H * 0.5); sun.addColorStop(0, 'rgba(255,240,200,.95)'); sun.addColorStop(1, 'rgba(255,240,200,0)');
    c.fillStyle = sun; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(110,90,140,.75)'; c.beginPath(); c.moveTo(0, H * 0.62);
    for (let i = 0; i <= 12; i++) c.lineTo(i * W / 12, H * (0.46 + hash(i, 7) * 0.1)); c.lineTo(W, H * 0.62); c.closePath(); c.fill();
    const gg = c.createLinearGradient(0, H * 0.6, 0, H); gg.addColorStop(0, '#a9c98c'); gg.addColorStop(1, '#4f9a5c'); c.fillStyle = gg; c.fillRect(0, H * 0.6, W, H * 0.4);
    c.textAlign = 'center'; c.textBaseline = 'bottom';
    assets.draw(c, 'volcano', W * 0.78, H * 0.63, H * 0.3);
    assets.draw(c, 'palm', W * 0.12, H * 0.8, H * 0.2); assets.draw(c, 'pinetree', W * 0.3, H * 0.76, H * 0.2); assets.draw(c, 'dinosaur', W * 0.5, H * 0.78, H * 0.2);
    /* the pterodactyl, big, from behind, over it all */
    if (!o.vacant) pterry(c, W * 0.5, H * 0.42, W * 0.3, H, -0.12);
  },
  /* Save the Harvest: the game's own orchard (aligned with the game, the owner 2026-12-12): Spring, the painted green tree hung with fruit, the wicker basket with apples in it,
     the raven hopping in on his stones */
  'save-the-harvest': (c, W, H) => {
    if (!drawTheme(c, W, H, 'spring', { t: 0, trees: SH_TREES })){ c.fillStyle = color('sky.high'); c.fillRect(0, 0, W, H); }
    const s = Math.max(W / SH_W, H / SH_H), ox = (W - SH_W * s) / 2, oy = (H - SH_H * s) / 2;
    c.save(); c.translate(ox, oy); c.scale(s, s);
    c.save(); c.translate(150, 110); drawSun(c, 44, { spin: 0 }); c.restore();
    if (aiOn('tree-green')){ c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.ellipse(SH_TREE[0], 650, 200, 28, 0, 0, TAU); c.fill(); drawPic(c, 'tree-green', SH_TREE[0], 503, 700, { w: 500 }); }
    const fruit = (x, y, sz, rot = 0) => { if (!(aiOn('apple-grey') && drawRecoloured(c, 'apple-grey', color('thing.scarlet'), x, y, sz, { rot }))) assets.draw(c, 'apple', x, y, sz, { rotate: rot }); };
    for (const [x, y, r] of [[470, 300, -0.2], [600, 250, 0.2], [660, 360, 0.1], [520, 410, -0.1], [420, 380, 0.3]]) fruit(x, y, 54, r);
    if (aiOn('basket-back') && aiOn('basket-front')){
      c.save(); c.translate(SH_BASKET[0], SH_BASKET[1]);
      c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.ellipse(0, 78, 120, 16, 0, 0, TAU); c.fill();
      drawPic(c, 'basket-back', 0, -28, 60, { w: 232 });
      fruit(-50, -40, 56, -0.3); fruit(10, -50, 56, 0.2); fruit(60, -36, 56, 0.4);
      drawPic(c, 'basket-front', 0, 22, 92, { w: 232 });
      c.restore();
    }
    if (aiOn('raven')) drawPic(c, 'raven', 1000, 150, 140);
    c.restore();
  },
  'stack-it-high': (c, W, H) => {
    /* the game's own meadow at the start of a round (the shared Spring theme when its pictures are there), as the game shows it */
    const s = new Scene(); s.step(1 / 60, { t: 2, p: 0, storm: false, wind: 0, joy: 1, look: 0.5, rainbow: false });
    s.drawBack(c, W, H); s.drawFront(c, W, H);
    /* a little building of big painted blocks: two cubes, a plank across them, an arch beside, a roof on top, and a dome */
    const u = H * 0.17, ground = H * 0.97, x0 = W * 0.72;
    const at = (kind, dx, bottom, w, h, col, mark, rot = 0) => drawBlock(c, x0 + dx * u, ground - (bottom + h / 2) * u, kind, w * u, h * u, rot, col, mark);
    at('cube', -0.5, 0, 1, 1, 'thing.teal', 'stars'); at('cube', 0.55, 0, 1, 1, 'thing.scarlet', 'dots');
    at('plank', 0.02, 1, 2.8, 0.45, 'thing.orange', 'band');
    at('roof', 0.02, 1.45, 1.8, 0.9, 'thing.scarlet', 'stripes');
    at('arch', -2.3, 0, 1.8, 1.0, 'thing.cocoa', 'dots'); at('dome', 2.4, 0, 1.55, 0.78, 'thing.teal', 'band');
    /* and the next one coming down, big and slow */
    drawBlock(c, W * 0.38, H * 0.4, 'pillar', u * 0.5, u * 1.3, -0.12, 'thing.orange', 'stars');
  }
};
/* the two Pop Party test games (LABS) show Pop Party's cover */
ART['pop-party-3d'] = ART['pop-party-25d'] = ART['pop-party'];
export const hasArt = (id) => !!ART[id];

/* ---------- close-ups (0174) ----------
   Home's and All games' square tiles show each cover cut close on its own hero (the bear in its cave, the whale, the raft), so the meadow and row of trees many covers
   share mostly drop out of the frame and the tiles stop looking alike (the owner, 2026-12-15: "the green on all the tiles is starting to look too similar"; he picked
   the close-up from four mock-ups). [x, y, size]: the square of the square cover that the tile shows, as fractions of its side. The art is drawn bigger and cut, so it
   stays sharp. Only the square tiles use it: the wide hero and banners show the whole scene. A game with none shows its whole cover. */
const CLOSE = {
  'pop-party': [0.02, 0.02, 0.7], 'white-water': [0.3, 0.08, 0.68], 'sleepy-bear': [0.2, 0.14, 0.6], 'leaf-pile': [0.04, 0.18, 0.8], 'stack-it-high': [0.28, 0.28, 0.72],
  'sky-painter': [0.08, 0.02, 0.8], 'keep-it-up': [0.2, 0.08, 0.62], 'ptero-flight': [0.08, 0.12, 0.8], 'save-the-harvest': [0.06, 0.22, 0.6], 'last-known-position': [0.12, 0.3, 0.6],
  'tiny-dash': [0.1, 0.35, 0.65], 'ninja-course': [0.15, 0.08, 0.5], 'glow-beats': [0.15, 0.1, 0.7], 'big-swing': [0.2, 0.25, 0.75], 'paint-plane': [0.15, 0.1, 0.7],
  'strike-a-pose': [0.1, 0.1, 0.8], 'mirror-me': [0.05, 0.2, 0.75], 'move-train': [0.4, 0.25, 0.6], 'apple-catch': [0.18, 0.3, 0.6], 'lost-alien-ship': [0.05, 0.15, 0.7],
  'pips-way-home': [0.1, 0.3, 0.7], 'tumble-town': [0.0, 0.25, 0.7], 'snowman-rescue': [0.25, 0.15, 0.7], 'hedgehog-hollow': [0.15, 0.2, 0.7], 'garden-grow': [0.05, 0.3, 0.7]
};
CLOSE['pop-party-3d'] = CLOSE['pop-party-25d'] = CLOSE['pop-party'];
export const closeOf = (id) => (ART[id] && CLOSE[id]) || null;
/* a pop-out pose given on the whole cover, moved to where that spot is on the close-up (x, y as fractions of the tile, scale grown with the art) */
export const closePose = (pose, crop) => {
  if (!crop) return pose;
  const [x, y, s] = crop, k = (v) => Math.max(0, Math.min(1, v));
  return { ...pose, x: k((pose.x - x) / s), y: k((pose.y - y) / s), scale: pose.scale / s };
};

/* ---------- pop-outs (0100) ----------
   A game's cover recipe may carry a `popout`: pieces of its art that step out of the tile when the tile is lit (Home draws them as a separate layer over the tile, never clipped by it, easing in and out
   in about 0.25 s; Calmer motion: not at all). A game with no `popout` of its own gets the shared stars (STARS, below).
     popoutOf(id)  ->  { pieces, vacate } | null
        pieces   1 to 13 of { w, h, ax, ay, draw(c, W, H), tucked, out, delay, vacate }
                   w, h      the piece's picture, as fractions of the tile's width (it is drawn once at the screen's own resolution: draw gets the canvas's pixel size W x H)
                   ax, ay    the point of the picture that the poses place, as fractions of the picture (its middle, or where a balloon's knot is)
                   tucked    where it sits while the tile is not lit, inside the tile: { x, y, scale, rot }, x and y as fractions of the tile (from its top left), rot in radians
                   out       where it stands when the tile is lit: the same four numbers; y below 0 is above the tile's top edge (keep it above about -0.4 for the piece's top, and off the title lettering)
                   delay     0 to 1, a share of the 0.25 s, so pieces leave one after another
                   vacate    true for a piece that is also in the cover: it shows only while the tile is lit, and the tile then shows the vacant cover (below) so it never shows twice
        vacate   true: the cover also has a vacant variant (`makeCover(g, { vacant: true })`: the art drawn without the piece that steps out)
   Drawn with the game's own kit parts (a balloon from pop-party-scene.js, the rocket from kit2d/rocket.js, a leaf from kit2d/leaf-fx.js, the beach ball from kit2d/beach.js, the hot-air balloon from
   games/sky-pictures.js, Pterry from this file), at the same outline weight as the cover. */
const balloonPiece = (r, look, rot, x, y, delay) => ({
  w: r * 2.8, h: r * 5.4, ax: 0.5, ay: 1.4 / 5.4, delay,
  draw(c, W){
    const k = W / 2.8, cx = W / 2, cy = 1.4 * k;
    c.strokeStyle = alpha('earth.snow', 0.75); c.lineWidth = Math.max(2, k * 0.05); c.lineCap = 'round';
    c.beginPath(); c.moveTo(cx, cy + k * 1.4); c.quadraticCurveTo(cx + k * 0.5, cy + k * 2.6, cx - k * 0.1, cy + k * 3.9); c.stroke();
    c.save(); c.translate(cx, cy); drawLook(c, k, look, k * 8); c.restore();
  },
  tucked: { x: x + (0.5 - x) * 0.5, y: 0.5, scale: 0.35, rot: 0 }, out: { x, y, scale: 1, rot }
});
const POPOUT = {
  /* four balloons rise past the top of the tile (the outer two hang over its sides) */
  'pop-party': { pieces: [[0.0, -10, 34, { c: 3, p: 'dots', c2: 0 }, -0.18, 0], [0.3, -78, 46, { c: 0, p: 'stripes', c2: 1 }, 0.1, 0.05], [0.66, -112, 54, { c: 1, p: 'stars', c2: 0 }, -0.06, 0.12], [0.98, -30, 36, { c: 2, p: 'cap', c2: 0 }, 0.16, 0.08]]
    .map(([x, y, r, col, rot, d]) => balloonPiece(r / 290, col, rot, x, y / 290, d)) },
  /* the big rocket of the cover blasts out above, its flame hanging over the tile; the cover without it (vacate) shows meanwhile */
  'rocket-race': { vacate: true, pieces: [{
    w: 1.17, h: 1.2, ax: 0.5, ay: 0.62 / 1.75, vacate: true, delay: 0,
    draw(c, W, H){ const S = H / 1.75; rocket(c, W / 2, S * 0.62, S, PLAYER_COLORS[0], { flame: 1, t: 0, tilt: 0 }); },
    tucked: { x: 0.45, y: 0.5, scale: 0.5 / 0.69, rot: 0.05 }, out: { x: 0.47, y: 0.02, scale: 1, rot: 0 }
  }] },
  /* thirteen leaves spill over the top and the sides from the pile */
  'leaf-pile': { pieces: (() => {
    const r = seeded(7);
    return [[0.08, -34], [0.22, -70], [0.38, -46], [0.52, -84], [0.68, -52], [0.82, -76], [0.94, -30], [-0.05, 30], [1.05, 14], [-0.04, 120], [1.04, 100], [0.3, -10], [0.76, -8]].map(([x, y], i) => {
      const sc = 1.3 + r() * 1.0, rot = r() * TAU, col = LEAF_COLS[i % LEAF_COLS.length], tx = 0.3 + r() * 0.4, ty = 0.6 + r() * 0.2, spin = (r() - 0.5) * 1.6, delay = r() * 0.3;
      return { w: 0.52, h: 0.52, ax: 0.5, ay: 0.5, delay, draw(c, W, H){ leaf(c, W / 2, H / 2, sc * W / 150, rot, col); },
        tucked: { x: tx, y: ty, scale: 0.3, rot: 0 }, out: { x, y: y / 290, scale: 1, rot: spin } };
    });
  })() },
  /* the big beach ball bounces up out of the frame (its shadow stays on the sand) */
  'keep-it-up': { vacate: true, pieces: [{
    w: 0.56, h: 0.56, ax: 0.5, ay: 0.5, vacate: true, delay: 0,
    draw(c, W, H){ bakedBall(c, W / 2, H / 2, W * 0.43, 0.6, 0.3); },
    tucked: { x: 0.52, y: 0.4, scale: 1, rot: 0 }, out: { x: 0.56, y: -0.15, scale: 1.05, rot: 0.9 }
  }] },
  /* the hot-air balloon floats up out of the corner (Sky Painter's painting is in the sky; the whale stays) */
  'sky-painter': { vacate: true, pieces: [{
    w: 0.36, h: 0.38, ax: 0.5, ay: 240 / 570, vacate: true, delay: 0,
    draw(c, W, H){ const s = W / 540; hotAir(c, W / 2, 240 * s, s, false); },
    tucked: { x: 0.14, y: 0.3, scale: 1, rot: 0 }, out: { x: 0.2, y: -0.1, scale: 1.7, rot: 0.08 }
  }] },
  /* Apple Catch: apples (and a golden one) pop up out of the basket and over the top of the tile, one after another */
  'apple-catch': { pieces: [[0.16, -0.1, 'thing.scarlet', -0.4, 0], [0.36, -0.26, 'thing.orange', 0.25, 0.12], [0.56, -0.34, 'ui.gold', -0.15, 0.22], [0.76, -0.22, 'thing.scarlet', 0.35, 0.08], [0.92, 0.02, 'thing.orange', -0.3, 0.3]]
    .map(([x, y, col, rot, delay]) => ({
      w: 0.24, h: 0.24, ax: 0.5, ay: 0.5, delay,
      draw(c, W, H){ acApple(c, W / 2, H * 0.54, W * 0.36, col, { face: true, glow: col === 'ui.gold' ? 1 : 0 }); },
      tucked: { x: 0.5 + (x - 0.5) * 0.25, y: 0.72, scale: 0.35, rot: 0 }, out: { x, y, scale: 1, rot }
    })) },
  /* (the owner, 2026-12-12: "every tile should have a pop out animation") */
  /* Rapid Riders: the river's treats leap out of the water: a gem, the duck, the swim ring, the beach ball and two more gems */
  'white-water': { pieces: [['gem', 0.08, -0.06, 0.16, 0, -0.3, 0], ['duck', 0.3, -0.24, 0.24, 0, 0.2, 0.1], ['ring', 0.52, -0.34, 0.22, 0, -0.25, 0.18], ['ball', 0.74, -0.24, 0.22, 0, 0.35, 0.06], ['gem', 0.93, -0.04, 0.16, 2, 0.3, 0.24], ['gem', 0.62, -0.08, 0.13, 1, -0.2, 0.3]]
    .map(([kind, x, y, w, k, rot, delay]) => ({
      w, h: w, ax: 0.5, ay: 0.5, delay,
      draw(c, W, H){ const r = W * 0.36; if (kind === 'gem') wwGem(c, W / 2, H / 2, r * 0.8, 1, k); else if (kind === 'duck') wwDuck(c, W / 2, H * 0.55, r, 1); else if (kind === 'ring') wwRing(c, W / 2, H / 2, r, 1, 1, { rot: 0.2 }); else wwBall(c, W / 2, H / 2, r, 1, 1, { rot: 0.4 }); },
      tucked: { x: 0.5 + (x - 0.5) * 0.3, y: 0.6, scale: 0.35, rot: 0 }, out: { x, y, scale: 1, rot }
    })) },
  /* Sleepy Bear: the bear's music notes float up out of the tile */
  'sleepy-bear': { pieces: [[0.1, -0.08, 1, -0.3, 0], [0.32, -0.28, 1.2, 0.2, 0.1], [0.58, -0.36, 1.4, -0.15, 0.2], [0.82, -0.2, 1.1, 0.3, 0.3], [0.96, 0.02, 0.9, -0.2, 0.15]]
    .map(([x, y, k, rot, delay]) => ({
      w: 0.14, h: 0.2, ax: 0.5, ay: 0.6, delay,
      draw(c, W, H){ const r = W * 0.22; c.fillStyle = color('dusk.high'); c.strokeStyle = color('earth.snow'); c.lineWidth = Math.max(2, W * 0.04); c.beginPath(); c.ellipse(W * 0.42, H * 0.72, r * 1.2, r, -0.4, 0, TAU); c.fill(); c.fillRect(W * 0.42 + r * 0.95, H * 0.72 - r * 5.2, r * 0.42, r * 5.2);
        c.beginPath(); c.moveTo(W * 0.42 + r * 1.37, H * 0.72 - r * 5.2); c.quadraticCurveTo(W * 0.42 + r * 3.2, H * 0.72 - r * 4.2, W * 0.42 + r * 2.4, H * 0.72 - r * 2.6); c.lineTo(W * 0.42 + r * 1.37, H * 0.72 - r * 3.9); c.fill(); c.beginPath(); c.ellipse(W * 0.42, H * 0.72, r * 1.2, r, -0.4, 0, TAU); c.stroke(); },
      tucked: { x: 0.3 + x * 0.2, y: 0.45, scale: 0.4, rot: 0 }, out: { x, y, scale: k, rot }
    })) },
  /* Stack It High: painted blocks tumble up out of the tile */
  'stack-it-high': { pieces: [['cube', 0.08, -0.08, 'thing.teal', 'stars', -0.5, 0], ['pillar', 0.3, -0.3, 'thing.orange', 'stars', 0.3, 0.1], ['roof', 0.56, -0.38, 'thing.scarlet', 'stripes', -0.15, 0.2], ['dome', 0.8, -0.2, 'thing.teal', 'band', 0.4, 0.06], ['cube', 0.96, 0.04, 'thing.scarlet', 'dots', 0.6, 0.26]]
    .map(([kind, x, y, col, mark, rot, delay]) => ({
      w: 0.27, h: 0.27, ax: 0.5, ay: 0.5, delay,
      draw(c, W, H){ const u = W * 0.7, [bw, bh] = kind === 'pillar' ? [0.42, 1] : kind === 'roof' ? [1, 0.55] : kind === 'dome' ? [1, 0.55] : [0.8, 0.8]; drawBlock(c, W / 2, H / 2, kind, bw * u, bh * u, 0, col, mark); },
      tucked: { x: 0.5 + (x - 0.5) * 0.3, y: 0.6, scale: 0.35, rot: 0 }, out: { x, y, scale: 1, rot }
    })) },
  /* Save the Harvest: the fruit the family saves bounces up out of the tile */
  'save-the-harvest': { pieces: [[0.1, -0.06, 'thing.scarlet', -0.35, 0], [0.32, -0.26, 'thing.orange', 0.25, 0.1], [0.56, -0.34, 'ui.gold', -0.15, 0.2], [0.78, -0.2, 'thing.scarlet', 0.3, 0.06], [0.95, 0.03, 'thing.orange', -0.25, 0.28]]
    .map(([x, y, col, rot, delay]) => ({
      w: 0.22, h: 0.22, ax: 0.5, ay: 0.5, delay,
      draw(c, W, H){ acApple(c, W / 2, H * 0.54, W * 0.36, col, { face: true }); },
      tucked: { x: 0.5 + (x - 0.5) * 0.25, y: 0.7, scale: 0.35, rot: 0 }, out: { x, y, scale: 1, rot }
    })) },
  /* Last Known Position: four stars twinkle up out of the tile, in the four object colours */
  'last-known-position': { pieces: [[0.12, -0.1, 'ui.gold', 0], [0.36, -0.3, 'thing.teal', 0.1], [0.64, -0.34, 'thing.orange', 0.2], [0.88, -0.12, 'thing.scarlet', 0.3]]
    .map(([x, y, col, delay]) => ({
      w: 0.18, h: 0.18, ax: 0.5, ay: 0.5, delay,
      draw(c, W, H){ const R = W * 0.44, r = R * 0.45; c.beginPath(); for (let k = 0; k < 10; k++){ const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r : R; c.lineTo(W / 2 + Math.cos(a) * q, H / 2 + Math.sin(a) * q); } c.closePath();
        c.fillStyle = color(col); c.fill(); c.lineWidth = Math.max(2, W * 0.05); c.lineJoin = 'round'; c.strokeStyle = color('shade.ink'); c.stroke(); },
      tucked: { x: 0.5 + (x - 0.5) * 0.3, y: 0.55, scale: 0.3, rot: 0 }, out: { x, y, scale: 1, rot: (x - 0.5) * 0.6 }
    })) },
  /* Pterry flies up out of the top of the tile */
  'ptero-flight': { vacate: true, pieces: [{
    w: 0.72, h: 0.42, ax: 0.5, ay: 0.55, vacate: true, delay: 0,
    draw(c, W, H){ const T = W / 0.72; pterry(c, W / 2, H * 0.55, T * 0.3, T, -0.12); },
    tucked: { x: 0.5, y: 0.42, scale: 1, rot: -0.12 }, out: { x: 0.5, y: -0.06, scale: 1.3, rot: 0.12 }
  }] }
};
/* every other tile (the owner, 2026-12-12: "every tile should have a pop out animation if it doesn't already have it"): the 3D and 2.5D Pop Parties share Pop Party's
   balloons, and any game with no pieces of its own (LABS, Store and made games too) gets four stars in the object colours, the same as Last Known Position's */
POPOUT['pop-party-3d'] = POPOUT['pop-party-25d'] = POPOUT['pop-party'];
const STARS = POPOUT['last-known-position'];
export const popoutOf = (id) => POPOUT[id] || STARS;

/* ---------- the titles: five styles, one family ---------- */
const INK = '#16161d';
const FONT = '"Segoe UI Black", "Arial Black", "Segoe UI", Inter, system-ui, sans-serif';
const lines = (name, max) => {
  const words = name.toUpperCase().split(/\s+/);
  if (name.length <= max || words.length < 2) return [words.join(' ')];
  let best = null;
  for (let k = 1; k < words.length; k++){ const a = words.slice(0, k).join(' '), b = words.slice(k).join(' '); const m = Math.max(a.length, b.length); if (!best || m < best.m) best = { m, ls: [a, b] }; }
  return best.ls;
};
const cream = (c, y, size) => { const g = c.createLinearGradient(0, y - size * 0.8, 0, y); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#fff1c2'); return g; };
/* the words, outlined, with a solid shadow of `drop` below them */
function word(c, t, x, y, size, drop, dx = 0, dy = size * 0.07){
  c.lineJoin = 'round';
  if (drop){ c.lineWidth = size * 0.16; c.strokeStyle = INK; c.strokeText(t, x + dx, y + dy); c.fillStyle = drop; c.fillText(t, x + dx, y + dy); }
  c.lineWidth = size * 0.11; c.strokeStyle = INK; c.strokeText(t, x, y);
  c.fillStyle = cream(c, y, size); c.fillText(t, x, y);
}
/* fit: the size that keeps the longest line inside `width` */
function fit(c, ls, size, width, style = ''){
  c.font = `${style} 900 ${size}px ${FONT}`;
  const w = Math.max(...ls.map(l => c.measureText(l).width));
  return w > width ? size * width / w : size;
}
const shade = (c, W, H, from = 0.45) => { const g = c.createLinearGradient(0, H * from, 0, H); g.addColorStop(0, 'rgba(12,10,30,0)'); g.addColorStop(1, 'rgba(12,10,30,.6)'); c.fillStyle = g; c.fillRect(0, 0, W, H); };

/* The titles (the owner, 2026-12-14: five styles, "it doesn't have to be all at the bottom left"; one lettering): five styles, each placed in
   one of four spots, all in the same cream letters with an ink edge and a drop in the game's colour, about the same size on every cover
   (a name of more than about 14 letters goes on two lines). No ribbons. `where`: 'bl' bottom left, 'bc' bottom centre, 'br' bottom right,
   'tl' top left (kept short of the top right, where the Get pill goes). */
const shadeTop = (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H * 0.5); g.addColorStop(0, 'rgba(12,10,30,.5)'); g.addColorStop(1, 'rgba(12,10,30,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); };
/* lay the title's lines (each [text, size, italic, tilt]) as a block in its spot; paint(line, x, y) draws one line at its left baseline */
function lay(c, W, H, where, rows, paint, extra = 0){
  const top = where === 'tl';
  if (top) shadeTop(c, W, H); else shade(c, W, H);
  const widths = rows.map(([t, size, it]) => { c.font = `${it ? 'italic ' : ''}900 ${size}px ${FONT}`; return c.measureText(t).width; });
  const bw = Math.max(...widths) + extra, gap = (i) => rows[i][1] * 0.92;
  const total = rows.reduce((a, r, i) => a + (i ? gap(i) : 0), 0);
  const x0 = where === 'bc' ? (W - bw) / 2 : where === 'br' ? W * 0.95 - bw : W * 0.055;
  let y = top ? H * 0.08 + rows[0][1] * 0.85 : H * 0.9 - total;
  rows.forEach((r, i) => { if (i) y += gap(i); const x = where === 'bc' ? (W - widths[i] - (i === rows.length - 1 ? extra : 0)) / 2 : where === 'br' ? W * 0.95 - widths[i] - (i === rows.length - 1 ? extra : 0) : x0; paint(r, x, y, i); });
}
const lineRows = (c, W, H, name, k, italic, max = 14) => { const ls = lines(name, max), size = fit(c, ls, H * k, W * 0.84, italic ? 'italic' : ''); return ls.map(l => [l, size, italic]); };
export const TITLES = {
  /* 1: straight */
  straight(c, W, H, name, col, where = 'bl'){
    lay(c, W, H, where, lineRows(c, W, H, name, 0.16, false), ([t, size], x, y) => { c.font = `900 ${size}px ${FONT}`; c.textBaseline = 'alphabetic'; word(c, t, x, y, size, col); });
  },
  /* 2: tilted, italic */
  tilt(c, W, H, name, col, where = 'bl'){
    lay(c, W, H, where, lineRows(c, W, H, name, 0.16, true), ([t, size], x, y) => { c.save(); c.translate(x, y); c.rotate(-0.045); c.font = `italic 900 ${size}px ${FONT}`; c.textBaseline = 'alphabetic'; word(c, t, 0, 0, size, col); c.restore(); });
  },
  /* 3: stacked, the last word biggest */
  stack(c, W, H, name, col, where = 'bl'){
    const ws = name.toUpperCase().split(/\s+/), last = ws.pop(), first = ws.join(' ');
    const big = fit(c, [last], H * 0.2, W * 0.8), small = first ? fit(c, [first], big * 0.55, W * 0.8) : 0;
    const rows = first ? [[first, small, false], [last, big, false]] : [[last, big, false]];
    lay(c, W, H, where, rows, ([t, size], x, y) => { c.font = `900 ${size}px ${FONT}`; c.textBaseline = 'alphabetic'; word(c, t, x, y, size, col, size * 0.06, size * 0.06); });
  },
  /* 4: a deep stepped 3D drop in the game's colour */
  deep(c, W, H, name, col, where = 'bc'){
    lay(c, W, H, where, lineRows(c, W, H, name, 0.16, false), ([t, size], x, y) => {
      c.font = `900 ${size}px ${FONT}`; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
      for (let k = 5; k >= 1; k--){ c.lineWidth = size * 0.12; c.strokeStyle = INK; c.strokeText(t, x, y + k * size * 0.025); c.fillStyle = col; c.fillText(t, x, y + k * size * 0.025); }
      word(c, t, x, y, size, null);
    });
  },
  /* 5: tipped the other way, with a sparkle after the last line */
  sparkle(c, W, H, name, col, where = 'br'){
    const rows = lineRows(c, W, H, name, 0.15, true, 12), size = rows[0][1];
    lay(c, W, H, where, rows, ([t, sz], x, y, i) => {
      c.save(); c.translate(x, y); c.rotate(0.035); c.font = `italic 900 ${sz}px ${FONT}`; c.textBaseline = 'alphabetic'; word(c, t, 0, 0, sz, col);
      if (i === rows.length - 1){
        const w = c.measureText(t).width, sx = w + sz * 0.4, sy = -sz * 0.62, r = sz * 0.32;
        c.fillStyle = '#fff1c2'; c.strokeStyle = INK; c.lineWidth = sz * 0.06;
        c.beginPath(); for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, q = k % 2 ? r * 0.38 : r; c.lineTo(sx + Math.cos(a) * q, sy + Math.sin(a) * q); } c.closePath(); c.stroke(); c.fill();
      }
      c.restore();
    }, size * 0.75);
  }
};
/* each built-in game's style and spot; any other game by its id (always the same pair) */
const ORDER = [['straight', 'bl'], ['tilt', 'bl'], ['stack', 'bl'], ['deep', 'bc'], ['sparkle', 'br'], ['straight', 'br'], ['tilt', 'tl']];
const STYLE = { 'animal-gym': ['straight', 'bl'], 'keep-it-up': ['sparkle', 'br'], 'ptero-flight': ['deep', 'bc'], 'pop-party': ['tilt', 'bl'], 'sky-painter': ['straight', 'br'],
  'leaf-pile': ['stack', 'bl'], 'sleepy-bear': ['stack', 'bl'], 'rocket-race': ['deep', 'bc'], 'stack-it-high': ['sparkle', 'tl'], 'last-known-position': ['tilt', 'bl'], 'save-the-harvest': ['sparkle', 'tl'] };
const pairOf = (id) => STYLE[id] || ORDER[[...String(id)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % ORDER.length];
export const styleOf = (id) => pairOf(id)[0];
export const spotOf = (id) => pairOf(id)[1];
/* the title's colour: the game's own, a little deeper */
const COLS = { 'animal-gym': '#1f9d63', 'keep-it-up': color('thing.teal', 'shade'), 'ptero-flight': '#d4743a', 'pop-party': '#ff4f93', 'sky-painter': '#3f7fd8', 'leaf-pile': '#e2702a', 'sleepy-bear': '#8a5a3b', 'rocket-race': color('touch.grape', 'shade'), 'stack-it-high': '#18a596', 'last-known-position': '#2fa36b', 'save-the-harvest': '#d9532c' };

/* ---------- a cover ---------- */
/* { art, cover }: canvases, w x h. `still` (a canvas of the game playing)
   is used when there's no art of its own - zoomed in below its words. */
/* Games whose art reads better drawn at the banner's own wide shape than cut
   from the cover (Sky Painter's whale is huge when cropped): banner(g) gives
   a draw(c, w, h) that paints the whole scene across the banner, or null. */
const WIDE = new Set(['sky-painter']);
let wideMade = null;
export function banner(g){
  if (!WIDE.has(g.id) || !ART[g.id] || typeof document === 'undefined') return null;
  return (c, w, h) => {
    if (!wideMade || wideMade.id !== g.id || wideMade.w !== w || wideMade.h !== h){
      const k = document.createElement('canvas'); k.width = w; k.height = h;
      const kc = k.getContext && k.getContext('2d'); if (!kc) return;
      try { ART[g.id](kc, w, h); } catch (e){ return; }
      wideMade = { id: g.id, w, h, k };
    }
    c.drawImage(wideMade.k, 0, 0, w, h);
  };
}

/* The art for a game that has no cover of its own (a creator's first versions): its look's two colours, soft
   circles, and a big sparkle - the title then goes on in one of the cover styles, like every other cover. */
export function generatedArt(cols = ['#8b7cff', '#4cc3e8'], w = 960, h = 600){
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext && cv.getContext('2d'); if (!c) return null;
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1] || cols[0]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(255,255,255,.16)';
  for (const [x, y, r] of [[0.15, 0.25, 0.22], [0.82, 0.18, 0.16], [0.7, 0.78, 0.28], [0.3, 0.9, 0.12]]){ c.beginPath(); c.arc(w * x, h * y, h * r, 0, TAU); c.fill(); }
  /* the sparkle */
  c.save(); c.translate(w * 0.7, h * 0.36); c.fillStyle = 'rgba(255,255,255,.55)';
  const R = h * 0.3, r = R * 0.22; c.beginPath();
  for (let i = 0; i < 8; i++){ const a = i * Math.PI / 4 - Math.PI / 2, d = i % 2 ? r : R; c.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
  c.closePath(); c.fill(); c.restore();
  return cv;
}

/* A creator's cover (an SVG picture, no words) as an image to draw. Loaded
   as a picture, so nothing in it can run; checked first all the same. */
const UNSAFE_COVER = /<\s*script|\bon\w+\s*=|javascript:|<\s*foreign|href|<\s*image|<\s*style|<\s*text|<\s*tspan|<\s*use\b|url\(\s*['"]?(?!#)/i;
export const coverSvgOk = (svg) => typeof svg === 'string' && svg.length > 20 && svg.length <= 12000 && /^\s*<svg[\s>]/i.test(svg) && !UNSAFE_COVER.test(svg);
export function svgImage(svg){
  return new Promise((ok) => {
    if (typeof Image === 'undefined' || !coverSvgOk(svg)) return ok(null);
    const im = new Image();
    im.onload = () => ok(im); im.onerror = () => ok(null);
    const s = /xmlns\s*=/.test(svg) ? svg : svg.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  });
}
/* `close` (0174): [x, y, size], cut the art to that square of it (closeOf): drawn bigger first (up to 3072 px), so the close-up stays sharp */
export function makeCover(g, { still = null, art: own = null, accent = '#6d5efc', w = 960, h = 600, vacant = false, close = null } = {}){
  if (typeof document === 'undefined') return null;
  const art = document.createElement('canvas'); art.width = w; art.height = h;
  const c = art.getContext && art.getContext('2d'); if (!c) return null;
  if (ART[g.id] && close){
    try {
      const [x, y, s] = close, bw = Math.min(3072, Math.round(w / s)), bh = Math.min(3072, Math.round(h / s));
      const big = document.createElement('canvas'); big.width = bw; big.height = bh;
      ART[g.id](big.getContext('2d'), bw, bh, { vacant });
      c.drawImage(big, x * bw, y * bh, s * bw, s * bh, 0, 0, w, h);
    } catch (e){ return null; }
  }
  else if (ART[g.id]){ try { ART[g.id](c, w, h, { vacant }); } catch (e){ return null; } }
  else if (own){
    try {
      /* (cut to fill, never stretched: a 16:10 picture on a 16:9 screen loses a little off its top and bottom) */
      const iw = own.naturalWidth || own.width || w, ih = own.naturalHeight || own.height || h, k = Math.max(w / iw, h / ih), sw = w / k, sh = h / k;
      c.drawImage(own, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, w, h);
    } catch (e){ return null; }
  }
  else if (still){
    const sy = still.height * 0.26, sh = still.height - sy, sw = Math.min(still.width, sh * w / h), sx = (still.width - sw) / 2;
    c.drawImage(still, sx, sy, sw, sh * sw / (sh * w / h), 0, 0, w, h);
  } else return null;
  const cover = document.createElement('canvas'); cover.width = w; cover.height = h;
  const cc = cover.getContext('2d');
  cc.drawImage(art, 0, 0);
  try { TITLES[styleOf(g.id)](cc, w, h, g.name || '', COLS[g.id] || accent, spotOf(g.id)); } catch (e){}
  return { art, cover };
}


/* the cover of Tumble Town, painted flat (the game itself is 3D: this is only its picture on Home): the candy meadow, a volcano, a row of towers tipping over one into the next, the ball, a gold burst */
function ttCover(c, W, H, band){
  const g = c.createLinearGradient(0, 0, 0, H * 0.62); g.addColorStop(0, color('sky.high')); g.addColorStop(1, color('zone.bookRose')); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = color('zone.rugTeal'); c.fillRect(0, H * 0.6, W, H * 0.4);
  c.fillStyle = color('zone.cream'); c.beginPath(); c.moveTo(W * 0.1, H * 0.62); c.lineTo(W * 0.9, H * 0.62); c.lineTo(W * 1.05, H); c.lineTo(-W * 0.05, H); c.closePath(); c.fill();
  const u = H / 100, base = H * 0.76;
  /* hills of gumdrops */
  [['thing.scarlet', 0.1, 0.1], ['ui.gold', 0.3, 0.07], ['thing.teal', 0.62, 0.09], ['dusk.rose', 0.9, 0.08]].forEach(([n, x, r]) => { c.fillStyle = color(n); c.beginPath(); c.ellipse(W * x, H * 0.6, H * r * 1.4, H * r, 0, Math.PI, 0); c.fill(); });
  /* the volcano */
  c.fillStyle = color('thing.cocoa'); c.beginPath(); c.moveTo(W * 0.64, base); c.lineTo(W * 0.69, H * 0.4); c.lineTo(W * 0.79, H * 0.4); c.lineTo(W * 0.84, base); c.closePath(); c.fill();
  c.fillStyle = color('thing.orange'); c.beginPath(); c.ellipse(W * 0.74, H * 0.4, W * 0.05, H * 0.012, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = color('earth.snow'); for (const [dx, dy, r] of [[0, -0.12, 0.05], [0.04, -0.2, 0.06], [-0.03, -0.28, 0.05]]){ c.globalAlpha = 0.85; c.beginPath(); c.arc(W * (0.74 + dx), H * (0.4 + dy), H * r, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; }
  /* the towers, tipping one into the next */
  const cols = ['earth.clay', 'zone.bookRose', 'thing.teal', 'earth.peach', 'zone.cream'];
  for (let i = 0; i < 6; i++){
    const x = W * (0.1 + i * 0.075), w = H * 0.07, h = H * (0.16 + (i % 3) * 0.04), tip = Math.max(0, (i - 1) * 0.16);
    c.save(); c.translate(x + w, base); c.rotate(tip); c.translate(-w, 0);
    c.fillStyle = color(cols[i % cols.length]); c.beginPath(); c.roundRect(0, -h, w, h, u * 0.8); c.fill();
    c.fillStyle = color('earth.snow'); c.fillRect(0, -h, w, u * 1.2);
    c.fillStyle = color('thing.scarlet'); c.beginPath(); c.arc(w / 2, -h - u * 0.8, u * 1.2, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  /* the ball, with the child's band, and a streak behind it */
  const bx = W * 0.2, by = H * 0.52, br = H * 0.11;
  c.fillStyle = color('earth.snow'); c.globalAlpha = 0.35; c.beginPath(); c.ellipse(bx - br * 1.7, by + br * 0.4, br * 1.6, br * 0.5, -0.25, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(bx, by, br, 0, Math.PI * 2); c.fill();
  c.fillStyle = color('thing.scarlet'); for (let k = 0; k < 4; k++){ c.beginPath(); c.moveTo(bx, by); c.arc(bx, by, br, k * Math.PI / 2, k * Math.PI / 2 + Math.PI / 4); c.closePath(); c.fill(); }
  c.strokeStyle = band; c.lineWidth = br * 0.28; c.beginPath(); c.arc(bx, by, br * 0.9, Math.PI * 0.1, Math.PI * 0.9); c.stroke();
  c.fillStyle = color('shade.ink'); for (const dx of [-0.3, 0.3]){ c.beginPath(); c.arc(bx + br * dx, by - br * 0.1, br * 0.09, 0, Math.PI * 2); c.fill(); }
  c.strokeStyle = color('shade.ink'); c.lineWidth = br * 0.06; c.beginPath(); c.arc(bx, by + br * 0.05, br * 0.28, 0.2, Math.PI - 0.2); c.stroke();
  /* a gold cupcake bursting at the end, and sprinkles everywhere */
  const gx = W * 0.5, gy = H * 0.5; c.fillStyle = color('ui.gold'); c.beginPath(); c.arc(gx, gy, H * 0.045, 0, Math.PI * 2); c.fill();
  c.strokeStyle = color('ui.gold'); c.lineWidth = u * 0.7; c.lineCap = 'round';
  for (let k = 0; k < 12; k++){ const a = k / 12 * Math.PI * 2; c.beginPath(); c.moveTo(gx + Math.cos(a) * H * 0.07, gy + Math.sin(a) * H * 0.07); c.lineTo(gx + Math.cos(a) * H * 0.11, gy + Math.sin(a) * H * 0.11); c.stroke(); }
  const sp = ['thing.scarlet', 'thing.teal', 'ui.gold', 'earth.snow', 'thing.orange', 'dusk.rose'];
  for (let k = 0; k < 40; k++){ const a = (k * 2.399) % (Math.PI * 2), d = 0.05 + ((k * 0.37) % 1) * 0.3; c.save(); c.translate(W * (0.5 + Math.cos(a) * d * 0.8), H * (0.4 + Math.sin(a) * d * 0.7)); c.rotate(k); c.fillStyle = color(sp[k % 6]); c.fillRect(-u * 0.9, -u * 0.25, u * 1.8, u * 0.5); c.restore(); }
}

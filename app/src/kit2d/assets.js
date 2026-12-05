/* The 2D asset library's catalogue (decision 0076): candidate assets for Orlis's 2D games, each drawn by code that already exists.
   The owner looks through them on the server's management page and keeps the few they like (the "Orlis set"); new 2D games are built from
   that set first. This file draws nothing of its own: every entry calls a kit piece or a game's own drawer (some game pieces are methods or
   private helpers of a game; where one is called here it is called as the game calls it, the output unchanged).

     { id, name, category, from: [game ids], draw(c, w, h, colour), wide?, colours?, desc? }  (desc: one short line the library shows under the name)

   A colourable asset (decisions 0077, 0078) is ONE entry: `colours` is its colour set as full palette names, in order (the four player colours
   `fav.*` for what IS a player: the character and the hand orb; the three object colours `thing.*` for things: the balloon), and draw gets the one to
   use (the full name) as its fourth argument. A fixed-colour asset has no `colours`.
   draw(c, w, h) paints the asset centred and fitted in a w x h box (the box's top-left is 0,0) on a transparent background. A scene is the
   exception: it is a whole background, drawn 16:9 and fitted into the box (`wide: true`); the box is then taller than the picture.
   Ids are stable kebab-case strings: the owner's picks are stored against them, so never rename one (add a new one).
   Palette by name only. How to add a candidate, and how the previews are made: docs/kit-2d.md, "The asset library".
   The kit's index (index.js) is plain re-exports only (app/test/kit2d.test.mjs), so this file sits beside it and is imported by its own path:
   import { CATALOGUE } from '../kit2d/assets.js'. */
import { color, alpha, GENERIC, normalizeLook, body, ANIMALS, drawAnimal, putXY, Orb, drawOrb, createFx, createFlyUps } from './index.js';
import { PLAYER_FAVS } from '../tracking/pose-shared.js';
import popParty from '../games/pop-party.js';
import keepItUp from '../games/keep-it-up.js';
import { Scene } from '../games/pop-party-scene.js';
import { lookOfColour } from '../games/balloon-look.js';
import { AUTUMN, leaf } from '../games/leaf-pile.js';
import { bearHead } from '../games/sleepy-bear.js';
import { drawBlock } from '../games/stack-it-high.js';
import { SHAPES } from '../games/stack-blocks.js';
import { drawCoach, poseAt, COACHES, coachUnit } from '../games/animal-coaches.js';
import { background as skyBackground, whale, hotAir } from '../games/sky-painter.js';
import { assets as library } from '../games/assets/index.js';
import { beachScene, giantBall, seagull, crab, sandMound, dolphin, umbrella, sandcastle } from './beach.js';

/* ---------- fitting ---------- */
const SCRATCH = 960;                         /* the size of the sheet an object is painted on before it is cropped and fitted */
let sheet = null;
const scratch = () => {
  if (!sheet){ sheet = document.createElement('canvas'); sheet.width = sheet.height = SCRATCH; }
  const g = sheet.getContext('2d', { willReadFrequently: true });
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, SCRATCH, SCRATCH); g.globalAlpha = 1;
  return g;
};
/* the box round everything painted (alpha above a hair), in sheet pixels */
function inked(g){
  const d = g.getImageData(0, 0, SCRATCH, SCRATCH).data;
  let x0 = SCRATCH, y0 = SCRATCH, x1 = -1, y1 = -1;
  for (let y = 0; y < SCRATCH; y++) for (let x = 0; x < SCRATCH; x++) if (d[(y * SCRATCH + x) * 4 + 3] > 10){ if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}
const PAD = 0.07;                            /* room round an object in its box, as a share of the box */
/* paint(g, S): paints the object roughly centred on a sheet S pixels square, and well inside it */
const fit = (paint, dflt = COLOURS[0]) => (c, w, h, colour) => {
  const g = scratch(); paint(g, SCRATCH, colour || dflt);
  const b = inked(g); if (!b) return;
  const k = Math.min(w * (1 - 2 * PAD) / b[2], h * (1 - 2 * PAD) / b[3]);
  c.save(); c.imageSmoothingQuality = 'high';
  c.drawImage(sheet, b[0], b[1], b[2], b[3], (w - b[2] * k) / 2, (h - b[3] * k) / 2, b[2] * k, b[3] * k);
  c.restore();
};
/* a whole background, drawn at 1920 x 1080 and fitted (not cropped) into the box */
const scene = (paint) => (c, w, h) => {
  const W = 1920, H = 1080, k = Math.min(w / W, h / H);
  c.save(); c.translate((w - W * k) / 2, (h - H * k) / 2); c.scale(k, k);
  c.beginPath(); c.rect(0, 0, W, H); c.clip();
  paint(c, W, H);
  c.restore();
};

const list = [];
const add = (id, name, category, from, draw, extra = {}) => { list.push({ id, name, category, from, draw, ...extra }); };
const COLOURS = PLAYER_FAVS.map(n => 'fav.' + n);     /* the five player colours (0073, 0108): sky = blue, green, yellow, pink, purple; for players only (0078) */
const THING_COLOURS = ['orange', 'teal', 'cocoa', 'scarlet'].map(n => 'thing.' + n);     /* the four object colours (0078, 0108, 0111), for colourable things; orange is the default */
const colourable = { colours: COLOURS };
const cat = { chars: 'Characters', play: 'Balloons & animals', toys: 'Toys & props', nature: 'Nature & sky', fx: 'Effects', scenes: 'Scenes' };

/* ---------- Characters: the crew (plain, no accessories: 0075), one asset in the four band colours; Cubo is the blue one ---------- */
const CREW_GAMES = ['pop-party', 'sleepy-bear', 'leaf-pile', 'stack-it-high', 'sky-painter', 'keep-it-up', 'animal-gym', 'save-the-harvest'];
add('crew', 'Crew character', cat.chars, CREW_GAMES, fit((c, S, colour) => {
  const at = Math.max(0, COLOURS.indexOf(colour)), g = at < GENERIC.length ? GENERIC[at] : { ...GENERIC[0], colour: colour.slice(4), face: { eyes: 'happy', mouth: 'smile' } }, look = normalizeLook(g);
  body(c, S / 2, S * 0.9, S * 0.8, look, 0, 'stand', { still: true });
}), { ...colourable, desc: 'Cubo is the blue one.' });

/* ---------- Balloons & animals ---------- */
/* Pop Party's balloon, in the four object colours (0078, 0111: the game's own glossy balloon, the same one it draws, with the colour's own shading) */
let pp = null, ki = null;
const popGame = () => pp || (pp = popParty.create(1));
const keepGame = () => ki || (ki = keepItUp.create(1));
add('balloon', 'Balloon', cat.play, ['pop-party'], fit((c, S, colour) => {
  const r = S * 0.28, b = { x: 0.5, y: 0.5, r: r / S, look: lookOfColour(colour), col: colour, kind: 'normal', tilt: 0, ph: 0, bouquet: true };
  /* (the balloon is drawn in a box S high, so its radius in screen heights is r / S) */
  popGame().t = 0; popGame()._balloon(c, b, S, S, 0);
}, THING_COLOURS[0]), { colours: THING_COLOURS });
/* the balloon animals: a dog, a giraffe, an elephant (one colour each, as the game picks them: their drawer takes an hue, not a palette colour, so they stay fixed) */
for (const [kind, hue, name] of [['dog', 28, 'Balloon dog'], ['giraffe', 48, 'Balloon giraffe'], ['elephant', 215, 'Balloon elephant']]){
  add('pop-animal-' + kind, name, cat.play, ['pop-party'], fit((c, S) => {
    if (!ANIMALS[kind]) return;
    drawAnimal(c, { kind, x: 0.5, y: 0.62, dir: 1, age: 0.6, hue, popped: 0 }, S, S);
  }));
}
/* the Animal Gym coaches (each its own animal, at rest) */
const COACH_NAMES = { giraffe: 'Giraffe coach', bunny: 'Bunny coach', bird: 'Bird coach', frog: 'Frog coach', elephant: 'Elephant coach', penguin: 'Penguin coach' };
for (const a of COACHES.filter(x => ['giraffe', 'bunny', 'frog', 'elephant'].includes(x))){
  add('gym-' + a, COACH_NAMES[a] || a + ' coach', cat.play, ['animal-gym'], fit((c, S) => {
    const u = coachUnit(a, S, 0.7);
    drawCoach(c, a, poseAt(a, 0), S / 2, S * 0.9, u);
  }));
}
/* Sleepy Bear */
add('sleepy-bear-asleep', 'Sleepy Bear, asleep', cat.play, ['sleepy-bear'], fit((c, S) => bearHead(c, S / 2, S / 2, S / 400, { eye: 0, wake: 0, grumble: 0 }, 0)));
add('sleepy-bear-awake', 'Sleepy Bear, awake', cat.play, ['sleepy-bear'], fit((c, S) => bearHead(c, S / 2, S / 2, S / 400, { eye: 1, wake: 1, grumble: 0 }, 0)));
/* the beach's three creatures (a thin ink edge, as a character has) */
add('beach-seagull', 'Seagull', cat.play, ['keep-it-up'], fit((c, S) => seagull(c, S / 2, S * 0.6, S * 0.9, 0.3)), { desc: 'Glides across the sky at 0:12.' });
add('beach-crab', 'Crab', cat.play, ['keep-it-up'], fit((c, S) => { crab(c, S / 2, S * 0.82, S * 0.8, 1.1, 1); sandMound(c, S / 2, S * 0.82, S * 0.7); }), { desc: 'Pops out of the sand and waves at 0:37.' });
add('beach-dolphin', 'Dolphin', cat.play, ['keep-it-up'], fit((c, S) => dolphin(c, S / 2, S / 2, S * 0.9, -0.4)), { desc: 'Jumps in the sea at 1:02.' });
/* Sky Painter's pictures */
add('sky-whale', 'Whale', cat.play, ['sky-painter'], fit((c, S) => whale(c, S * 0.55, S / 2, S / 1000 * 1.1, null, 0.5)));

/* ---------- Toys & props ---------- */
const TOYS = [['teddy', 'Teddy bear'], ['rings', 'Stacking rings'], ['blocks', 'Toy blocks'], ['toybox', 'Toy box'], ['dollhouse', 'Dollhouse'], ['train', 'Toy train']];
const TOY_GAMES = ['stack-it-high', 'pop-party'];
for (const [id, name] of TOYS){
  add('toy-' + id, name, cat.toys, TOY_GAMES, fit((c, S) => putXY(c, id, S / 2, S * 0.85, S / 18)));
}
/* Stack It High's six block shapes */
const BLOCK_NAMES = { cube: 'Cube block', plank: 'Plank block', pillar: 'Pillar block', roof: 'Roof block', arch: 'Arch block', dome: 'Dome block' };
for (const kind of ['cube', 'roof', 'dome']){
  const s = SHAPES[kind];
  add('stack-' + kind, BLOCK_NAMES[kind] || kind + ' block', cat.toys, ['stack-it-high'], fit((c, S) => {
    const k = S * 0.6 / Math.max(s.w, s.h) / 2.2;
    drawBlock(c, S / 2, S / 2, kind, s.w * k * 2.2, s.h * k * 2.2, 0, s.col, 'dots');
  }));
}
/* Keep It Up's beach ball */
add('keep-ball', 'Beach ball', cat.toys, ['keep-it-up'], fit((c, S) => keepGame()._ballAt(c, S / 2, S / 2, S * 0.3, 0.4, null)));
/* the sunny beach of the new Keep It Up (look stills in docs/keep-it-up/, art in beach.js): candidates for the owner to keep or skip */
add('beach-giant-ball', 'Giant beach ball', cat.toys, ['keep-it-up'], fit((c, S) => giantBall(c, S / 2, S / 2, S * 0.4, 0.4)), { desc: 'Two to three times the usual ball, batted together.' });
add('beach-umbrella', 'Beach umbrella', cat.toys, ['keep-it-up'], fit((c, S) => umbrella(c, S / 2, S * 0.92, S * 0.9, -0.1)), { desc: 'Scenery, pale and calm, no edge.' });
add('beach-sandcastle', 'Sandcastle', cat.toys, ['keep-it-up'], fit((c, S) => sandcastle(c, S / 2, S * 0.8, S * 0.6)), { desc: 'Scenery, low at the edge of the beach.' });
add('sky-hot-air', 'Hot-air balloon', cat.toys, ['sky-painter'], fit((c, S) => hotAir(c, S / 2, S * 0.4, S / 1000 * 1.1)));

/* ---------- Nature & sky ---------- */
/* Leaf Pile's leaves, in the autumn colours the game uses */
for (const [id, name, col] of [['amber', 'Autumn leaf', 'autumn.amber']]){
  add('leaf-' + id, name, cat.nature, ['leaf-pile'], fit((c, S) => leaf(c, S / 2, S / 2, S / 70, -0.5, color(col))));
}
/* pieces from the Create library (app/src/games/assets), as the games that use them draw them */
const lib = (id, name, category, from, o = {}) => add('lib-' + id, name, category, from, fit((c, S) => library.draw(c, id, S / 2, S / 2, S * 0.7, o)));
lib('tree', 'Tree', cat.nature, ['peekaboo']);
lib('flower', 'Flower', cat.nature, ['pop-party']);
lib('sun', 'Sun', cat.nature, ['pop-party', 'sky-painter']);
lib('cloud', 'Cloud', cat.nature, ['pop-party', 'sky-painter']);

/* ---------- Effects ---------- */
/* a hand glow orb (0062), in the four player colours */
add('hand-orb', 'Hand glow orb', cat.fx, ['pop-party', 'keep-it-up'], fit((c, S, colour) => {
  const o = new Orb(); for (let k = 0; k < 14; k++) o.update(0.5, 0.5, 1 / 30);
  drawOrb(c, S, S, o, color(colour), { phase: 1 });
}), colourable);
/* juice: a burst of confetti, a sparkle, a "+1" on its way to the score */
add('fx-confetti', 'Confetti', cat.fx, ['pop-party'], fit((c, S) => {
  const fx = createFx({ scale: S / 1080, seed: 7 }); fx.confetti(S / 2, S * 0.62, 90, 1.1);
  for (let i = 0; i < 16; i++) fx.step(1 / 30); fx.draw(c);
}));
add('fx-plus-one', '+1', cat.fx, ['pop-party', 'stack-it-high'], fit((c, S) => {
  const fly = createFlyUps({ scale: S / 480 }); fly.spawn(S / 2, S / 2, S / 2, S / 2, { text: '+1', colorName: 'touch.mint', dur: 1 });
  for (let i = 0; i < 25; i++) fly.step(1 / 30);
  c.save(); c.translate(S / 2, S / 2); c.scale(2.6, 2.6); c.translate(-S / 2, -S / 2); fly.draw(c); c.restore();
}));
lib('star', 'Star', cat.fx, ['stack-it-high', 'sky-painter']);

/* ---------- Scenes: a whole background ---------- */
const sceneOf = (S) => (c, W, H) => { S.step(0.1, { t: 10, p: 0.5, storm: false, wind: 0, joy: 0.6, look: 0.5, rainbow: false }); S.drawBack(c, W, H); S.drawFront(c, W, H); };
add('scene-pop-meadow', 'Pop Party meadow', cat.scenes, ['pop-party', 'keep-it-up'], scene(sceneOf(new Scene())), { wide: true });
add('scene-leaf-autumn', 'Autumn meadow', cat.scenes, ['leaf-pile'], scene(sceneOf(new Scene(AUTUMN))), { wide: true });
add('scene-beach', 'Sunny beach', cat.scenes, ['keep-it-up'], scene((c, W, H) => beachScene(c, W, H, { warm: 0 })), { wide: true, desc: 'Pale sky, a calm sea strip, light sand.' });
for (const [pic, name] of [['whale', 'Sky Painter, sunny sky'], ['butterfly', 'Sky Painter, green sky']]){
  add('scene-sky-' + pic, name, cat.scenes, ['sky-painter'], scene((c, W, H) => skyBackground(c, W, H, pic)), { wide: true });
}

export const CATEGORIES = Object.values(cat);
export const CATALOGUE = list;
export const catalogueIds = () => list.map(a => a.id);

# The 2D kit

The painted 2D look, in one place. Decision 0074 gives Orlis two kits and each game uses one, never a mix: **2D** for games on a fixed
stage (Pop Party, Sleepy Bear, Sky Painter, Leaf Pile and the like) and **soft 3D** for games that move through a space (Run: Tiny Dash;
see `docs/kit-3d.md`). The Game Brief names the kit.

Nothing was moved. `app/src/kit2d/index.js` re-exports the pieces from where they live, so old and new imports give the very same objects
(`app/test/kit2d.test.mjs` checks it). Import from the kit in new code:

```js
import { color, body, GENERIC, createFx, sprite, drawShellHud } from '../kit2d/index.js';
```

The picture of it all is `docs/kit2d/sheet.jpg`, drawn from the kit's entry point only by `app/tools/kit2d-sample.html`
(run `node tools/kit2d-shots.mjs` in `app/` to redraw it; it starts and stops its own dev server on port 5691).

## The rules

1. **Palette by name only.** `color('touch.sunflower')`, never `#ffcc00`. New colours are added to the palette by the owner with Claude, not by a game (0040, 0069).
2. **One base colour per object.** The shade and the highlight come from the base by rule (`color(name, 'shade')`, `tone`), not picked by hand.
3. **A thin ink edge on characters and touchables only.** Scenery has no edge (0041).
4. **Runners and players are the boldest things on screen.** Scenery is calmer than what you play with; touchables use the bright `touch` colours and nothing else does.
5. **One obstacle accent per world.** It is far from every player colour and every touchable (`app/test/tiny-dash-colours.test.mjs`).
6. **Bright and clean.** No grain, no texture, no gradient inside an object (gradients only in big backgrounds, and bake those).
7. **Never show the camera's picture.** Everything is drawn from numbers and palette names.

Wider rules: `docs/style-rulebook.md`.

## The pieces

Each is exported from `app/src/kit2d/index.js`. Longer notes live in the linked docs, not here.

| Piece | Use it for |
|---|---|
| `PALETTE`, `color(name, tone)`, `alpha(name, a)`, `tone` | every colour a game draws |
| `GENERIC`, `crew`, `makeCrew`, `normalizeLook`, `CUBO`, `FAVS` | the four crew looks (blue, green, yellow, pink; the band colours, 0073) and any stored look |
| `body`, `head`, `portrait`, `cuboFigure`, `figure` | drawing the cube character: standing (front or `{ back: true }`), a head on a tile, Cubo, or posed by a player's tracked body |
| `installPaperCut` | the thin paper edge and soft shadow round characters; call once at start-up |
| `createFx`, `createFlyUps`, `pillBump`, `createHitStop`, `createCameraLife`, `idleOf`, `jumpPose`, `landSquash`, easings, `spring` | juice: sparkles, dust, confetti, a "+1" flying to the score pill, squash and stretch (`docs/juice.md`) |
| `sprite`, `peek`, `vband`, `vbandIn`, `scaledTo`, `bake`, `spritePic` | baking a picture once and copying it (`docs/draw-speed.md`) |
| `toySprite`, `putXY`, `footprint`, `cube`, `stackOf`, `TOY_NAMES` | the playroom's flat props (teddy, toy box, blocks, crayon box...) and true-box blocks |
| `Scene`, `lighting` | Pop Party's painted sky, hills and light |
| `ANIMALS`, `drawAnimal`, `animalParts`, `touches` | the balloon animals (dog, giraffe, elephant) and hit-testing them |
| `Orb`, `HandFeel`, `Bursts`, `drawOrb`, `drawTrail` | the hand glow orbs (0062): where a player's hand is, with a hit burst |
| `drawShellHud`, `scorePill`, `healthPill`, `chip`, `statusBar`, `goalBar`, `badge`, `clockPill`, `meter` | the HUD pieces (`app/src/games/UI-STANDARD.md`) |
| `drawCard`, `figureCard`, `cardTucker`, `POSES` | Cubo's move cards: show the move to copy |

Three-line examples:

```js
// a character: front, then from behind
const look = normalizeLook(GENERIC[2]);
body(c, 400, 900, 300, look, t, 'cheer');
body(c, 700, 900, 200, look, t, 'stand', { back: true });
```

```js
// a burst of confetti and a "+1" to the score pill
const fx = createFx({ scale: H / 1080, seed: 1 }), fly = createFlyUps({ scale: H / 1080 });
fx.confetti(x, y, 40); fly.spawn(x, y, pillX, pillY, { text: '+1' });
// each frame: fx.step(dt); fly.step(dt, (who) => addScore(who)); fx.draw(c); fly.draw(c);
```

```js
// a hand orb, and a move card
const orb = new Orb(); orb.update(hand.x, hand.y, dt);        // hand in 0..1 of the screen
drawOrb(c, W, H, orb, color('fav.pink')); drawCard(c, 'jump', 250, 1700, 480, t);
```

## Shared with the 3D kit

So Orlis stays one family (0074), these are the same in both kits and always drawn in 2D on top: the **HUD** (`drawShellHud`, the pills, bars
and clock), **Cubo's move cards**, **fly-ups, confetti and bursts**, the **palette and the four band colours**, the **cube character's look**
(same face, accessories and colours), **sounds**, and **pacing** (`docs/game-recipe.md`, the rules of 0070; check with `node tools/pacing-check.mjs <game>`).

## The asset library

Decision 0076: Phase 1 is 2D only, and the owner keeps a small set of assets they like, which new games are built from first (the "Orlis set").
The **catalogue** is `app/src/kit2d/assets.js`: 36 cards, one per shape, each `{ id, name, category, from: [game ids], draw(c, w, h, colour), colours?, desc? }`,
drawn only by code that already exists (kit pieces and the games' own drawers; no new art). `draw` paints the asset centred and fitted in a w x h box on a
transparent background (a scene is a whole 16:9 background). The owner sees the previews on the server's management page, **Assets**: Keep or
Not now, a short note, and **Copy for Claude** (the kept ones as `id - name (category) - note` lines, with `[colours: blue, green, yellow, pink]` after a colourable one).
The picks live in the server's database (table `asset_picks`, one per asset id) and so in its backups. The file sits beside the kit's index and is imported by its own path (the index is plain re-exports only).

- **Colourable assets (0077):** one shape is one card, in the four band colours only. Its entry has `colours: ['sky', 'green', 'yellow', 'pink']` (the `fav.*` names,
  taken from `DEFAULT_PLAYER_FAVS` in `tracking/pose-shared.js`, never copied) and `draw` gets the colour as its fourth argument. Today: `balloon` (Pop Party's balloon),
  `crew` (the cube character; Cubo is the blue one) and `hand-orb`. The balloon animals stay fixed because their drawer takes an hue, not a palette colour, and
  recolouring them to a band colour would need new art. On the page a colourable card has four colour dots under the picture (Blue, Green, Yellow, Pink);
  the detail panel shows all four side by side. The previews are one picture per colour, keyed `id@colour` in the generated module.
  (To draw the balloon in a band colour, `_balloon` in Pop Party accepts an optional `b.col`; the game never sets it, so the game looks as before.)
- **Add a candidate:** add one `add('some-id', 'Name', cat.toys, ['game-id'], fit((c, S) => existingDrawer(c, S / 2, S * 0.9, S * 0.8)))` line
  (a colourable one: `fit((c, S, colour) => ...)` and a last argument `colourable`).
  The id is stable (the owner's picks are stored against it): never rename one. When shapes are merged, add a server migration that moves the picks (migration 17 did this for 0077).
  `fit` crops the drawing to its ink and scales it into the box.
  If a nice piece is private to a game file, export that existing function unchanged (the game must look exactly as before); if that is not simple, leave it out.
- **Make the previews again** after adding a candidate or changing the drawing code behind one: `cd app && node tools/asset-thumbs.mjs`
  (starts and stops its own dev server on port 5791; writes `server/src/assets-catalogue.gen.js`, the pictures as base64; `--sheet file.png` also writes a
  contact sheet to look at, `--check` says whether the module is in step). `app/test/kit2d-assets.test.mjs` fails when it is not.
- Screenshots of the page: `docs/assets-library/`.

## Speed

The TV PC may have no strong graphics chip, so the 2D kit is built to be cheap (`docs/draw-speed.md`):

- **Bake, then copy.** Anything big (a gradient over the screen, a scaled picture) or anything that repeats is painted once with `sprite(key, w, h, paint)`
  or `bake(...)` and laid down with `drawImage` at 1:1. The key must say everything that makes the picture different.
- **Draw cost at or below Pop Party** in every zone and transition (`docs/game-recipe.md`, part 4: no hitches over 45 ms; measure with `node tools/draw-bench.mjs`).
- No allocation in `step` and `draw`, no `Math.random` (use a seeded generator so a replay is the same), no network, no `eval`.

## Do not

- Draw with raw colour codes or add colours outside the palette.
- Mix this kit with the 3D kit in one game.
- Edit the pieces' files to change how an existing game looks; a look change is a decision (see `docs/not-building.md`, "Creators making new assets").

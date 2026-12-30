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
5. **Player colours are for players only (0078).** The five player colours (`fav.sky`, `fav.green`, `fav.yellow`, `fav.pink`, `fav.purple`: a child picks one in the wardrobe, 0108) belong to what IS a player: the character, the hand orbs, the score pills. A colourable thing (a balloon, a prop) uses the object colours `thing.orange`, `thing.teal`, `thing.cocoa`, `thing.scarlet` (scarlet joined in 0111; `app/test/thing-colours.test.mjs` keeps them 40 delta E from every player colour and from each other).
6. **One obstacle accent per world.** It is far from every player colour and every touchable (`app/test/tiny-dash-colours.test.mjs`).
7. **Bright and clean.** No grain, no texture, no gradient inside an object (gradients only in big backgrounds, and bake those).
8. **Never show the camera's picture.** Everything is drawn from numbers and palette names.

Wider rules: `docs/style-rulebook.md`.

## The pieces

Each is exported from `app/src/kit2d/index.js`. Longer notes live in the linked docs, not here.

| Piece | Use it for |
|---|---|
| `PALETTE`, `color(name, tone)`, `alpha(name, a)`, `tone` | every colour a game draws |
| `GENERIC`, `crew`, `makeCrew`, `normalizeLook`, `CUBO`, `FAVS` | the four crew looks (blue, green, yellow, pink; the band colours, 0073) and any stored look |
| `body`, `head`, `portrait`, `cuboFigure`, `figure` | drawing the cube character: standing (front or `{ back: true }`), a head on a tile, Cubo, or posed by a player's tracked body. `body` also takes a pose of the game's own: `{ of: 'stomp', rot: 0.1 }`, or its limbs as angles, `{ arms: [[-168], [0]] }` (Last Known Position) |
| `installPaperCut` | the thin paper edge and soft shadow round characters; call once at start-up |
| `createFx`, `createFlyUps`, `pillBump`, `createHitStop`, `createCameraLife`, `idleOf`, `jumpPose`, `landSquash`, easings, `spring` | juice: sparkles, dust, confetti, a "+1" flying to the score pill, squash and stretch (`docs/juice.md`) |
| `sprite`, `peek`, `vband`, `vbandIn`, `scaledTo`, `bake`, `spritePic` | baking a picture once and copying it (`docs/draw-speed.md`) |
| `toySprite`, `putXY`, `footprint`, `cube`, `stackOf`, `TOY_NAMES` | the playroom's flat props (teddy, toy box, blocks, crayon box...) and true-box blocks |
| `Scene`, `lighting` | Pop Party's painted sky, hills and light |
| `ANIMALS`, `drawAnimal`, `animalParts`, `touches` | the balloon animals (dog, giraffe, elephant) and hit-testing them |
| `Orb`, `HandFeel`, `Bursts`, `drawOrb`, `drawTrail` | the hand glow orbs (0062): where a player's hand is, with a hit burst |
| `drawShellHud`, `scorePill`, `healthPill`, `chip`, `statusBar`, `goalBar`, `badge`, `clockPill`, `meter` | the HUD pieces (`app/src/games/UI-STANDARD.md`) |
| `drawPad`, `drawCue`, `cueStep`, `hexPath`, `PAD_R` (`toolbox/glow-pad.js`) | the glow pad (0160): one hexagon drum pad to tap on the beat, in any colour (a player's, or an object colour for a shared pad), sizes `pad`, `soft`, `gold`, `giant`; Glow Beats is the first user |
| `drawCard`, `figureCard`, `cardTucker`, `POSES` | Cubo's move cards: show the move to copy |
| `drawSide` (`app/src/games/ninja-course/figure-side.js`, imported by its own path, not in the index) | the cube character seen side-on, facing right (Ninja Course): run, jump, duck, climb, stumble, cheer, walk, and the see-through ghost. Notes: `docs/ninja-course/side/README.md` |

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
The **catalogue** is `app/tools/asset-catalogue.js`: 43 cards (36 + 7 beach candidates for Keep It Up, `app/src/games/keep-it-up/beach.js`), one per shape, each `{ id, name, category, from: [game ids], draw(c, w, h, colour), colours?, desc? }`,
drawn by code (kit pieces and the games' own drawers; the beach candidates are new art in `beach.js`). `draw` paints the asset centred and fitted in a w x h box on a
transparent background (a scene is a whole 16:9 background). The owner sees the previews on the server's management page, **Assets**: Keep or
Not now, a short note, and **Copy for Claude** (the kept ones as `id - name (category) - note` lines, with `[colours: blue, green, yellow, pink, purple]` or `[colours: orange, teal, cocoa]` after a colourable one).
The picks live in the server's database (table `asset_picks`, one per asset id) and so in its backups. The file sits beside the kit's index and is imported by its own path (the index is plain re-exports only).

- **Colourable assets (0077, 0078):** one shape is one card. Its entry has `colours`, a colour set as full palette names, and `draw` gets the chosen one (also a full name) as its fourth argument.
  There are two sets. What IS a player keeps the five player colours: `crew` (the cube character; Cubo is the blue one) and `hand-orb` have `['fav.sky', 'fav.green', 'fav.yellow', 'fav.pink', 'fav.purple']`
  (taken from `PLAYER_FAVS` in `tracking/pose-shared.js`, never copied), shown as Blue, Green, Yellow, Pink, Purple. A thing uses the four object colours (orange, teal, cocoa, scarlet): `balloon` has
  `['thing.orange', 'thing.teal', 'thing.cocoa', 'thing.scarlet']`, shown as Orange, Teal, Cocoa, Scarlet, orange by default (the game's own glossy balloon, 0111). The balloon animals stay fixed because their drawer takes an hue, not a palette colour.
  On the page a colourable card has one dot per colour of its own set under the picture; the detail panel shows them all side by side. The previews are one picture per colour, keyed
  `id@fav.sky`, `id@thing.cocoa` ... in the generated module; the PNG route's `?colour=` takes the short key in that asset's set (`sky`, `cocoa`; another set's key is a 404).
  (To draw the balloon in another colour, `_balloon` in Pop Party accepts an optional `b.col`; the game never sets it, so the game looks as before.)
- **Add a candidate:** add one `add('some-id', 'Name', cat.toys, ['game-id'], fit((c, S) => existingDrawer(c, S / 2, S * 0.9, S * 0.8)))` line
  (a colourable one: `fit((c, S, colour) => ...)` and a last argument `colourable`, or `{ colours: THING_COLOURS }` for a thing).
  The id is stable (the owner's picks are stored against it): never rename one. When shapes are merged, add a server migration that moves the picks (migration 17 did this for 0077).
  `fit` crops the drawing to its ink and scales it into the box.
  If a nice piece is private to a game file, export that existing function unchanged (the game must look exactly as before); if that is not simple, leave it out.
- **Make the previews again** after adding a candidate or changing the drawing code behind one: `cd app && node tools/asset-thumbs.mjs`
  (starts and stops its own dev server on port 5791; writes `server/src/assets-catalogue.gen.js`, the pictures as base64; `--sheet file.png` also writes a
  contact sheet to look at, `--check` says whether the module is in step). `app/test/kit2d-assets.test.mjs` fails when it is not.
- Screenshots of the page: `docs/assets-library/`.

## Art slots (pictures) and the Art picker

The AI art (on by default since 2026-12-10; `?art=code` or the Art picker's switch shows the code art; `app/src/toolbox/art-slots.js`, in the game kit since 2026-12-11) is organised as **slots**: one picture per piece, named by its file in
`app/src/assets/pictures/` (`autumn-tree.webp` is the slot `autumn-tree`). Games ask for the slot (`aiOn('autumn-tree')`, `drawPic(c, 'autumn-tree', ...)`)
and fall back to their code art when it has no picture. **To swap a piece's art everywhere, replace that file, same name** (every game changes, so the pull request says `Shared on purpose:`; one game's different look is a new name, 0314). A picture only one game draws is in that game's `art/`. Other tries sit beside it
as `<slot>~<n>.webp`; the **Art picker** (`?artpick`, `app/src/ui/art-picker/art-picker.js`) shows every slot with today's code art and each version, lets the
owner pick one for that screen (localStorage `orlis.artpick`), and copies the picks as lines for Claude, who then renames the picked file to the
slot's name. The folder is read at build time (`import.meta.glob`), so adding a file needs no code change. Credits for every file: `app/art/CREDITS.md`.

## Themes and the theme starter (0144, 0146, 0147)
A new game's background comes from a theme, never painted or coded for the game:

```js
import { startTheme, themePieces } from '../kit2d/index.js';
const bg = startTheme('spring', 'side');        // views: 'side', 'top', '25d' (3D: kit3d's startTheme3D)
bg.draw(c, W, H, { t });                        // sky, clouds, strips, trees (top: the ground tile; o.scroll slides it)
const feet = bg.groundY(W, H, x);               // side: the near ground's top at x
bg.stamp(c, 'tree', x, feet, H * 0.2);          // a theme piece: side 'tree' 'cloud' 'sun' 'moon'; top 'tree' 'bush' 'flowers' 'rock'
bg.palette.ground;                              // palette names to draw the game's own things in
```

**Things kids touch pop (0161).** `drawPop(c, id, x, y, h, o)` draws a painted piece with a soft warm glow behind, a soft shadow under and slightly richer colours; `popBehind(c, x, y, h, w)` adds just the glow and shadow (before a recoloured or code-drawn piece). A theme's `place()` pops the base catch, hit and goal pieces by itself (`{ pop: false }` for a plain one). Scenery never pops.

**The base (0157).** Pieces that look right in any theme live once in the **base**, by kind (`BASE` and `BASE_GROUPS` in `toolbox/theme-starter.js`: sky, creatures,
things to catch, things to hit, things to dodge or jump over, buildings and edges, water, goals to aim at, rides). The 24 play pieces (2026-12-14: star, gem,
egg, present, orange, cherries; kickball, bubble, bell, drum; log, hurdle, puddle, low bar, cone, stump; hoop, goal, pail, target; boat, kart, sled, plane)
were painted first and each has a 3D twin matched to it (0158); their slot is their kind. Every theme hands them over with its own swaps: `bg.base` is kind to slot, `bg.place(c, 'bird', x, y, size)`
draws one centred on x, y. A theme may swap a kind for its own piece or take it away (Outer World: `swap: { cloud: 'cloud-dino' }`, `swap: { sun: null }`) or tint it with a
palette colour (`tint: { bird: 'night.sky' }`). `baseFor(name)` gives a theme's base without starting it. A theme's own pieces (its trees, strips, top-down set,
creatures like the crab) stay with the theme. In 3D, `BASE_MODELS` (kit3d) names the Blender model for each base kind that has one.
The slots kept their names: nothing was moved.

`bg.draw` returns false when the pictures aren't there; the game then draws its own simple code fallback. `themePieces()` lists every theme's pieces by
view (`THEME_KIT` in `toolbox/theme-starter.js` holds the palettes and top-down sets). A 3D game uses `startTheme3D(name, { W, H, dpr, pic })` from `kit3d`: the game
passes its `pic` lookup and gets the theme's 3D place with the painted pieces on it.

New games use existing pieces only. A new piece or a new theme is made only when the owner explicitly asks for it (0147).

## Speed

The TV PC may have no strong graphics chip, so the 2D kit is built to be cheap (`docs/draw-speed.md`):

- **Bake, then copy.** Anything big (a gradient over the screen, a scaled picture) or anything that repeats is painted once with `sprite(key, w, h, paint)`
  or `bake(...)` and laid down with `drawImage` at 1:1. The key must say everything that makes the picture different.
- **Draw cost at or below Pop Party** in every zone and transition (`docs/game-recipe.md`, part 4: no hitches over 45 ms; measure with `node tools/draw-bench.mjs`).
- No allocation in `step` and `draw`, no `Math.random` (use a seeded generator so a replay is the same), no network, no `eval`.

## Songs in games

A game can have its own song (0080); Pop Party is the first. The game follows the song, not the other way round.

1. **The plan.** `docs/songs/<game>.plan.json`: the song's sections, each with a length. Plan it from the game's timeline so each stage and surprise starts a section (see `docs/songs/orlis-sound.md` for the sound).
2. **The file: the standard for every song is Opus, 96 kbps, stereo (never mono), in an `.ogg`, as long as the round** (about 1.2 MB per 90 s: half an mp3's size with no audible difference, and every Chromium, including the Windows app's WebView, plays it). `ffmpeg -c:a libopus -b:a 96k -ac 2` makes it; the tool does that for you. The song is made with the music API and the 192 kbps master is kept in `docs/songs/audio/<game>.mp3`. Then `cd app && node tools/build-song.mjs <game>` re-encodes it into `app/src/assets/songs/<game>.ogg` and writes the length and section start times from the plan into `app/src/audio/songs/data.js` (generated, never edited by hand).
3. **The registry.** Add the game to `SONGS` in `app/src/audio/songs.js`: `{ src: new URL('./songs/<game>.ogg', import.meta.url).href, ...SONG_DATA['<game>'] }`. That is all a game needs to get its song: the shell (`main.js`) opens it when the game is picked, starts it with the round's first moment, pauses it with the game's pause, and stops it when the round ends or the player leaves. It uses the app's volume and mute. A song is looked up by the game's id, and its file sits beside the game's code in the app bundle; a store game's package can later carry its own song the same way (an entry under its id, with the file in the package). A game with no entry plays its theme's default song (below), or stays silent if it has no theme. If the file cannot play, the game runs on without it.
4. **The schedule follows the sections.** In the game, `const song = songFor('<game>')` and take the round's length and every stage and surprise time from `song.sections[n].t0` and `song.secs` (Pop Party: the top of `games/pop-party.js`). Then `node tools/pacing-check.mjs <game>` must pass.
5. **The sync.** The game's clock is the master and the shell moves the song back into step if it drifts more than 80 ms. `app/test/songs.test.mjs` checks that the registry matches the plan and the file, and that the game's schedule sits on the sections.

**A theme's default song** (the owner, 2026-12-12). A game with no song of its own plays its theme's: it names its theme in its metadata (`theme: 'spring'`, the same name it hands the theme starter) and `THEME_SONGS` in `app/src/audio/songs.js` gives the song (Spring: Sky Painter's, Summer: `theme-summer`, Autumn: Leaf Pile's, Winter: `theme-winter`, Outer World: `theme-neon`, Neon Night's old song). A song already in place wins: the game's own, then one it borrows (`BORROWED`: Apple Catch plays Leaf Pile's). A theme's song loops and is not held to the game's clock, so nothing in the game may follow it. A new theme's song is an instrumental made from a prompt like Leaf Pile's (`docs/songs/theme-*.plan.json`). A game whose art picks its own world names the theme song it plays in `PLAYS_THEME` (`audio/songs.js`): every game on Home has music (2026-12-22).

`app/test/songs.test.mjs` also checks that every shipped song is Opus, stereo and under 1.2 MB per 90 s.

**The beat.** `build-song.mjs` also measures each song's tempo and first beat from the master (spectral flux, autocorrelation, a beat comb; the kick band tells the beat from the half beat) and writes `bpm`, `firstBeat` and `lastHit` (the second of the ending's last big hit) into `data.js`; it prints how sure it is. It makes the `.ogg` only if it is missing (or with `--encode`), so a rerun does not change the shipped file. `app/src/audio/beat.js` is the clock: `beatAt(t, song)` gives `{ beat, phase, bar, beatInBar, downbeat, n }`, `pulse(t, song)` / `accentPulse` a bob that rises on each beat and eases out (a bar's first beat stronger), from the same game time the song follows. A game can bob its scenery on it and let new things start on a beat (Pop Party does: `games/pop-party.js`, `pop-party-scene.js`); with the system's reduced-motion setting on, none of it moves. Evidence: `node tools/pop-party-beat-video.mjs`, stills in `docs/pop-party/beat/`.

The file ships with the app because Vite bundles it (it is named with `new URL(..., import.meta.url)`): the dev server serves it, the Windows app carries it inside its game files, no network.

## Do not

- Draw with raw colour codes or add colours outside the palette.
- Mix this kit with the 3D kit in one game.
- Edit the pieces' files to change how an existing game looks; a look change is a decision (see `docs/not-building.md`, "Creators making new assets").

## Look sheets (2D and 3D in step)

A character, creature or thing that also has a 3D version has a row on a look sheet, both versions side by side: `docs/kit3d/look-sheets/`. A 2D version of something that already exists in 3D (or the other way round) needs its row before it ships (new-game guide, rule 15).

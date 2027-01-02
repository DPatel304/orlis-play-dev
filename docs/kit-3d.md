# The 3D kit: writing a game's art with it

Written 2026-11-30 for decision 0074. The code is `app/src/kit3d/` (its README is the map of the files). The stills are in `docs/kit3d/`.

## What it is, and when to use it

The 3D kit is the soft, cute look the owner chose for Tiny Dash: real 3D with three.js, soft light, a rim glow, soft shadows, rounded shapes and palette colours at full strength (the bright look, 0130; it was pastel tints). There are **no outlines**: the edges come from the rim light and the soft shadows.

**A game uses one kit.** Games that move through a space (Run games) use this one. Games on a fixed stage use the 2D kit. Never mix them in one game.

![the cube character in 2D and 3D](kit3d/character-2d-3d.jpg)

## The same character, in both kits

The character must read as the same one in 2D and 3D, so the 3D one takes everything from the same places:

- **Proportions**: the 2D body's numbers (`BODY` in `toolbox/avatar-art.js`), scaled so it is 1 runner height (RH) tall.
- **Colours**: the four band colours (`DEFAULT_PLAYER_FAVS`), body by `fav.<name>`, legs and left arm in its shade.
- **Face**: tall oval eyes with a shine, and a smile or a grin. No cheeks (decision 0075), as in the 2D crew.
- **Accessories**: what the child wears (0106, 0172): every item in `toolbox/accessories.js` has a small 3D model in `accessories3d.js` (`MODELS3D`), merged into the head (hats, eyes) or the torso (neck, back), read from the look with `wornOf` exactly as the 2D character does. A worn hat takes the place of the older built-in tops (cap, beanie, bow and others; their colour is still read from the look's `outfitColour`, a white one becoming `ui.go`, as `avatar-art.js` does). A game keeps a built Cubo until `lookKey(look)` changes. Adding an item: `docs/accessories.md`. `test/kit3d.test.mjs` and `test/accessories-3d.test.mjs` check it.
- **Poses**: stand, run (the stomp, 3 steps a second, the same clock as 2D), jump, duck, lean, cheer.

**2D first (0158).** A new thing is painted in 2D first and the owner picks the painting; the Blender model is then made to match it.
The base play pieces were the first made this way: `tools/blender/play-pieces.py` builds `base-<kind>` for the 24 painted pieces (BASE_MODELS in
`kit3d/theme-starter-3d.js`), and `tools/blender/preview.py play-pieces.py --out dir` draws quick pictures of any model script's models to compare.

**Another side (0220).** A side of a painted piece that has no picture yet comes from a Blender model of it, matched to the painting, turned and rendered flat.
The first was the seagull: `app/tools/blender/seagull.py` (one model, `--turn 90` to compare it with the painting, `POSES` for each picture). Flat colours are
emission materials in the painting's own colours, with pale grey where the white faces down. Without a graphics card, `pip install bpy` in a scratch
environment and the Cycles engine do it in seconds; Eevee needs one. Save the pictures as webp in `app/src/assets/pictures/`, then run `node tools/asset-media.mjs` in `app/`.

**Look sheets.** Every character, creature or thing with both a 2D and a 3D version has a row on a look sheet, the two side by side with a verdict: `docs/kit3d/look-sheets/` (README there; data `kit3d/look-sheets.js`, pictures `node tools/look-sheets.mjs all`). One is needed before either version ships (new-game guide, rule 15).

```js
import { LOOK, buildCharacter, poseCharacter, faceTo, disposeCharacter } from '../kit3d/index.js';
const R = buildCharacter(LOOK, crew.lookOf(0));       // the player's look
faceTo(R, 'front');                                    // 'back' is the default: a runner is seen from behind
poseCharacter(R, LOOK, { X: 0, Z: 0, t: clock, pose: 'run', air: 0, scale: 1 }, dt);
scene.add(R.root);                                     // ... and disposeCharacter(R) when done
```

![the poses](kit3d/character-poses.jpg)

## How a Run game's `art` is made from the kit

A Run game's `art` is the Run engine's usual object (`games/types/run.js`; the full write-up was the look-off's README, "The art interface", removed in 0119 and still in git history): `stages`, `runner`, `dxFor`, `warmPoses`, and the extras `begin`, `dispose`, `edge`. The kit makes all of it:

```js
import { createArt } from '../kit3d/run-art.js';
import { LOOK } from '../kit3d/look.js';
export const art = createArt(LOOK);
```

What `createArt` does for you:

- **`stages[zone]`**: renders the playroom into ONE offscreen WebGL canvas and copies it onto the game's 2D canvas with `drawImage` (made once, freed in `dispose()`). The engine's own runners are used: `runner(...)` records where each one stands and in which pose, and the 3D scene draws them, so every hop, bump wobble and ghost fade the engine works out is the one you see.
- **`begin`**: once a frame, before the stage. **`dispose()`**: frees the WebGL when the game ends or the owner switches away; a later draw makes it again.
- **`dxFor(n, W)`**: how far the picture moves right for four runners (Cubo's card must not cover the left one).
- **`warmPoses`**: `{}` per zone, because 3D has no stills to warm. `roomsWarm` compiles the shaders in the first seconds.
- **`edge`**: leave it out. A camera shake never leaves a bare strip here: render a few pixels bigger if you add one.
- **No WebGL**: it paints a plain placeholder room with flat block runners and never throws.

For a different room, give the director another look or scene (copy `look.js` and change the data), or build your own scene with the pieces and call it from your own `stages`.

### The 2D parts on top (shared, decision 0074)

The HUD, Cubo's move cards, fly-ups, confetti and bursts are always drawn in 2D **on top of** the 3D picture, by the shell and the engine, exactly as in any game. A 3D art draws nothing of its own on top. (The finish's confetti is the one thing `zoneStep` adds, through the juice layer.)

### Colours

By palette name only: `col('toy.red')`, `col('fav.sky', 'shade')`. Never a colour code. The bright look (0130): use `strong(name)` from `look.js`, which swaps a soft name for its strong neighbour (`STRONG`: `zone.bookRose` and `dusk.rose` to `toy.pink`, `zone.bookSage` to `toy.green`, `earth.peach` to `toy.orange`, `thing.teal` to `touch.lagoon`, `thing.scarlet` to `toy.red`, `thing.orange` to `toy.orange`, `zone.rugTeal` to `touch.mint`, `earth.clay` to `autumn.amber`, `ui.gold` to `toy.yellow`). Light: `LOOK.light` (hemisphere fill 1.35, sun 2.5). `tint` no longer lightens. Large calm areas (a floor, the sky, a road) may stay light so the pieces stand out.

## The kit's pieces

| piece | what it is for |
|---|---|
| **Renderer and offscreen canvas** (`gl.js`) | One WebGL canvas, made once, copied to the 2D canvas each frame, freed in `dispose()`. |
| **Quality governor** (`Governor`, `TIERS`) | Watches the frame time and steps down by itself, never back up: tier 0 shadows 1024, tier 1 shadows 512, tier 2 no shadows, tier 3 picture at 0.75, tier 4 at 0.5. `setQuality(t)` is for tools. |
| **Materials** (`litMaterial`, `glassMaterial`) | The D look (soft standard light plus a rim glow); flat translucent for blobs, rings, halos. |
| **Shapes** (`shapes`, `LP`) | Rounded box, sphere, capsule, cylinder, cone, torus, star. `LP` knows the look's rounding, segments and tint. |
| **Soft shadows** | The sun's soft shadow, plus a round blob under each thing (`blobTexture`). |
| **Toys** (`toys.js`) | Blocks, teddy, rings, dollhouse, crayon box, toy box, train, track, beach ball, crayon, bridge, stars and sweets. |
| **Character** (`character.js`) | See above. |
| **Camera mapping** (`mapping.js`) | The flat look's camera as a 3D one, so the HUD and the engine's pixel positions land on the right bodies. |
| **Director, studio, bench** | The playroom scene; a small scene for one thing; the Speed check's scene. |

## A board game (0216)
`board-game-3d.js`: extend `Board3D`, build the ground and the board in `land()` with `road3D` and `spaces3D`, move things in `frame()`. `fit(spaces)` gives the camera that shows the whole board; with a still camera (`this.far`) use `seen(X, Z, h)` to leave out what is off the screen. The quality steps are the polish kit's (`Governor`, `POLISH_TIERS`). Models: Snowman Rescue's and Cubo's Board Game's `view3d.js`.

## Cost rules

The TV's PC may have a weak graphics chip. Keep the scene cheap:

- **Merge geometry.** Many shapes that never move relative to each other become ONE `Parts` geometry with vertex colours: one draw call for a whole toy, or a whole lap of scenery.
- **Instance repeated things** (treats, particles) with `InstancedMesh`; share materials.
- **Budget per frame at tier 0**: at most about **150,000 triangles** in the picture and about **100 draw calls**. Count with `art.info()` (calls, triangles): note that it counts the shadow pass too, which adds roughly 35 calls and 65,000 triangles at tier 0 and vanishes at tier 2. The playroom scene measures about 65 calls and 115,000 triangles in the picture, about 100 calls and 180,000 with the shadow pass.
- Only draw what is in view (the director hides chunks of scenery that are far away or behind).
- Never build geometry or materials while playing; build once, move things, and free in `dispose()`.
- No outlines (a second hull per object would double the cost anyway). Post-processing only through the polish kit (below), which steps itself down.

### The light check: before the owner sees a 3D game (owner, 2027-01-02)
"As a game developer, I want you to think of stuff like this before me." Go through these yourself, on every new or reworked 3D game, and say in the report what you found and fixed.
Count first: `node tools/what-3d-draws.mjs <id>` (in `app/`) lists what a frame is made of, heaviest first.

1. **Flat behind, 3D in front.** What nobody touches and nobody walks round is a flat picture: the sky, far hills, clouds. Under a camera that never moves, make the whole place one
   picture: `createSummer3D({ still: true })`, or `flatPicture` (`kit3d/flat.js`). Under one that moves, put the far land on painted strips (Tumble Town's `ring`). A flat thing must look the same from every
   place the camera goes, so anything the camera passes close by stays 3D. Few and solid, never a pile of big see-through sheets: those cost more than the 3D they replace. Keep it only if it counts lighter.
2. **Small or far, fewer triangles.** Anything drawn ten times or more, or only ever seen far off, gets a lighter copy (`tools/far-models.mjs`) and looks the same beside the full one.
3. **Nothing drawn that can't be seen:** hidden in the dark or the fog, behind the camera, or so far from the sun's shadow box that its shadow falls nowhere.
4. **Ready before "go".** Every model, picture and shape is built and drawn once before play starts. The tool's "handed over during play" is 0, or the report says why.
5. **Plain paint on big things.** The ground and walls use `MeshLambertMaterial`, or `MeshBasicMaterial` with baked light; the shiny lit kind is for characters and things held close.
6. **Shadows only from what moves or matters.** Small things cast none. What stands still has its shadow drawn once (`sunOnce`) or painted in.

Painting near things first is done for every game already (`nearFirst`, `kit3d/gl.js`).

## The 3D check

Settings > Testing > Speed check ends with a 3D step: it draws the playroom rug scene with four runners and toys (`kit3d/bench.js`, what Tiny Dash in 3D would draw) at 1920 x 1080 for about 8 seconds, on the screen, and reports the real frames a second, the slowest frames, and the quality tier the governor settled on. A check that had to step the picture down is not called smooth. With no WebGL it says so. Headless software rendering says nothing about a real graphics chip: run it on the TV PC.

## The polish kit (0131)

`polish.js` is what makes a 3D game look finished: neutral tone mapping and a gentle grade, a sky light made from the game's own sky colours, bloom on the brightest things only, 4x multisampling, the picture at the TV's own pixels (up to a cap), and `skyFog` for fog in the horizon's colour. Every 3D game uses it (Tumble Town and Pterry Flight show how):

```js
import { createPolish, POLISH_TIERS, pictureSize, dprOf, skyFog } from './polish.js';
const gov = new Governor({ tiers: POLISH_TIERS });                      // the polish's quality steps
const renderer = makeRenderer(canvas, look, false);                     // no canvas antialiasing: the kit multisamples
const P = createPolish(renderer);
P.environment(scene, { top, horizon, ground, sun, sunDir, hemi });       // the sky light (turns the hemisphere light down to match)
const { pw, ph } = pictureSize(W, H, dprOf(ctx2d), gov.cfg); P.resize(pw, ph, gov.cfg);
P.render(scene, camera);                                                 // instead of renderer.render
P.dispose();
```

**No glow where nothing glows:** the bloom costs about a fifth of a frame even when nothing on screen is bright enough for it, so such a game passes `look: { ...POLISH, bloom: null }` (the board games and Tumble Town do; 2026-12-23).

The numbers are `POLISH` (one place for every game). The steps (`POLISH_TIERS`): everything at up to 2560 wide; 1920 wide; FXAA and 512 shadows; no glow, no shadows; no post-processing (tone mapping stays); a smaller picture. Before-and-after stills of the same frame: `BOTH=1 GAME=pterry-sky node tools/polish-stills.mjs 1c --at 12,45 --size 1920x1080` (app/).

## The Sandbox viewer (0155)

A small flat level in a 3D theme place where Cubo walks and jumps among the theme's Blender things, moved with the arrow keys and Space (no
camera, no clock, never a game: a place to look at 3D assets).
A sandbox is data: `createSandboxGame({ id, name, theme, accent, place, world, model, modelsOn, things })` from `kit/3d.js`
(`src/games/types/sandbox.js`, its picture in `src/kit3d/sandbox-art.js`). `place(opts)` makes the theme's place (`createSpring3D`, or any
place with its shape: `add`, `blob`, `look`, `render`, `resize`, `canvas`, `stats`, `gov`, `dispose`); each thing names its model slot,
where it stands (`at: [[x, z, size, turn]]`), what Cubo can stand on (`solid: [[left, right, top, halfDepth]]`), and whether it
bounces or flies. The Spring Sandbox (`src/games/spring-sandbox/game.js`, `docs/spring-sandbox/README.md`) is the example.

## The sunny painted look (2026-12-15)

The owner found the 3D places bland and picked "Sunny painted" from mockups on the real sandboxes (project folder `orlis/3d-look/`).
`src/kit3d/sunny.js` adds it to every theme place that has its Blender ground (`createSpring3D`, `createSummer3D`; `sunny: false` turns it off,
and the code-only places stay as they were):
- **Colour:** the painted (unlit) colours a step richer (`richer`, `painted`) and kept out of the tone mapping; the place uses `SUNNY.polish`
  (exposure 1.0, a little more saturation, contrast and warmth) instead of `POLISH`.
- **A real sun:** a low sun from the upper left, its shadows caught by a light sheet over the play area (`groundShadows`), tinted with the
  ground's deep colour. Everything handed to `place.add` casts. The round blobs (`place.blob`) show only while the shadows are off: the
  governor turns them off at tier 3 and below.
- **Sky:** the dome a step bluer at the top, the fog pushed back (`deeperSky`).
- **Dressing:** grass tufts, flower clumps and soft patches (Spring), palms, shells, starfish and dune grass (Summer), one instanced draw each,
  never on the lane (`dressing`, the places' `dress` data). The small things cast no shadow.
- **Cost at tier 0:** Spring Sandbox 80 draw calls and about 186,000 triangles with the shadow pass (was 54 and 89,000); Summer 67 and 171,000.

## Painted 3D (a trial, 2026-12-29)

The owner: "I love the 2D graphics, but I think the 3D graphics look mediocre." `src/kit3d/painted.js` gives a 3D game what the paintings have: brush strokes, wood
grain, grass and clay on its surfaces (`paint`), an ink line round characters and the things you play with (`inked`), shade that turns cool instead of muddy, the sun's
shadows of all that stands still drawn once (`sunOnce`), soft dust (`puffs`) and a painted sky (`sky`, or `cloudySky`: calm, with big outlined clouds, and stars at night). A view asks for it with `painted` true.
Two test games have it, to compare on the TV with the plain ones: Cubo Kart Polished and Two-Headed Cubo Polished. The ink line goes against "no outlines" (0074), so
no other game uses it until the owner has chosen; his choice becomes a decision record. In software drawing a one-player Cubo Kart frame takes about 1.5 times as long.

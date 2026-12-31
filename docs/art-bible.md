# The Orlis art bible: what a new game looks like

The owner, 2026-12-17: Pop Party and Keep It Up are the two games that look right. A new game should look like they do,
so nobody has to send it back for its look. Hedgehog Hollow is what to avoid: it was seen from above, it was a rock
garden, and its main character was drawn in code. The owner sent it back for its look, and then for its animal.

This page is the look in rules. Where a rule here and a decision record disagree, the record wins (`docs/decisions/`),
and this page is brought into line.

## The two reference games

| | Pop Party | Keep It Up |
|---|---|---|
| Theme and view | Spring, side view | Summer, side view |
| The screen | Sky over the top 60%, rolling green hills, trees small and far off, a band of flowers at the bottom | Sky over the top half, the sea as a band, sand at the bottom |
| What you touch | Balloons in bright object colours, about 1/9 of the screen tall, with a glow, rising through the open sky | Beach balls about 1/7 of the screen tall, bounced in the open sky |
| The surprise | A balloon animal (a giant balloon) | A crab, a seagull, a dolphin, the giant ball |
| The players | Cubo figures standing small on the ground line at the bottom | The same |
| Words in play | None after the first seconds | A team count, top centre, and nothing else |

**What they share, and what every new game copies:**

1. **Side view, a theme's own scene.** The background is `startTheme('<theme>', 'side')` drawn as it is. No top-down or 2.5D view for a
   new game unless the owner asks for one (Hedgehog Hollow's top-down garden is the lesson).
2. **The middle of the screen is open sky.** Things to touch move through the middle 80% across and the band from 20% to 85% down. Nothing
   stands in that space that isn't there to be touched.
3. **Few things to touch, big and bright.** Each is 1/10 to 1/6 of the screen tall, in the four object colours (0078, 0111), drawn with
   `drawPop` so it has the soft glow and shadow (0161), or with one of the kit's own looks for it (Pop Party's balloons, Keep It Up's ball). Never more than about 8 on screen with four players, 3 with one.
4. **Scenery is small and stays at the edges.** A sun in a top corner, one or two creatures passing along an edge (a seagull, a crab), one
   prop in a bottom corner (the sandcastle). Scenery never pops, glows or carries an ink edge (0041, rule 5).
5. **The players stand on the ground.** The Cubo figures and their hand orbs are the shell's. Nothing the game draws covers the bottom
   strip where they stand.
6. **Painted pieces only.** Every character, creature and thing is a painted piece from the asset library
   (`app/src/assets/pictures/`, `docs/kit-words.md`). **Never draw a character or creature in code** (Hedgehog Hollow's hedgehog was code art).
   A piece the game needs that isn't painted is a question for the owner, never a code drawing. Another side of a painted piece is made
   from a 3D model of it, turned and made 2D again (0220).

   **Check what we have first (owner, 2026-12-30).** Before adding any picture, 3D model, song or sound:
   1. Look through what is there: `docs/kit-words.md` by name, or the server's asset page (`/assets`), which shows each one with its size and its games.
   2. Can one we have do the job in another color, size or direction, or two of them together? Do that in code: `drawPic` takes `h`, `flip` and `rot`,
      `drawRecoloured` colors a grey picture, and `DERIVED` in `app/src/toolbox/art-slots.js` makes a whole new slot from another one's picture.
      It must look right and cost nothing while playing: made once and kept, never per frame.
   3. Only then ask for something new, and say in the pull request what you looked at and why nothing fit. Save it no bigger than it is drawn on the TV,
      then run `cd app && node tools/asset-media.mjs` so it is on the asset page.
7. **One theme, one season.** Don't mix pieces from two themes in one scene (a palm tree in the snow).
8. **Calm when it's busy.** Effects are short (a pop, a sparkle, a few confetti bits) and never cover a thing to touch for longer than the
   burst. No flashing and no shaking of the whole screen.

## The screen map (1920 x 1080, the HUD grid of `app/src/games/grid.js`)

```
 +---------------------------------------------------------------+
 | faces                                                 clock   |  top 22%: the shell's. Nothing to touch here.
 |                                                               |
 |   sun / one cloud                                             |
 |          .  .  things to touch move here  .  .                |  20% to 85% down, 8% to 92% across
 | move     .  .  (the open middle)          .  .                |
 | card     .  .                             .  .        meter   |  move card left middle, meter right middle
 |                                                               |
 | scenery at the edges     Cubo figures stand here              |  bottom strip: the players' and the shell's
 +---------------------------------------------------------------+
```

## Picking a theme

| Theme | Feels like | Pieces it has to touch or meet (all painted) | Good for |
|---|---|---|---|
| Spring | Pop Party: meadow, hills, trees | balloons, bluebird, butterfly, flowers, strawberry, cherries, egg | reaching, popping, catching |
| Summer | Keep It Up: beach, sea, sand | beach ball, crab, seagull, dolphin, shell, starfish, sandcastle | batting, bouncing, catching |
| Autumn | Leaf Pile: golden trees, leaves | leaves, leaf pile, apple, pear, squirrel, stump | catching, jumping, sorting |
| Winter | Snowman Rescue: snow, pines | present, sled, star, bell, ice floes | throwing, rescuing, gathering |
| Outer World | Lost Alien Ship: a bright strange planet | Gumdrops (little aliens), gems, stars, Block Bot | finding, collecting |

The full list of pieces by theme is `themePieces()` (`app/src/toolbox/theme-starter.js`) and the base kinds (0157). Use what's there.

## Before a game is shown to the owner, it passes

- **The look check:** 3 looks, each on a different fitting theme from existing pieces only, drawn by the real draw code, on one contact
  sheet beside a Pop Party or Keep It Up still. A look that doesn't sit beside them as family is fixed before anyone sees it. The owner
  picks one; that is the only question a one-shot game asks (`.claude/skills/new-orlis-game`, one-shot mode).
- **The layout check:** `node tools/layout-check.mjs <id>` (in `app/`) passes. It plays a whole round with the painted pictures and fails
  pieces that are stacked on each other or mostly off the screen, and things to touch under the score chips, clock, badge or move card,
  at the very edge, piled on each other or covered by another piece.

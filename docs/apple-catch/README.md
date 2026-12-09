# Apple Catch: everyone holds one basket and leans to catch (LABS)

**Pitch.** The children's Orlis characters stand in a row behind one big wicker basket at the bottom of a sunny orchard. Apples wiggle on the
branches overhead and drop. The children lean left or right and the basket goes where the team leans, so the apples land in it.

**Where it came from.** It reworks Bunny Blanket as a lean-only game. The owner, 2026-12-07: "bunny blanket should be a lean only game where cubo
stands at the bottom holding out a blanket to catch, and then you lean to try and catch". Four looks were mocked up (meadow bunnies, apple
orchard, snowy night, stars on the moon: `app/tools/catch-lean-mock.js`, published privately as "Bunny Blanket lean rework"), along with two ways
to share it (one basket steered by the team, or a catcher for each child). The owner chose the orchard and a basket, and the team lean, "but
show each cubo holding the same bucket". The name is the owner's ("Apple Catch works"). Catching falling things is a genre, not one game. Ours
is different because the whole team holds and steers one basket together, each child as their own character.

## The Game Brief
- **Type:** Catch (fixed stage, 2D kit). **Moods:** team. **Players:** 1 to 4. LABS only (Settings > Testing > Test games). It replaced Bunny Blanket in LABS on 2026-12-08 (the owner's choice); Bunny Blanket's module stays, listed nowhere, and Apple Catch reuses its butterfly.
- **Moves:** lean (the `lean` card), and nothing else. Nothing is touched, so the game sets `noHands: true` (0110) and no hand dots are drawn.
- **Round:** 90 s, a short round (0079). There is no song of its own (the Orlis music plays) and no captions in play except the first hint ("Lean to catch the apples" / "Lean together to catch the apples").
- **Score:** an apple 1, a golden apple 3, the big golden apple 5. There is one goal bar with three stars, full at 25. The results are one shared stand ("We did it!"): `winner()` is null and `teamTotal()` is the points. Every catch counts for every child holding the basket.
- **Art:** new, in `app/src/games/apple-catch-art.js`: the orchard (sky, sun, far rows of apple trees, two big trees whose canopy runs across the top), the smiling apples (object colours scarlet and orange, gold for the bonus), the wicker basket and the squirrel. The children are their own characters (`ui/avatar-art.js` `body`, the look from `crew.lookOf`). The bird is `kit2d/rocket.js`'s and the butterfly is Bunny Blanket's.

| Time | Stage | What happens | Move |
|---|---|---|---|
| 0:00 | Warm-up | One apple at a time wiggles on its branch, drops, and lands to one side of the basket, then the other, every 4 s (falling a little slower) | lean |
| 0:12 | | A bluebird flies across | |
| 0:22 | The breeze | The canopy sways, wind streaks blow, and the apples drift sideways as they fall | lean |
| 0:36 | | A squirrel scampers along the branches and knocks three apples loose in a row | |
| 0:50 | Golden | | lean |
| 0:52 | | The big golden apple wobbles, then floats down slowly, sparkling (5 points, confetti) | |
| 1:04 | | A butterfly | |
| 1:16 | Apple shower (finale) | Apples from all over every 0.7 s, every fourth one golden | lean |
| 1:28 | | The celebration: confetti, a cheer, everyone grins | |

**Nothing is lost:** an apple that misses lands with a soft bump on the grass and rolls away smiling. Nothing takes a point away.

`node app/tools/pacing-check.mjs apple-catch` passes all 11 rules with no warnings.

## How the motion is read
- **Each child's lean** is White Water's `leanOf` (Rocket Race's torso lean: the shoulders against the hips in the child's own shoulder widths, with a dead zone of 0.07 and full at 0.5. With no hips in view it uses the shoulders' shift; with the mouse it uses the side of the screen).
- **The team's steer** is the average lean of the children in view, times 1.25, so everyone leaning is all the way over (`steerOf`). Leaning opposite ways cancels out, and one child alone steers it fully. A child who steps out stops counting.
- **The lean sets where the basket is, not how fast it moves.** Standing straight brings it back to the middle; leaning all the way takes it to the edge (`xFor`). It follows like a quick spring (about a fifth of a second). This is easier to stop under an apple than speed steering.
- **The holders:** every child seen this round, left to right in the order they stood when first seen. Each one is drawn leaning as their own child leans, with two fists of their colour on the rim. More children hold a bigger basket (`basketFor`: one child is about 300 px wide on a 1080p picture, four about 640 px).
- **A catch:** a falling apple is drawn in front of the holders and behind the basket's front edge, so it drops past the children into the basket (the owner, 2026-12-09); a miss below the rim goes in front of the basket. The apple comes down through the rim over the basket. There is a little slack past the rim, and a gentle pull toward the basket in the last stretch, so a near miss still counts. The basket bounces and glows, the apple stays in the pile, and the holders grin. A "+1" shows only when one child plays (0088).

## Where it is
- The game is `app/src/games/apple-catch.js`; its art is `app/src/games/apple-catch-art.js`; the tests are `app/test/apple-catch.test.mjs` (9).
- The cover is in `app/src/ui/covers.js` and the tile and blurb are in `app/src/ui/menu.js`. It is registered in `LABS` in `app/src/games/index.js`.
- The rig's brain is in `app/tools/playtest/rig.mjs` (`apple-catch`: each body leans as far as the basket must be from the middle to be under the next apple, a little late, with a child keener than a grown-up).
- `test/no-purple-no-hand-dots.test.mjs` now lists the two whole-body games that say `noHands`: Ninja Course and Apple Catch.

## Playtest rig (seeds 1 and 2)
`cd app && node tools/playtest.mjs --games apple-catch --lineups 1c,1a,2m,4m --seeds 1,2 --force`

| Line-up | Seed 1 | Seed 2 |
|---|---|---|
| 1c (one child) | 22 | 17 |
| 1a (one grown-up) | 22 | 27 |
| 2m | 30 | 28 |
| 3m | 32 | 32 |
| 4c | 31 | 30 |
| 4m | 31 | 32 |

The most a round can give is about 50 points. White Water's rig numbers are unchanged (1c 96, 2m 66/51, 4m 21-25).

## Not checked yet
- **On the real TV with real children and a camera.** The rig leans cleanly toward the next apple; real children will lean less cleanly, and the dead zone and full lean have not been measured for this game.
- Whether position steering feels right when four children disagree. The basket hovers near the middle; that is forgiving, but it may feel unresponsive to the child who is leaning.
- The goal (25) is set from the rig. Real teams will score lower; the TV test should say whether two stars is the usual.
- The capture tool reports transform drift at 1920x1080 with a pixel ratio of 2 from its very first frame, before the game draws: the canvas scale is 1.12 against an expected 1.12, so it is the check's rounding at that size. At 960x540 with a pixel ratio of 2, the whole round has no drift.

## Pictures
`stills/`: the cover, one child in the warm-up, four in the breeze, the squirrel, the big golden apple, the shower, one child's results, and one at a pixel ratio of 2. A full round with two players is in the project files (`orlis/apple-catch/apple-catch-round.mp4`).

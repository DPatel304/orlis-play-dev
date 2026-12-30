# Apple Catch: everyone holds a basket and leans to catch (LABS)

**Pitch.** The children's Orlis characters stand in a row behind one big wicker basket at the bottom of a sunny orchard. Apples wiggle on the
branches overhead and drop. The children lean left or right and the basket goes where the team leans, so the apples land in it.

**Where it came from.** It reworks Bunny Blanket as a lean-only game. The owner, 2026-12-07: "bunny blanket should be a lean only game where cubo
stands at the bottom holding out a blanket to catch, and then you lean to try and catch". Four looks were mocked up (meadow bunnies, apple
orchard, snowy night, stars on the moon: `app/tools/catch-lean-mock.js`, published privately as "Bunny Blanket lean rework"), along with two ways
to share it (one basket steered by the team, or a catcher for each child). The owner chose the orchard and a basket, and the team lean, "but
show each cubo holding the same bucket". The name is the owner's ("Apple Catch works"). Catching falling things is a genre, not one game. Ours
is different because the whole team holds and steers one basket together, each child as their own character.

## The owner's notes of 2026-12-11
- **Leaf Pile's song.** "Can we use the same music as leaf pile." Apple Catch borrows it (`BORROWED` in `audio/songs.js`); both are 90 s, no sections.
- **A stamped orchard.** "Take trees out of the background and instead create a tree asset that we 'stamp' along the background", "one or
  two tree assets that we simply reuse throughout orlis games". The background is now the code sky and clouds, the shared treeless meadow
  (slot `meadow-backdrop`), and the shared tree (slot `tree-green`) stamped along the hills (`STAMPS`, feet placed by `CREST`), each with a
  few of the game's apples on it (`stampedOrchard` in the art file). Later the same day the trees were muted (`MUTE`: less colour, a little sky haze) and their apples taken off (the owner: "make that same asset look more muted ... remove the apples from it"). The old `orchard-backdrop` is still the fallback.
- **The squirrel runs on the grass** behind the holders (`SQUIRREL.ground`), not along the canopy.

## The owner's notes of 2026-12-10 (what changed)
- **A basket each, no lanes.** "When you play with multiple players, we should not share the same basket", then "I don't want lanes,
  I think multiple players should be able to overlap and cross each other". Each child holds their own basket, and only their own lean
  steers it, across the whole picture: standing straight it goes back to their home spot (the picture split evenly along the bottom, left
  to right as they stood when first seen), and leaning all the way takes it to that side's edge, so baskets overlap and cross. Each child
  brings their own stream of apples (the same round: beats, trail apples, the squirrel's three, the big golden apple, the shower). Any basket
  catches any apple, and when two or more are under it, every one of them catches it, a point each ("it should just go to all players that
  are there to make it fair"). It is still one team: one count, one goal bar, one stand at the end. The goal grows with the children
  (`GOAL = [36, 34, 38, 40]` a child). This replaces the one shared basket (and the "team lean" steer) described further down.
- **Standing on the grass.** "Cubo is floating": the holders stand lower (`HOLD.feet` 0.985) on a soft shadow.
- **No magnet.** "The apples are too magnetic to the basket." The pull toward the basket over the last stretch is gone, and the slack past
  the rim is smaller (`CATCH = { mouth: 0.95, slack: 0.3 }`; it was a pull over the last 0.14 of the fall reaching 0.08 of the picture past
  the basket, and slack 0.6). An apple has to come down over the basket.
- **No blue circles.** The two fists of the child's colour drawn on the basket's front rim are gone; the arms go behind the basket.
- **Tree apples match the falling ones.** The AI canopy picture's own five apples were painted out; the hanging apples on it are drawn with
  the same apple pictures as the falling ones.
- **Zoomed out.** The canopy picture is drawn 1.2 times as big and higher (`ZOOM` in the art file), so the trunks stand mostly off the sides
  and the leaves are a thinner band. The holders are a little smaller (`HOLD.h`: 0.34 of the picture for one child, down to 0.23 for four)
  and the apples too (0.032). The code art's trunks moved out to the sides as well. The backdrop's five faint rings in the sky were painted out.
- **An animated tile.** A `popout` in `toolbox/covers.js`: five apples (one golden) pop up out of the tile when it is lit on Home.

Rig after these changes (seeds 1 and 2, each child's own count): 1c 26/26, 1a 30/32, 2m 35+20 / 24+20, 3m 16+57+22 / 24+50+25,
4c 16+42+46+24 / 29+57+50+16, 4m 37+54+48+17 / 28+50+54+19 (the rig's children chase their own stream, so overlapping baskets share a lot).
Before, with the magnet and one basket: 1c 50/49, 2m 60/63, 4m 67/68 (the team's).

## The Game Brief
- **Type:** Catch (fixed stage, 2D kit). **Moods:** team. **Players:** 1 to 4. LABS only (Settings > Testing > Test games). It replaced Bunny Blanket in LABS on 2026-12-08 (the owner's choice); Bunny Blanket's module stays, listed nowhere, and Apple Catch reuses its butterfly.
- **Moves:** lean, and nothing else. How to play shows it; there is no move card in play (the owner, 2026-12-23). Nothing is touched, so the game sets `noHands: true` (0110) and no hand dots are drawn.
- **Round:** 90 s, a short round (0079). There is no song of its own (the Orlis music plays) and no captions in play except the first hint ("Lean to catch the apples" / "Lean together to catch the apples").
- **Score:** an apple 1, a golden apple 3, the big golden apple 5. There is one goal bar with three stars, full at 55 (of about 82 a round can give; it was 25 before the trail apples came in, 2026-12-09). The results are one shared stand ("We did it!"): `winner()` is null and `teamTotal()` is the points. Every catch counts for every child holding the basket.
- **Art:** new, in `app/src/games/apple-catch/art.js`: the orchard (sky, sun, far rows of apple trees, two big trees whose canopy runs across the top), the smiling apples (object colours scarlet and orange, gold for the bonus), the wicker basket and the squirrel. The children are their own characters (`toolbox/avatar-art.js` `body`, the look from `crew.lookOf`). The bird is `kit2d/rocket.js`'s and the butterfly is Bunny Blanket's.

| Time | Stage | What happens | Move |
|---|---|---|---|
| 0:00 | Warm-up | An apple wiggles on its branch, drops, and lands to one side of the basket, then the other, every 4 s (the lean beat). Between the beats come trail apples, each a short step on from the one before: one in the first gap, then two (an apple every 1.33 s), so two or three are up at once. Warm-up apples fall a little slower and the beats land nearer | lean |
| 0:12 | | A bluebird flies across | |
| 0:22 | The breeze | The canopy sways, wind streaks blow, and the apples fall faster, drifting sideways; the beats swing further | lean |
| 0:36 | | A squirrel scampers along the branches and knocks three apples loose in a row (no trail apples while they come down) | |
| 0:50 | Golden | | lean |
| 0:52 | | The big golden apple wobbles, then floats down slowly, sparkling (5 points, confetti; no trail apples just around it) | |
| 1:04 | | A butterfly | |
| 1:16 | Apple shower (finale) | Apples from all over every 0.7 s, every fourth one golden | lean |
| 1:28 | | The celebration: confetti, a cheer, everyone grins | |

**More to chase (the owner, 2026-12-09).** Before this change the first 50 s had usually one apple in the air and a lot of empty sky. The beats are unchanged (they are what the pacing checker reads as the lean actions, as the shower's 3 s beats are), and the trail apples ride between them: they ask for the same move, a small step on, never a jump the basket cannot make in time (`TRAIL`, `DROPS`). Each apple's landing spot is set from the one before it, not from where the basket happens to be, so a chain is always in reach.

**Nothing is lost:** an apple that misses lands with a soft bump on the grass and rolls away smiling. Nothing takes a point away.

`node app/tools/pacing-check.mjs apple-catch` passes all 11 rules with no warnings.

## How the motion is read
- **Each child's lean** is White Water's `leanOf` (Rocket Race's torso lean: the shoulders against the hips in the child's own shoulder widths, with a dead zone of 0.07 and full at 0.5. With no hips in view it uses the shoulders' shift; with the mouse it uses the side of the screen).
- **The team's steer** is the average lean of the children in view, times 1.25, so everyone leaning is all the way over (`steerOf`). Leaning opposite ways cancels out, and one child alone steers it fully. A child who steps out stops counting.
- **The lean sets where the basket is, not how fast it moves.** Standing straight brings it back to the middle; leaning all the way takes it to the edge (`xFor`). It follows like a quick spring (about a fifth of a second). This is easier to stop under an apple than speed steering.
- **The holders:** every child seen this round, left to right in the order they stood when first seen. Each one is drawn leaning as their own child leans, with two fists of their colour on the rim. More children hold a bigger basket (`basketFor`: one child is 0.4 of the picture's height and the basket about 410 px wide on a 1080p picture; four are 0.33 tall and the basket about 810 px, which still leaves it more than half the picture to travel). They were made bigger on 2026-12-09 (the owner: the basket and the Cubos were small at the bottom; they were 0.3 and 0.25).
- **The cheer:** on every catch the holders hop (one after another along the row, a little wave) and grin, and the basket hops with them. A golden apple is a bigger, longer hop with both arms thrown up (they let go of the rim for a moment); the big golden one and the celebration are the biggest (`CHEER`). With reduced motion they grin and throw their arms up without the hop.
- **A catch:** a falling apple is drawn in front of the holders and behind the basket's front edge, so it drops past the children into the basket (the owner, 2026-12-09); a miss below the rim goes in front of the basket. The apple comes down through the rim over the basket. There is a little slack past the rim, and a gentle pull toward the basket in the last stretch, so a near miss still counts. The basket bounces and glows, the apple stays in the pile, and the holders cheer. A "+1" shows only when one child plays (0088).

## Where it is
- The game is `app/src/games/apple-catch/game.js`; its art is `app/src/games/apple-catch/art.js`; the tests are `app/test/apple-catch.test.mjs` (13).
- The cover is in `app/src/toolbox/covers.js` and the tile and blurb are in `app/src/ui/profiles/settings.js`. It is registered in `LABS` in `app/src/games/index.js`.
- The rig's brain is in `app/tools/playtest/rig.mjs` (`apple-catch`: each body leans as far as the basket must be from the middle to be under the next apple, a little late, with a child keener than a grown-up).
- `test/no-purple-no-hand-dots.test.mjs` now lists the two whole-body games that say `noHands`: Ninja Course and Apple Catch.

## Playtest rig (seeds 1 and 2)
`cd app && node tools/playtest.mjs --games apple-catch --lineups 1c,1a,2m,4m --seeds 1,2 --force`

| Line-up | Seed 1 | Seed 2 |
|---|---|---|
| 1c (one child) | 50 | 49 |
| 1a (one grown-up) | 53 | 45 |
| 2m | 60 | 63 |
| 3m | 64 | 67 |
| 4c | 71 | 66 |
| 4m | 67 | 68 |

The most a round can give is about 82 points. The goal (55) is set so the rig's teams of two to four fill it and its single players reach two stars and nearly three; real children lean less cleanly than the rig, so three stars should take a good round. (Before the trail apples: 1c 22/17, 1a 22/27, 2m 30/28, 3m 32/32, 4c 31/30, 4m 31/32, against a goal of 25 and about 50 to win.) White Water's rig numbers are unchanged (1c 96, 2m 66/51, 4m 21-25).

## Not checked yet
- **On the real TV with real children and a camera.** The rig leans cleanly toward the next apple; real children will lean less cleanly, and the dead zone and full lean have not been measured for this game.
- Whether two or three apples at once is too busy for a single small child, or the trail reads clearly as "follow it" on the TV.
- The pictures in `stills/` were taken before 2026-12-09: they show the smaller holders and one apple at a time. They have not been retaken.
- Whether position steering feels right when four children disagree. The basket hovers near the middle; that is forgiving, but it may feel unresponsive to the child who is leaning.
- The goal (55) is set from the rig. Real teams will score lower; the TV test should say whether two stars is the usual.
- The capture tool reports transform drift at 1920x1080 with a pixel ratio of 2 from its very first frame, before the game draws: the canvas scale is 1.12 against an expected 1.12, so it is the check's rounding at that size. At 960x540 with a pixel ratio of 2, the whole round has no drift.

## Pictures
`stills/`: the cover, one child in the warm-up, four in the breeze, the squirrel, the big golden apple, the shower, one child's results, and one at a pixel ratio of 2. A full round with two players is in the project files (`orlis/apple-catch/apple-catch-round.mp4`).

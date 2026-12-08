# Ninja Course, built (LABS only)

The first Course-type game: id `ninja-course`, moods move and versus, the backyard course from `brief-timeline.json`. Engine: `app/src/games/types/course.js`
(model, ghosts and store in `types/course-route.js`; course data in `ninja-course-route.js`; art in `ninja-course-stages.js`). New detector: `app/src/tracking/climb.js`.

## What is in this folder

- `p1-01` to `p1-15`: one player, every zone (hurdles, laundry line and noodle duck, sprinkler arc and spray, wall climb, top, slide, pool jump, finish), split flags with the ghost, a stumble, and `p1-14-new-best-moment` ("New best!").
- `p4-01` to `p4-06`: four stacked lanes at each zone. `p2-01`, `p2-02`: two lanes.
- `app-1c-*` and `app-4m-*`: the real app (How to play, cue, "Finished!", results stage counting, results winner) played by the rig's bodies through the real tracker.
- `round.mp4`: a whole 1-player round in the real app (1280 x 720, 30 fps, silent, about 5 MB, 111 s including results).
- `playtest.json`: the rig output for the numbers below.

## Rig (tools/playtest.mjs --games ninja-course --lineups 1c,2m,4m --seeds 1,2,3)

| lineup | rounds completed | clean jumps/ducks | late | stumbles | false jumps | false duck s | finish times (s) |
|---|---|---|---|---|---|---|---|
| 1c | 3/3 | 75.9% | 2 | 11 | 0 | 0 | 82.4 - 85.6 |
| 2m | 3/3 | 81.5% | 3 | 17 | 0 | 0 | 76.1 - 86.3 |
| 4m | 3/3 | 78.7% | 5 | 41 | 3 | 0.13 | 75.6 - 88.5 |

All runs finished (nobody carried at the cap except as noted below). Stars: the rig adults reach 2 stars, the rig children mostly 1.
Other games' rig results are byte-identical to a `git archive HEAD` baseline (`--lineups 1c,4m --seeds 1 --fresh`, compared with `cmp`).

## Draw cost (ms per frame, median / 90th percentile, 120 frames, canvas read forced)

| | Pop Party 4p | Ninja Course 1p | 2p | 4p |
|---|---|---|---|---|
| 1920 x 1080 | 9.8 / 15.5 | 1.5 / 3.0 | 1.3 / 15.3 | 1.6 / 11.1 |
| 1280 x 720 | 4.7 / 5.0 | 0.8 / 1.1 | 0.7 / 7.0 | 0.9 / 6.4 |

The median is far below Pop Party. The 90th percentile for 2p and 4p comes from baking a new figure pose frame (one bake per frame budget), which happens
mostly in the first seconds; the start-up warm queue runs behind the how-to screen. The official `tools/draw-bench.mjs` is noisy on this machine, so these are from an isolated page.

## Checks

Pacing checker passes on `timeline()`; colour test (palette by name, ink edge on characters only, sun upper left) passes; lanes clear for 1-4 players.
New tests: `climb.test.mjs` (7), `course-type.test.mjs` (21), `course-results.test.mjs` (8), `ninja-course-colours.test.mjs` (6).

## Things to try on the TV

1. One player, big lane: run in place, jump the three hurdles, duck the noodle under the laundry line. Is the "late" slowdown readable without feeling like a punishment?
2. The wall: alternate hands above your nose. Does a small child get over it in about 8 s? (Auto-help every 1.5 s.)
3. Two to four players side by side: do the stacked lanes still let a child see their own runner and the cue card?
4. Play twice: the second round should show a faded ghost of your first run and the split signs at the flags; beat it for "New best!".
5. Stand still at the start: the runner walks slowly. Does it feel fair that nobody can fail?

## Faster, with music (owner, 2026-12-08)

The owner found the course slow and boring. Changed: the ground scrolls about 40% faster (600 px a u, was 420), running hard is worth 35% over a walk (was 20%), the cushion hurdles come every 3 s (was 4) and the laundry line alternates noodle and hurdle. A perfect run is now about 63 s (was 72); stars are 76 s and 66 s (were 80 and 74). A child standing still still walks and finishes at about 89 s. Rig (1c, 2m, 4m, seeds 1-3): every run finished, times 70.7 to 85.2 s, clean 62 to 95% per person. It now has its own music: an upbeat instrumental, no vocals, about 153 bpm (`docs/songs/ninja-course.plan.json`). The stills and the video in this folder are from before this change.

## The Treetop Trail look (owner, 2026-12-08)

The owner picked option C of `../looks/`. Only the art changed (`ninja-course-stages.js`, `ninja-course-art.js`): the sky and two bands of treetops at their own speeds (the near band runs on under the walkway: leafy depths, never a drop), a trunk and a deck every 4 u with a rope bridge and a net between decks, logs for the cushion hurdles, a rope tied trunk to trunk with leafy garlands for the laundry line (the same swinging orange padded bars hang from it), the climbing net up the big trunk with the treehouse cabin on its deck and a teal slide, and a leaf pile for the paddling pool. The owl (thin ink edge, a character) stretches, flies to the treehouse and cheers in the cat's three moments; a butterfly replaces the ball. Hints and surprise names follow ("Climb the net!"). `tt-*.jpg` in this folder are the new look.

## Zoomed out, ups and downs, five moves, one picture (owner, 2026-12-08, decision 0127)

The owner found the course boring and asked to zoom out 2x, add stairs and slopes, many more things to jump and duck, more moves, and one lane for everyone.

- **The view:** one player at half the old scale (`ZOOM.one` 0.5), two to four at 0.42. The walkway goes up and down: wooden stairs (the feet go up a step at a time), rope bridges that slope between decks at different heights, and the camera follows the level a little behind. The ground is `ground` in `ninja-course-route.js` (art only; the timing is unchanged).
- **The course (`brief-timeline.json`):** logs every 2 s from 0:17; from 0:30 a padded bar and a log in turn every 2 s; the balance beam 0:42 to 0:46; logs and bars again; the vine across a gap at 0:58; a log and a bar; the sprinkler set piece (arc, spray, arc, spray at 1:08 to 1:14); the climbing net from 1:17; the leaf pile. 26 things in all (was 19). Zones: logs, rope, vines (set piece), sprinkler (set piece), wall (finale).
- **The two new moves:** arms out on the beam (`tracking/arms-out.js`: each wrist out past its own shoulder, near shoulder height, held 0.15 s; Cubo's card is the arms-out "flap" card, the words "Arms out!"). Arms down, the runner wobbles along at 60% of the pace and never falls; the share of the beam with arms out makes it clean (60%), late (25%) or missed. Arms up for the vine (the existing ArmsUpWatch; the "reach" card, "Reach for the vine!"): seen in the 1.6 s before the edge, the runner swings across in stride; otherwise they wait at the edge, reaching up then is late, and after 1.5 s they are helped across. New side poses `balance` and `swing` in `kit2d/figure-side.js`.
- **Five moves** break 0070's "at most three, 30 s apart"; the owner approved the exception, recorded as 0127, and the course carries it (`newMoves`), so `node tools/pacing-check.mjs ninja-course` passes and prints it.
- **One shared picture for 2 to 4:** everyone on the one walkway, the camera on the pack (the front runner no further than 74% across). Overlap: each runner stands a step lower in the picture than the one behind and the climbers spread across the net, back to front. Anyone who drops more than 4.6 u (about 3.5 s) behind the front runner is carried by a breeze (leaves blow past them) so nobody leaves the screen; a carried run is never kept as a best. With two or more: no ghost, no split signs, no running time, no time card (0088). Each player's start flag is in their colour.
- **Stars** are 80 s and 68 s (a perfect run is 62.7 s).
- **Rig** (1c, 2m, 4m, seeds 1 to 3): every run finished, nobody carried at the cap; times 73.0 to 82.7 s; beam clean for 24 of 27 people, vine clean for 17 (the rest late, none helped); a slower child in a pack was carried by the breeze for 8 to 35 s of the round.
- **Stills:** `z-*.jpg` in this folder (made with `node tools/ninja-course-built-shots.mjs --out DIR --no-results`, then a chosen set copied here with a `z-` prefix); the older `p1-*`, `p4-*`, `tt-*` stills and `round.mp4` show earlier versions.
- **Not checked yet:** real children on the real TV: whether arms out reads well when standing side-on to the camera, whether the vine is clear without words, how often the breeze carries a real slow runner, and whether the zoomed-out runner (about 125 px tall on a 1080 picture) is big enough from the sofa.

## Open questions for the owner

- Speed range is small (walking finishes in about 83 - 88 s, running about 70 - 76 s), and an idle walker is carried at the 90 s cap. Widen it?
- Star targets are 80 s and 74 s; tune after real play.
- Known existing limit, not fixed: the rig's child body sometimes loses RunWatch for a moment (RunWatch limitation, unchanged).
- Baseline, not mine: `npm test` has `square is not defined` in `home.js` and a few flaky tests (peekaboo-pair, cubo-create-e2e, peekaboo-tv).

# Twinkle Sky: fly up the sky, pop balloons with stars and cheer up a grumpy cloud (replaced by Paint Plane, 0124)

Status: **built, in LABS** (Settings > Testing > Test games). The first game of the Scroll type (decision 0121). The owner's answers to the mock-up questions (2026-12-08): free movement, each child's own score, a reusable type, arms up only; the Super Star two or three times a round, filled by landed stars.

**Pitch.** Each child rides a little star-pod up a sunny sky, seen from behind at the bottom of the screen. Step side to side and
your pod follows you; it fires stars by itself. Stars pop drifting balloons and turn grumpy little rain clouds into smiling white
ones. Gift stars give you a triple shot or a star buddy. Reach up with both arms for a Super Star that cheers up the whole screen.
At the end comes Grumbles, a big pouty storm cloud: everyone's stars fill one cheer-up bar, and Grumbles
beams, the sun comes out and a rainbow ends the round. A raindrop only bounces you with a soft boing.

**Where the idea came from (0116).** The owner asked for a shmup (a "shoot 'em up"). We borrow only the genre's mechanics:
a scrolling playfield, a craft that fires by itself, waves of things in patterns, power-ups and a big one at the end. Ours: nothing
is shot or destroyed (stars pop balloons and cheer clouds up), no lives, no game over, no bullets to dodge (only slow, soft
raindrops), the "boss" is a sad cloud you make happy, it is steered with the whole body, and up to four children share the sky.
No name, ship, enemy, level or look from any existing game.

## The Game Brief
- **Type:** fixed-stage 2D kit, closest to **Catch/Pop** (things come to you; you line up under them). Vertical: the sky scrolls
  down, the pods stay along the bottom. **This may count as a new game type** (a scrolling stage with automatic shots);
  see the questions. **Moods:** move, team. **Players:** 1 to 4. LABS only.
- **Moves (body tracking only, 0116), `noHands: true`:**
  - **side** (main): your pod sits above where you stand, read from the hips' position across the picture (body points only, as Pop Party reads hands; `tracking/side-step.js` and `lean.js` are the fall-backs). Step or lean and it follows.
  - **reach up** (new at 0:22): both arms up = Super Star (`tracking/arms-up.js`). Charged by popping; about every 12 s.
  - **clap** (new at 0:58): the big cheer at Grumbles (`tracking/gestures.js`).
- **Shots:** stars in your colour, every ~0.3 s, straight up. Gift stars (a power-up floats down; fly into it): **Triple star**
  (three at once, 8 s) and **Star buddy** (a little star friend flies beside you and fires too, 10 s).
- **Things in the sky (object colours only):** Pop Party's patterned balloons (pop with one star), grump clouds (two stars; they
  turn white, smile and float off), raindrops (slow, big; a bump is a squash, a `boing` and three little stars round your head,
  nothing taken away). Waves come in shapes: lines, a V, a zig-zag, a balloon snake, a ring.
- **Grumbles (the finale, 0:54-1:30):** a big storm cloud with a pout. Every star that lands fills one shared cheer-up bar (no
  per-child numbers). His face eases from pout to wobbly to beaming as it fills. The bar always fills by 1:16, however few
  stars land: nobody can fail to cheer him up.
- **A bump (0013, 0070):** soft bounce only; the pod keeps flying, keeps its power-up, nobody is out, nothing restarts.
- **Score:** a team game as planned: popped balloons and cheered clouds per child are `tally()` (rows `quiet: true`), the total is
  `teamTotal()`: one shared stand and "We did it!" (0088, 0112). No numbers in play with 2+ children; a child alone keeps their count.
- **Sound:** the Orlis music plays; **no new song** (0116). Existing effects: a pop for balloons, `twinkle` for a cheered cloud,
  `boing` for a bump, `whoosh` for Super Star, a fanfare for Grumbles beaming. No voice (0082).
- **Setting:** a bright day sky, the sun upper left, soft clouds sliding down past you with speed streaks; darker toward
  Grumbles, then the sun and a rainbow (object colours and gold, never a player colour).

## Timeline (90 s, `brief-timeline.json`; `node tools/pacing-check.mjs ../docs/twinkle-sky/brief-timeline.json` passes all 11 rules)
| Time | Zone | What happens | New move | Energy |
|---|---|---|---|---|
| 0:00 | Sunny sky | Balloons drift down in lines and V's; step to line up under them. 0:11 a Triple star. 0:21 the Super Star glows. | side | warm |
| 0:22 | Sunny sky | Reach up: the first Super Star. | reach up | warm |
| 0:25 | Cloud bank | Grump clouds in zig-zags drop slow raindrops; balloons in between. 0:32 a balloon snake. 0:43 a Star buddy. | | build |
| 0:50 | Grumbles | 0:54 Grumbles rolls in; stars fill the cheer-up bar. 0:58 Clap to cheer! 1:05 he giggles. | clap | peak |
| 1:15 | Rainbow | 1:16 Grumbles beams; the sun comes out; a last Super Star together, confetti, 1:27 the rainbow arch. | | finale |

## As built (where it differs from the brief above)
- **Own scores, not a team** (owner): `tally()` per child, `winner()` the most points (a tie is a tie). No numbers in play with two or more (0088).
- **Arms up only** (owner): no clap. Grumbles is cheered by the stars that land on him and by Super Stars.
- **The Super Star charges from the child's own landed stars only** (owner: two or three a round): 17 landed stars alone, 15 with two, 14 with three or four (a child alone has every target to themselves); a star on Grumbles counts 0.4; counted from 0:15. A gold ring round the pod's nose star fills; when full the pod glows, the move card shows arms up and the hint says "Arms up for a Super Star!" once.
- The rig, `node tools/playtest.mjs --games twinkle-sky --lineups 1c,2m,3m,4m --seeds 1,2,3 --fresh`: every child fired **2 or 3** Super Stars in every run (first charged at about 0:30-0:45; with four the shared sky makes it later); Grumbles beamed in every run (0:70-0:76); every child scored; bumps 0-8 a round.
- `node tools/pacing-check.mjs twinkle-sky` passes all 11 rules (the arms-up asks are read at 0:34, 0:58 and 0:78, where the rig's children have it charged).

## How the motion is read
- Steering: the hips' middle (`reach.js`, smoothed), spread about the picture's middle by 1.6 so a step goes a long way; the pod follows in about 0.1 s. Body points only.
- Arms up: `tracking/arms-up.js` (both wrists over the head for 0.2 s). No hand orbs (`noHands: true`).

## Where it is
- The type: `app/src/games/types/scroll.js`. The game: `app/src/games/twinkle-sky.js`; its art: `app/src/games/twinkle-sky-art.js`; the cover in `app/src/toolbox/covers.js`; tests: `app/test/twinkle-sky.test.mjs`; the rig's player and probe in `app/tools/playtest/rig.mjs` and `app/tools/playtest.mjs`.

## Not checked yet
- The real TV and real children: how far they step, whether four pods crossing is fun or muddling, whether 2-3 Super Stars feels right.
- The shell's move card (bottom left) covers the leftmost pod while it shows.
- With four children each child has gaps of up to about 10-14 s without a point in the rig (the sky is shared); alone or two, about 5-7 s.
- The 2-player capture at pixel ratio 2 did not finish (the capture tool timed out); the 1-child round at pixel ratio 2 is in `stills/`. The tool reports a transform "drift" at ratio 2 for this game and for Bunny Blanket alike (1.12 against 1.125 from the first frame): the tool's rounding, not the game.

## Pictures
`stills/`: four children in the sunny sky, the cloud bank, Grumbles, the rainbow, the results; one child at pixel ratio 2. A full round (two players) is in the project files as `orlis/twinkle-sky/twinkle-sky-round.mp4`.

## Mock-ups (before the build)
`mockups/`: cover, solo, four, super, bump, boss, finale, sheet. Drawn by `app/tools/twinkle-sky-mock.mjs`; the brief's timeline by `make-timeline.mjs`.

## Replaced
Twinkle Sky was replaced by Paint Plane on 2026-12-08 (decision 0124): same Scroll type, a new theme. Its game, art and test were removed; this page and its pictures stay as the record.

# Bunny Blanket: a team-up game (dropped from LABS)

**2026-12-08: dropped from LABS for [Apple Catch](../apple-catch/README.md)**, its lean-only rework (the owner's choice). The module and its tests stay; the game is listed nowhere.

**Pitch.** The children hold a picnic blanket between them and catch the bunnies that float down on balloons into a sunny meadow.

**Why it is different.** Every other game is side by side: each child plays their own part of the screen. Here the blanket only exists
*between* two children. It runs from the inner hand of one child to the inner hand of the child next to them, so nobody catches anything alone:
- two children make one blanket; three make two (the child in the middle holds an end of each); four make three;
- to catch, the pair move together, stand further apart for a wider blanket, and lift it together;
- a child playing alone holds the blanket between their own two hands (so the game still works for one).

Every catch counts for both children holding that blanket, and the results are one shared stand ("We did it!"). There is no winner.

## The Game Brief
- **Type:** Catch (fixed stage, 2D kit). **Moods:** Play as a team. **Players:** 1 to 4.
- **Moves:** hold (the `lift` card, main), stretch apart (`side`, from 0:24), lift up high (`reach`, from 0:56).
- **Round:** 90 s, a short round (0079). No song of its own (no new songs): the Orlis music plays.
- **Setting:** Pop Party's meadow (reused: the Orlis set), its rainbow, and flowers that come up where bunnies are caught.
- **Assets:** the bunnies, the blanket and the butterfly are new (`app/src/games/bunny-blanket-art.js`). The balloons are Pop Party's patterned object-colour balloons (0111). The big bear's head is Sleepy Bear's (`bearHead`). The blanket is cream and scarlet gingham (an object colour), never a player colour: whose hands hold it is shown by the hand orbs at its ends.

| Time | Stage | What happens | Move |
|---|---|---|---|
| 0:00 | Warm-up | One bunny at a time floats down, each to the next blanket along, every 4 s | hold |
| 0:12 | | A butterfly flutters across | |
| 0:22 | Big bear | "Stretch it wide!" The big bear floats down on three balloons. He only stays on a blanket wide enough for him; on a short one he bounces off softly ("Wider!") and tries again | stretch |
| 0:36 | | A little bunny peeks out of a burrow | |
| 0:50 | Up high | "Lift it up high!" A breeze; bunnies fly in from the side, high up, near the top of the children's reach | lift high |
| 1:04 | | A rainbow | |
| 1:16 | Shower (finale) | "Bunny shower!" Lots of bunnies, every fourth one golden (3 points) | hold |
| 1:28 | | The celebration: confetti and a cheer | |

**Scoring:** a bunny 1, a golden bunny 3, the bear 5. The goal bar fills at 30 with its three stars. Milestones at 10, 20 and 30 bunnies.
**Nothing is lost:** a bunny that is not caught lands softly in the grass, lets go of its balloon and hops away happily.

`node tools/pacing-check.mjs bunny-blanket` passes every rule (0070, short round 0079).

## Where it is
- The game: `app/src/games/bunny-blanket.js`; its art: `app/src/games/bunny-blanket-art.js`; tests: `app/test/bunny-blanket.test.mjs`.
- LABS only (Settings > Testing > Test games), like Ninja Course: not on Home until the owner has played it.
- The playtest rig plays it (`tools/playtest/rig.mjs`, `bunny-blanket`): a pair holds the blanket level at the shorter one's chest under the next bunny, stretches apart for the bear and lifts for the flyers.
  `node tools/playtest.mjs --games bunny-blanket --lineups 1c,2m,3m,4m --seeds 1,2 --out /tmp/bb.json`

## Not checked yet
- On the real TV with real children. In particular: how level two children of different heights hold it, whether the blanket's sag feels right,
  and whether four children in a row is too crowded for most living rooms (three blankets need a wide picture).
- The rig's four-player line-up sometimes stands a grown-up and a child overlapping, so their blanket folds into a V. Real children standing in a row should not.

## Pictures
`stills/`: the cover, a pair in the warm-up, the bear on a wide blanket, the bunnies up high, the shower, the results, a child alone, three children (two blankets), and one at a pixel ratio of 2.

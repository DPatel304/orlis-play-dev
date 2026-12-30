# Treasure Trail

**Status:** built, in LABS (Settings > Testing > Test games), 2026-12-08; longer trail, bigger cards and the slide transition 2026-12-09 (see "The 2026-12-09 changes"); something to do between every choice 2026-12-09 (see "Always moving"). The owner's answers to the mock-ups: clues do NOT grow after a miss; the treasure is shuffled every game; the name and Pebble are kept; the first build has 4 endings (1 treasure, 3 silly) to playtest sooner. The losing endings and the missing clock are decision [0123](../decisions/0123-treasure-trail-silly-endings-and-no-clock.md).

## What was built
- `app/src/games/treasure-trail.js` (the story, the choosing, the flow, the drawing order), `app/src/games/pips-way-home/treasure-trail-art.js` (Pebble, the scenes, the cards, the endings), the cover in `app/src/toolbox/covers.js`, the line in `app/src/ui/profiles/settings.js`, in `LABS`.
- **The story (STORY):** three forks deep. The beach (LEAN: the palm path or the rock pools) leads to the hill (JUMP by one of two doors) or the cove (JUMP by one of two sea arches). Behind either hill door is the jungle river (LEAN: the rope bridge or the stepping stones; the teal door's river is in the evening light); through either sea arch is the lagoon (LEAN: ride the turtle or the raft; the second arch's lagoon in the evening light). Eight ending slots; each game deals the treasure into one and the four silly endings (the pudding party, the duck pond, the giant's sneeze, the seagulls' pillow fight) into the other seven, each at most twice. The same deal holds for every retry within a game.
- **Choosing:** each child's colour pip under the card they choose; the way with the most children fills a gold ring over 1.8 s. Lean: past 0.3 of a full lean. Jump: the door on the side the child stepped to (from where they stood when the fork began), else the half of the picture they stand in; a jump counts for 1.6 s. Ties: the average lean, or the ring already ahead. Nobody for 5 s: the move icons hop and Pebble points each way; nobody for 20 s: Pebble picks.
- **Clues** (always the same size): gold footprints and twinkles on the right path (the beach, the river), a gold star over the right door's card, a glint under the right arch, a glow and twinkles by the right ride in the lagoon, and a soft chime when the team turns to the right way. Down a branch without the treasure, neither way has a clue.
- **The cards:** radius 160 (was 112), centred at 0.43 of the height (was 0.3), the move icon in a 62 px bubble (was 44), the children's pips bigger and on the ring's lower edge. The lowest point of a card (`CARD_BOTTOM`, 678 of 1080) stays above the tallest child's head (`FLOOR - 330`, 712); the scenes' low clues sit at `CLUE_Y` (0.665 of the height), between the cards and the children.
- **Flow:** the map (3.6 s, first time only), a fork, the chosen card pops (1.2 s), then THE TREK (12.4 s): Pebble trots off the edge on the chosen side (1.0 s), the picture slides that way to the trail (0.7 s), Pebble and the children do the trail's activity together (10 s, below), he trots off the far edge and the next scene slides in (0.7 s), and he trots in to the middle (0.6 s, while the cards float in). A silly ending plays 5.5 s, slides away to the map, which rolls back while everyone runs back to the beach on the spot (3.6 s), and the first fork again; the treasure plays 6.5 s, then the shell's Finished! and the one team stand.
- **The slide (instead of the 0.3 s crossfade):** the two pictures sit side by side, each clipped to the screen's width, so nothing is ever drawn over anything else (no double exposure). The way it slides is the way the team chose. With reduced motion the slides become the standard 0.3 s crossfade (0113: reduced motion keeps fades, takes away slides).
- **Always moving (the owner, 2026-12-09: "it looks pretty boring and needs things to do in between choices"):** every way out of a fork is a 10 s trail with its own whole-body activity (`trek` on each fork in `STORY`), so two stretches in a row are never the same:

  | Activity | Where | The story | Read by |
  |---|---|---|---|
  | **Hop** | out of the beach (either path), to the hill or the cove | jump the logs, puddles, crabs and rocks with Pebble | `tracking/jump.js` (HOP), within 0.6 s of Pebble's hop |
  | **Duck** | out of the hill (either door), into the jungle river | duck under the low branches (drawn over Pebble, who squashes under them) | `tracking/duck.js` (DuckWatch), from 0.8 s before to 0.4 s after the branch |
  | **Run** | out of the cove (either arch), to the lagoon | run on the spot to stay ahead of the friendly wave; the faster the team runs the faster the beach scrolls and the further back the wave falls; it flops down with a splash at the end | `tracking/run-in-place.js` (RunWatch), a sparkle every 1 s of running |
  | **Reach** | out of the river or the lagoon, on the way to every ending (the treasure too) | reach up high and pick the coconuts with Pebble | `tracking/arms-up.js` (both wrists over the head), 0.8 s before to 0.4 s after the palm |
  | **Run back** | after a silly ending, while the map rolls back to the beach (3.6 s) | everyone runs back to the start on the spot | RunWatch, a sparkle a second |

  So a hunt is hop, then duck or run, then reach (and run back after a silly ending, then hop again). Five things (beats) per trail at 1.4, 3.1, 4.8, 6.5 and 8.2 s; the wave chases from 0.6 to 9.0 s.
- **The cue, no words:** the move's icon in a white bubble bouncing over each thing as it comes up (the jump, a crouch under a bar, arms up to a coconut, a runner over Pebble), and the shell's move card (jump, duck, run, reach). The first time each activity comes up a short hint: "Jump with Pebble", "Duck down low", "Run on the spot", "Reach up high".
- **Feedback:** a child who does the move at the beat gets a sparkle in their own colour (and a little gold) over their character and a twinkle; Pebble beams. Each child's own character does the move as they do it (hops, crouches, arms up, runs with dust puffs) and holds it a moment after a beat counts. Nothing happens to a child who doesn't: the trail is the same length either way and the story always moves on.
- **How long:** a perfect run (the clue followed every time) is about 62-66 s (the test with children a second late: 62.1 s; the real app with the rig: Finished! at about 65 s for 4m and 66 s for 1c), up from about 48 s. A silly ending to the first fork again: 5.5 + 3.6 s.
- Words: only "Lean to pick a path", "Jump by the door you want" and the four trail hints above, the first time each comes up. No song (the Orlis music); existing sound effects only (a boing for each hop, a whoosh under each branch, a pop for each coconut, a splash for the wave).

## Checked
- `app/test/treasure-trail.test.mjs` (18 tests: the story three forks deep, every way out has an activity and no two in a row repeat, the deal over eight slots, the choosing, the clue path to the treasure, a miss and the run back to the beach with the treasure unmoved, the auto pick, every phase draws (all six forks, every trek stage, the reduced-motion fade), a perfect run is 60-80 s, the trek slides in order and never crossfades, hopping with Pebble, ducking (a body whose middle drops), reaching (wrists over the head), racing the wave, a child who does nothing is never held up, the cards big and low but clear of the children).
- The playtest rig (`tools/playtest/rig.mjs` brain): whole games through the real shell for 1c and 4m, each ending in the treasure and the results; on the trail the bodies hop (one hop per thing), crouch, put both arms up or run on the spot, each joining in for each thing (a child 85%, a grown-up 55%; the rig's attention lapses on top). In Node with one child: hop 4 of 5, duck 5 of 5, reach 4 of 5, 7 run sparkles. 0 transform-drift frames. Other games' brains are unchanged.
- Stills of every scene from the real game: `node tools/treasure-trail-stills.mjs` (with vite, `BASE=`); a whole hunt with one miss as a video: `node tools/treasure-trail-movie.mjs`.
- No pacing check: the game has no clock and no 90 s timeline (0123).

## The 2026-12-09 changes (owner-approved: TT1, TT2, TT3)
- **TT1, a longer trail:** a third fork (the jungle river or the lagoon, both lean) and eight ending slots; a fourth silly ending (the seagulls' pillow fight: the pillows burst and feathers float down on everyone, a feather on each head); the trek between scenes with Pebble's two hops. A lucky run went from about 21 s to about 48 s.
- **TT2, bigger and lower cards** (above), readable from the sofa, clear of the children's characters.
- **TT3, the slide** (above) replaces the in-game crossfade between scenes and from an ending back to the map.
- New art in `treasure-trail-art.js`: `river`, `lagoon`, `ropeBridge`, `steppingStones`, `turtle`, `raft`, the card pictures `bridge`, `stones`, `turtle`, `raft` (and a bigger door on the door card), `trail` (the side-on strip), `hurdle`, `hopHint`, `pillowFight`, `seagull`, `feather`. The playtest rig's brain does the trail's move (`moveSoon()`: 'hop', 'duck', 'run', 'reach' or null); `tools/treasure-trail-stills.js` takes `node-<fork>`, `trek-<fork>@<s>` and `back@<s>` shots, and with `--move` the children (all but the last) do the trail's moves.
- Always moving (2026-12-09): new art `branch` (back and front parts), `nutPalm`, `coconut`, `bigWave`, and the move icons `duck`, `reach`, `run` for the bubbles.

## Not checked yet
- The trail activities with real children: whether 10 s a trail feels lively or long, whether the youngest follow the bubble without being told twice, whether real ducks and reaches land in the 1.2 s window around each beat, and whether the run-in-place detector's start-up delay (about a second) makes the wave chase feel late.
- The run activity and the run back are checked in the tests and stills only: the rig's full rounds (seed 1) took the hill both times, so the cove's wave was not seen in a whole round.
- The real TV and real children: whether a 3-year-old understands "jump by the door" (stepping toward it), how often a family misses, and whether a run of misses frustrates the youngest.
- The lean and jump thresholds with real bodies (only the rig's synthetic bodies so far).

## The brief as mocked up


## 1. Name and pitch
**Treasure Trail.** Pebble, a friendly otter in an explorer's scarf, finds a treasure map on the beach. The family follows the dotted trail across the island, and at each of three forks the children choose the way with their bodies: lean to a path, strike a pose, jump at a door. One way ends at the glowing treasure chest; the other seven end somewhere silly (a giant jelly pudding splat, a duck pond, a sleepy giant's sneeze) and the trail zips straight back to the beach for another go.

**Where the idea came from (0116):** choose-your-own-adventure books. What makes ours different: no reading, the choices are body moves, everyone votes at once, and every wrong turn is a joke. The name, Pebble, the island and all the art are new.

## 2. Game type and kit
A mostly passive, story-led **2D kit** game (0074, 0076), built as its own game file. The story is data: a tree of scenes (`fork` nodes with two ways each, `ending` nodes), so more forks can be added after playtesting by adding nodes, not code. No new detector: lean (`tracking/lean.js`), the Strike a Pose shapes `y`/`t` (arms up, arms out), and jump (`tracking/jump.js`) with which half of the screen the child stands on.

New art: Pebble, the island scenes (beach, palm path and river, rock pools, the door hill), the choice cards, eight ending scenes. Reused: Cubo avatars, lettering, confetti and sparkles, the palette.

## 3. Players and moods
1-4 children, all on one team. A child alone makes every choice. Moods: `team`, `story`.

## 4. The story map (3 forks, 8 endings)
| Fork 1 (lean) | Fork 2 (pose) | Fork 3 (jump at a door) | Ending |
|---|---|---|---|
| Palm path | Vine swing (arms up) | Honey door | Giant jelly pudding: everyone splatted pink |
| Palm path | Vine swing (arms up) | Acorn door | Acorn tumble: acorn hats for all |
| Palm path | Log bridge (arms out) | Round door | Sleepy giant sneezes: whooshed out in a cloud |
| **Palm path** | **Log bridge (arms out)** | **Star door** | **THE TREASURE** (the one winning ending) |
| Rock pools | Lighthouse (arms up) | Top door | Seagull pillow fight: covered in feathers |
| Rock pools | Lighthouse (arms up) | Slide door | Spiral slide: seaweed spaghetti wigs |
| Rock pools | Little boat (arms out) | Left arch | Duck pond: a duck sits on Pebble |
| Rock pools | Little boat (arms out) | Right arch | Whale fountain: bubble bath for everyone |

**Clues, no words:** the right way always has a small gold glint, gold footprints or a twinkling star, Pebble's nose points that way, and a soft chime plays when the team leans toward it. The clues stay the same size on every retry (owner).

## 5. How a choice is made
Two choice cards float over the two ways, each with a picture and its move. Each child's colour pip sits under the card they are choosing; the card with the most children grows a gold ring that fills over about 2 s while they hold it, then the team goes that way. Ties: the team's average (the average lean; for poses and jumps, whichever card is ahead on hold time). Nobody moving for 5 s: Pebble points and the move icon bounces. No clock, no countdown numbers.

## 6. Pacing (90 s rule waived by the owner, as for Lost Alien Ship)
A walk between forks is about 6-8 s of Pebble and the team travelling, a choice about 3-8 s, an ending about 6 s. One full run is about 45-55 s; a quick retry skips the opening (about 3 s of the map rolling back, then Fork 1 straight away). The game ends when the treasure is found, then the shell's Finished! and results (one team stand).

## 7. Losing endings (owner-approved exception to "nothing lost", 0013/0070)
Seven of eight endings miss the treasure. Each is silly, never scary or sad: everyone laughs, Pebble shrugs, and the trail zips back to the **very beginning** (the beach), not the last fork. No fail screen, no "try again" words, no endings collection. This exception needs its own decision record when the game is built.

## 8. Sounds
No new song (0116): the Orlis music plays. Existing effects: a whoosh for travel, a chime for the clue, pop/boing/splat for the endings, the confetti burst for the treasure.

## 9. Open questions for the owner
Answered (2026-12-08): clues do not grow; the treasure is shuffled; the name and Pebble are kept; 4 endings first.

## Pictures (mock-ups, synthetic, not the game)
Made with `node tools/treasure-trail-mock.mjs` (in `app/`).

| | |
|---|---|
| ![](mockups/story-map.jpg) The story map | ![](mockups/cover.jpg) Cover |
| ![](mockups/fork-lean.jpg) Fork 1, two children lean left | ![](mockups/fork-pose.jpg) Fork 2, four children, majority arms out |
| ![](mockups/fork-jump.jpg) Fork 3, one child jumps at the star door | ![](mockups/end-pudding.jpg) Silly ending: jelly pudding |
| ![](mockups/end-ducks.jpg) Silly ending: duck pond | ![](mockups/end-sneeze.jpg) Silly ending: giant sneeze |
| ![](mockups/retry.jpg) Quick retry back to the beach | ![](mockups/treasure.jpg) The treasure |

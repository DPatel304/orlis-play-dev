# Treasure Trail

**Status:** built, in LABS (Settings > Testing > Test games), 2026-12-08. The owner's answers to the mock-ups: clues do NOT grow after a miss; the treasure is shuffled every game; the name and Pebble are kept; the first build has 4 endings (1 treasure, 3 silly) to playtest sooner. The losing endings and the missing clock are decision [0123](../decisions/0123-treasure-trail-silly-endings-and-no-clock.md).

## What was built
- `app/src/games/treasure-trail.js` (the story, the choosing, the flow, the drawing order), `app/src/games/treasure-trail-art.js` (Pebble, the scenes, the cards, the endings), the cover in `app/src/ui/covers.js`, the line in `app/src/ui/menu.js`, in `LABS`.
- **The story (STORY):** the beach (LEAN: the palm path or the rock pools) leads to the hill (JUMP by one of two doors) or the cove (JUMP by one of two sea arches). Four ending slots; each game deals the treasure into one and the pudding party, the duck pond and the giant's sneeze into the others. The same deal holds for every retry within a game.
- **Choosing:** each child's colour pip under the card they choose; the way with the most children fills a gold ring over 1.8 s. Lean: past 0.3 of a full lean. Jump: the door on the side the child stepped to (from where they stood when the fork began), else the half of the picture they stand in; a jump counts for 1.6 s. Ties: the average lean, or the ring already ahead. Nobody for 5 s: the move icons hop and Pebble points each way; nobody for 20 s: Pebble picks.
- **Clues** (always the same size): gold footprints and twinkles on the right path, a gold star over the right door, a glint under the right arch, and a soft chime when the team turns to the right way. At the hill or the cove when the treasure is down the other branch, neither way has a clue.
- **Flow:** the map (3.6 s, first time only), a fork, the chosen card pops (1.2 s), Pebble trots off (1.6 s), the next scene by the standard 0.3 s crossfade; a silly ending plays 5.5 s, the map rolls back (2.6 s), the first fork again; the treasure plays 6.5 s, then the shell's Finished! and the one team stand.
- Words: only "Lean to pick a path" and "Jump by the door you want", the first time each fork kind comes up. No song (the Orlis music); existing sound effects only.

## Checked
- `app/test/treasure-trail.test.mjs` (9 tests: the story, the deal, the choosing, the clue path to the treasure, a miss back to the beach with the treasure unmoved, the auto pick, every phase draws); the full suites: app 2,212 pass, server 157 pass.
- The playtest rig (`tools/playtest/rig.mjs` brain): whole games through the real shell for 1c, 2m and 4m, each ending in the treasure and the results; 0 transform-drift frames at pixel ratio 1 and 2 (`tools/round-capture.mjs ... --dpr 2`). Other games' brains are unchanged.
- Stills of every scene from the real game: `node tools/treasure-trail-stills.mjs` (with vite, `BASE=`); a whole hunt with one miss as a video: `node tools/treasure-trail-movie.mjs`.
- No pacing check: the game has no clock and no 90 s timeline (0123).

## Not checked yet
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

# Snowman Rescue: Game Brief (mock-up stage, not built)

**Status:** brief and look stills for the owner's review. Nothing is built yet (0116 step 2).

## 1. Name and pitch
**Snowman Rescue.** The village's snowman has to be built before the sun gets high. The team rides a little sledge round a snowy loop-shaped board, one child's turn at a time: jump to roll the snowflake die, lean to choose which way round to go, and land on a snowman part to add it. Big ball, middle ball, head, carrot nose, coal eyes, scarf, hat. Finish it before the sun reaches noon and the snowman comes alive and dances with everyone; if the sun gets there first, it melts into a happy puddle with a "blub" and the game starts again straight away.

**Where the idea came from (0116):** roll-and-move family board games and the race-the-clock co-op board games for little children. What makes ours different: it is played with the whole body (jump to roll, lean to steer, wave together), everyone is on one team against a friendly sun, no reading or counting is needed, and every setback is a joke. The name, the snowman, the sun, the board and all the art are new.

## 2. Game type and kit
A turn-based, story-led **2D kit** game (0074, 0076), built as its own game file like Treasure Trail and Lost Alien Ship. No new game type, no new detector: `tracking/jump.js` (roll), `tracking/lean.js` (choose the way), `tracking/wave.js` (the once-a-game cloud). Turns pass child to child as in Big Swing's take-turns mode. The board is data (a list of 16 spaces), so the loop can be retuned after playtesting without code.

New art: the board on a snowy village square, the snowman in its seven parts (and alive, dancing, melted), the sun (with sunglasses at noon), the snowflake die, the cloud, the sledge. Reused: Cubo avatars, lettering, confetti and sparkles, the palette (every colour by name: `earth.snow`, `shade.light`, `sky.*`, `ui.gold`, the object colours for the parts).

## 3. Players and moods
1-4 children, all on one team. A child alone takes every turn. Moods: `team`, `story`.

## 4. The board
16 spaces round a loop, the snowman's spot in the middle, the sun's track along the top (sunrise on the left, eight steps to noon, a little puddle at the end).

| Space | How many | What it does |
|---|---|---|
| Start (sledge) | 1 | Where the sledge begins |
| Big ball, middle ball, head | 1, 2, 2 | Adds that ball, bottom to top |
| Carrot, coal eyes | 2, 2 | Adds the face (after the head) |
| Scarf, hat | 1, 1 | Accessories (after the face) |
| Snow cloud | 2 | Pushes the sun back one step |
| Puddle | 2 | Splosh: the snowman loses its last accessory, which floats off. Silly, not harsh |

**The next part glows gold** on the board, so a child can see where to aim without reading. Landing on a part that isn't needed yet: see question 3.

## 5. A turn
1. **Whose turn:** their pill grows and gets a gold ring, a spotlight in their colour sits under them, and their face rides at the front of the sledge.
2. **Jump to roll:** the snowflake die bursts up out of the snow. Faces: one, two or three snowflakes (move that many), or a **sun** (the sun moves one step; the child still gets a 1-space move so a turn never feels wasted).
3. **Lean to choose:** a round card at each side shows where that way lands, with a dotted hop path on the board. Leaning fills a gold ring on that card over about 1.5 s, then the sledge hops there. Nobody leaning for 5 s: the card with the needed part bounces.
4. **Land:** the part flies into place on the snowman with a pop, or the cloud or puddle plays out.

**Once per game, everyone waves:** when the sun is three steps from noon, a big cloud appears with a meter in four colour arcs. Everyone waves their arms; when the meter is full the cloud puffs up over the sun and it slides back a step.

## 6. Pacing (90 s rule waived by the owner, as for Lost Alien Ship and Treasure Trail)
A turn is about 8-12 s (roll 2-3 s, lean 2-4 s, hop and land 3-4 s). With 16 spaces, 7 parts and 8 sun steps a game is about 25-35 turns, **about 5-8 minutes**. The 0079 layers still guide it: never more than 3 s of dead air (the die, the hops and the parts all animate), a surprise every few turns (a cloud, a puddle, the sun's face changing), and the wave as the big set piece. `tools/pacing-check.mjs` does not fit a turn-based game and is not run for it.

## 7. Endings
- **Win:** the hat goes on before noon. The snowman grows stick arms, opens its coal smile and dances with the children; confetti and snow. Then the shell's Finished! and results (one team stand).
- **Melt (owner-approved exception to "nothing lost", 0013/0070, as in Treasure Trail):** the sun reaches noon and puts on sunglasses; the snowman sinks into a happy puddle, its face smiling up, hat and carrot bobbing, "blub" bubbles. About 4 s, then snow falls, the sun rolls back to sunrise and the game starts again. No fail screen, no "try again" words. Needs its own decision record when built.

## 8. Sounds
No new song (0116): the Orlis music plays. Existing effects: a whoosh for the die, a hop per space, a pop when a part goes on, a splash for a puddle, a chime for the cloud, confetti for the win, a bubbly blub for the melt.

## 9. Open questions for the owner
See the thread; recorded here once answered.

## Pictures (mock-ups, synthetic, not the game)
Made with `node tools/snowman-rescue-mock.mjs` (in `app/`).

| | |
|---|---|
| ![](mockups/cover.jpg) Cover | ![](mockups/board.jpg) The board at the start |
| ![](mockups/turn-roll.jpg) A turn: green jumps, the die shows two | ![](mockups/turn-lean.jpg) A turn: green leans left to the head |
| ![](mockups/cloud-wave.jpg) Everyone waves: the cloud covers the sun | ![](mockups/puddle.jpg) Puddle: the scarf flies off |
| ![](mockups/win.jpg) Win: the snowman dances | ![](mockups/melt.jpg) Melt: blub, then a quick retry |

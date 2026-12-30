# Snowman Rescue (LABS)

**Status:** built, in LABS (Settings > Testing > Test games). The owner approved the mock-ups ("Looks great!! The snowman pieces need to be more obvious and visible"); the four mock-up questions took the recommended answers. Decision [0125](../decisions/0125-snowman-rescue-can-melt-and-has-no-clock.md). Code: `app/src/games/snowman-rescue/game.js` (rules and play), `art.js` (all the drawing), tests `app/test/snowman-rescue.test.mjs`.

## 1. Name and pitch
**Snowman Rescue.** The village's snowman has to be built before the sun gets high. The team goes together, one child pulling the others in a sleigh, round a snowy square board, one child's turn at a time: jump to roll the snowflake die, lean to choose which way round to go, and land on a snowman part to add it. Big ball, middle ball, head, carrot nose, coal eyes, scarf, hat. Finish it before the sun reaches noon and the snowman comes alive and dances with everyone; if the sun gets there first, it melts into a happy puddle with a "blub" and the game starts again straight away.

**Where the idea came from (0116):** roll-and-move family board games and the race-the-clock co-op board games for little children. What makes ours different: it is played with the whole body (jump to roll, lean to steer, wave together), everyone is on one team against a friendly sun, no reading or counting is needed, and every setback is a joke. The name, the snowman, the sun, the board and all the art are new.

## 2. Game type and kit
A turn-based, story-led **2D kit** game (0074, 0076), built as its own game file like Treasure Trail and Lost Alien Ship. No new game type, no new detector: `tracking/jump.js` (roll), `tracking/lean.js` (choose the way), `tracking/wave.js` (the once-a-try cloud). Turns pass child to child as in Big Swing's take-turns mode. The board is data (a list of 18 spaces), so the loop can be retuned after playtesting without code.

New art: the board on a snowy village square, the snowman in its seven parts (and alive, dancing, melted), the sun (with sunglasses at noon), the snowflake die, the cloud. Reused: Cubo avatars, lettering, confetti and sparkles, the palette (every colour by name: `earth.snow`, `shade.light`, `sky.*`, `ui.gold`, the object colours for the parts).

## 3. Players and moods
1-4 children, all on one team. A child alone takes every turn. Moods: `team`, `story`.

## 4. The board (as built)
18 spaces round a square board (six along the back and front, five down each side; the shared board look, 0216; an oval until 2026-12-22), the snowman's spot in the middle, the sun on the shell's meter at the right side (five steps to noon; gold, then rose when noon is near).

The game opens in 3D (`view3d.js`, on the shared `kit3d/board-game-3d.js`; the owner, 2026-12-22: "I think this game needs to be 3d as well"). The child whose turn it is walks in front and pulls the others in a little sleigh, just their heads showing; a child alone pulls an empty one (the owner picked this on 2026-12-22 from four mock-ups, after "cubo in the sled looks weird" about everyone standing on a sledge). The sleigh turns the way the team goes. **V** switches to the 2D look, and a machine without WebGL always gets 2D. The die, the way cards and the HUD are the same 2D drawings on top of both.

| Space | How many | What it does |
|---|---|---|
| Start | 1 | Where the team begins |
| Big ball, middle ball, head | 2 each | Adds that ball, bottom to top |
| Carrot, coal | 2 each | Adds the face (after the head) |
| Scarf, hat | 2 each | Accessories (after the face) |
| Snow cloud | 2 | Pushes the sun back one step |
| Puddle | 1 | Splosh: the snowman slips and its top accessory (hat, then scarf) floats off. Silly, not harsh |

Two of every part, so no part is a long hunt (the first build had one hat and one carrot, and the playtest rig spent minutes chasing them).

**The pieces are big and bold** (the owner's note on the mock-ups): each stands up off its space like a real game piece with a thick ink edge, the balls are drawn at their own sizes on a pale blue space, and nothing is drawn over a piece. **The board is front and centre** (the owner's second note, 2026-12-08): it fills the screen on a bold snowy road with an ink edge, the die and the two way cards sit inside the loop either side of the snowman, and the children are a small window top left rather than full-size shapes over the board. **The next part glows gold and bobs** on the board and its slot on the snowman is a gold dotted outline. A part that is not needed yet goes in a **basket** by the snowman and hops on when its turn comes; a part the snowman already has just bounces.

**The look since 2026-12-22 (the owner said yes to six changes, and asked for the same HUD as the other games):** everyone's own Cubo on the board; the choices, the die
and the basket in the open middle; while choosing, a veil of snow lies over everything but the snowman, the two ways and the team; three clearly different ball sizes; the parts
still to come as a soft pale shape that fills in, the next one gold; Pip's Way Home's mountains, hills and pines (`toolbox/winter-land.js`) and shaded snow; the standard face pills in
place of the small camera window, and the sun on the standard right meter in place of its own track along the top.

## 5. A turn
1. **Whose turn:** the die appears on their side of the loop, and their own Cubo stands in front, pulling the sleigh, and leans as they lean.
2. **Jump to roll:** anyone may jump (the first jump rolls; every jump scores a star for the jumper). The snowflake die bursts up over the child whose turn it is. Faces: 1, 2, 3, 1, 2, 3 snowflakes (hop that many) and five **suns** (the sun climbs a step and the sledge still hops one space, so a turn is never wasted).
3. **Lean to choose:** only the child whose turn it is (if they cannot be seen, the team's average lean). A round card at each side of the snowman, in the open middle, shows the piece that way lands on, with a dotted hop path on the board. Leaning holds a gold ring round the card for 1 s, then the sledge hops there. After 3 s the card toward the needed part bounces; from 7 s it fills by itself.
4. **Land:** the part flies into place on the snowman with a pop, or the cloud or puddle plays out.

**Once a try, everyone waves:** when the sun gets two steps from noon, a big cloud appears with a meter in each child's colour. Everyone waves their hands high (8 waves a child fill their arc; from 7 s the meter fills by itself); full, the cloud puffs up over the sun and it slides back a step.

## 6. Pacing (90 s rule waived by the owner, 0125)
A turn is about 9-11 s (roll 1-3 s, the die 1.7 s, lean 1-3 s, hop and land 2-3 s). A game is usually 10-25 turns: **about 2-5 minutes** (the playtest rig: 1.7 to 5.5 minutes; see below). The die rolls itself at 8 s and the way fills itself from 7 s, so a game where nobody moves still ends. The 0079 layers still guide it: never more than 3 s of dead air (the die, the hops and the parts all animate), a surprise every few turns (a cloud, a puddle, the sun's face changing), and the wave as the big set piece. `tools/pacing-check.mjs` does not fit a turn-based game and is not run for it.

## 7. Endings
- **Win:** the hat goes on before noon. The snowman grows stick arms, opens its coal smile and dances with the children; confetti and snow. Then the shell's Finished! and results (one team stand).
- **Melt (the owner's exception to "nothing lost", 0125):** the sun reaches noon and puts on sunglasses; the snowman sinks into a happy puddle, its face smiling up, hat and scarf bobbing, "blub" bubbles. About 4.5 s, then snow falls, the sun is back at sunrise and a fresh try starts. No fail screen, no "try again" words. Each melt takes two sun faces off the die (5, then 3, then 1, then none), so every family finishes.
- **Balance** (a simulation in the tests, 2,000 games): a family that follows the gold glow 4 times in 5 wins the first try about 3 times in 4; one that always follows it about 9 times in 10.

## 8. Sounds
No new song (0116): the Orlis music plays. Existing effects: a whoosh for the die, a hop per space, a pop when a part goes on, a splash for a puddle, a chime for the cloud, confetti for the win, a bubbly blub for the melt.

## 9. The owner's answers (mock-up questions, the recommended ones)
1. Everyone jumps to roll; only the child whose turn it is leans.
2. A part not needed yet waits in the basket and hops on later.
3. Tuned so a first game is usually won (about 3 in 4).
4. A sun roll moves the sun and still hops one space.

## 10. How the motion is read
Existing detectors only (0116): `JumpWatch(HOP)` for the roll, `LeanWatch` for the choice (lean past 0.35 toward a card), `WaveWatch` (one a child, fed only that child's hands) for the cloud. A whole-body game: `noHands`, no hand orbs (0110). With the mouse: a click rolls, the pointer's side chooses, wiggling the pointer waves.

## 11. Checks
- `app/test/snowman-rescue.test.mjs`: 13 tests (the rules, the basket, the puddle, the melt and the easier tries, the balance simulation, a turn, the sun roll, the wave, the win and the melt in play, nobody moving still ends, one team, the mouse, every phase drawn with the save stack balanced).
- Full suites: app 2248/2248 (the Create end-to-end browser test re-run alone, a known load flake), server 157/157.
- Playtest rig (`node tools/playtest.mjs --games snowman-rescue --lineups 1c,2m,4m --seeds 1,2,3`): every game ended by itself; 1c 101-237 s, 2m 161-294 s, 4m 153-328 s; jumps detected 2-31 a player with no false jumps.
- Real-app round capture, four players and one child at pixel ratio 2: no transform drift.

## 12. Not checked yet
Real children on the real TV: whether the youngest wait happily for their turn, whether leaning to choose is clear without words, whether the pieces read from the sofa, how long a family really takes.

## Pictures from the real game
Made with `BASE=http://127.0.0.1:<vite port>/ node tools/snowman-rescue-stills.mjs` (in `app/`; the game alone, without the shell's player pills); a whole game with one melt: `node tools/snowman-rescue-movie.mjs`.

| | |
|---|---|
| ![](stills/board-4p.jpg) The board at the start | ![](stills/show-4p.jpg) The die: two snowflakes |
| ![](stills/choose-4p.jpg) Leaning to choose: the head (gold) or the scarf | ![](stills/part-4p.jpg) A carrot flying onto the snowman |
| ![](stills/wave-4p.jpg) Everyone waves | ![](stills/puff-4p.jpg) The cloud covers the sun |
| ![](stills/puddle-4p.jpg) Puddle: the scarf flies off | ![](stills/win-4p.jpg) Win: the snowman dances |
| ![](stills/melt-4p.jpg) Melt: blub, then a fresh try | ![](stills/roll-1p-dpr2.jpg) One child, pixel ratio 2 |

## Mock-ups (synthetic, before the build)
Made with `node tools/snowman-rescue-mock.mjs` (in `app/`).

| | |
|---|---|
| ![](mockups/cover.jpg) Cover | ![](mockups/board.jpg) The board at the start |
| ![](mockups/turn-roll.jpg) A turn: green jumps, the die shows two | ![](mockups/turn-lean.jpg) A turn: green leans left to the head |
| ![](mockups/cloud-wave.jpg) Everyone waves: the cloud covers the sun | ![](mockups/puddle.jpg) Puddle: the scarf flies off |
| ![](mockups/win.jpg) Win: the snowman dances | ![](mockups/melt.jpg) Melt: blub, then a quick retry |

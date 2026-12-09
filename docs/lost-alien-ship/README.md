# Lost Alien Ship: a LABS game

**Status:** built, in LABS (Settings > Testing > Test games, or `?game=lost-alien-ship`). The owner approved the mock-ups on 2026-12-08 with these answers: shared wires, plain jumps, one team lean, Zib and the look as drawn, and **no 90-second limit** ("change it to what makes sense. There doesn't necessarily have to be a timer at all"): decision [0122](../decisions/0122-lost-alien-ship-has-no-clock.md).

## How it plays (as built)
There is **no clock**. Each room opens as soon as it is solved, then the next room fades in. **More children, more to do** (the owner, 2026-12-09: four finished in about 40 s): every room has a little more work for each extra child, counted from the children who are there as the room begins (the shell makes the game for every seat).

| | one child | two | three | four |
|---|---|---|---|---|
| Wire sets (door lamps) | 4 | 5 | 6 | 7 |
| Jumps to fill the tank | 14 | 30 | 46 | 62 |
| Homes to find | 3 | 4 | 5 | 6 |
| Ring fill time on each home | 1.2 s | 1.4 s | 1.6 s | 1.8 s |
| Jumps to fire the engines | 8 | 14 | 20 | 26 |

1. **Wires (reach).** Plugs light by the children's characters' hands. One child alone stretches between their own two plugs. With two or more, each wire hangs between two neighbours (a plug by each one's inner hand), so every wire needs two friends; a touched end stays lit until the other is touched. Each set is at a new height (shoulder height, up high, a little lower, and so on) and lights one of the door's lamps. The plugs follow the characters until touched. Zib's pet peeps out of a vent.
2. **Fuel (jump).** A springy pump under each child's character; every jump squashes it (the character hops up and lands with a squash) and a blob of fuel rides the pipe into the big shared tank. Half full, a big bubble bursts into little ones; full, Zib does a loop and the door opens.
3. **Antenna (lean).** Home, a smiling ringed planet, sits to one side of the big screen. The dish follows the team's average lean (the characters lean too); while the beam is on home the ring round it fills. Homes in turn: right, left, far right, then (for more children) a little left, far left, a little right. The dish boings after the first one, and home waves each time.
4. **Blast off (jump).** Out in the garden, jumps light the five lamps of the engine gauge; the ship rumbles and puffs steam, more as the gauge fills. Full, the gauge gives way to **three big lamps that light one by one** (0.8 s apart, no numbers or words) while the ship shakes harder and the steam billows; then all three flash white, the engines fire with a big cloud rolling out along the grass, and the ship climbs on a long trail of flame to hover while Zib waves both arms from the dome, then flies away. About 8 s from full gauge to the end. Then the shell's results: one team stand, "We did it!".

**The children as their own characters** (the owner, 2026-12-09: the see-through silhouettes covered the rooms, Zib and the tank). Each child is drawn as their own Orlis character (their profile's look, `crew.lookOf`), posed as they are by the shell's `figure()` (arms, legs, lean, head), standing on the deck under them at half their size in the camera (0.24 to 0.38 of the screen's height), grinning for a moment after they did something. Neighbours never stand on top of each other: each pair keeps room for both their arms and a wire between them, the row stays on the screen, and two swap places only when their children clearly have. A jump is a cartoon hop (stretch up, squash on landing); in the antenna room the characters lean a little more with their child. **Hands are read on the character**: a hand's place from the child's own shoulder, scaled from the child's arm to the character's, so a stretched arm puts the character's fist (a small mitt in the child's colour) on the plug. A plug sits 0.88 of the character's arm from its shoulder; a hand within half a character's arm lights it. The shell's hand orbs are not drawn in this game (the mitts are the hands).

**Nothing gets stuck.** After 3 s with nothing happening a hint appears by itself: a dotted ghost hand drifts to a waiting plug, the pumps glow and Zib bounces, a big curved arrow shows the way to lean, or the gauge's next lamp twinkles. A few seconds later the game helps: a plug floats to the nearest hand, the dish turns by itself, the tank and the gauge fill slowly on their own. A plug nobody reaches plugs itself in at 14 s. A round where nobody moves at all still ends: about 2 min 30 s alone, 3 min for two, 3 min 45 s for four (the test checks it is under 5 min).

**How the moves are read:** the existing detectors only (0116). Any hand of anyone lights any plug; jumps from `JumpWatch` with the light `HOP` settings; the lean from `LeanWatch`, averaged over everyone. With the mouse: the pointer is a hand (the character stands under it), a click is a jump, the pointer's side is the lean.

**Code:** `app/src/games/labs/lost-alien-ship.js` (rules, the characters), `lost-alien-ship-art.js` (Zib, the ship, the rooms, the blast-off steam, flame trail and countdown lamps, the cover), test `app/test/lost-alien-ship.test.mjs`, playtest brain in `app/tools/playtest/rig.mjs` (it now reaches where `asks()` says the child's own hand must go).

**Checked (2026-12-09 rework):** the game's tests (12); `no-purple-no-hand-dots`; the real app with the playtest bodies, played to the results with no drawing drift: one child about 57 s (was about 53 s), two about 58 s, a family of four (2 grown-ups, 2 children) about 74-79 s over runs (was about 39 s). Real children will be slower.

**Not checked yet:** a real camera, real children, the real TV. In particular: whether children read the small mitts on their characters as their hands and find the plugs; how long a family really takes; whether two children find the wire between them; whether leaning together is clear with no words; whether the countdown lamps read as "get ready" without numbers.

## The original brief (from the mock-up stage)
The brief below is as it was shown with the mock-ups. Where it talks about a 90 s timeline, decision 0122 replaced it: the rooms now open when solved.

## 1. Name and pitch
**Lost Alien Ship.** A friendly little alien called Zib has crash-landed in someone's back garden. The team climbs aboard and mends the ship room by room with their bodies (plug the wires, pump the fuel, aim the antenna at home), then everyone jumps to blast off and Zib waves goodbye.

**Where the idea came from (0116):** escape-room games, where you solve one room to open the next. What makes ours different: no reading, no clues to work out and no getting stuck. Every "puzzle" is a body move the children already know, hints arrive by themselves, and every door always opens on time. The name, Zib, the ship and all the art are new.

## 2. Game type and kit
A fixed-stage **2D kit** game (0074, 0076) with shared team progress, built as its own game file like Move Train and Strike a Pose (it is closest to **Catch/Pop**: things to reach and touch). No new game type, no new detector: it uses the existing reach (hand touch), jump and lean detectors and move cards.

New art: Zib, the ship (outside), the ship's inside (one room drawn three ways), plugs and wires, pumps and the tank, the antenna and the big screen. Reused: Cubo avatars, hand orbs (since 2026-12-09: the children's own characters with small mitts), lettering, confetti and sparkles, the palette.

## 3. Players and moods
1-4 children, all on one team. Works for one 3-year-old alone (every plug, pump and lean is theirs). Moods: `team`, `move`.

## 4. Moves
- **Main: reach** (touch a glowing plug with a hand).
- **Jump** (from 0:27): each landing squashes your pump.
- **Lean** (from 0:57): everyone leans the same way to swing the antenna.

## 5. Setting and colours
The inside of a round, friendly ship: lilac walls (`shade.light`, `shade.paper`), a lilac deck (`shade.mid`), little ceiling lights, portholes onto space. Zib is `thing.orange` with a `earth.peach` tummy. The room's one object colour is `thing.teal` (wires, plugs, pumps, fuel); lit things glow `ui.gold`. Player colours only on the players. Outside (cover and finale): a back garden at dusk (`night.*`, `dusk.*`).

## 6. The timeline (90 s, short round)
| Time | Room | What happens | Actions | Surprise | New move | Energy |
|---|---|---|---|---|---|---|
| 0:00-0:25 | 1. Wires | Plugs light by each child's hands. Touch one and its wire glows from your end; when both ends are touched the wire sparks and a lamp over the door lights. With 2+ children the wires hang **between neighbours**, so each needs two friends (a touched end stays lit until the other end is touched). The broken panel comes back to life. | reach every 3.5 s | 0:08 Zib's fluffy pet pops out of a vent; 0:20 the lights flicker on and the door whooshes open | reach (main) | warm |
| 0:25-0:50 | 2. Fuel | A big glass tank in the middle. Each child stands on a springy pump; every jump squashes it and a blob of teal fuel bubbles up a pipe into the tank. A few plugs still pop up in between. | jump / reach every 3.5 s | 0:32 a big bubble bursts and little bubbles float round the room; 0:44 the tank glugs full and Zib does a loop | jump (0:27) | build |
| 0:50-1:15 | 3. Antenna | A big screen shows space and home (a smiley ringed planet). Everyone leans together and the dish swings; its beam creeps round the ring on home. Each ring filled = a lamp. | lean / reach every 3.5-4 s | 0:55 the dish wobbles and boings; 1:06 home waves back | lean (0:57) | peak |
| 1:15-1:30 | Blast off | Out to the garden. Everyone jumps, the engines light up, the ship lifts off in a trail of sparkles, Zib waves from the dome. | jump / reach every 3.5 s | 1:18 the engines roar on; 1:27 Zib waves goodbye (celebration) | none | finale |

`brief-timeline.json` (made by `make-timeline.mjs`): `node tools/pacing-check.mjs ../docs/lost-alien-ship/brief-timeline.json` gives 11 pass, 0 warnings, 0 fail.

## 7. Warm-up
The first 15 s are plugs only (reach), one by each child, big and slow.

## 8. Finale and celebration
The last 15 s: the garden, jumps to fire the engines, lift-off, Zib's wave. Then the shell's Finished!, and the results (one team stand, "We did it!").

## 9. Scoring and no-lose
Every plug, pump and lean scores for the team (`teamTotal()`), with each child's share in `tally()`. No score numbers in play with 2+ children. Every room opens on time whatever happens: a wire nobody finished sparks closed by itself as the door opens. Nothing is ever lost or failed.

**Hints by themselves, no words:** if a plug has waited 3 s, a dotted ghost hand drifts to it; if nobody has leaned for 3 s, a big curved arrow shows the way; Zib always points at what to do next. No hint bubbles; the only words are the shell's (How to play, Finished!).

## 10. Sounds
No new song (0116): the Orlis music plays. Existing effects: a pop for a plug, a spark for a finished wire, a boing for a pump, a whoosh for doors, a chime for each lamp.

## 11. Risks
- **Shared wires** need two children to touch near the same spot between them; the plug sits midway and either child's hand counts for their own end. Needs checking with real children of different heights.
- **Leaning together:** the dish follows the team's average lean, so one child leaning the wrong way only slows it. A child alone steers it by themselves.
- **Jumping on a pump** is a plain jump (the existing detector), not a jumping jack (that would be a new detector).
- New art is a fair amount (alien, ship, three rooms); drawing cost must stay at or below Pop Party's.

## Pictures from the built game (playtest bodies, not real children; 2026-12-09 rework)
| | |
|---|---|
| ![](stills/1-wires-four.jpg) Wires, four (shared, their own characters) | ![](stills/2-fuel-four.jpg) Fuel, four on their pumps |
| ![](stills/3-antenna-four.jpg) Antenna, four | ![](stills/8-countdown-four.jpg) Blast off: the countdown lamps, steam |
| ![](stills/4-blast-off-four.jpg) Blast off: the flame trail, Zib waving | ![](stills/5-results-four.jpg) Results: one team stand |
| ![](stills/6-wires-one.jpg) Wires, one child | ![](stills/7-fuel-one.jpg) Fuel, one child |

## Pictures (mock-ups, synthetic, not the game)
Made with `node tools/lost-alien-ship-mock.mjs` (in `app/`). 

| | |
|---|---|
| ![](mockups/cover.jpg) Cover | ![](mockups/wires-solo.jpg) Room 1, one child, with the ghost-hand hint |
| ![](mockups/wires-four.jpg) Room 1, four children, shared wires | ![](mockups/fuel.jpg) Room 2, the fuel pumps |
| ![](mockups/antenna.jpg) Room 3, aim the antenna | ![](mockups/blast-off.jpg) Finale, blast off |

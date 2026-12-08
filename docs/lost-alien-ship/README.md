# Lost Alien Ship: Game Brief (mock-up stage, not built)

**Status:** brief and look stills for the owner's review. Nothing is built yet (0116 step 2).

## 1. Name and pitch
**Lost Alien Ship.** A friendly little alien called Zib has crash-landed in someone's back garden. The team climbs aboard and mends the ship room by room with their bodies (plug the wires, pump the fuel, aim the antenna at home), then everyone jumps to blast off and Zib waves goodbye.

**Where the idea came from (0116):** escape-room games, where you solve one room to open the next. What makes ours different: no reading, no clues to work out and no getting stuck. Every "puzzle" is a body move the children already know, hints arrive by themselves, and every door always opens on time. The name, Zib, the ship and all the art are new.

## 2. Game type and kit
A fixed-stage **2D kit** game (0074, 0076) with shared team progress, built as its own game file like Move Train and Strike a Pose (it is closest to **Catch/Pop**: things to reach and touch). No new game type, no new detector: it uses the existing reach (hand touch), jump and lean detectors and move cards.

New art: Zib, the ship (outside), the ship's inside (one room drawn three ways), plugs and wires, pumps and the tank, the antenna and the big screen. Reused: Cubo avatars, hand orbs, lettering, confetti and sparkles, the palette.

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

## Pictures (mock-ups, synthetic, not the game)
Made with `node tools/lost-alien-ship-mock.mjs` (in `app/`). 

| | |
|---|---|
| ![](mockups/cover.jpg) Cover | ![](mockups/wires-solo.jpg) Room 1, one child, with the ghost-hand hint |
| ![](mockups/wires-four.jpg) Room 1, four children, shared wires | ![](mockups/fuel.jpg) Room 2, the fuel pumps |
| ![](mockups/antenna.jpg) Room 3, aim the antenna | ![](mockups/blast-off.jpg) Finale, blast off |

# Ice Hop

**Pitch:** a card shows a picture; everyone steps left or right to the ice with that picture before the rest sinks. A miss is just a splash.

Picked by the owner from four ideas on 2026-12-24 ("Look at Mario party for inspiration"; "Do all except for heave ho"). The mechanic comes from the party-game
genre (Mario Party's Mushroom Mix-Up: run to the called spot before the others sink). Ours is different: a real sideways step, everyone together as one family, nobody
is ever out, and Orlis's own Cubos, winter sea and pictures.

## The Game Brief
- **Type:** its own small 2D game (`app/src/games/ice-hop/`). **Moods:** move, team. **Players:** 1 to 4. LABS only (Settings > Testing > Test games).
- **Move:** the side step, and nothing else. How to play shows it; no words or move card in play. Whole body, so `noHands`.
- **Round:** 90 s, the Winter theme's song.
- **Score:** a star for each child on the right ice, two for a golden card. One team total at the end ("We did it!").
- **Art:** existing painted pieces only: the winter land, ice shelf, sea and ice sheets, the bear cub, and thirteen catalogue pictures to match.

| Time | Stage | What happens |
|---|---|---|
| 0:00 | Warm-up | The ice sinks every 4 s, 2.4 s after the card. Three pictures nobody could mix up; the first turns are one step each |
| 0:11 | | A bear cub floats by on a little sheet of ice |
| 0:21 | | Two pictures trade places just after the card (again at 0:45 and 1:09) |
| 0:25 | Look-alikes | The pictures look a little alike (strawberry, cherries, red ball); 2.2 s to step |
| 0:34 | | A golden card, worth two (again in the finale) |
| 0:58 | | The bear cub again |
| 1:15 | Quick ice | Every 3 s, 1.8 s to step |
| 1:27 | | The celebration |

The called ice is never the one that was safe last time, so everyone moves every turn. `node tools/pacing-check.mjs ice-hop` passes all 11 rules.

## How the motion is read
- Each child has **their own spot**: where they stood at GO. Their hips, against that spot and in their own shoulder widths, pick the ice: about one shoulder width
  to the side is the next sheet. So four children step the same way side by side and never crowd into one corner of the room.
- The spot follows a slow drift about the room, but never a step (`NEAR`, `FOLLOW`). A sway or a turned body is not a step.
- A Cubo only moves because its child did, and it copies the child's pose all the time, in the water too.
- With the mouse, the pointer's third of the screen picks the ice.

## Playtest rig (stars per player, 24 at most; c child, a grown-up)
| Line-up | Seed 1 | Seed 2 |
|---|---|---|
| 1c | 20 | 16 |
| 2m | a23 c16 | a22 c22 |
| 4c | 17 19 21 20 | 19 21 20 21 |
| 4m | a18 c18 c21 a19 | a22 c22 c20 a17 |

(The pretend children step to the wrong ice about one time in eight on purpose.)

## Not checked yet
Real children on the real TV: whether 2.4 s, then 1.8 s, is the right time to look and step, and how wide a step a small child takes.

![A round](round.jpg)

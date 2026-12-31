# Cubo Boxing

A boxing lesson in a ring under the moon. Every child has a Cubo of their own who holds up pads: punch the red one before its ring runs out, and duck when he
swings his soft foam noodle. Nobody ever hits Cubo.

**In LABS** (Settings > Testing > Test games) until the owner has played it. The owner, 2026-12-31: "Make bowling, putt putt, boxing, and tennis", from the idea "punch the pads
Cubo holds up, and duck when he swings. It's fast and a real workout." Pad work is a sport, not somebody's game; ours has Cubo as the trainer and the big cushion.

## The Game Brief
- **Type:** first person, soft 3D, one fixed camera (the closest games: Goalie Rush and Basketball Shootout). **Moods:** get moving, versus. **Players:** 1 to 4, all at once.
- **Moves:** punch, and duck. How to play shows both; there are no words or move cards in play.
- **Score:** a pad pays 1 to 3 by the child's level, gold pads twice that, a duck 2, a burst cushion 5. The most points wins. A miss costs nothing but a level.
- **It gets tougher for whoever does well:** each child has a level, 0 to 4. Six good things in a row go up one (pads are lit for less time, further out, two at once), a miss goes back one.
- **Art:** nothing new. The night is the painted `bedtime` place, Cubo is the kit's, and the ring, gloves, pads, noodle and cushion are simple shapes in `view3d.js`. The song is Outer World's.

| Time | Stage | What happens |
|---|---|---|
| 0:00 | First pads | one straight pad at a time; a gold one at 0:12 and 0:23 |
| 0:20 | The noodle | Cubo winds up for 1.4 s and swings: duck (again at 0:28) |
| 0:34 | The big cushion | every punch blows it up until it bursts (to 0:41, and 1:05 to 1:12) |
| 0:48 | Quick | swings at 0:48, 0:52 and straight after it, and 1:00; a gold pad at 0:55 |
| 1:15 | Last round | every pad is gold, often two at once; two quick swings at 1:20; the cushion from 1:23 |
| 1:27 | The end | cheers and confetti |

`node tools/pacing-check.mjs cubo-boxing`: 11 rules pass, no warnings.

## How the motion is read
- **A hand** is measured from the middle of the child's own shoulders, in their own torso lengths, so a small child reaches as far as a grown-up.
- **A punch** is a hand that gets to the lit pad quickly (`FAST`). Holding a hand out does nothing, and a hand has to slow down before it can punch again. The camera's guess at depth helps with punches straight at it.
- **A duck** is the kit's `DuckWatch`, counted from just before the noodle comes by to just after.
- **With the mouse:** point, click to punch, and go to the bottom of the picture to duck.

## Where it is
`app/src/games/cubo-boxing/`: `game.js` (the rules), `view3d.js` (the 3D picture and cover), `art.js` (the night, and a flat picture where there is no WebGL). Tests: `app/test/cubo-boxing.test.mjs`.

It is light: about 16 3D drawing calls and 10,000 triangles a frame with one child (the limits are 400 and 600,000). The ring and the night are drawn once and kept.

## The playtest rig (pretend children, points, seeds 1 to 3)
| Who | Points |
|---|---|
| One child | 91, 104, 76 |
| One grown-up | 89, 69, 49 |
| Two, mixed | 87 + 102, 57 + 82, 55 + 75 |
| Four, mixed | 73 83 77 75, 63 74 96 61, 75 82 84 67 |

## Not checked yet
- With a real camera, real children or a TV. Punches straight at the camera are the hardest to read, so they are the first thing to try.
- The two How to play lines ("Punch the pads!", "Duck under the swing!") have no recorded voice yet; they play silent.

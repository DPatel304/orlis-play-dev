# Big Swing: a baseball game (mock-ups, not built)

**Pitch.** "How about a baseball game now" (the owner). A sunny toy ballpark seen from behind the batters. Each child stands at their own home plate holding a big
foam bat. Pitchy, a friendly teal toy pitching machine on the mound, lobs a big soft ball to each child's hitting ring, and a swing sends it soaring over the field
to pop balloons or clear the fence. Then everyone runs the bases on the spot, catches a pop fly, and the round ends with one giant ball for everybody.

**Where the idea comes from (0116).** The genre is baseball (generic: bat, ball, diamond, bases). No real team, league, player, logo or stadium; no look borrowed
from any baseball video game. What is ours: the toy pitching machine with a face, balloons as targets, the soft object-coloured balls, everyone batting at once
in their own lane, nothing ever called a strike or an out.

Status: **mock-ups only, waiting for the owner's yes.** Nothing is built and nothing is in LABS yet.

## The Game Brief
- **Type:** Catch/Pop (things arrive at you and you touch them, here with a swing), 2D kit. **Moods:** move, versus (or team: a question for the owner).
- **Players:** 1 to 4, all batting at once, each with their own plate, ring and ball (recommended). The other way, turns at bat, is mocked up for comparison.
  One child alone is big in the middle and keeps their number; two to four stand in a row, faces only in the pills (0088).
- **Moves:** swing (main: the `sweep` move card; read as the River Row / White Water stroke, the hands' middle sweeping across the shoulders, timed to the ball
  reaching the ring), run on the spot (the `run` card, at 0:27), reach up to catch (the `reach` card, at 1:01). No new detector, no finger or hand-shape tracking.
- **Score:** a hit is 1, a hit that pops a balloon 2, a caught pop fly 3, over the fence 3 with fireworks. A miss is nothing: the ball goes boing and rolls away
  with little stars, the child is never "out", no strikes are counted, the next ball comes anyway.
- **Song:** none of its own; the Orlis music plays. Only existing sounds (boing, pop, whoosh, chime, fanfare, hooray); a "crack" of the bat would be the one new
  effect, and only if the owner wants it (else the existing pop).
- **Art (new, in its own file):** Pitchy, the ballpark (fence, bunting, diamond, mound), the foam bat, the soft balls (the four object colours with white seams),
  the hitting ring. The balloons are Pop Party's (`balloon-look.js`); the children are the Orlis cube characters from behind.

## The timeline (90 s, `brief.json`; `node tools/pacing-check.mjs ../docs/big-swing/brief.json` passes: 10 rules, 1 with warnings)
| Time | Stage | What happens | Move |
|---|---|---|---|
| 0:00 | First swings | "Swing the bat!" A slow big ball to every child every 4 s, Pitchy puffs and lobs, the ring glows when the ball is close | swing |
| 0:12 | | A puppy runs across the outfield chasing a ball | |
| 0:27 | Run the bases! (set piece) | After a big hit everyone runs on the spot; their little runners go round the diamond | run |
| 0:35 | Balloon sky | Balloons drift over the fence; hits pop them for 2 | swing |
| 0:40 | | A seagull catches a ball and drops it back | |
| 0:51 | | A big bunch of balloons floats up | |
| 1:01 | | "Catch it!" a pop fly drops toward each child: reach up | reach |
| 1:05 | Golden ball (set piece) | A golden ball for each child, worth 3, three quick swings | swing |
| 1:15 | Finale: Everybody swing! | One giant ball for everybody at once, fireworks over the fence, dusk colours | swing |
| 1:28 | | Celebration, then the shell's Finished! and results | |

## Risks
- A swing is fast: the sweep must count even when the wrist blurs (bands.js already recovers a blurred fast swing).
- Timing: the window has to be generous for a 3-year-old (the ball hangs in the ring for about a second; any sweep through it counts).
- Four kids swinging side by side need room: four lanes only where the room allows, as every 4-player game.

## Pictures
`mockups/`: cover, solo, four (recommended), turns (the alternative), bases, popfly, finale, sheet. Made by `app/tools/big-swing-mock.mjs` (canvas, mock-up only).

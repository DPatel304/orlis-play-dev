# Big Swing: a baseball game (LABS)

**Pitch.** "How about a baseball game now" (the owner). A sunny toy ballpark seen from behind the batters. Each child stands at their own home plate holding a big
foam bat. Lobbo, a friendly teal toy pitching machine on the mound, lobs a big soft ball to each child's hitting ring, and a swing sends it soaring over the field
to pop balloons or clear the fence. The round ends with one giant ball for everybody.

**Where the idea comes from (0116).** The genre is baseball (generic: bat, ball, diamond, bases). No real team, league, player, logo or stadium; no look borrowed
from any baseball video game. What is ours: the toy pitching machine with a face, balloons as targets, the soft object-coloured balls, everyone batting at once
in their own lane, nothing ever called a strike or an out.

**The owner's answers to the mock-ups (2026-12-08):** all together (every child bats at once, never turns); each child's own score (own stands and a winner);
swinging only (no running the bases, no pop-fly catch); the pitcher is not called "Pitchy" as mocked up (now Lobbo). The mock-ups in `mockups/` still show the dropped ideas (turns,
bases, pop fly) as they were reviewed.

## The Game Brief
- **Type:** Catch/Pop (things arrive at you and you touch them, here with a swing), 2D kit. **Moods:** move, versus.
- **Players:** 1 to 4, all batting at once, each with their own plate, ring and ball. One child alone is big in the middle and keeps their number; two to four
  stand in a row, faces only in the pills (0088). Own scores: `tally()` per child, `winner()` the most hits (a tie is -1).
- **Moves:** swing only (the `sweep` move card; read as the River Row / White Water stroke, the hands' middle sweeping across the shoulders, timed to the ball
  reaching the ring). No other move. No new detector, no finger or hand-shape tracking.
- **Score:** a hit is 1, a hit that pops a balloon 2, a golden ball 3, the finale's giant ball 3. A miss is nothing: the ball goes boing and rolls away
  with little stars, the child is never "out", no strikes are counted, the next ball comes anyway.
- **Song:** none of its own; the Orlis music plays. Only existing sounds (boing, pop, whoosh, chime, fanfare, hooray); a "crack" of the bat would be the one new
  effect, and only if the owner wants it (else the existing pop).
- **Art (new, in its own file):** Lobbo, the ballpark (fence, bunting, diamond, mound), the foam bat, the soft balls (the four object colours with white seams),
  the hitting ring. The balloons are Pop Party's (`balloon-look.js`); the children are the Orlis cube characters from behind.

## The timeline
| Time | Stage | What happens | Move |
|---|---|---|---|
| 0:00 | First swings | "Swing the bat!" A slow big ball to every child every 4 s (first at 0:03), Lobbo puffs and lobs, the ring glows as it comes | swing |
| 0:12 | | A puppy runs across the outfield chasing a ball | |
| 0:25 | Balloon sky | "Pop the balloons!" Balloons drift over the fence; a hit that reaches one pops it for 2 | swing |
| 0:37 | | A seagull swoops by | |
| 0:50 | Golden balls | "Golden balls!" Some balls come gold, worth 3, with sparkles | swing |
| 1:02 | | A big bunch of balloons floats up from behind the fence | |
| 1:15 | Finale: Everybody swing! | Dusk colours; each child's ball comes giant (worth 3), fireworks over the fence (1:24) | swing |
| 1:28 | | Celebration, then the shell's Finished! and results | |

`brief.json` (90 s, swinging only): `node tools/pacing-check.mjs ../docs/big-swing/brief.json` passes (10 rules, 1 warning: surprises at 1:15 and 1:24 are 9 s apart).

## Risks
- A swing is fast: the sweep must count even when the wrist blurs (bands.js already recovers a blurred fast swing).
- Timing: the window has to be generous for a 3-year-old (the ball hangs in the ring for about a second; any sweep through it counts).
- Four kids swinging side by side need room: four lanes only where the room allows, as every 4-player game.

## How the swing is read
- Each child's swing uses River Row's stroke reading (`rowing-race.js`: `swingOf`, `paddleStep`, `readFlow`), in the child's OWN shoulder widths, so a small child
  and a grown-up count the same: a sweep of the hands' middle from one side of the body to the other is a swing, and so is any fast sideways move of the hands
  (`SWING.fast`, 3.2 shoulder widths a second). At most one swing every 0.35 s.
- A swing hits the child's own ball if it comes from 0.6 s before the ball reaches the ring to 0.5 s after (`PITCH.early`, `PITCH.late`): a generous second.
  A swing at any other time does nothing; a ball nobody swings at bounces past with a boing and costs nothing.
- Nothing is touched on the screen, so no hand orbs are drawn (`noHands: true`, 0110). No new detector, move or sound.
- The batter's bat follows the child's own swing: ready by the back shoulder, out across the body as they swing, then the follow-through, with a swoosh in their colour.

## Where it is
- `app/src/games/big-swing.js`: the game (schedule, pitches, swing reading, scoring, words, `timeline()`, `tally()`, `winner()`).
- `app/src/kit2d/ballpark.js`: the art (ballpark baked once per size, Lobbo, bat, batter, balls, ring, burst, boing, puppy, seagull, fireworks).
- `app/src/ui/avatar-art.js`: three new bat-holding poses (`bat-ready`, `bat-swing`, `bat-through`) for any character; no other pose changed.
- `app/src/ui/covers.js` (`ART['big-swing']`), `app/src/ui/menu.js` (blurb and icon), `app/src/games/index.js` (`LABS`).
- `app/test/big-swing.test.mjs`; the playtest rig's player (`tools/playtest/rig.mjs`) and probe (`tools/playtest.mjs`); `app/tools/big-swing-stills.mjs`.
- In the app: Settings > Testing > Test games > Big Swing.

## Checks
- `node tools/pacing-check.mjs big-swing`: 10 rules pass, 1 warning (surprises at 1:15 and 1:24 are 9 s apart).
- `test/big-swing.test.mjs`: 9 pass.
- Playtest rig (seed 1): 1c 19 of 22 balls hit (86 %), score 40; 2m 40 of 44 (91 %), 42 and 36; 4m 79 of 88 (90 %), 45, 36, 31, 45.
  No score went down, nobody scored while out of view, the longest stretch with nobody scoring was 3.7 s with four players.
- Stills at pixel ratio 1 and 2: no transform drift.

## Not checked yet
- Not played on the real TV with a real camera: how generous the swing window feels for a 3-year-old, and whether a small wiggle can count as a swing.
- The sounds (crack, boing, puppy's bark) only by name, not heard together.

## Pictures
`stills/`: the built game (1 child, 4 children in Balloon sky, Golden balls and the finale, the results, the cover, stills at pixel ratio 2). Stills come from `app/tools/big-swing-stills.mjs`; the cover tiles from `app/tools/big-swing-cover.html` (open it through the dev server).
`big-swing-round.mp4`: a whole 90 s round with 4 rig children, then the results (10 frames a second, 0 transform drift frames).
`mockups/`: the reviewed mock-ups: cover, solo, four, turns, bases, popfly, finale, sheet (made by `app/tools/big-swing-mock.mjs`; turns, bases and popfly were dropped).

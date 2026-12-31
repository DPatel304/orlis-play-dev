# Cubo Boxing

First person in a bouncy boxing ring in the snow. One giant Cubo holds up two big pads for everybody: punch the one he pushes forward before its ring runs out. Now and then he steps back, to rest, or to
whirl one giant glove and charge: duck, or step away. Nobody ever hits Cubo.

**In LABS** (Settings > Testing > Test games) until the owner has played it. The first version (2026-12-31, a small Cubo for each child, at night) looked "really rough"; this is the second, made one step at a time
with him: a picture, one great punch, then the round. What he asked for is in `docs/owner-taste.md`. Pad work is a sport, not somebody's game; ours has Cubo as the trainer and the giant glove.

## The Game Brief
- **Type:** first person, soft 3D, one camera. **Moods:** get moving, versus. **Players:** 1 to 4, all at once, at the same Cubo.
- **Moves:** punch, and duck. How to play shows both; there are no words or move cards in play.
- **Score:** a pad pays 1 to 3 by the child's level, a gold one 10, a dodge 3, each punch of the last round 1. The most points wins. A miss costs nothing but a level.
- **Fair turns:** a pad stays out until everybody has punched it once. The lowest level playing sets how long pads stay out; once one child has punched, the others have 0.9 s more.
- **It gets tougher for whoever does well:** a level each, 0 to 4. Six pads in a row go up one, a miss goes back one.
- **The giant glove:** everybody ducks. A child alone can also step away from where he aims. Caught is a soft boing, a puff of snow and a level back. If anybody dodged it he goes dizzy, and a gold pad comes at once.
- **Stepping:** a child alone walks round the ring and the view goes with them; with more, the view stays and the gloves slide.
- **Art:** nothing new. The hills, sun and pines are the painted `winter` place, Cubo is the kit's, and the ring, gloves, pads and tiny crowd are simple shapes in `view3d.js`. The song is winter's.

**The entrance** (6.8 s, after How to play and before Ready, Set, GO!; Play again skips it): the giant Cubo jumps into the ring, seen from low in the corner, claps his pads and holds them up; then we cut to the opposite corner, the blue one, and each child's own Cubo comes in
the same way, as many as are playing: they land, clap their gloves, hold them up and leap over us, and we are in the ring with their gloves on. (It is the same ring with its red in blue: nothing new to download.) It takes nothing from the 90 seconds.

| Time | Stage | What happens |
|---|---|---|
| 0:00 | First pads | one pad at a time; every 8th is gold and sends him into the ropes |
| 0:13 | Rest | he hops back, droops and puffs for 3 s (again at 0:35) |
| 0:24 | The giant glove | he hops back, whirls it for 1.75 s and charges (again at 0:45, 0:55, 1:05), then a gold pad |
| 1:15 | Last round | both pads stay out: every quick punch counts and pushes him back |
| 1:26 | The end | he bounces off the ropes and comes back cheering |

Each step back waits until the pad that is out is done with. `node tools/pacing-check.mjs cubo-boxing`: 11 rules pass, no warnings.

## How the motion is read
- **A hand** is measured from the middle of the child's own shoulders, in their own torso lengths, so a small child reaches as far as a grown-up.
- **A punch** is a hand that gets to the pad quickly (`FAST`). Holding a hand out does nothing, and a hand has to slow down before it can punch again. The camera's guess at depth helps with punches straight at it.
- **A duck** is the kit's `DuckWatch`, counted from 0.3 s before the glove comes by to 0.2 s after.
- **With the mouse:** point, click to punch, and go to the bottom of the picture to duck.

## Where it is
`app/src/games/cubo-boxing/`: `game.js` (the rules), `view3d.js` (the 3D picture and cover), `entrance.js` (who stands where before the round, and the camera), `art.js` (the snowy hills, and a flat picture where there is no WebGL). Tests: `app/test/cubo-boxing.test.mjs`.

It is light: about 26 3D drawing calls and 27,000 triangles a frame with one child, 38 and 38,000 with four, 55 and 41,000 at most in the entrance (the limits are 400 and 600,000). On GitHub's check it takes 10.3 s to start and play 3 s, where the first version took 7.3 s. The hills and the mat are drawn once and kept.
No reflections and no cast shadows (they were most of the work): the shine is the sun alone, the shadows are soft blobs.

## The playtest rig (pretend children, points, seeds 1 to 3)
| Who | Points |
|---|---|
| One child | 105, 132, 106 |
| One grown-up | 106, 115, 113 |
| Two, mixed (grown-up + child) | 83 + 82, 101 + 87, 98 + 105 |
| Four, mixed (the middle two are children) | 108 113 100 104, 100 99 89 98, 105 118 115 105 |

## Not checked yet
- With a real camera, real children or a TV. Punches straight at the camera are the hardest to read, so they are the first thing to try.
- The two How to play lines ("Punch the pads!", "Duck under the swing!") have no recorded voice yet; they play silent.

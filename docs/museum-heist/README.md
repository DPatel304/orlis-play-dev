# Museum Heist on Skates

Two Cubos on roller skates carry a priceless vase out of a museum, and they never stop rolling. Lean together to steer, duck the red beams, stand still as statues when the guard looks. If the vase slips
it pops into the air in slow motion, and both players have to jump until they have it again. Two pairs take turns, and the waiting pair just watches. On Home since 2026-12-29 (0284), for the owner's playtest with friends.

The owner's idea: carrying something carefully, where a mistake only means another movement to put it right. His words: "jump to catch it. Both people need to jump a few times to grab it... It keeps bobbling
until both players have jumped enough to secure it." The closest Orlis games are Ninja Course (a course with an end) and Sleepy Bear (standing still).

## The Game Brief
- **Players:** 1-4. Three or four: two pairs, left to right, who take turns in the same museum. One or two: one run. A pair of one skates with Cubo, who copies them;
  so does a partner the camera has lost.
- **A run:** 420 m, about a minute. A pair gets faster every second until they slip (7 up to 12 m/s), and a pair with no crack yet by half way
  finds a beam and two gates more ahead. Pairs that struggle never meet these.
- **The slip:** a bump, a beam, leaning apart for 0.9 s, or moving in front of the guard. Each player fills half of the ring, four jumps each, fewer when they jump together. Every 5.5 s without a catch the
  vase comes down on something soft with one more crack (six at most). After 10 s it is let into their hands. It never breaks and nobody is out.
- **Turns:** a "Your turn!" with the pair's faces for three seconds, then their run. Both pairs meet the same museum with the same two traps, new every round and never two alike: puddles, a sleeping bear cub or
  a rolling dinosaur egg. The waiting pair has nothing to do (the owner, 2026-12-28: "the waiting pair has to just wait"; an early version let them pick the traps and ring an alarm).
- **The end:** the vase is worth $1,000,000 at the van, less $100,000 a crack and $10,000 a second. The dearer vase wins, and both of its pair are winners. The results show the best to beat (0281).
- **Theme:** its own hall in 3D from palette colours and the asset library's models. **Song:** Summer's. No new art or song: the bear cub stands in for a sleeping dog, the egg for a rolling dinosaur skull.

It ends at the van and not on a clock (as Ninja Course does), so no 90 seconds: one run is 50 to 80 s, a whole game with two pairs about two and a half minutes.

| Time in a run | What comes | Surprise |
|---|---|---|
| 0:05-0:15 | Three gates of vases: lean only | |
| 0:17-0:33 | Beams to duck between the two traps | A trap at 0:21 and at 0:33 |
| 0:37-0:45 | A gate and a beam | |
| 0:47-0:52 | The guard: freeze | The guard |
| 0:53-1:00 | The last gate and beam, then the van | Confetti |

`node tools/pacing-check.mjs museum-heist` passes every rule.

## How the motion is read
The shared detectors: `LeanWatch` (the two leans averaged), `DuckWatch` (judged 0.18 s late, as the camera sees a duck late), `JumpWatch`. Standing still is Sleepy Bear's measure: the two quickest
body points, under 0.2 of the picture's width a second.

## What the pretend players did
Three rounds each, with children who are slow and now and then miss something:

| | Runs | Cracks a run | A catch takes |
|---|---|---|---|
| One child | 69-76 s | 1-2 | 3-9 s |
| A grown-up and a child | 60-73 s | 0-2 | 3-9 s |
| Two and two | 59-73 s | 0-2 | 3-9 s |
| Four children | 59-81 s | 1-3 | 3-11 s |

Two pairs of grown-ups, 30 games: about 3 slips a run, vases of $600,000 to $900,000, no draw and no perfect run.

## Not checked yet
- Real people and a real camera, above all whether two children side by side can hold still enough for the guard.
- The TV's frame rate: the hall is one of the bigger 3D scenes.

## Where it is
`app/src/games/museum-heist/`: `heist.js` (the numbers and the course), `game.js` (the round), `view3d.js` (the museum), `art.js` (whose turn it is, the ring, a flat museum without WebGL).
Tests: `app/test/museum-heist.test.mjs`. Rig brain: `museum-heist` in `app/tools/playtest/rig.mjs`. Stills: `node tools/museum-heist-shots.mjs <folder>`.

Pictures: `the-slip.jpg`, `the-guard.jpg`, `your-turn.jpg`, `three-looks.jpg` (Night, which the owner picked; Daylight; Velvet).

# Big Swing: a baseball game (LABS)

**Pitch.** "How about a baseball game now" (the owner). A sunny toy ballpark seen from behind the batters. Each child stands at their own home plate holding a big
foam bat. a friendly bear in an orange cap on the mound lobs a big soft ball to each child's hitting ring, and a swing sends it soaring over the field
to pop balloons or clear the fence. The round ends with one giant ball for everybody.

**Where the idea comes from (0116).** The genre is baseball (generic: bat, ball, diamond, bases). No real team, league, player, logo or stadium; no look borrowed
from any baseball video game. What is ours: the toy pitching machine with a face, balloons as targets, the soft object-coloured balls, everyone batting at once
in their own lane, nothing ever called a strike or an out.

**The owner's answers to the mock-ups (2026-12-08):** all together (every child bats at once, never turns); each child's own score (own stands and a winner);
swinging only (no running the bases, no pop-fly catch); the pitcher is not called "Pitchy" as mocked up (the first build had Lobbo, a toy pitching machine; the owner chose the Animal team look on 2026-12-09: a bear pitcher and bunny fielders). The mock-ups in `mockups/` still show the dropped ideas (turns,
bases, pop fly) as they were reviewed.

**Turns (the owner, 2026-12-08, after the first build: "lets take turns in this game").** With two or more children, everyone still bats at once in First swings
(learning the swing) and in the finale (Everybody swing!), and from 0:25 to 1:15 they take turns, as in the reviewed `mockups/turns.jpg`: one batter big at the
solo spot under a soft spotlight, the others on a bench on the right, a "Next" tag over who is up next. Nobody moves in the room: only the batter's swing counts.
The 12 balls of that stretch are shared out evenly in turns of up to 3 (`TURN`; `turnLen`: 2 children 3 a turn and two turns each, 3 children 2 a turn and two
turns each, 4 children 3 a turn and one turn each), and the last ball of every turn is golden (3), so everyone gets the same balls and the same golden balls.
A child who is away when their turn comes is skipped. One child alone bats the whole round as before (golden balls from 0:50). How many balls a turn has was put to
the owner (3 recommended); `TURN` is the one number to change.

**The rework (the owner, 2026-12-08, record [0129](../decisions/0129-big-swing-turns-of-three-swings-and-no-clock.md)).** After playing the first build the owner
found it boring and wordy and asked for: no unnecessary captions, a higher view, a wind-up before each pitch, the camera following the ball to where it lands,
and no timer. His rules: "Each player gets three swings on their turn, then it goes to the next player. There are 3 turns, so everyone gets 3x3 swings and the
person who hits the ball the furthest is the winner." The 90 s round, the everybody-at-once stretches, the balloons, golden balls, puppy and seagull are gone.

## The Game Brief (as built now)
- **Type:** a batting game with no clock (`endless`), 2D kit with a small perspective world (`kit2d/ballfield.js`). **Moods:** move, versus.
- **Players:** 1 to 4. One child bats at a time: three balls a turn, then the next child (seat order, left to right), three turns each, 9 balls each. With three or four batting, turns of two balls (still three turns, 6 balls each), and shorter pauses between balls (0142).
  Only the batter is on the screen: the waiting bench, its "Next" tag and the swing-along are gone (the owner, 2026-12-21: "it's distracting"). A new batter pops in, in their own colour.
- **Move:** swing only (the `sweep` card; River Row's stroke reading in the child's own shoulder widths). No new detector.
- **Score:** each child's LONGEST hit in metres; the longest wins (a tie is -1). Timing and power decide the distance: quality = timing x (0.6 + 0.4 x power)
  (`qualityOf`, `powerOf`, `distanceOf`), plus or minus up to 6 m of luck. Power (the owner said yes to it on 2026-12-09) is 60% the hands' fastest sideways speed
  and 40% the size of the sweep, both in the child's own shoulder widths, so a small child's full swing counts as much as a grown-up's. Right on time and gentle
  lands about 54 m (short of the fence); right on time and big flies about 260 m; a big swing that is badly late still loses to a medium one on time.
  Past the fence (62 m) is a home run (fireworks, "Home run!"). A ball not hit is a swing used. A ball not hit is a swing used: a soft boing, nothing else. Nobody is ever out.
- **Each ball:** the bear winds up for 1.7 s (draws its arm back, wobbles, sparks circle faster, the camera pushes in), springs and lobs (1.1 s); after a hit the camera rises
  and follows the ball, a fielder (a bear cub with a mitt; it hops after the ball, catches it and cheers) runs to fetch it, a flag in the batter's colour says how far it went,
  a new longest sparkles; then the camera comes back to the plate.
- **Captions:** none but "Home run!". The bottom-left card shows the batter's three balls this turn and their three turns as dots.
- **Ending:** after the last child's last ball: fireworks, then the shell's Finished! and results (stands in metres).
- **Song:** none of its own; it plays the Summer theme's song. Existing sounds only (windup, spring, whoosh, pat, thump, sparkles, fanfare, cheer, boing, hooray).
- **Art:** the Summer theme (0154, 2026-12-13): the beach sky, the painted sun and clouds, and the sea and sand past the stadium; Spring's hills when Summer's pictures are missing.

**The world past the fence (the owner, 2026-12-09: "make the background behind the stadium more interesting and make it so you can hit way beyond the end
of the stadium").** Then (2026-12-09, later): "that pathway beyond the stadium should be removed ... a slow river immediately on the other side ... with some of the
graphics from the river raft game, and then beyond the river some rural looking houses and wild animals roaming. The windmill you have is a nice touch."
Past the fence (`kit2d/ballfield.js`, `beyond()`): a wide, slow river curving round just behind the fence (68 to 110 m; a ball that lands in it splashes) with a few
small, faded things from Rapid Riders drifting along (the raft, rubber ducks, a buoy, a log, the friendly crocodile), the rowing river's lily pads and reeds; past it farmhouses,
red barns and silos, a striped field, the windmill, a water tower with a star, deer (one with a fawn) and foxes strolling to and fro, orchards, hills, snowy
mountains, hot-air balloons, and distance boards and chalk arcs every 100 ft from 400 ft. A big hit flies on past the farms (`distanceOf`: about 100 m at q 0.8, 170 m at 0.9, 260 m at 1). The camera follows a hit as a chase camera,
behind the ball on its line from home and a little below it, looking ahead between the ball and where it will land; things it flies past fade out.

**The bear pitches harder to whoever hits well (the owner, 2026-12-28: "I like challenging games", record [0273](../decisions/0273-big-swing-pitches-get-harder.md)).** Each child has a
level of their own (`LEVELS`), from the gentle first pitch up: a home run is two steps up, a well-timed hit one, a miss one down. Higher levels are faster balls, a smaller window and
stricter timing; some balls curve (from level 1) and some are slow ones after the same wind-up (from level 2). From level 1 only the first swing at a ball counts. A faster ball flies further
(`TRICK.push`), so being good is never a handicap. The bear's ring of sparks has more sparks the harder it will throw. A new batter gets a chime, a burst in their colour and a second to get ready.

## How the swing is read
- River Row's stroke reading (`rowing-race.js`: `swingOf`, `paddleStep`, `readFlow`) in the child's own shoulder widths: a sweep of the hands' middle across
  the body, or any fast sideways move (`SWING.fast`). Only the batter's swing counts.
- A swing from 0.6 s before the ball reaches the ring to 0.5 s after hits it (`PITCH.early`, `PITCH.late`); the closer to the middle, the further.
- A child who has stepped away when their turn comes is skipped after 2.5 s and that turn passes, so the game always ends.
- Nothing is touched on screen: no hand orbs (`noHands: true`, 0110).

## Where it is
- `app/src/games/big-swing/game.js`: the game (turns, wind-up, pitch, hit, flight, fielders, camera, scoring, `tally()`, `winner()`).
- `app/src/games/big-swing/ballfield.js`: the park as a perspective world (sky, hills, field, diamond, fence, bunting, trees) and the fielders.
- `app/src/games/big-swing/animal-team.js`: the painted bear cubs that pitch and field (2026-12-21, in place of the drawn bear and bunnies of look B).
- `app/src/games/big-swing/ballpark.js`: Lobbo (no longer used in the game), the bat and batter, balls, ring, fireworks (and the first build's painted backdrop, still used by the cover).
- `app/src/toolbox/avatar-art.js`: the bat-holding poses. `app/src/toolbox/covers.js`, `menu.js`, `games/index.js` (`LABS`).
- `app/test/big-swing.test.mjs`; the rig's player and probe (`tools/playtest/rig.mjs`, `tools/playtest.mjs`); `app/tools/big-swing-stills.mjs`.
- In the app: Settings > Testing > Test games > Big Swing.

## Checks
- `test/big-swing.test.mjs`: 11 pass (no clock; distance grows with timing and with swing power; the wind-up comes before every ball; three balls a turn, three turns, in order, for
  1 to 4 children; nobody moving still ends; the longest hit scores and wins; a far swing does not count; the camera goes out and comes back; an away child is
  skipped; every phase draws for 1 to 4).
- Full app suite passes (2278; two tests that failed in the full run, `colours` and `orlis-cli`, pass alone; `colours` was a real catch and is fixed).
- Playtest rig (seed 1): 1c longest 87 m, the game about 1:15; 2m 88 and 79 m, about 2:25; 4m 88, 78, 82 and 86 m, about 5:00 (34 to 36 of 36 balls hit).
- No pacing check: the game has no clock (0129).

## Not checked yet
- Not played on the real TV with a real camera: whether children waiting through three turns stay happy (with four children a turn comes round
  about every 75 s); how the moving camera feels on a big screen; whether the distance flag is read by the youngest.
- The sounds have not been heard together.

## Pictures
`stills/`: `9a` to `9d` are the rework (the plate view, the wind-up, the camera following two hits). The earlier stills (0 to 8) are the first build.
`big-swing-round.mp4`: the rework, two rig children, the first 80 s (the rig player swings a little early, so its hits land in left field and none clears the fence here). `mockups/`: the first mock-ups as reviewed.

**Feet, and no move card (the owner, 2026-12-09):** "instead of displaying home run, why not just display the number of feet since that is most important":
every distance a child sees (the score, the landing flag, the boards) is in feet (`feetOf`; the world is still built in metres), and a home run's big moment
is just its distance, for example "525 ft". "The cubo move card should do a better job at showing a swinging motion. Or we could just remove it": removed
(`card()` is null); How to play shows the swing, and the batter swings on screen. The river was widened and its things made smaller and fainter the same day.

**The hedge (the owner, 2026-12-09):** "what is happening behind the stadium is really distracting. Behind the stadium should be some tall, consistent hedges
that hide what is happening behind ... I don't want to really see what is going on behind the stadium until we hit a really hard ball which only happens once
a game to a player at most (rare)". A tall, even hedge (7.5 m, `HEDGE` in `kit2d/ballfield.js`) curves round just behind the fence, taller than the home
camera, and the world past it (river, farms, animals) is not drawn at all unless the ball in play is a big one. A big one is a hit of at least `BIG_ONE` (150 m,
about 490 ft: right on time and a big swing); it flies over the hedge with the chase camera and shows the world. Each child gets at most one a game: a later
one is seen from inside the park like an ordinary home run (it counts its full feet since 0273). An ordinary home run sails over the fence and drops behind the hedge; the camera stays inside
the park (held at the fence, not too high) and the big moment shows its distance. How to play: Cubo's sweep is drawn without its autumn leaves for this game
(`howTo().leaves === false`, passed through `round-start.js` to `cuboFigure`); it had shown leaves.

**The hills behind the fence (the owner, 2026-12-21):** "the trees in the background look too planned". The hedge is gone: soft hills show past the fence (his pick over the sea),
with a few painted trees in uneven groups (`TREES` in `ballfield.js`). An ordinary home run now lands in the meadow behind the fence. The rest of the world past the
fence (river, farms) stays put away (`PAST_THE_HEDGE`).

**The catch and the pitch (the owner, 2026-12-23):** "the outfielders should go and catch the ball, but then the ball just disappears in their hand. they don't need to throw it
back"; "the ball should move from the pitcher's hand to where it needs to be hit". The fielder nearest to where a hit comes down runs there in time and catches it in a raised mitt, and
the ball is gone; a home run still lands past the fence. The pitcher raises its arm with the ball and the ball leaves that paw, straight to the ring. The cub's arm is the painting's own,
cut out so it can turn (`tools/bear-arm.py`).

**The world behind the stadium (the owner, 2026-12-23):** "Hitting the ball outside the stadium is cool, but we need something going on behind the stadium, what animals and trees can we
populate". Of a woodland and a pond with a waterfall he picked both together. It is made of painted art we have (`WOODS`, `LIFE` and `MOVES` in `ballfield.js`): the boat drifts, two bears
bob, one sleeps by its cave, squirrels run, bluebirds fly and butterflies flutter. It fades in only for a really big hit (`BIG_ONE`) and out as the camera comes back, so the normal view
stays calm; a ball that lands in the pond splashes. The river, farms and hot-air balloons that were put away (`PAST_THE_HEDGE`) are gone from the code.

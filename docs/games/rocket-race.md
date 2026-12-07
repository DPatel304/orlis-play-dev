# Game Brief: Rocket Race

Status: built (2026-12-02): `app/src/games/rocket-race.js`, tests `app/test/rocket-race.test.mjs`, stills of the real game in `docs/rocket-race/game/`. Replaces Sleepy Bear in the lineup (Sleepy Bear is hidden, its code kept).

**As built (where it differs from the table below).** The round is the song's file, 90.0 s since decision 0115 (`docs/songs/rocket-race.times.json`): Cubo's countdown 10..1 (0-10 s), arms 10-24.3, legs 27.3-42.3, jumps 45.3-60.3, whole body 63.3-78.3, a 3 s freeze after each spurt, the finale 81.3-90 (it was 98.1 s with 4 s freezes; the numbers below about miles and landing times are from then). Miles: 238,900 for the moon; a push at full strength is 4,600 miles a second, the last 20 percent of the way is soft (a perfect mover ends the last spurt at about 95 percent of the way), and the leader flies the rest in the finale (89.2 to 92.4 s). The called move is a quarter of the push, any other movement the other three quarters. Pacing: the main move is "wiggle" (the four called moves are ways of wiggling, so they are not new moves), "freeze" is the one extra; a ring closes on each rocket two seconds before a "boost" (a flourish on the beat, 4 s apart in a spurt, never worth miles) and frost creeps in two seconds before each freeze; the zones are launch, the climb, the run to the moon and the landing (25-35 s each, the checker's zone rule cannot take a 15 s spurt).

**As built, 2026-12-04 (cool the engines, the owner's pick: a reason for the freeze).** In the two seconds before each FREEZE! (`HEAT_LEAD`, the frost lead) every rocket's engine heats up: the nozzle and the base of the body glow red-hot, the flame gets a red edge, steam puffs and sparks grow, and a rising sizzle plays (`sfx.sizzle`). On FREEZE! (Cubo's recording and every time unchanged) a child who holds still sees their engine cool over `COOL_SECS` (1.2 s; still means a smoothed movement under `COOL_STILL` = 0.8 shoulder widths a second): the glow fades, a big puff of steam with a few snowflakes bursts out and a hiss plays (`sfx.coolHiss`, the first to cool loudest). A child who keeps moving keeps a glowing, puffing engine (it cools the moment they stop, and heats again if they start again); when the freeze ends any hot engine eases back to normal in `HEAT_OFF` (0.7 s). Picture and sound only: miles, sputters, heights and every timing are exactly as before (test: "a mover who stops starts cooling then; heat is a picture only"). Red-hot is a flame tone (`fav.red`, `thing.orange`, `ui.gold`), never a player colour. Stills and a clip: `docs/rocket-race-cool/` (`app/tools/rocket-race-cool-shots.mjs`).

**As built, 2026-12-02 (owner's fixes).** One tall world: the camera climbs through a single continuous sky (pad and hills slide down and out after lift-off, then clouds, high sky, space with stars, the little Earth; the sky only changes colour with height, the clouds and stars have parallax, near ones faster than far). No band scenes are cross-faded or overlaid. The moon's ground rises from the bottom of the picture for the landing. Speed lines are a few short streaks beside a rocket that is going fast, nothing else. The visitors (birds, plane, satellite, planet) are anchored to the camera's height when they arrive and sink with the world. **Lean to steer:** the torso's lean (shoulders' middle against hips' middle, in the player's own shoulder widths; without the hips in view, the shoulders' shift from a slow average) moves the rocket within a band round its lane, up to +-0.45 of the lane spacing (+-0.28 of the screen for one player), smoothed; the rocket tilts into the lean, neighbours are pushed apart so rockets never touch, and standing straight returns it to the lane centre (the lanes are still each player's home). **Speed sets the height:** a rocket's height on screen follows its player's push right now (smoothed): flat out is high up the screen (0.30 of its height), still sinks to 0.74 (never below the bottom quarter); in a freeze, or with the player out of view, it drifts to the middle and hovers. The camera's scroll speed follows the group's average push (0.22 screens a second at full push, plus a lift-off surge that clears the pad), and in the finale it flies on to deep space whoever played. Miles are unchanged: this is the picture, not the score (the finale's landing is as before). Tests: `app/test/rocket-race.test.mjs` (the world, lean, speed-sets-height, overlap and miles-unchanged tests replace the old fixed-drawing test, rewritten on purpose); the playtest rig's rocket-race brain now varies effort and sways side to side.

1. **Name and pitch.** Rocket Race. Wiggle to fly your rocket up through the sky to the moon. One race, four spurts, one winner.
2. **Game type.** A wiggle race (new). **Kit:** 2D (0076).
3. **Players.** 1-4 on camera. Each player has their own rocket, in their player colour (0078: player colours are for players; the rockets carry them). **No solo opponent** (owner): one player just flies their own rocket to the moon.
4. **Moves (owner, 2026-12-02).** Four spurts, each with a called move:
   1. **arms:** wave your arms;
   2. **legs:** run on the spot (the camera often can't see knees and feet; running also bounces the hips and shoulders, which it can);
   3. **jumps;**
   4. **whole body:** wiggle everything.
   - **Forgiving (owner):** mostly any movement counts. The called move counts a little more, but wiggling some other way still flies your rocket well, so nobody is ever left on the pad.
   - Movement is measured against each player's own size (shoulder width), so a small child going wild can beat a grown-up.
5. **Setting and colours.** A launch pad on a grassy hill at the start, then the sky gets darker as the rockets climb: clouds, high sky, space with stars and planets, the moon at the top. Scenery lighter and less vivid than the player colours (0069). Things that aren't players use the object colours (0078).
6. **Timeline (90 s, a short round, 0079).**

   | Time | Stage | What happens | Energy |
   |---|---|---|---|
   | 0:00-0:05 | Countdown | Rockets on the pad, "3, 2, 1" | warm-up |
   | 0:05-0:20 | Spurt 1: arms | Wave your arms; the rockets lift off and race up through the clouds | warm-up |
   | 0:20-0:24 | Freeze | A breather | rest |
   | 0:24-0:39 | Spurt 2: legs | Run on the spot; up through the high sky (birds, a plane) | build |
   | 0:39-0:43 | Freeze | A breather | rest |
   | 0:43-0:58 | Spurt 3: jumps | Jump; into space (stars, a satellite) | peak |
   | 0:58-1:02 | Freeze | A breather | rest |
   | 1:02-1:17 | Spurt 4: whole body | Wiggle everything; past the planets toward the moon | peak |
   | 1:17-1:21 | Freeze | The last one, a drumroll | rest |
   | 1:21-1:30 | Finale | The highest rocket lands on the moon; fireworks; everyone cheers; the winner | finale |

   - **One race:** the rockets climb as you wiggle and keep their height through the freezes. Nobody finishes early; the highest at the end wins.
   - **Fixed lanes (owner, 2026-12-02):** each player's rocket keeps its own column for the whole race, in player order; only the heights change.
   - The view follows the rockets up, so the pack stays on screen; a rocket far behind is shown at the bottom edge, never lost.
7. **Freezes (owner).** Just a breather: engines off, the rockets hover. Wobble and your rocket sputters a funny puff of smoke; nothing is lost and there is no bonus for holding still.
8. **Finale.** The leader's rocket lands on the moon, flag in their colour; the others arrive just after; fireworks; the results. The banner names the winner: the child's name when a profile is picked ("Maya lands on the moon!"), otherwise the colour ("Blue lands on the moon!").
9. **Scoring.** Each player's height in **miles** (owner, 2026-12-02), on their score pill (0083), counting up like an odometer. The moon is 238,900 miles away (its average distance), so the numbers are real: a rocket at 120,000 is about halfway. The scale is set so a family wiggling well gets near the moon by the last spurt; in the finale the leader flies the rest of the way and lands at 238,900, the others keep their own miles. One winner: the highest. Nothing ever takes height away.
10. **Sounds and song.** One song (0080), the structure built in: a 15 s build for each spurt, a 4 s stop for each freeze, the singer singing the move ("Wave your arms!", "Run, run, run!", "Jump!", "Wiggle it all!"), a big blast-off for the finale. Rocket rumble and whoosh, a sputter on a wobble. No spoken lines (0080, 0082). Cubo's move card shows each move as a picture.
11. **Assets.** New for the library: rockets (one shape, coloured per player), launch pad, clouds, birds, a plane, stars, a satellite, planets, the moon, a flag.
12. **Risks.**
    - **Fairness:** grown-ups move more; measuring against each player's size, and capping each player's top speed, keep it close. The playtest rig checks mixed families.
    - **Legs:** knees and feet out of view; measure hips and shoulders bouncing.
    - **Jumps:** a jump is a quick up-and-down of the head and hips; forgiving, as above.

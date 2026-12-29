# Turbo Cubo

Stick both hands out to go, lean to steer, and race a kart through mushroom land, each child in a part of the screen of their own.

**In LABS** (Settings > Testing > Test games) until the owner has played it. The owner, 2026-12-28: "can we make a kart style racing game with split screen?" Made in one-shot mode. Kart racing is a
well-known kind of game; what is ours is the steering with the whole body, Cubo and the bear cubs, the rainbow cubes, and a road where a small child who never steers still gets round.

![Four players, all boosting at once](stills.jpg)

## The Game Brief
- **Type:** a 3D race (the 3D kit), 90 seconds, the Spring song. **Moods:** get moving, head to head. **Players:** 1 to 4, all at once, with bear cubs to make it up to five karts (never more than three cubs). Whoever comes in later takes a cub's place beside the last child.
- **Move:** both hands out and the kart goes, a lean steers (the owner, 2026-12-28: "Stick out both hands to accelerate and then lean to stear"; until then an imaginary wheel). In front or to the sides, either counts.
  Hands down and it slows to a roll, a quarter of its speed; a drop of half a second changes nothing. No hand dots (`noHands`). With the mouse it goes, its side of the screen steers and a click uses what a cube gave.
- **Extra move:** both arms up uses what a rainbow cube gave. The move card covers part of a child's view, so it shows only until it has been learned: the lean at the start, arms up until each child has done it once, hands out for somebody who only rolls.
- **The camera** (the owner, 2026-12-29: "Camera should follow behind kart better") is always straight behind the kart, which stays in the middle, and turns into a bend just before the kart does.
- **The screen:** one child has all of it, two have a half each, three or four a quarter each, in the order they stand. With three, the fourth quarter shows the race from above.
- **Rainbow cubes** (the kit's; the owner: "Change presents with the rainbow rubiks cube. Take out the puddles"): a rocket (two on the kart, a burst of speed) or a beach ball (rolls up the road at the next kart). A cone is a wobble of a moment; a ball rolls after the next kart up the road and stops it for 1.8 s: a hop, two turns on the spot, stars round its head (the owner: "a kart stalls for a second or two when hit"). After that it is safe for 3 s.
- **Big moments** (after the first clip of them looked too quiet, 2026-12-29): a picked-up cube hops off the road, bounces on the driver's head (the owner: "it should quickly bounce onto the head, so that's a smooth transition"), hovers there, spinning faster and faster, then bursts into rainbow pieces and 1.8 s after the pick-up shows what it gave (only then can it be used); a boost burns: long flames from the rockets, small ones from the exhausts on a floor arrow, with white wind and a wider view (the owner on the rainbow it had: "feels overdone"); the ball is half as big again, and its hit bursts too.
- **Slides** (the owner, 2026-12-29: "skids/smoke coming out on turns and make it more exciting like Mario kart"): a hard turn swings the kart's back out, with smoke and skid marks; after 0.9 s come rainbow sparks, and coming out of the turn is then a short boost. Dust on the grass, a ring of smoke on landing, and the view tips a little into a turn (not with reduced motion).
- **Bumps:** karts lean on each other and slide apart with one rock and a few sparks; from behind, the back one is held up and slips to the side. Nothing ever jumps (a test measures it).
- **Bends:** a bend pushes a kart outwards, so it has to be steered round. The grass is slow and rolls a kart gently back to the road, so nobody is ever stuck.
- **Fair:** whoever is behind drives up to 12% faster and finds more rockets. The cubs stay near the child who leads.
- **Score:** whoever has driven the furthest wins; a tie is a tie. No numbers show during the race.

| Time | Stage | What happens |
|---|---|---|
| 0:00 | First lap | bends to steer round; arrows on the road at 0:08, rainbow cubes from 0:18 |
| 0:25 | Ramps | jumps from 0:30, a beach ball bounces down the road at 0:42 |
| 0:50 | Busy road | cones at 0:54, more balls at 1:05 |
| 1:15 | Last dash (finale) | gold arrows all the way round |
| 1:27.5 | | confetti, and the karts roll on |

`node tools/pacing-check.mjs turbo-cubo` passes every rule with no warnings.

**The look:** it began as mushroom land, picked by the owner on 2026-12-28 over a meadow and a beach. Since 2026-12-29 ("Way too many mushrooms in the level, decrease. Level needs more variety, and the
background is way too boring") one lap goes through four lands, each with its own ground, road, kerbs and things: a mushroom grove, a dinosaur jungle (the road runs through a ribcage), a beach by the sea and a
town of toy blocks with gates over the road. Far off: snowy mountains, a smoking volcano, floating islands with waterfalls, balloons that drift, all under a sunset (picked by the owner over a sunny day and a night). All of it is `level.js`; a land is one row of its `LANDS` table.

## Where it is
- The rules are `app/src/games/turbo-cubo/game.js`, the road `track.js` and the picture `view3d.js` beside it; the tests are `app/test/turbo-cubo.test.mjs`.
- `_read` in `game.js` is the only place that knows how a child steers, so another way in (a controller) would go there.
- All the views are drawn in one go (three.js `ArrayCamera`), each only with the stretches of the road it can see. Existing models, but for the kart (`kart.js`, a little racing car), the rocket, the road, the arrows, the ramps and the start gate, which are simple shapes.
- `app/tools/turbo-cubo-stills.mjs` makes stills and clips; the playtest rig's brain is `turbo-cubo` in `app/tools/playtest/rig.mjs`.

## Playtest rig (metres, seeds 1 to 3)
| Line-up | Children | Grown-ups |
|---|---|---|
| One child | 1376, 1357, 1438 | |
| One grown-up | | 1433, 1432, 1359 |
| Two (one of each) | 1413, 1347, 1408 | 1439, 1370, 1404 |
| Four (two of each) | 1387 to 1455 | 1354 to 1488 |

Steering well is worth 200 to 250 m over never steering.

## Not checked yet
Not played by real children, or on the TV or the laptop. Four views draw about 670,000 triangles in 240 draws a frame, four times what one child's does (130,000 in 30): the kit lowers its own
quality when frames run slow, but whether four children and the camera stay smooth on the laptop has to be seen there. Watch too whether the
camera sees hands stuck straight out at it, and whether 90 seconds of hands out tires small arms.

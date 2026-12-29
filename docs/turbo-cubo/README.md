# Turbo Cubo

Hold an imaginary wheel and race a kart through mushroom land, each child in a part of the screen of their own.

**In LABS** (Settings > Testing > Test games) until the owner has played it. The owner, 2026-12-28: "can we make a kart style racing game with split screen?" Made in one-shot mode. Kart racing is a
well-known kind of game; what is ours is the steering with the whole body, Cubo and the bear cubs, the presents, and a road where a small child who never steers still gets round.

![One, two, three and four children](stills.jpg)

## The Game Brief
- **Type:** a 3D race (the 3D kit), 90 seconds, the Spring song. **Moods:** get moving, head to head. **Players:** 1 to 4, all at once, with bear cubs to make it up to five karts (never more than three cubs). Whoever comes in later takes a cub's place beside the last child.
- **Move:** both hands up in front as if on a wheel, and turn it. With the hands down a lean steers instead. The kart drives by itself. No hand dots (`noHands`). With the mouse, its side of the screen steers and a click uses the present.
- **Extra move:** both arms up uses the present a kart holds; the move card shows it when somebody has one.
- **The screen:** one child has all of it, two have a half each, three or four a quarter each, in the order they stand. With three, the fourth quarter shows the race from above.
- **Presents:** a strawberry (a burst of speed), a beach ball (rolls up the road at the next kart) or a puddle (left behind for whoever comes next). A bump is a wobble of a moment and nothing more.
- **Bends:** a bend pushes a kart outwards, so it has to be steered round. The grass is slow and rolls a kart gently back to the road, so nobody is ever stuck.
- **Fair:** whoever is behind drives up to 12% faster and finds more strawberries. The cubs stay near the child who leads.
- **Score:** whoever has driven the furthest wins; a tie is a tie. No numbers show during the race.

| Time | Stage | What happens |
|---|---|---|
| 0:00 | First lap | bends to steer round; arrows on the road at 0:08, presents from 0:18 |
| 0:25 | Ramps | jumps from 0:30, a beach ball bounces down the road at 0:42 |
| 0:50 | Busy road | cones at 0:54, more balls at 1:05 |
| 1:15 | Last dash (finale) | gold arrows all the way round |
| 1:27.5 | | confetti, and the karts roll on |

`node tools/pacing-check.mjs turbo-cubo` passes every rule with no warnings.

**The look:** mushroom land, picked by the owner on 2026-12-28 over a meadow and a beach.

## Where it is
- The rules are `app/src/games/turbo-cubo/game.js`, the road `track.js` and the picture `view3d.js` beside it; the tests are `app/test/turbo-cubo.test.mjs`.
- `_read` in `game.js` is the only place that knows how a child steers, so another way in (a controller) would go there.
- All the views are drawn in one go (three.js `ArrayCamera`), each only with the stretches of the road it can see. Existing models only; the road, the arrows, the ramps and the start gate are simple shapes.
- `app/tools/turbo-cubo-stills.mjs` makes stills and clips; the playtest rig's brain is `turbo-cubo` in `app/tools/playtest/rig.mjs`.

## Playtest rig (metres, seeds 1 to 3)
| Line-up | Children | Grown-ups |
|---|---|---|
| One child | 1483, 1503, 1537 | |
| One grown-up | | 1467, 1361, 1431 |
| Two (one of each) | 1475, 1463, 1505 | 1464, 1445, 1465 |
| Four (two of each) | 1425 to 1505 | 1429 to 1508 |

Steering well is worth about 340 m over never steering.

## Not checked yet
Not played by real children, or on the TV or the laptop. Four views draw about 670,000 triangles in 240 draws a frame, four times what one child's does (130,000 in 30): the kit lowers its own
quality when frames run slow, but whether four children and the camera stay smooth on the laptop has to be seen there. Watch too whether the camera keeps up with hands held close together on the wheel.

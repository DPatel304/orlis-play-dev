# Cubo Kart

Stick both hands out to go, lean to steer, and race a kart through a dinosaur jungle and over a volcano, each child in a part of the screen of their own.

**On Home** since 2026-12-29 (0284), for the owner's playtest with friends. The owner, 2026-12-28: "can we make a kart style racing game with split screen?" Made in one-shot mode. Kart racing is a
well-known kind of game; what is ours is the steering with the whole body, Cubo and the bear cubs, the rainbow cubes, and a road where a small child who never steers still gets round.

![Four players, all boosting at once](stills.jpg)

## The Game Brief
- **Type:** a 3D race (the 3D kit), three laps, about 90 seconds, its own song (racing brass and slap bass at 160 bpm; the countdown is its four quiet bars and the tune drops in at GO). A finish-line game (`finishLine`, like Ninja Course): it ends when the race does, so it shows no clock. **Moods:** get moving, head to head. **Players:** 1 to 4, all at once, with bear cubs to make it eight karts, always (the owner, 2026-12-29: "Can we do 8 racers? That means with four humans, you still have four NPCs"). Whoever comes in later takes a cub's place beside the last child.
- **The start** (the owner, 2026-12-29: "players can run in place during the start to rev engines and get additional boost ... they start at a starting line and there is some sort of countdown"): a grid behind the
  chequered line, two in a row and four rows ("two columns of cars"): the cubs in front, the children behind them, so everybody has somebody to catch. The camera comes round from the drivers' faces, then 3, 2, 1, GO! (`ownStart`, like Rocket Race). Running on the spot fills a bar, the kart shakes and spits fire, and the fuller the bar the longer the boost at GO, up to 3 s. Whoever stands still just drives off.
- **The finish:** "Lap 2" and "Last lap!" as each starts, and a small flag for each lap. The first over the line wins; each child sees their place, the camera swings round to their face and the kart rolls on by itself. The race ends when every child is home, or 15 s after the first.
- **Move:** both hands out and the kart goes, a lean steers (the owner, 2026-12-28: "Stick out both hands to accelerate and then lean to stear"; until then an imaginary wheel). In front or to the sides, either counts. Cubo always shows them in front (the owner, 2026-12-30), on the cards (`armsout`, `steer`), on the loading screen and in the kart: `reach` turns his arms forward, `cheer` puts them up when an item is used. While the loading screen teaches (`teaching`), the race shows no move cards.
  Hands down and it brakes to a stop in about a second (the owner, 2026-12-30: "when your arms aren't out, you quickly slow down to a stop"); a drop of 0.4 s, hands the camera loses and both arms up change nothing, and everybody has 2 s after GO to put them out. Going fast or slow is easy to see: a dial for each child, the kart rears up and smokes as it sets off and dips as it brakes, brake lights, skid marks, and the view pulls back with speed. Whoever stands still reads "Arms out!". No hand dots (`noHands`). With the mouse it goes, its side of the screen steers and a click uses what a cube gave.
- **Extra move:** both arms up uses what a rainbow cube gave. The move card covers part of a child's view, so it shows only until it has been learned: the lean at the start, arms up, with "Arms up!" in big letters, whenever a child holds something (the owner asked how to use one), arms out for somebody who stands still. The loading screen shows the four moves one after another: run, arms out and down, lean, arms up, and the pretend players do each as it is named. With two or more, each child has a small one in their own part of the screen, only when they need it.
- **The camera** (the owner, 2026-12-29: "Camera should follow behind kart better") is always straight behind the kart, which stays in the middle, and turns into a bend just before the kart does.
- **The screen:** one child has all of it, two have a half each, three or four a quarter each, in the order they stand. With three, the fourth quarter shows the race from above.
- **Rainbow cubes** (the kit's; the owner: "Change presents with the rainbow rubiks cube. Take out the puddles"): a rocket (two on the kart, a burst of speed) or a beach ball (rolls up the road at the next kart). A cone is a wobble of a moment; a ball rolls after the next kart up the road and stops it for 1.8 s: a hop, two turns on the spot, stars round its head (the owner: "a kart stalls for a second or two when hit"). After that it is safe for 3 s.
- **Big moments** (after the first clip of them looked too quiet, 2026-12-29): a picked-up cube hops off the road, bounces on the driver's head (the owner: "it should quickly bounce onto the head, so that's a smooth transition"), hovers there, spinning faster and faster, then bursts into rainbow pieces and 1.8 s after the pick-up shows what it gave (only then can it be used); a boost burns: long flames from the rockets, small ones from the exhausts on a floor arrow, with white wind and a wider view (the owner on the rainbow it had: "feels overdone"); the ball is half as big again, and its hit bursts too.
- **Slides** (the owner, 2026-12-29: "skids/smoke coming out on turns and make it more exciting like Mario kart"): a hard turn swings the kart's back out, with smoke and skid marks; after 0.9 s come rainbow sparks, and coming out of the turn is then a short boost. Dust on the grass, a ring of smoke on landing, and the view tips a little into a turn (not with reduced motion).
- **Bumps:** karts lean on each other and slide apart with one rock and a few sparks; from behind, the back one is held up and slips to the side. Nothing ever jumps (a test measures it).
- **Bends:** a bend pushes a kart outwards, so it has to be steered round. The grass is slow and rolls a kart gently back to the road, so nobody is ever stuck.
- **Fair:** whoever is behind drives up to 12% faster and finds more rockets. The cubs stay near the child who leads.
On the last dash they hang back a little, so a child can win.
- **Score:** points for the place, cubs counted: 10, 8, 7, 6, 5, 4, 3, 2. No score shows during the race.

| Time | Stage | What happens |
|---|---|---|
| 0:00 | First lap | bends to steer round; arrows on the road at 0:08, rainbow cubes from 0:18 |
| 0:25 | Ramps | jumps from 0:30, a beach ball bounces down the road at 0:42 |
| 0:50 | Busy road | cones at 0:54, more balls at 1:05 |
| about 1:15 | Last dash (finale) | the last 270 m of the first child: gold arrows, only rockets in the cubes |
| about 1:30 | | over the line, one after another, with confetti |

`node tools/pacing-check.mjs turbo-cubo` passes every rule with no warnings.

**The look:** one world all the way round, a dinosaur jungle (the owner, 2026-12-29: "I don't want to switch worlds within a level, let's just stick to dinosaur jungle for this one"; before that it was mushroom land, then four lands in a lap).
The road is 12 m wide. It goes through a dinosaur's ribs, up a volcano, past a nest of eggs and through a hollow log. Far off: the sea, snowy mountains, floating islands with waterfalls, balloons that drift, all under a sunset (picked by the owner over a sunny day and a night). All of it is `level.js`; what stands beside the road is its `THINGS` table.

**The volcano** (the owner: "a place where we drive up a volcano and then jump over it"): the road climbs 11 m between two walls of rock and stops at the crater, 16 m across, with a lake of lava in it. A ramp throws every kart right over, with a boost and a burst of lava, and it lands on the way down.
Nobody can fall in: braking as it goes off the ramp, or just hit by a ball, a kart is still thrown across (a test tries it). In the air a kart does not follow the road, so it flies in one curve.

## Cubo Kart Polished (LABS)
The same race in painted 3D (kit3d/painted.js), to compare on the TV; the plain game has none of this. Since 2026-12-30 it also has what the owner picked from Wild Spark Rush (wildsparkrush.com; ideas only, no art or code):
- **Calmer colours** ("Do it"): a pale road, soft sky and grass, and far things fading into the haze, so the karts are the brightest thing. `TIMES` in `level.js` holds each look.
- **A Cubo at each bend** ("Do it"), orange (no player's colour), arms in front, swaying into the lean to copy: `GUIDES` in `track.js`.
- **A comic word** when a big boost starts (ZOOM!, WHOOSH! for a rocket, WHEEE! over the volcano), never for the small one from a slide. The smoke stays.
- **The track from the air** ("Love this one"): 4.5 s before the countdown (`FLY`), three views, one for each bar of the song, which then starts again (`lead`, read by main.js) so the tune still drops at GO.
- **After dark**: races take turns between sunset and night.

## Where it is
- The rules are `app/src/games/turbo-cubo/game.js`, the road `track.js` and the picture `view3d.js` beside it; the tests are `app/test/turbo-cubo.test.mjs`.
- `_read` in `game.js` is the only place that knows how a child steers, so another way in (a controller) would go there.
- All the views are drawn in one go (three.js `ArrayCamera`), each only with the stretches of the road it can see. Existing models, but for the kart (`kart.js`, a little racing car), the rocket, the road, the arrows, the ramps and the start gate, which are simple shapes.
- `app/tools/turbo-cubo-stills.mjs` makes stills and clips; the playtest rig's brain is `turbo-cubo` in `app/tools/playtest/rig.mjs`.

## Playtest rig (when each comes home, in seconds, and their place among eight karts)
| Line-up | Home (s after GO, place) |
|---|---|
| One child | 84.9 (2nd) |
| One grown-up | 77.6 (1st) |
| Two (one of each) | 86.2 (1st), 87.1 (4th) |
| Three | 84.6 (3rd), 84.6 (2nd), 84.5 (1st) |
| Four (two of each) | 90.2 (7th), 89.2 (3rd), 89.8 (4th), 89.0 (2nd) |

## Not checked yet
Not played by real children, or on the TV or the laptop. Four views draw about 870,000 triangles in 260 draws a frame, four times what one child's does (130,000 in 30): the kit lowers its own
quality when frames run slow, but whether four children and the camera stay smooth on the laptop has to be seen there. Watch too whether the
camera sees hands stuck straight out at it, and whether running on the spot reads well for four at once, and whether 90 seconds of hands out tires small arms.

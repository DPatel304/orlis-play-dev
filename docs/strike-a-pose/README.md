# Strike a Pose: a LABS game

A 90-second round. A wall rolls down each child's path with a body-shaped hole cut in it. Make the shape with your body and you pop right through (+1, or +2 on a golden wall). Miss and the wall boings into you, with dizzy stars. Body tracking only: no hands model, no new song, and the camera's picture is never drawn.

## How to open it

Settings > Testing > **Test games** on (owner only). It shows in your games as **Strike a Pose**, with the other LABS games. On a PC with the dev server you can also use `?game=strike-a-pose`.

## The game

- **One lane per child** who is in view, sorted left to right as they stand. The lanes stay put for 2 s if a child steps out briefly.
- **Shapes** in three move families: reach (Y, T, goal posts, one arm up left or right), lean (lean left or right) and side (star, kick left, kick right). Two squat shapes (frog, squat T) are built and tested, but a 90 s round has no room to teach a third new move, so they are not in the round.
- **Kind judging:** both arms must be seen. Legs and lean only count if the shape asks for them and the camera can see them, so a child whose legs are out of view is judged on their arms. Being 15° off still fits. The best match in a 0.7 s window around the wall's arrival counts, so being a moment early is fine. Any body size and any spot in the lane fits.
- **What you see:** the wall sets off as a speck at the far end of the path and slides the whole way down to the child over 3.4 s, growing with the path's perspective: half of its growth comes evenly and the rest gathers speed at the end (at half time it is a third of the way down, and the last tenth of the time covers under a fifth of the path, so it never pops in). It bobs on its runners and rocks a little, kicks up dust to both sides and pushes a darkening shadow ahead of it, more as it nears, and lands with a small thud (a 4 px shake).
- **Seeing the shape early (2026-12-09):** the moment a wall sets off, its shape goes up on a **sign** hanging from the bunting over each path: a paper card edged in the wall's colour (gold and starred for a golden wall) with the hole's figure on it in ink, as big as the space allows (about a quarter of the screen's height with one child, a sixth with two to four, under the score faces and the clock and above the far end of the path), and a bar that fills as the wall comes. At the same moment the shape's outline appears round the child at full size, with a soft white fill behind them; it comes up to full strength at the cue (2 s ahead) and glows gold as the child's body matches it. So a child sees the shape for the whole 3.4 s approach (3 s in the finale, where walls come every 3 s), where before the outline came only 2 s ahead and the hole was tiny until the end.
- **Feedback:** a fit gives a pop-up score, a burst and a whoosh as the wall passes. A miss gives a squash, a boing and dizzy stars.

## The round (1:30, checked by the pacing rules)

Every game is a 90-second round (decision 0115), so it is held to the short-round profile (0079): the first 15 s teach the main move, new moves come at least 30 s apart, the finale is the last 15 s, and no rests are needed.

| Time | Part |
|---|---|
| 0:00 to 0:30 | Reach shapes; leaning joins at 0:21 (the "Lean!" moment) |
| 0:30 to 1:05 | Side shapes join at 0:53 ("Leg out!") |
| 1:05 to 1:15 | **Golden walls!** (every wall is worth 2) |
| 1:15 to 1:30 | **Last bit!**: walls every 3 s |

- **Surprises along the way:** an animal peeks through the hole, a single golden wall and a wobbly wall.
- **Pacing check:** `node tools/pacing-check.mjs strike-a-pose` gives 10 pass, 1 warning, 0 fail. The warning is that two pairs of surprises are 7 to 8 s apart.

## The playtest rig

`app/tools/playtest/rig.mjs` has a Strike a Pose brain: each body points its wrists where the coming shape's hands are, leans for a lean shape and lifts a knee for a leg-out shape, from about 1.6 s (a child) or 1.9 s (a grown-up) before the wall arrives, and now and then does not try. The rig cannot put a leg out sideways, so its bodies miss most leg shapes. Seed 1: 1c scores 15; 2m 19 and 15; 4m 18, 15, 16 and 19 (of 29).

Before this brain the rig had none for this game, so its bodies just stood there, every wall boinged them and every round ended 0-0-0-0. That was the "0" on the results stand in the owner's 4-player review video (2026-12-09): a four-way tie at 0 shows one shared stand with 0, which was correct for bodies that never made a shape. The scoring and the results were right; `test/strike-a-pose.test.mjs` now plays rig rounds through the real tracker both ways.

## Pictures

Made with `node tools/strike-a-pose-shots.mjs` (in `app/`, with the dev server running; remade 2026-12-09 with the shape signs and the sliding walls). It uses synthetic bodies, not a real camera, and none of this has been seen on the real TV yet.

| | |
|---|---|
| ![](how-to-play.jpg) How to play | ![](one-wall-coming.jpg) A wall coming |
| ![](one-getting-into-shape.jpg) Getting into shape (guide glows) | ![](one-in-the-hole.jpg) Fit! |
| ![](peek-through.jpg) Peekaboo animal | ![](golden-wall.jpg) Golden wall |
| ![](new-shape-lean.jpg) New move: Lean! | ![](side-shape.jpg) Side shape |
| ![](golden-walls-set-piece.jpg) Golden walls! | ![](last-bit.jpg) Last bit! |
| ![](two-fit-and-boing.jpg) Two children: fit and boing | ![](two-dizzy.jpg) Dizzy stars |
| ![](four-coming.jpg) Four children | ![](four-in-the-holes.jpg) Four in the holes |
| ![](results-one.jpg) Results, one child | ![](results-four.jpg) Results, four children |

## Not done / open

- Not tried with a real camera or on the real TV. Whether the shape sign reads from a sofa, and whether the arrival thud is too much every 4 s, are for the TV.
- It is a new kind of game ("make a shape"). Whether it should leave LABS is the owner's call, and it would need a decision record.
- In the four-lane view, the shell's move card briefly covers lane 1's child at the start of each new move (the same card every game shows).

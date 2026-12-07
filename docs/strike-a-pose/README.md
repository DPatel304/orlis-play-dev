# Strike a Pose: a LABS game

A wall rolls down each child's path with a body-shaped hole cut in it. Make the shape with your body and you pop right through (+1, or +2 on a golden wall). Miss and the wall boings into you, with dizzy stars. Body tracking only: no hands model, no new song, and the camera's picture is never drawn.

## How to open it

Settings > Testing > **Test games** on (owner only). It shows in your games as **Strike a Pose**, with the other LABS games. On a PC with the dev server you can also use `?game=strike-a-pose`.

## The game

- **One lane per child** who is in view, sorted left to right as they stand. The lanes stay put for 2 s if a child steps out briefly.
- **Twelve shapes** in four move families: reach (Y, T, goal posts, one arm up left or right), lean (lean left or right), squat (frog, squat T) and side (star, kick left, kick right).
- **Kind judging:** both arms must be seen. Legs and lean only count if the shape asks for them and the camera can see them, so a child whose legs are out of view is judged on their arms. Being 15° off still fits. The best match in a 0.7 s window around the wall's arrival counts, so being a moment early is fine. Any body size and any spot in the lane fits.
- **What you see:** the wall approaches over 3.4 s. At the cue, 2 s ahead, a white outline of the shape appears at the child and glows gold as the child's body matches it.
- **Feedback:** a fit gives a pop-up score, a burst and a whoosh as the wall passes. A miss gives a squash, a boing and dizzy stars.

## The round (3:00, checked by the pacing rules)

| Time | Part |
|---|---|
| 0:00 to 0:28 | Warm up with reach shapes |
| 0:28 to 0:56 | Adds leaning (the "Lean!" moment) |
| 0:56 to 1:16 | **Bubble break**: bubbles float up and hands can pop them |
| 1:16 to 1:44 | Adds squats ("Squat!") |
| 1:44 to 2:10 | Adds side shapes ("Leg out!") |
| 2:10 to 2:30 | **Bubble break** |
| 2:30 to 2:40 | **Golden walls!** (every wall is worth 2) |
| 2:40 to 3:00 | **Last bit!**: walls every 3 s |

- **Surprises along the way:** an animal peeks through the hole, a single golden wall, a wobbly wall, and a rainbow bubble during the breaks.
- **Pacing check:** `node tools/pacing-check.mjs strike-a-pose` gives 10 pass, 1 warning, 0 fail. The warning is that surprises sit 4 to 8 s apart near the new-move walls.

## Pictures

Made with `node tools/strike-a-pose-shots.mjs` (in `app/`, with the dev server running). It uses synthetic bodies, not a real camera, and none of this has been seen on the real TV yet.

| | |
|---|---|
| ![](how-to-play.jpg) How to play | ![](one-wall-coming.jpg) A wall coming |
| ![](one-getting-into-shape.jpg) Getting into shape (guide glows) | ![](one-in-the-hole.jpg) Fit! |
| ![](peek-through.jpg) Peekaboo animal | ![](golden-wall.jpg) Golden wall |
| ![](new-shape-lean.jpg) New move: Lean! | ![](bubble-break.jpg) Bubble break |
| ![](squat-shape.jpg) Squat shape | ![](side-shape.jpg) Side shape |
| ![](golden-walls-set-piece.jpg) Golden walls! | ![](last-bit.jpg) Last bit! |
| ![](two-fit-and-boing.jpg) Two children: fit and boing | ![](two-dizzy.jpg) Dizzy stars |
| ![](four-coming.jpg) Four children | ![](four-in-the-holes.jpg) Four in the holes |
| ![](results-one.jpg) Results, one child | ![](results-four.jpg) Results, four children |

## Not done / open

- Not tried with a real camera or on the real TV.
- It is a new kind of game ("make a shape"). Whether it should leave LABS is the owner's call, and it would need a decision record.
- In the four-lane view, the shell's move card briefly covers lane 1's child at the start of each new move (the same card every game shows).

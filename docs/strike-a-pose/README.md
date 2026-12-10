# Toy Works (was Strike a Pose): a LABS game

A 90-second round in a toy factory. Each child is a toy robot riding a conveyor belt. Down the belt comes a tester with a body-shaped hole cut in it. Make the shape with your body and you pass: +1 (or +2 on a golden test), and a robot arm adds your toy's next part. Five parts and the toy is done, and a fresh one starts. Miss and the tester boings into you, with dizzy stars, and nothing is taken away. Body tracking only: no hands model, no new song, and the camera's picture is never drawn.

**The factory (owner's pick, Look A, 2026-12-09).** The owner asked for a more interesting level, and found it odd that the children weren't walking. The mock-ups are in [factory/](factory/README.md). The belt carries the toys, so standing still makes sense, and every pass shows on the child's own body.

- **The hall (Look C3, owner's pick 2026-12-10):** a long, calm steel assembly hall built as one long map (pillars, ceiling girders with lamps, presses, parts shelves, tanks and crates at fixed places). One camera rides the line at one steady speed (`HALL_SPEED`), so the belts and the hall pass together and nothing loops. It is greys and steel with a hint of teal, under a haze, so the toys and testers stand out. The testers stand in the same perspective but drive in along the belt and brake as they arrive, which keeps the approach rule (seen coming the whole way, no pop at the end). Mock-ups: `docs/strike-a-pose/factory-looks/`, `app/tools/toy-works-looks.js`.
- **One belt for everyone (Look C4, owner's pick 2026-12-10):** the owner asked whether all four players could share one lane and still be visible. Now one wide belt runs down the middle of the hall, and every child's toy stands on it side by side, as big as before. With two or more children the testers come as one steel gantry across the belt, with a post at each end, one beam over all the holes, and a hole for each child. Far away the holes bunch toward the middle of the belt and they spread out to the children as they come (`testerX`). With more children the hall's walls step out just past the belt, so the machines along the sides still show. Each child is still judged on their own hole. The toys now stand in flat-soled robot boots in their own colour (the dark shoe blobs looked odd).
- **A tester:** the hole board in a steel frame with three lights on top. They are off as it comes, gold from the cue (2 s ahead), and green when you fit.
- **The shape:** no sign, screen or move card (owner, 2026-12-09: the middle was busy, and the game explains itself). The coming tester carries the hole, and the shape's outline stands round each child from the moment the tester sets off. How to play shows the words only.
- **Your toy's five parts:** paint (bare steel primer before that), antenna, a button panel, ears, and gold star stickers. A robot arm by the belt swings in with each part. Beside a lone child it rests folded; with more children it appears only when it has a part to add.
- **Toy done:** the fifth part brings a gold stamp and "Toy done!" for 1.6 s, then a fresh bare toy. A golden test adds two parts.
- **The tray:** five part slots under each belt fill in the child's colour, so progress shows with no numbers (0088).
- **The name:** the game is now called **Toy Works**. Its id stays `strike-a-pose`, so saved bests, the rig and links keep working.

## How to open it

Settings > Testing > **Test games** on (owner only). It shows in your games as **Toy Works**, with the other LABS games. On a PC with the dev server you can also use `?game=strike-a-pose`.

## The game

- **One lane per child** who is in view, sorted left to right as they stand. The lanes stay put for 2 s if a child steps out briefly.
- **Shapes** in three move families: reach (Y, T, goal posts, one arm up left or right), lean (lean left or right) and side (star, kick left, kick right). Two squat shapes (frog, squat T) are built and tested, but a 90 s round has no room to teach a third new move, so they are not in the round.
- **Kind judging:** both arms must be seen. Legs and lean only count if the shape asks for them and the camera can see them, so a child whose legs are out of view is judged on their arms. Being 15° off still fits. The best match in a 0.7 s window around the wall's arrival counts, so being a moment early is fine. Any body size and any spot in the lane fits.
- **What you see:** the tester sets off as a speck at the belt's tunnel and rides the whole way down to the child over 3.4 s, growing with the path's perspective: half of its growth comes evenly and the rest gathers speed at the end (at half time it is a third of the way down, and the last tenth of the time covers under a fifth of the path, so it never pops in). It bobs and rocks a little on the belt, puffs a little steam to both sides and pushes a darkening shadow ahead of it, more as it nears, and lands with a small thud (a 4 px shake).
- **Seeing the shape early (2026-12-09):** the moment a tester sets off, its shape went up on a screen hanging over each belt (taken out later the same day: see The shape above). At the same moment the shape's outline appears round the child at full size, with a soft white fill behind them; it comes up to full strength at the cue (2 s ahead) and glows gold as the child's body matches it. So a child sees the shape for the whole 3.4 s approach (3 s in the finale, where walls come every 3 s), where before the outline came only 2 s ahead and the hole was tiny until the end.
- **Feedback:** a fit gives a pop-up score, a burst and a whoosh as the wall passes. A miss gives a squash, a boing and dizzy stars.

## The round (1:30, checked by the pacing rules)

Every game is a 90-second round (decision 0115), so it is held to the short-round profile (0079): the first 15 s teach the main move, new moves come at least 30 s apart, the finale is the last 15 s, and no rests are needed.

| Time | Part |
|---|---|
| 0:00 to 0:30 | Reach shapes; leaning joins at 0:21 (the "Lean!" moment) |
| 0:30 to 1:05 | Side shapes join at 0:53 ("Leg out!") |
| 1:05 to 1:15 | **Golden tests!** (every test is worth 2, and adds two parts) |
| 1:15 to 1:30 | **Last bit!**: testers every 3 s |

- **Surprises along the way:** an animal peeks through the hole, a single golden wall and a wobbly wall.
- **Pacing check:** `node tools/pacing-check.mjs strike-a-pose` gives 10 pass, 1 warning, 0 fail. The warning is that two pairs of surprises are 7 to 8 s apart.

## The playtest rig

`app/tools/playtest/rig.mjs` has a Strike a Pose brain: each body points its wrists where the coming shape's hands are, leans for a lean shape and lifts a knee for a leg-out shape, from about 1.6 s (a child) or 1.9 s (a grown-up) before the wall arrives, and now and then does not try. The rig cannot put a leg out sideways, so its bodies miss most leg shapes. Seed 1: 1c scores 15; 2m 19 and 15; 4m 18, 15, 16 and 19 (of 29).

Before this brain the rig had none for this game, so its bodies just stood there, every wall boinged them and every round ended 0-0-0-0. That was the "0" on the results stand in the owner's 4-player review video (2026-12-09): a four-way tie at 0 shows one shared stand with 0, which was correct for bodies that never made a shape. The scoring and the results were right; `test/strike-a-pose.test.mjs` now plays rig rounds through the real tracker both ways.

## Pictures

Made with `node tools/strike-a-pose-shots.mjs` (in `app/`, with the dev server running; remade 2026-12-09 in the toy factory). It uses synthetic bodies, not a real camera, and none of this has been seen on the real TV yet.

| | |
|---|---|
| ![](how-to-play.jpg) How to play | ![](one-wall-coming.jpg) A tester coming |
| ![](one-getting-into-shape.jpg) Getting into shape (guide glows) | ![](one-in-the-hole.jpg) Fit! The arm adds a part |
| ![](peek-through.jpg) Peekaboo animal | ![](golden-wall.jpg) Golden test |
| ![](new-shape-lean.jpg) New move: Lean! | ![](side-shape.jpg) Side shape |
| ![](golden-walls-set-piece.jpg) Golden tests! | ![](last-bit.jpg) Last bit! |
| ![](two-fit-and-boing.jpg) Two children: fit and boing | ![](two-dizzy.jpg) Dizzy stars |
| ![](four-coming.jpg) Four children | ![](four-in-the-holes.jpg) Four in the holes |
| ![](results-one.jpg) Results, one child | ![](results-four.jpg) Results, four children |

## Not done / open

- Not tried with a real camera or on the real TV. Whether the shape screen and the build tray read from a sofa, and whether the arrival thud is too much every 4 s, are for the TV.
- It is a new kind of game ("make a shape"). Whether it should leave LABS is the owner's call, and it would need a decision record.
- With four children the robot arms swing over the next belt for a moment, and a toy's antenna hides behind the tester board while the child is in the hole.

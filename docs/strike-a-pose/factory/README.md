# Strike a Pose as a toy factory (mock-ups only, nothing built)

Asked for by the owner (2026-12-09): make the level more interesting, and explain why the children stand still. The idea: each child is a toy robot riding a conveyor belt through a toy factory, and passes body-shape tests to get built.

- **The loop:** a tester machine rolls out of the belt's tunnel with a body-shaped hole, and its shape shows on a blueprint screen above. Its lights go gold as it nears. If you fit, the lights go green, you get +1 and a robot arm adds a part. After five parts (paint, antenna, buttons, ears, gold stars) there is a gold stamp and "Toy done!", and a fresh toy starts. A miss is a soft boing with no part that time; nothing is lost.
- **Look A, the Toy Works hall** (recommended): a warm factory with round windows, pipes, lamps and a gear, and one belt and tunnel per child.
- **Look B, the giant workbench:** a little toy on a giant desk. It is cosier but close to Tiny Dash's playroom.
- **Unchanged:** the poses, the judging, the 90-second plan and the scoring. A tray of five part slots under each belt shows the progress without numbers.
- **Move Train:** the blueprint screen replaces the paper shape sign, so cards stay Move Train's.

Stills: `node tools/toy-works-mock.mjs` (from `app/`) writes a-one, a-pass, a-done, a-four, b-one, b-four and build here. They use the game's own kid, hole and wall code. Not seen on the TV.

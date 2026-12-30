# Ninja Course: the three-quarter cube character (build step 1 of 0103, point 9)

The plain cube character drawn **heading right, turned about 35 degrees toward the TV**, with seven poses (plus a front-on cheer at the finish), in the four band colours, and the ghost. Art and stills only: there is no game engine yet. This is for the owner to look at before the Course engine is built.

**Revision 2 (2026-12-04, owner feedback).** The first version was in full profile and the owner said the face looked wrong: the whole mouth but only one eye. It is now three-quarter (`s7-before-after.jpg` shows old and new head large, in blue). Owner choices applied: the ghost is **50%** (was 40%), and the finish cheer is the **front-on cheer** (he turns to face the TV to celebrate).

Code: `app/src/games/ninja-course/figure-side.js` (the drawers). Stills and clip: `app/tools/ninja-course-side.mjs` (`cd app && node tools/ninja-course-side.mjs --video` redraws everything here; it serves the app folder with a tiny server of its own, no dev server and no network; `--only s1,s3` for some).

## The stills (1920 x 1080) and the clip

| File | Shows |
|---|---|
| `s1-poses.jpg` | Every pose in blue on the backyard lawn, labelled: run, jump (the tuck over a hurdle), duck, climb, stumble (dizzy, stars), cheer (the front-on one: he turns to the TV), walk, and the ghost beside a runner. |
| `s2-run-cycle.jpg` | The run cycle as its 8 stills in a row, and all four colours running. |
| `s3-in-course.jpg` | `n1` redrawn with the three-quarter runner and his ghost (same scene, hurdles, wall, beam, HUD): compare with `../n1-course.jpg`. |
| `s4-four-lanes.jpg` | `n2` redrawn: blue ducking under the noodle bar, green running up, yellow past it, pink tripped (tipped forward, puff, stars), each with a ghost. |
| `s5-front-vs-side.jpg` | The front-on character (today) next to the three-quarter one, big in blue and small in all four colours. |
| `s6-sequences.jpg` | Extra: the jump, the stumble, the climb and the duck as sequences of stills, so the owner can judge the motion that one still cannot show. |
| `s7-before-after.jpg` | The first full-profile figure next to the three-quarter one, large, in blue. |
| `run.mp4` | 5 s, silent, 1280 x 720, 314 KB: the run cycle, then a jump over a cushion hurdle, with the ghost a little ahead (it jumps first). The backyard scrolls past. |

I looked at each still at full size and at 480 x 270 (TV distance). At 480 x 270 the runner, the ghost, the hurdles and the HUD still read in `s3`, and both eyes and the smile still read on the run cycle in `s2`.

## How it is the same character

- The same cube head (rounded corners, a light top edge, a shaded side), the same short boxy torso with no neck, the same straight block arms with a light square hand and the same dark feet, the same colours by name (`fav.sky/green/yellow/pink`, shade and light by rule), the same thin ink edge and the same cream paper edge and soft shadow. It stands 0.875 S tall, as `body()` does, so it drops into a scene at the same size.
- **The turn.** The head shows its front face, narrowed, on the right, and a slice of its right side on the left (a darker tone of the same colour, with a thin line where the faces meet). **Both eyes** are on the front face, as tall ovals with the white shine: the near one (left) full size, the far one (right) 0.72 as wide and closer to the edge. The smile sits between them, a little to the right and 10% narrower. The torso has the same front-and-slice split. The near arm and leg (his right) are in front, a little to the left of centre; the far ones (his left) are 5% smaller, darker, drawn behind, and a little to the right.
- What the child wears is drawn with the kit's own accessory drawings, turned three-quarters (0172); no cheeks. When a pose has a feeling the face changes with it (open grin running, wide eyes and an open mouth in the air, happy closed eyes cheering, two spiral eyes when dizzy). Green keeps its happy-arc eyes (both). **Pink winks again**: the far (right) eye is the happy arc, as on the front-on face, and it reads at 480 x 270.

## The module

`drawSide(c, x, base, S, look, pose, t, opts)` draws one figure, feet at `(x, base)`. `pose` is one of `run jump duck climb stumble cheer walk stand`; `t` is seconds. `LOOPS` says how long each takes: run 0.64 s (8 stills, `RUN_FRAMES`), walk 1.2 s, climb 1.3 s and cheer 0.8 s loop; jump 0.95 s, duck 1.1 s (down, hold, up) and stumble 1.5 s play once and hold their last drawing. Pose notes: the **cheer** rig is still here (arms up in a V either side of the head, happy eyes) and reads clearly in three-quarter, but the finish uses the front-on cheer by the owner's choice: draw it with `body(c, x, base, S, look, t, 'cheer')` from `kit2d` at the same `x`, `base` and `S`, and the figure just turns to the TV (a cut, no tween). Options: `p` (give the phase or progress directly), `steps` (stop-motion), `ghost`, `alpha`, `dir: -1` (face left), `h` (jump height in S), `fx: false` (no puff, stars or sparkles), `shadow: false`. The ghost is 50% (`GHOST` at the top of the module). It returns the rig it drew (joint angles in degrees), so the engine can read it.

Notes for the engine:

- The ghost is drawn as one layer (the figure and its paper edge are composed first, then laid down at 50%), so limbs never show through each other.
- A foot is planted on `base` automatically (the lowest foot touches the ground); `rig.lift` is how far it is off the ground, so the jump's arc is `lift` and the engine can set the height.
- The figure makes its own paper edge (the same look as `toolbox/paper-cut.js`, but not cached), so it is for a few figures a frame; a Course round has at most 8 with ghosts. If the draw bench says it is too slow, the kept-cut route of paper-cut.js is the fix.
- The jump's take-off is at p 0.14 to 0.26, its top at about 0.42 to 0.58 and the landing at 0.86 (a puff): the engine can line these up with the hurdle.
- Not exported through `kit2d/index.js` (that file holds plain re-exports of existing modules only); import it by its own path, as the asset catalogue is.

## Notes on the drawing (what was hard)

- **Which side shows.** Heading right and turned toward us, the side of the head we see is the character's right side, which is on the LEFT of the front face (behind the face, not in front of it). That is why the slice is on the left and the eyes sit in the right half. The far eye is the right one on screen.
- **Raised arms.** In three-quarter the shoulders are apart (near arm left of centre, far arm right), so raised arms can sit beside the head instead of crossing the face. The **climb** has the near arm straight up on the left, over the dark side slice of the head, and the far arm reaching up and forward to the right (towards the wall), swapping every half cycle. The face stays clear in every frame.
- **Feet.** The feet stay level when the shin swings back (the ankle flexes). The far leg is drawn 5% smaller from the hip, so the planting counts that in and both feet still touch the ground.
- **The stumble tips forward**: a foot catches, arms fly out, he lands on his hands in a puff, dizzy with stars, pushes up, shakes it off.
- `app/tools/figure-side-profile-old.js` is the first, full-profile figure, kept only to draw `s7`. Nothing else uses it; delete it with `s7` if the before/after is no longer wanted.

## Open questions for the owner

1. **Turn angle.** About 35 degrees. A little less turn (face more to the TV) or more (more in profile) is a few numbers in `HEAD3` and `B` at the top of the module.
2. **Wall and obstacles.** The climb hands are at the head's left (near) and ahead-right (far); for the box wall the hand slots need to sit about 0.1 S above the shoulder and 0.2 S in front of the body. I will fit the wall to the pose when the climb detector exists.
3. **Legs.** The legs are short (the character's own 0.19 S), so the stride is small next to the arms. A longer stride is possible if the owner wants more speed in the legs.

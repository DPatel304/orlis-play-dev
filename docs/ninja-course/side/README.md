# Ninja Course: the side-on cube character (build step 1 of 0103, point 9)

The plain cube character drawn **in profile, facing right**, with seven poses, in the four band colours, and the ghost. Art and stills only: there is no game engine yet. This is for the owner to look at before the Course engine is built.

Code: `app/src/kit2d/figure-side.js` (the drawers). Stills and clip: `app/tools/ninja-course-side.mjs` (`cd app && node tools/ninja-course-side.mjs --video` redraws everything here; it serves the app folder with a tiny server of its own, no dev server and no network; `--only s1,s3` for some).

## The stills (1920 x 1080) and the clip

| File | Shows |
|---|---|
| `s1-poses.jpg` | Every pose in blue on the backyard lawn, labelled: run, jump (the tuck over a hurdle), duck, climb, stumble (dizzy, stars), cheer, walk, and the ghost beside a runner. |
| `s2-run-cycle.jpg` | The run cycle as its 8 stills in a row, and all four colours running. |
| `s3-in-course.jpg` | `n1` redrawn with the side-on runner and his ghost (same scene, hurdles, wall, beam, HUD): compare with `../n1-course.jpg`. |
| `s4-four-lanes.jpg` | `n2` redrawn: blue ducking under the noodle bar, green running up, yellow past it, pink tripped (tipped forward, puff, stars), each with a ghost. |
| `s5-front-vs-side.jpg` | The front-on character (today) next to the side-on one, big in blue and small in all four colours. |
| `s6-sequences.jpg` | Extra: the jump, the stumble, the climb and the duck as sequences of stills, so the owner can judge the motion that one still cannot show. |
| `run.mp4` | 5 s, silent, 1280 x 720, 283 KB: the run cycle, then a jump over a cushion hurdle, with the ghost a little ahead (it jumps first). The backyard scrolls past. |

I looked at each still at full size and at 480 x 270 (TV distance). At 480 x 270 the runner, the ghost, the hurdles and the HUD still read in `s3`.

## How it is the same character

- The same cube head (0.46 x 0.42 of the figure's size, rounded corners, a light top edge, a shaded side), the same short boxy torso with no neck, the same straight block arms with a light square hand and the same dark feet, the same colours by name (`fav.sky/green/yellow/pink`, shade and light by rule), the same thin ink edge and the same cream paper edge and soft shadow. It stands 0.875 S tall, as `body()` does, so it drops into a scene at the same size.
- No accessories (0075), no cheeks. The face is the front face turned: **one** tall oval eye with its white shine, set toward the front of the head, and the same soft smile, curling up at the front edge. When a pose has a feeling the face changes with it (open grin running, wide eyes and an open mouth in the air, happy closed eyes cheering, spiral eyes when dizzy). Green keeps its happy-arc eye in the calm poses; pink's wink is not shown in profile (only one eye is visible).
- The far arm and leg are a touch darker, so the two sides read.

## The module

`drawSide(c, x, base, S, look, pose, t, opts)` draws one figure, feet at `(x, base)`. `pose` is one of `run jump duck climb stumble cheer walk stand`; `t` is seconds. `LOOPS` says how long each takes: run 0.64 s (8 stills, `RUN_FRAMES`), walk 1.2 s, climb 1.3 s and cheer 0.8 s loop; jump 0.95 s, duck 1.1 s (down, hold, up) and stumble 1.5 s play once and hold their last drawing. Options: `p` (give the phase or progress directly), `steps` (stop-motion), `ghost`, `alpha`, `dir: -1` (face left), `h` (jump height in S), `fx: false` (no puff, stars or sparkles), `shadow: false`. It returns the rig it drew (joint angles in degrees), so the engine can read it.

Notes for the engine:

- The ghost is drawn as one layer (the figure and its paper edge are composed first, then laid down at 40%), so limbs never show through each other.
- A foot is planted on `base` automatically (the lowest foot touches the ground); `rig.lift` is how far it is off the ground, so the jump's arc is `lift` and the engine can set the height.
- The figure makes its own paper edge (the same look as `ui/paper-cut.js`, but not cached), so it is for a few figures a frame; a Course round has at most 8 with ghosts. If the draw bench says it is too slow, the kept-cut route of paper-cut.js is the fix.
- The jump's take-off is at p 0.14 to 0.26, its top at about 0.42 to 0.58 and the landing at 0.86 (a puff): the engine can line these up with the hurdle.
- Not exported through `kit2d/index.js` (that file holds plain re-exports of existing modules only); import it by its own path, as the asset catalogue is.

## Notes on the drawing (what was hard)

- **Raised arms and the head.** This character's arms (0.255 S) are shorter than its head is tall, so in profile a raised arm always crosses the head. The first tries hid the eye. What works: the near arm up and a little back, over the back half of the head (the face stays clear), and the far arm up and back, so its hand sticks out behind. It reads as "arms up", but less clearly than the front-on version. Same for the climb: the near hand reaches up in front of the chin, not above the head.
- **Feet.** The feet stay level when the shin swings back (the ankle flexes), which fixed the "black sausage" feet of the first run.
- **The stumble tips forward** (the old mock-up had it tipped back): a foot catches, arms fly out, he lands on his hands in a puff, dizzy with stars, pushes up, shakes it off.

## Open questions for the owner

1. **Cheer and climb.** Are the raised-arm poses clear enough? Options: draw the arms a little longer in profile only, move the shoulder up a touch, or accept it. I did not change the character's proportions without asking.
2. **Ghost opacity.** 40% reads on the lawn and the sky, but is faint against the white fence and the pale house wall. 50% would read everywhere. Easy to change.
3. **Wall and obstacles.** The climb pose has hands at the front, level with the chin; for the box wall the hand slots need to sit about 0.1 S above the shoulder and 0.2 S in front of the body. I will fit the wall to the pose when the climb detector exists.
4. **Faces per colour.** The profile keeps the colour's own eye (green's happy arc) but a wink cannot show in profile: is that fine for pink?
5. **A front-on cheer at the finish** may be clearer than the side-on one (the existing `body(..., 'cheer')` is there): turning to the camera at the line is a small cut, not drawn here.
6. **Legs.** The legs are short (the character's own 0.19 S), so the stride is small next to the arms. The run still reads as energetic, but a longer stride is possible if the owner wants more speed in the legs.

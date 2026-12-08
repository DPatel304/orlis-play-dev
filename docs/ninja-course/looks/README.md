# Ninja Course: new look options

**Chosen (owner, 2026-12-08): C, Treetop Trail.** It is built: see `../built/README.md`.

The owner, 2026-12-08: "ninja course looks boring as heck ... let's mockup some different looks that are more interesting, maybe we can do rooftops of high rises and mid-rises instead?"

A mock-up only: nothing in the game is changed by these. The course, the moves (run, jump, duck, climb), the ghost, the splits and the 90 s cap stay as they are; only the world around them changes. Every option keeps the Orlis look: the 2D kit, palette by name, the side-on cube runner, the four player colours only on players, obstacles in orange and teal, sun upper left, the standard HUD.

| File | Option | What is in it |
|---|---|---|
| `look-r1-rooftops-day.jpg` | **A. Rooftop Run, day (mid-rises)** | Running along mid-rise rooftops with high-rises behind. Bright teal railings on every roof edge; the gap between two buildings is a wide plank bridge with railings and a safety net, over a low garden roof (never a drop). AC units to jump, a swinging shop sign on a gantry to duck, a wooden water tower with a ladder as the climb. Pigeons, planters. |
| `look-r2-rooftops-sunset.jpg` | **B. Rooftop Run, sunset (high-rises)** | The high-rise version at golden hour: towers with lit windows, a glass skybridge between two towers, fairy lights, orange railings. A window-washer's platform swinging on its cables to duck, skylight domes to hop, a helipad ring. |
| `look-r4-rooftops-four.jpg` | A with four players | Four stacked lanes on four rooftops (each lane its own camera, as now): jump, run, duck under the sign, run. |
| `look-t1-treetops.jpg` | **C. Treetop Trail** | Treehouse platforms round big trunks joined by rope bridges with nets under them. A log to jump, a leafy low branch to duck, an orange climbing net up to the treehouse. |
| `look-k1-toy-room.jpg` | **D. Giant Toy Room** | The runner is toy-sized, racing across a desk and a bookshelf joined by a ruler bridge. Alphabet blocks to jump, a star mobile to duck, a stack of books to climb, a teddy watching (in place of the cat). |
| `look-sheet.jpg` | All four side by side | |

## Kid-safe on the rooftops
- Every roof edge has a railing; every gap is a railed bridge with a net, over something low and friendly (a garden roof, a podium). The runner never runs at an open edge and nothing falls.
- A miss is still the soft comic stumble on the roof; nothing changes in the no-fail rules.

## Making it feel faster (with any look)
- Speed lines behind the runner at full pace (drawn in every still).
- Busy layered skylines that slide past at different speeds give the speed more to read against than the backyard's long fence.

## Not decided / for the owner
1. Which world: A, B, C or D (or A by day with B as a sunset final stretch: the course could run from afternoon into sunset over its 90 s).
2. The cat: on the rooftops the watcher could be a pigeon; in the toy room the teddy.

Redraw with `cd app && node tools/ninja-course-looks.mjs` (`--only r1,t1`). The art is in `app/tools/ninja-course-looks.html`.

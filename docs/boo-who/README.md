# Boo Who: a haunted house by flashlight (LABS)

**Pitch.** The children ride a runaway bed through a dark old house, and an arm is a flashlight. Hold the light on a ghost for a second: it giggles, flies off like a coat, and it was only a friend dressed up.
In the ballroom a giant ghost needs everybody's light, and under it is a surprise party for the children.

**Where it came from.** The owner, 2026-12-30, asked "Can we make a light gun game and also an FPS? Which works better", then wanted "to explore different themes" first, and chose the haunted house of six. Of three looks
the owner chose "A: Moonlight": blue night rooms with warm candles. Pointing at things on a ride through a house is a mechanic; the bed, the ghosts with friends inside them, the flying books, the party and the name are Orlis's own. No gun:
a light, and nobody is hurt or frightened by it.

## The Game Brief
- **Type:** its own (3D, one shared screen). **Moods:** team. **Players:** 1 to 4. LABS only (Settings > Testing > Test games).
- **Moves:** reach (point an arm); duck. No hands (`noHands: true`): nothing is touched.
- **Round:** 90 s, a short round (0079). The `outer` theme's song and existing sounds; no spoken words, no score in play. Results: friends found, together and each.
- **Art:** the library's 3D models for the friends, toys and presents. The house, the bed and the books are simple shapes in palette colours. **The ghost** was painted first (0158): of three styles ("A: Costumes", "B: Marshmallow", "C: Moonlight") the owner picked B (2026-12-30). Its model, with three faces, is made to match it (`app/tools/blender/ghost.py`; the look sheet: `docs/kit3d/look-sheets/base.jpg`).

| Time | Stage | What happens |
|---|---|---|
| 0:00 | The hall | One ghost more than there are children, always |
| 0:12 | | Seven little ones at once |
| 0:25 | The library | A big ghost: two lights together are much quicker |
| 0:36 | | The books fly: duck |
| 0:39 | | A tower of three |
| 0:50 | The attic | Little ones again, and the books (0:52, 1:07) |
| 1:03 | | A big one and a tower |
| 1:15 | The ballroom (finale) | The giant: each child fills their own part of its ring |
| 1:20 to 1:26 | | The giant flies off: the lights go on, and it is a party. An arm throws confetti |

`node tools/pacing-check.mjs boo-who` passes.

**Nothing is lost.** A light that slips off a ghost takes nothing away. A ghost nobody finds floats off after a while. The books only make a standing child's light flicker out for 1.3 s. The party comes at 1:26 whatever anybody does.

**Fair for everyone.** A light near a ghost leans towards it. Quick children get ghosts that sway more, stay less long and sometimes dart away once. A friend found by two counts for both. Whoever has filled their part of the
giant's ring helps whoever is furthest behind.

## How the motion is read
- **The light:** the raised hand, measured from its own shoulder in torso lengths (`aimOf`, as Cubo in the Crowd's pointer), so a small child reaches as much of the screen as a grown-up. It stays with that hand until it is down.
- **How wide it is** (`LIGHT`, 0.15 of the screen's height) comes from a simulation of the real tracking with the rig's wandering arms, six runs of 40 s: the share of the time a ghost is inside the light.

| Radius (share of the height) | Children | Grown-ups |
|---|---|---|
| 0.06 | 32 to 40% | 62 to 70% |
| 0.10 | 57 to 68% | 82 to 86% |
| 0.14 | 71 to 80% | 91 to 95% |
| 0.18 | 81 to 88% | 96 to 97% |

- **Ducking:** the kit's `DuckWatch`, judged 0.18 s late. The light waits while a child ducks.
- With the mouse the first child's light is where the pointer is, and the books do nothing.

## Where it is
- `app/src/games/boo-who/`: `house.js` (numbers, and where a place in the house is on the screen), `game.js` (rules), `view3d.js` (picture), `art.js` (rings, and a flat house with no WebGL). Tests: `app/test/boo-who.test.mjs`.
- The flashlights are not lamps: every surface of the house is lit inside a round patch of the screen (`torchlit`), so four cost what one does, and what looks lit is what the rules count.
- Stills and clips: `app/tools/boo-who-stills.mjs`. The rig's brain is `boo-who` in `app/tools/playtest/rig.mjs`.

## Playtest rig (seeds 1 to 3)
Friends found by the team, and by each; `c` a child, `a` a grown-up. The rig's people see a ghost sooner and tire less than real ones.

| Line-up | Seed 1 | Seed 2 | Seed 3 |
|---|---|---|---|
| 1c | 44: c39 | 45: c40 | 44: c39 |
| 2m | 79: a43 c48 | 79: a51 c55 | 79: a40 c54 |
| 4m | 125: a47 c64 c59 a50 | 121: a53 c61 c49 a52 | 127: a51 c53 c58 a49 |

## Not checked yet
- Real children in front of the TV: whether pointing feels right, how tired an arm gets in 90 s, and whether the dark house is ever too spooky for the smallest.
- The speed on the TV's own computer (150 to 360 draws, up to half a million triangles in the views measured).
- The layout check does not judge 3D games; the pictures were looked at by eye.

## Pictures
`stills/`: the hall, the flying books, the giant and the party.

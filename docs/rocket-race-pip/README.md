# Rocket Race "picture in picture" (owner, 2026-12-04)

The owner saw "a level within a level": the whole game drawn small in the top-left corner, with a stale or half-drawn picture around it.

## What it was
`createFx().draw` (`app/src/toolbox/juice.js`) drew each turned particle (confetti and the four-point stars: boost sparkles, landing confetti, the winner's confetti)
with `c.setTransform(cos, sin, -sin, cos, x, y)` and then put the transform back with `c.setTransform(1, 0, 0, 1, 0, 0)`: the **identity**, not the caller's transform.

The shell's canvas runs under a pixel-ratio scale (`c.setTransform(dpr, 0, 0, dpr, 0, 0)` in `main.js`), and the backdrops of How to play, the pause card and the
results stage draw the game into a half-size canvas under a 0.5 scale. On any screen with a pixel ratio other than 1 (most laptops and TVs on Windows: 125 %, 150 %,
200 %), the first confetti or star threw the scale away. Everything drawn after it, and every later frame (nothing sets the scale again until a resize), came out
at 1/dpr size in the top-left corner, over whatever the last big frame left behind: a smaller copy of the scene inside the scene.
In Rocket Race it starts at the first boost sparkle (about 12 s in) and stays to the end, through "Off to the moon!", the landing, Finished! and the results stage.
It could not be seen at a pixel ratio of 1, which is why the earlier checks (and the playtest rig's 1x captures) never showed it.

Not a second scene, not a cross-fade, not a camera applied twice: one world, one camera was already true. It was the particle drawer.

## The fix
Turned particles are drawn between `save()` / `translate()` / `rotate()` and `restore()`, under whatever transform the caller has, which is left as found.
Regression test: `app/test/juice.test.mjs`, "particles are drawn under the caller's transform and leave it as they found it" (fails on the old code with a
pixel-ratio scale of 2, 0.5 and 1.5 plus an offset; passes now). Every game that uses `createFx` (Rocket Race, Pop Party, Keep It Up, Sky Painter, Ninja Course and
the shared kit) had the same cause and is fixed by the same change.

## Stills (960 x 540 page at pixel ratio 2, 4 players, the playtest rig's bodies on a virtual clock; `app/tools/round-capture.mjs rocket-race 4m --dpr 2`)
- `1-boost-sparkles-before.jpg` / `-after.jpg`: game time 19.5 s. Before: the game is the small picture in the corner; after: one full picture.
- `2-finished-before.jpg` / `-after.jpg`: "Finished!" at the moon.
- `3-results-winner-before.jpg` / `-after.jpg`: the results stage ("Winner!"): the backdrop and stands small in the corner before.

## Other games
After the fix, Pop Party, Keep It Up, Leaf Pile and Sky Painter were captured the same way (4 players, pixel ratio 2, a frame every 2 s through the start, the round, Finished! and the results stage): no picture in picture, and the results backdrops are full size. Ninja Course (Labs) was not captured; it uses the same `createFx`, so it had the same cause and gets the same fix.
Leaf Pile does not use `createFx`, so it never had it.

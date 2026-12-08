# Pterry Flight look mock-ups (throwaway, 2026-12-08)

The owner: "pterry flight looks awful. We need to be flying 3x higher and the world should look way more beautiful and interesting. Should this be a 3d game?"
Two directions over the same golden-hour river valley (a lake under a waterfall, forests, long-necks, a horned mother and baby, a smoking volcano, clouds at Pterry's height and below):

- `sky2d.js`: **A, prettier 2.5D.** A top-down painted map laid out in perspective row by row, painted mountain layers, the approved 2D dinosaurs (`app/src/games/ptero-dinos.js`) standing up in the world.
- `sky3d.js`: **B, real 3D** with the 3D kit (`app/src/kit3d/`: `litMaterial`, `Parts`, `shapes`, the soft look): a height-field valley, instanced trees, water, clouds, a 3D Pterry and flock.

Neither is the game: no tracking, no finds, no HUD. Stills and clips: project files `orlis/pterry-looks/`.

Build and capture (from this folder):
```
for f in sky3d sky2d; do NODE_PATH=../../app/node_modules ../../app/node_modules/.bin/esbuild $f.js --bundle --outfile=$f.bundle.js; done
sed 's/sky3d.bundle.js/sky2d.bundle.js/' index3d.html > index2d.html
node cap.mjs index3d.html /tmp/f3 "6,14" 1920 8     # stills at t = 6 and 14 s, plus 8 s of video frames
node bench.mjs                                       # software-renderer frame times (compare only; not a TV)
```

Software-renderer frame times (SwiftShader, this container; no graphics chip, so only for comparing):
| page | 1920 | 960 |
|---|---|---|
| 3D, shadows on / off | 902 / 581 ms | 618 / 387 ms |
| 2.5D | 273 ms | 70 ms |
The 3D scene is about 3.7 million triangles a frame (shadow pass included), 80 draw calls; Tumble Town ships at 0.73 to 0.89 million. A built version would cut the trees (lower-poly, thinned with distance) and the terrain (chunks near Pterry) to Tumble Town's budget.

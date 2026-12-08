# Tumble Town trebuchet spike (throwaway)

Mockup for Dharmesh's feedback (2026-12-08): a candy trebuchet seen from behind, Cubo winding it
three ways (winch, hamster wheel, arms-up release), a 3 s chase-camera flight, and a cannon-es
physics crash into a big candy town (about 320 bodies). Not wired to body tracking.

Build (needs three from app/node_modules and cannon-es 0.20 installed somewhere on NODE_PATH):

    esbuild main.js --bundle --format=iife --outfile=bundle.js

Then open index.html. `cap.mjs <outdir> <every>` captures frames with Playwright for a video.

## v2 (2026-12-08, after Dharmesh's notes)

`v2/`: Cubo walks between the three stations; a 10 s flight the child curves by leaning (a gold ring shows
where it will land; a corner picture shows the lean); a town about 4x the first one (about 230 buildings,
about 1,800 bodies) laid out as a domino machine: the ball bowls a shop, a domino run reaches a candy
volcano, its eruption starts a second run to a soda rocket, the rocket lands at a giant volcano, and a third
run plus the lava reach the golden cupcake. Gumball machines pop when bumped and shove their neighbours, so
the crash keeps travelling. Dominoes are driven (they tip on their front edge as kinematic bodies) because
cannon-es stalls long free domino runs; everything else is free physics. The camera follows the chain's
front and cuts, with a little slow motion, to each big moment. `bash v2/build.sh`, then `node v2/cap.mjs`.

# Tumble Town trebuchet spike (throwaway)

Mockup for Dharmesh's feedback (2026-12-08): a candy trebuchet seen from behind, Cubo winding it
three ways (winch, hamster wheel, arms-up release), a 3 s chase-camera flight, and a cannon-es
physics crash into a big candy town (about 320 bodies). Not wired to body tracking.

Build (needs three from app/node_modules and cannon-es 0.20 installed somewhere on NODE_PATH):

    esbuild main.js --bundle --format=iife --outfile=bundle.js

Then open index.html. `cap.mjs <outdir> <every>` captures frames with Playwright for a video.

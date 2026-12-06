# 0113: One standard for every screen and menu transition
Status: Accepted (2026-12-06, owner asked for smooth, consistent transitions; standard set by Opus)
Date: 2026-12-06

## Context
The owner asked that every move from one screen or menu to another look smooth and consistent. An audit of 41 transitions in the real app (`docs/transition-audit/`) found 11 off: Create in and out through paper white, Profile to Home through a grey wash with rows still rising, overlays (Settings, its sub-pages, the wardrobe, the pause card) fading in but cutting out, sub-pages stacked over Settings with text overlapping, Escape not closing Trusted phones, Speed check closing out of Settings, the blur dropping in one frame on the way home from pause and results, and the OS reduced-motion setting bringing the paper flash back. Seven different durations were in use.

## Decision
1. **Page changes** (any full screen to another): one crossfade, the old page held underneath while the new fades in over it, 0.3 s ease-out. Never through paper white, black or a grey wash. Nothing moves after the fade ends.
2. **Overlays** (the profile sheet, Settings and its sub-pages, the wardrobe, the pause card, "Still there?", dialogs, toasts): in and out with the same 0.2 s fade (at most a small 0.97 to 1 scale), never an instant cut. One overlay at a time: a sub-page replaces Settings and Back or Escape returns to where you came from.
3. **Blur** in or out is always eased; the shrink home from pause and results starts from the blurred frame. Results to Play again crossfades to the blurred world, then unblurs.
4. **Reduced motion (the OS setting) and Calmer motion** remove movement only; the crossfades stay.
5. **Two durations:** `--t-page` 0.3 s and `--t-overlay` 0.2 s in `style.css`, mirrored in `app/src/ui/transition.js`. Exempt: the power-on signature (0089), the tile zoom and cover (0095), Ready/Set/GO (0091) and the results stage's own choreography (0088).

## Consequences
- Built in `app/src/ui/transition.js` (`fadeOutLayer`, `placeOver`), `main.js`, `style.css` and the overlay modules; `app/test/transitions.test.mjs` checks the durations, animated closes, sub-page return and reduced-motion fades.
- Home's covers still paint in over about a second after power-on, and Discover's rows wait for the server; that is loading, not a transition, and is left as is.
- Not filmed: the camera check (no way in from the UI), "Still there?", the server pop-ups and sign-in past "not online". They use the same code paths.

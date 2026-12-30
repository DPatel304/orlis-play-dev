# 0190: 3D games arrive with no restart too; the built-in copy is the fallback
Status: Superseded by 0300
Date: 2026-12-17
## Context
0187 put every 2D game on the games feed, but the 3D games (Pterry Flight, Tumble Town, Cubo's Board Game) still needed an app update. The owner asked to move them onto live delivery too (2026-12-17), keeping the built-in copy as the fallback, never downloading at start-up, and leaving local testing as it is.
## Decision
- **Packing:** the feed packs a 3D game with its own copy of everything it uses (kit 2): three.js, cannon-es and the 3D kit included. The manifest marks it `gl: true`.
- **Running sealed:** it runs in the same sealed worker as every downloaded game and draws with WebGL on an OffscreenCanvas. The app hands it what a worker cannot load for itself:
  - its painted pictures: those its code names are opened before the round, and they are kept as canvases so textures come out the right way up;
  - its 3D models, as geometry arrays decoded by the app, because a sealed game runs no WebAssembly;
  - Orlis's fonts, given through the app's own worker start-up code and never the game's file, so the checks on made games are unchanged.
- **Games bake their own pictures with the kit's `newCanvas`**, never `document.createElement('canvas')`.
- **The built-in copy plays instead in two cases:**
  - the TV's sealed worker cannot draw in 3D;
  - a round of the feed copy runs under 25 frames a second there. Its median frame takes over 40 ms across at least 90 frames. That version is noted on the TV and not used again; a newer version is tried afresh.
- **Unchanged from 0187:** a feed copy of a built-in game is used only when it differs from the app's copy and was packed for the same kit library, never in development, and never fetched at start-up.
## Consequences
- After this, an app update is needed only for the app itself: the shell, Home, and the kit and its library.
- In headless software rendering, the sealed copies cost about the same per frame as the built-in games, and they draw the same picture. Whether the TV PC holds 30 frames a second in the sealed copy is checked on the TV. If it does not, the TV falls back by itself.
## Replaces
0187's "3D games (not in the feed yet)".

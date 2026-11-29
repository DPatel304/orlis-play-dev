# 0067: Keep the software stack; a native tracking helper only if the home trial shows the web tracker struggles with two webcams
Status: Accepted (2026-11-29)
Date: 2026-11-29

## Context
0066 makes the family's own Windows PC the box, recommends two webcams plus coloured bands, and allows in-home streaming to the TV.
The owner asked whether the current stack is still the best option. That stack is:
- a Tauri app on Windows' built-in browser engine (WebView2);
- games as plain JavaScript, on the 2D canvas or three.js (0029);
- body and hand tracking by MediaPipe inside the browser engine, on the graphics chip;
- a Node server with SQLite;
- games shipped as sealed-off packages.

Measurements (docs/hardware-research.html) show:
- game logic costs under 1 ms a frame;
- drawing costs 6–31 ms at 1080p in software;
- tracking is the other large cost.

Drawing is being cut by caching, with no visible change (docs/draw-speed.md, in progress).

We considered three alternatives:
- **A game engine (Unity, Godot).** It would make games much harder to write for Claude, kids and parents. Downloads would be bigger, and it would break the sealed-package model.
- **Electron.** About ten times bigger than Tauri, with nothing gained.
- **A native tracking helper.** It would read the cameras directly, giving full exposure, focus and white-balance control, frame syncing, and no copying through the browser.

## Decision
- **Keep the stack.** That means Tauri on WebView2, JavaScript games on the 2D canvas or three.js, MediaPipe tracking in the app, the Node and SQLite server, and sealed game packages.
  - The main reason is Create: JavaScript is the easiest language for Claude and families to write games in, and sealed packages keep those games safe.
- **Drawing speed is fixed in our drawing code, not by a new stack.** If a game is still too heavy after caching, it moves to WebGL on its own, for example with PixiJS inside the same app.
- **Build two-camera tracking on the current stack first,** behind a Testing switch (0066).
- **During the home trial, measure three things on the owner's laptop:**
  - frame rate with both webcams and the game running;
  - delay from movement to screen;
  - whether the bands hold in the owner's living-room light.
- **Build a native tracking helper only if those numbers fall short.** It would be a small Windows program inside the app that reads both cameras, runs the same pose and hand models on the graphics chip, and sends only body points to the game.
  - Games, Create and the server would not change.
  - The web tracker stays as the fallback, so Orlis still runs wherever the web stack runs (0002).
  - It would most likely come after the beta.
- Unchanged: the camera picture is never shown, kept or sent; only the tracker reads it (0044). A native helper would keep to this: frames stay inside it and only points come out.

## Consequences
- No rewrite before the beta (1 Feb 2027).
- The home-trial checklist (docs/tracking-trial.md) gains the three two-webcam measurements above.
- If the native helper is built, it gets its own record. Its rule on camera pictures needs its own check, because the current test covers only `src/tracking/pose.js`.
- Confirms 0002 and 0029; supersedes nothing.

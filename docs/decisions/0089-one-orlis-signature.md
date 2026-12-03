# 0089: One Orlis signature for power-on and every game launch; logo, then card, then camera
Status: Accepted (2026-12-03), its dark ground amended by 0094; replaces 0045's intro (the light two squares and the warm chord, with 0050's "soft bloom" sound); amends 0086's launch order
Date: 2026-12-03

## Context
On the owner's Windows PC the launch looked frozen and silent: "when you load a game I don't actually see the animation we created or hear the sound either". The cause: when a game was picked, the camera and body tracker started at the same moment as the launch sequence, and starting the tracker can block the main thread for seconds on a modest PC. The sequence was drawn from the wall clock, so a stall skipped the whole animation; and the sting was a timer that the release cleared, so a game that was ready before the strike never played it. Separately, the app's power-on intro was a different, light-ground picture with its own chord, so Orlis had two signatures.

## Decision
1. **The order of a launch: logo, then card, then camera.** The logo sequence plays and lands on the sting. Only after the landing does the game's card (cover, name, one line) settle, and only after the card is fully painted (two animation frames after it is in) does the game start the camera and body tracker (`pose.wake()`) and the rest of game preparation that can block (the phones' session). The cover then stays until the camera is ready (as before), and goes as the game starts. A passive game, or one whose camera is already on, keeps the same order with nothing to wait for.
2. **The sequence never skips.** It is drawn from its own clock, which advances by each frame's time with the step capped at 1/30 s, so a stutter pauses the animation rather than skipping it, and the landing frame is always drawn.
3. **The sting is never cancelled.** It is started by the sequence clock at the strike (keeping its small audio lead) and nothing clears it, on release or otherwise. The game cannot start before the landing and the hold anyway.
4. **The freeze screen is the game's card.** It is the one screen that may freeze while the camera starts, and it is designed to look intentionally still: nothing on it is moved by JavaScript. The only motion is compositor-only CSS (transform and opacity): a glow breathing behind the card, the logo's slow breath, and a soft shimmer sweeping across the cover, so it keeps moving while the main thread is blocked. No spinner, no "Loading", no dots. Reduced motion: still.
5. **One signature everywhere.** The power-on intro is exactly the launch sequence's picture, motion and sound: the dark ground, the cubes' three hops from far apart landing on the strike, the ring, the sparks, the "Orlis Play" lettering, and the Orlis launch sting, through the same code (`launchScene()` in `ui/brand.js`; `Signature` and `drawSignature` in `ui/launch.js`), without a game's card. A click or key skips to the end (silently if the strike had not come); signing in next settles on the logo as before; reduced motion is the logo fading in. It hands over by the dark scene fading away as Home (or sign-in) arrives. The sting plays at power-on and then not again until a game is launched.

## Consequences
- 0045's light intro, its chord and its squash/wink are gone (`sfx.boot` stays in the sound file, unused). The logo, Outfit and the clean look of 0045 stand.
- 0086's launch pictures, timings (1.9 s to the landing, 1.2 s hold) and the sting stand; its order changes as above. A launch now takes the landing and card first and only then the camera, so on a PC where the tracker is slow the total time is longer by the tracker's start but the animation and sound are always seen and heard.
- If the window is hidden (no animation frames), the sequence waits until it is shown again.
- The power-on intro draws at every vsync (it was 30 frames a second), like the launch.

## Replaces
0045's intro (picture and sound) and 0050's intro sound; amends 0086's launch order.

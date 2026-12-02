# 0086: Home with the game's art as the hero, and the launch sequence (the approved mock-up)
Status: Accepted (2026-12-02); replaces parts of 0046 and 0047 (the hero picture, the hero title) and 0045's loading screen; amends 0058 (Featured is filled)
Date: 2026-12-02

## Context
The owner was shown a mock-up of an improved Home and a game-launch sequence (`app/tools/home-mock.html`, stills in `docs/home/mock/`) and approved it: "beautiful! I like it all". The old Home left the top half dark and empty for games without a trailer, hid the library's names, and went from a pick to a plain paper loading screen with two hopping squares.

## Decision
**Home**
- **The top half is never empty.** The highlighted game's painted art, without its painted title, fills the top of the screen, full width, fading into the dark under the words and rows. It drifts slowly (a pan and zoom) and cross-fades when the highlight moves. Over it sit **the game's big name**, **its blurb balanced over two lines**, and the players row.
- **Featured is never thin.** Empty owner slots are filled with the family's own games, in library order, none twice, so the row holds five games before its Discover tile.
- **My library is fully on screen** under Featured at rest (no peeking). Tile names are words over the art (not painted into it); the right edge fades; the dev stamp is small at the bottom right, never over a tile.
- **The highlighted tile** lifts, scales, gets a white-and-accent ring, an accent glow and a gentle bob. Reduced motion turns the bob and the drift off.
- **Cubo's idle face** on the profile button: rarely (every 12 to 25 s, random, after 8 s without input) one of blink, look left, look right, wink, tongue out, sleepy blink, sleepy yawn, then back to resting. The tongue is big and the eyes move clearly to either side. Reduced motion: none.
- The tile-move sound is unchanged (`sfx.nav`).
- Heat: Home still draws at 30 frames a second, no tracking. The art is baked once per game; the drift and the tile bob are moved from the page's own tick five times a second, not by CSS animations (a running CSS animation makes the browser compose every frame, which doubled the cost on a PC with no graphics chip). Measured in software rendering: idle 0.8 to 0.95 cores against 0.62 to 0.72 before; with reduced motion 0.72.

**Launch** (replaces the paper loading screen)
- A dark ground; the two Orlis cubes (blue, violet) hop together into the Orlis logo with a glow, a ring and sparks, landing on the **Orlis launch sting**: one bright strike (0.06 s into the file) that rings about three seconds. A small Opus `.ogg` in `app/src/audio/cues/`, played once per launch through the app's cue path (its volume and mute); not on returning to Home.
- Then the game's card (cover, name, one line) under the breathing logo for as long as the game and the camera need. It is held at least 1.2 s after the landing (so the landing and the card always finish), then cross-fades into the game. Never a blank screen.
- Reduced motion: no hops, a simple fade with the logo.

**Art.** Cubion's Long Way Home gets its own painted cover (palette by name). Save the Harvest was to get one too; the owner then hid that game from Home, so it has none.

## Consequences
- 0046's "no hero title", "picture on the right only" and "one row at a time" and 0047's "the description never over the picture" no longer hold; the rest of both stands (no Play button, the HUD parts of 0046).
- 0045's loading screen (the two squares hopping on paper) is gone; its logo and clean look stand.
- A pick now takes at least about 3.1 s to reach the game (1.9 s to the landing, 1.2 s after it), where it took 1.5 s; a slow camera still sets the time.
- The old trailer banner is not on Home (nothing there used it since 0046); the hero's art takes its place and does not run a game.

## Replaces
Parts of 0046 and 0047 (above), 0045's loading screen. Amends 0058 (the empty slots).

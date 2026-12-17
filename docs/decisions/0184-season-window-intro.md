# 0184: The power-on intro opens like a window onto Home's season (about 10 seconds)
Status: Accepted
Date: 2026-12-17
## Context
The owner found the power-on intro too short and said it didn't lead into Home well: about 4 seconds of the signature on plain white (0089, 0094), then a
crossfade to a busy seasonal Home. Three mock-ups were made (Cubo jumps out of the logo, the Season window, a tile burst). The owner picked the Season window (2026-12-17),
"extend it to 10s and pause a bit on the logo screen before transitioning".
## Decision
- The signature is kept: the cubes' three hops, the strike, the ring, the sparks, the sting. The logo now rests about 2.7 s after the landing (was 2.05 s).
- Then the paper opens like two doors onto Home's season, and the logo floats up and away into the sky. Home is built under the doors and arrives:
  the camera starts up in the sky and tilts down to the land (3.2 s), Cubo slides in from the left, and the tiles rise into place one by one in reading order.
  About 10 seconds from power-on to a settled Home (`app/src/ui/boot.js`, `app/src/ui/intro.js`, the end of `clean.css` and `clean-home.css`).
- The full intro plays the first time each day. Later the same day it is a quick one: the last hop, a short rest, quicker doors and arrival (about 3 seconds).
  `?intro=full` always plays the long one.
- A key or a click on the logo goes straight to the doors; during the arrival it puts everything in place.
- Calmer motion, and signing in next, keep the old way: the scene fades away as the next page arrives. When another page comes before Home (Who's playing?),
  the doors open onto it and Home comes in the quick way.
- This week's data is fetched while the logo plays (it was fetched after it), so the doors open onto Home with no wait.
## Consequences
- A longer first start; repeat starts stay short, and anyone can skip.
- The arrival uses the CSS properties translate, scale and rotate (not transform), so the tiles' and Cubo's own transforms are untouched.
## Replaces
0089's hand-over (the crossfade to Home) and boot.js's 2.05 s rest; the signature itself is unchanged.

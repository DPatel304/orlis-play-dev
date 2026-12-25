# 0251: Nova is a Cubo
Status: Accepted (owner, 2026-12-25)
Date: 2026-12-25

## Context
The owner: "We need to redraw nova for LKP" (Last Known Position). Nova was a painted person who did not match the Cubos, and was hard to make out in the small call window. The owner was shown four looks next to the old one, up close and in the game: a Cubo, the same person redrawn, a star and an owl.

## Decision
1. **Nova is a lilac Cubo** with silver hair, a plaster, a headset and a mint flight suit, on the ship's blue bridge. The owner picked look A.
2. Nova stays on the video call, with the same voice and the same words. The words along the bottom of the call sit on a dark strip, so they can be read.
3. The old portrait, its spare versions and both older Novas drawn in code are gone.

## Consequences
- The look is a vector picture (`app/tools/nova-looks.js`), saved as the game's picture with `node tools/nova-looks.mjs --art A`.
- Only Nova has hair; the children's Cubos still have none (0073).

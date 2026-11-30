# 0072: Peekaboo Garden is not in the beta
Status: Accepted (2026-11-30)
Date: 2026-11-30

## Context
0033 made Peekaboo Garden, the 3D game played with phones, Phase 1's trial 3D game. 0053 later kept the beta free of any new setup flow. Pairing phones is exactly that kind of setup. The decisions summary flagged the conflict, and the owner decided: not in the beta (2026-11-30).

## Decision
- **Peekaboo Garden is not part of the 1 February beta.** It is hidden from Home and from the server's list of built-in games the owner can feature.
- The code stays. The owner can still open it with the hidden-games switch (`?debug&hidden=1`) for testing.
- 0033's "trial 3D game in Phase 1" no longer applies to the beta. Whether Peekaboo returns after the beta is decided later.

## Consequences
- Beta families see no phone-pad game, so no phone pairing is needed.
- `app/src/ui/menu.js` HIDDEN and `server/src/builtin.js` drop it, and their matching test keeps the two lists in step.

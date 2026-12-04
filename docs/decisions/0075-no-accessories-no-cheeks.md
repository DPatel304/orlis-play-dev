# 0075: Phase 1 players wear no accessories; the 3D face has no cheeks
Status: Accepted in part; its "no accessories in Phase 1" is superseded by 0106 (weekly gifts: accessories, never in a band colour); no cheeks stands
Date: 2026-11-30

## Context
The 2D and 3D kit sheets showed the four crew looks of 0073: blue plain, a green cap, a yellow beanie, a pink bow. The cap and beanie are pink, the pink player's colour, which could confuse a child looking for their own colour. The 3D character also had soft cheeks that the 2D crew does not. The owner decided that all customising belongs with the avatar maker in Phase 2.

## Decision
- **No accessories in Phase 1.** The four players are the plain cube character in the four band colours (blue, green, yellow, pink), told apart by colour alone. Their faces stay as they are (`GENERIC` in `ui/crew.js`).
- **No cheeks on the 3D face.** The 3D face matches the 2D crew's face.
- **The accessories stay in the code**, in both kits, for the avatar maker in Phase 2 (0042, 0073).

## Consequences
- Colour is the only thing that tells players apart, so the band colours must stay far apart (0073) and every pill, hand orb and character must use them.
- Phase 2's avatar maker brings accessories back; it should give them colours that never belong to another player.

## Replaces
0073's "told apart by colour and by a small accessory: blue plain, green cap, yellow beanie, pink bow". The rest of 0073 stands.

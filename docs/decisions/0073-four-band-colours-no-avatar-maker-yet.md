# 0073: Phase 1 players are four band colours (blue, green, yellow, pink), with no hair and no avatar maker until Phase 2
Status: Accepted in part (2026-11-30); the accessories are removed by 0075; its "no avatar maker until Phase 2" is superseded for accessories by 0106; amended by 0108 (players pick from five colours; purple leaves the object colours)
Date: 2026-11-30

## Context
The owner is buying coloured silicone wristbands (0066) and wants each player's on-screen colour to match a band. They found hair on the cube heads odd, and decided that the avatar maker (0042) belongs to Phase 2.

## Decision
- **Four players, four colours:** blue (`fav.sky`), green, yellow and pink, in that order (`DEFAULT_PLAYER_FAVS`).
  - These hues are far apart, which helps the band tracker tell them apart.
  - They are all away from skin tones, so red and orange are left out.
  - The owner buys bands in these four colours.
- **The avatar maker is off for Phase 1** (`MAKING = false`). Everyone plays as one of the four crew looks, told apart by colour and by a small accessory: blue plain, green cap, yellow beanie, pink bow. There is no line-up screen.
- **No hair for now.** The hair pieces (tuft, bob) are removed from the choices. A stored look with hair shows none.
- **Runners seen from behind** have no pale hands: the hands are in front of the body. The running arms are straight blocks.

## Consequences
- 0042's avatar maker stays in the code and returns in Phase 2. Its other choices (hats, ears, bow, flower, outfits) are kept.
- Playing without the line-up exposed a real bug: a camera player who stepped in after the join card opened got no seat. It is fixed (`growTrackedSeats`).
- If the bands come in other colours, change `DEFAULT_PLAYER_FAVS` and `GENERIC` in a new record.

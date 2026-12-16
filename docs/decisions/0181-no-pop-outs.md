# 0181: No pop-outs on game tiles
Status: Accepted (owner, 2026-12-16)
Date: 2026-12-16

## Context
0100 made pieces of a game's art step out over the lit tile (the pop-out). Home now has the box, the full-width first row and the section rows, and the owner asked to "get rid of the animation where things 'pop' out of the game tile".

## Decision
- No tile on Home or Discover gets a pop-out layer or a vacant cover. The lit tile only rises a little and wears its ring.
- A row's title no longer slides aside for a lit first tile, since nothing covers it.
- The `popout` recipes stay in `covers.js` (and `ui/popout.js` stays) so the cover close-ups that use them keep working. The pop-out is off by one switch in `ui/home.js` (`NO_POP`).

## Consequences
- The lit tile is calmer, and nothing overlaps neighbouring tiles or titles.
- Bringing pop-outs back is one line, if the owner ever wants them.

## Replaces
- 0100's pop-out on the lit tile (the rest of 0100 stands).

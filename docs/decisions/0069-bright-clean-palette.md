# 0069: Colours are bright and clean ("Nintendo"), as bright as Pop Party; no dusty, beige scenery
Status: Accepted (2026-11-30)
Date: 2026-11-30

## Context
The owner disliked the colours of Tiny Dash's playroom: dusty beige, sage, slate and cocoa. They said "Pop Party looks great". Pop Party uses the clear, saturated end of the master palette (decision 0040): sky blues, fresh greens and bright balloons.

A palette board showed the same four Tiny Dash scenes in three palettes:
- the current muted one;
- a "Nintendo" one: bright and clean, with primaries on light blue and mint;
- a "Toca Boca" one: candy pinks and lilacs.

The owner chose Nintendo (2026-11-30).

## Decision
- **Orlis's colours are bright and clean,** in the spirit of Nintendo's family games and as bright as Pop Party:
  - clear, saturated primaries for toys and props;
  - light, clean grounds (sky-blue walls, light mint and soft wood floors);
  - no grey or brown mixed into scenery hues;
  - no beige-heavy rooms.
- **The runners and players stay the boldest things on screen.**
  - Floors are lighter and less vivid than every player colour.
  - Each zone's one obstacle accent is far from every player colour and every catchable: at least 40 delta E. On these bright palettes that is a deep navy, or white in the dark under the bed.
  - Catchables alone wear the `touch` colours.
  - `test/tiny-dash-colours.test.mjs` keeps these rules.
- **Tiny Dash's `zone` and `toy` groups** in `src/games/assets/palette.js` now hold the bright palette.
- The mechanism is unchanged: one named master palette (0040), shade and highlight by rule (0041), and the flat style rules (0038, 0039).

## Consequences
- Other games and screens that use the muted groups (`room`, `earth`'s beiges, the UI paper) should move toward this look when next touched. Pop Party already fits.
- The deep-navy obstacle accent is clear but heavy. A friendlier obstacle look (for example white with a bold stripe) can replace it later, if it still passes the colour test.
- Supersedes nothing: 0040 still defines the palette as one named list. This record sets its direction.

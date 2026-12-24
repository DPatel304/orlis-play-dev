# 0235: Tiny Dash's obstacles are bright toys in a mix of colours, never one colour
Status: Accepted (Claude, while building 0234; reported to the owner the same day)
Date: 2026-12-24
Amends: [0234](0234-seven-freshen-ups.md) (how its point 5 is done)

## Context
The owner said yes to swapping the dark gray obstacles for bright toy balls, with the bridge and the hanging stars brightened to match (0234). The picture they saw had an orange bridge. One bright
colour is always close to a runner's: that orange is almost the orange player's, and an older coral was taken for the orange runner. That is why the accents had become dark.

## Decision
1. **A thing to jump or duck wears a mix of toy colours** (red, gold, blue and cream), as the painted balls do: the crayon, the bridge of toy bricks, the mobile's red and cream stars. No runner is a mix.
2. **The gaps between the books are a deep blue drop**, not gray.
3. The rule for a zone's single accent colour (at least 40 delta E from every player colour) stays as it is, for things that wear one colour.

## Consequences
- `MIX` in `ui/playroom.js` holds the three colours.

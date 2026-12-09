# 0130: The bright 3D look: full-strength colours, strong palette names, more sun and less fill light, for every 3D game
Status: Accepted (owner, 2026-12-09). He saw Tumble Town's 3D next to its 2D version and said: "Can you mock up a 3d version that has more sharper colors? It looks dull compared to 2d". He chose the brighter mockup, then said: "Do the same colors for pterry flight too, and use the look for all 3d games going forward". This amends [0074](0074-two-kits-2d-and-soft-3d.md)'s pastel tints.
Date: 2026-12-09

## Context
The 3D kit's look (`app/src/kit3d/look.js`, 0074) washed every palette colour toward white (`pastel(c, 0.2)`) and lit scenes with strong flat fill light (hemisphere 2.1, sun 1.9). Next to the 2D games, the 3D ones looked milky and dull.

## Decision
1. **Full-strength colours**: `LOOK.tint` no longer lightens. Colours are palette names as before (never a colour code).
2. **Strong names for the soft ones**: `STRONG` in `kit3d/look.js` swaps a soft palette name for its strong neighbour, and `strong(name)` gives the colour. The swaps:
   - `zone.bookRose` and `dusk.rose` → `toy.pink`
   - `zone.bookSage` → `toy.green`
   - `earth.peach` → `toy.orange`
   - `thing.teal` → `touch.lagoon`
   - `thing.scarlet` → `toy.red`
   - `thing.orange` → `toy.orange`
   - `zone.rugTeal` → `touch.mint`
   - `earth.clay` → `autumn.amber`
   - `ui.gold` → `toy.yellow`

   The shared toys go through it. A game's own 3D art should too.
3. **More sun, less flat fill**: hemisphere fill 1.35 (was 2.1), sun 2.5 (was 1.9). The rim glow, the soft shadows, the fog and the sky are unchanged.
4. **Every 3D game uses it**: Tumble Town first, then Pterry Flight, and any new 3D game. Large calm areas, such as a town floor, the sky and a road, may stay light, so the pieces stand out.

## Consequences
- The kit's stills and any 3D game's stills from before 2026-12-09 show the old pastel look.
- The no-purple rule still holds (`toy.purple` is never used for things).
- Mockup: `/mnt/project-files/orlis/tumble-town/colours/` (the 2D version, the 3D before and the 3D after).

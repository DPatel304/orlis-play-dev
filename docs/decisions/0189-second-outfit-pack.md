# 0189: Cubo's second outfit pack, and the mirror shows one pack at a time
Status: Accepted
Date: 2026-12-17
## Context
The owner asked for a second Cubo outfit pack (2026-12-17): another set of free outfits, different from the first eight (0182), that shows in the closet and
the mix-and-match mirror (0183) the same way the first pack does. 0183 noted that the mirror's bottom row holds about ten outfits, so a second pack needs paging.
## Decision
- A second pack, "Dress-up pack 2" (`dress-up-2` in `app/src/ui/outfits.js` and `server/src/gifts.js` `OUTFITS`), has eight outfits. Each is made from
  pieces already in the gift library, so no new drawings or 3D models are needed:
  - party star: party hat, heart glasses, bow tie
  - garden fairy: leaf crown, butterfly wings
  - viking: viking helmet, medal, cape
  - snow day: beanie, scarf
  - deep-sea diver: snorkel mask, shell backpack
  - magician: top hat, bow tie, cape
  - DJ: headphones, square shades, medal
  - inventor: propeller cap, round glasses, tie
- Like the first pack, it belongs to every family from the start. The server's `CLOSET_FREE` lists every outfit's pieces, so the heart glasses, snorkel mask, bow tie, tie, medal and butterfly wings can now be worn without the gift. They also show up on the mirror's spot cards.
- The closet's Outfits group lists both packs, 16 outfits, after the mirror tile and "no outfit".
- The mirror's bottom row shows one pack at a time: the pack's outfits with the dice in the middle.
  - An arrow button at each end of the row turns to the next pack, going round and round. Dots under the row show which pack is showing.
  - The mirror opens on the pack of the outfit he wears.
  - When the dice picks an outfit from the other pack, the row turns to that pack.
## Consequences
- Each further pack is one more page of the row. A shop (later) can sell or give a pack at a time, as 0182 planned.
- 34 of the 36 library items are now free (all but the cat-eye glasses and the ski goggles), so the weekly gifts have almost nothing left to give. When the gifts come back (0109), their rotation should leave the free pieces out, as 0175 and 0182 already noted.
## Replaces
Nothing. It adds to 0182 (outfits) and 0183 (the mirror).

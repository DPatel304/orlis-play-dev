# 0183: Kids dress Cubo in a mix-and-match mirror, opened from the closet's Outfits group
Status: Accepted
Date: 2026-12-17
## Context
0182 built the first outfit pack and left open how kids pick outfits: the closet's Outfits group was built, and three other ways were mocked up (a dress-up
parade, a mix-and-match mirror, grabbing outfits off a rail with the body). The owner picked the mix-and-match mirror (2026-12-17).
## Decision
- The closet's Outfits group starts with a "mix and match" tile (a little wooden mirror with Cubo in it, wearing what he wears), then no outfit and the
  outfits as before. Right from the Outfits tab lands on it; OK opens the mirror over the closet (`app/src/ui/mirror.js`).
- The mirror: Cubo, big and waving, in a wooden oval mirror in the middle. Round him a card for each spot: hat and eyes on the left, neck and back on the
  right, each showing what is on that spot (or the "nothing" sign) with arrows either side. Left and Right on a lit card (or its arrows, or OK) go through
  that spot's things, and Cubo wears each one at once. Up and Down go along a side; from a top card Up goes to Closet or Done, from a bottom card Down goes to the row.
- Along the bottom: the pack's outfits (four, a dice, four). An outfit dresses him in all of it, ticked while he wears exactly it. The dice is "surprise me":
  half the time another outfit, half the time a random mix (a thing on each spot, now and then nothing on one).
- A spot's things: nothing, the closet's hats (for the hat, in its order), every outfit's pieces, and whatever the family has opened as gifts. This is what the server already lets a child wear (`CLOSET_FREE` and the wardrobe), so nothing changes on the server.
- Each change is kept on the child's profile a moment later (one save after a quick run through the hats, not one per press), and at once on the way out.
- Closet (top left, and the remote's Back) goes back to the closet, on the mirror's tile, Cubo wearing the new look. Done goes home.
## Consequences
- Kids can build their own looks from any piece, not only the eight ready outfits; the closet's Hats group and outfit tiles still work as before.
- A new spot (shoes, say) is one more card; a new pack's outfits join the bottom row (it holds about ten; a second pack will need paging or a pack picker).
- The parade and the rail (0182's other mocks) are not built.
## Replaces
Nothing; settles 0182's open question of how kids pick outfits.

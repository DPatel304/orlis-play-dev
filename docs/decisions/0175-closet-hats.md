# 0175: Hats in Cubo's closet: no hat and all fourteen hats, every family's
Status: Accepted
Date: 2026-12-15
## Context
After the closet (0173) the owner asked for its next group: hats, about five, planned so many more can follow; shown the nine other hats already drawn, he said "All 14". Every accessory already shows on every Cubo (0172),
but a child could only wear what the family won as a weekly gift (0106), and the gifts are hidden for now (0109), so nobody could wear a hat.
## Decision
- The closet has a second group, Hats, under Colour. Its tiles: "no hat", then all fourteen hats: party, pirate, wizard, propeller cap, dino hood, sun hat,
  leaf crown, beanie, cowboy, chef, bunny ears, viking helmet, top hat, headphones (`CLOSET_HATS` in `app/src/ui/closet.js`). These are every family's from the start, gifts or not; the server keeps the same list
  (`server/src/gifts.js` `CLOSET_HATS`) and lets a child wear them without owning them.
- The lit hat is on Cubo live; OK puts it on the child (their profile's `wear.hat`, as the wardrobe does), with a tick; "no hat" takes it off. Home's Cubo wears it.
- The list of groups is walked with Up and Down; Right goes into the group's things, on the one worn.
## Consequences
- Every Cubo in every game (2D, 3D, Ninja Course) shows the hat (0172). More hats are one id in the two `CLOSET_HATS` lists, if the item already has its drawings
  (`docs/accessories.md`).
- Every hat is now free, so a hat no longer works as a weekly gift (0106, still hidden by 0109): when the gifts come back, take the hats out of their rotation.
## Replaces
Nothing; amends 0109 for hats (they can be worn while the gifts are hidden).

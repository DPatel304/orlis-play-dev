# 0182: Cubo's first outfit pack: whole looks in one pick, in the closet's Outfits group
Status: Accepted
Date: 2026-12-17
## Context
After the closet's hats (0175) the owner asked for "Cubo outfits": a first outfit pack, plus mocks for how kids would pick outfits, with an outfit shop to
follow later. Cubo could already wear one item in each of four spots (hat, eyes, neck, back) on every Cubo in every game (0172), but the closet only offered
Colour and Hats, so the eyes, neck and back items could not be worn while the weekly gifts are hidden (0109).
## Decision
- An outfit is a set of accessories, one for each spot it uses (`app/src/ui/outfits.js` `OUTFITS`). The first pack, "Dress-up pack", has eight: pirate,
  superhero, space explorer, dino, chef, wizard, cowboy and beach day.
- Six new pieces make the outfits whole, each drawn in 2D and given its 3D model like any accessory (0172): space antennae (hat), a hero mask (eyes: a
  solid mask cut out round Cubo's own eyes, so they show through), a polka-dot bandana and a chef's apron (neck), a parrot on the shoulder and a dino tail
  (back). The library is now 36 items.
- The closet gets a third group, Outfits, under Hats: "no outfit", then the pack's outfits, each tile a little Cubo in the child's colour wearing it. The lit
  outfit is on Cubo live; OK puts all its pieces on at once and takes off what was worn in the spots it does not use, so Cubo looks just as the tile showed.
  "No outfit" takes everything off. A hat picked afterwards changes only the hat (the outfit is then no longer ticked).
- The pack is every family's from the start: the server keeps the same outfits (`server/src/gifts.js` `OUTFITS`) and lets a child wear their pieces without
  the gifts (`CLOSET_FREE`, the closet's hats and every outfit's pieces). The space antennae are a hat, so they are in Hats too.
- Outfits are grouped in packs (`PACKS`), so a later shop can sell or give a pack at a time.
- Home's Cubo and the closet's Cubo draw everything the child wears (before, only the hat).
## Consequences
- Every Cubo in every game (2D, 3D, Ninja Course) shows a whole outfit with no change to any game. A new outfit is one entry in the two `OUTFITS` lists;
  a new piece needs its 2D drawing and 3D model first (`docs/accessories.md`).
- How kids pick outfits is still open: the closet group is built; three other ways (a dress-up parade, a mix-and-match mirror, grabbing outfits off a rail
  with the body) are mocked up for the owner to choose from.
- When the weekly gifts come back, the outfit pack's pieces are free and should come out of their rotation, as the hats (0175).
## Replaces
Nothing; adds a third group to the closet (0173, 0175).

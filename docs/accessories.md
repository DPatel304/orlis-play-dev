# Cubo's accessories: add one once, see it everywhere

Cubo can wear one item in each of four spots: a **hat**, something on the **eyes**, something round the **neck**, and something on the **back**
(decisions [0106](decisions/0106-weekly-gifts-unlock-cubo-accessories.md), [0107](decisions/0107-weekly-gifts-the-owners-details.md),
[0172](decisions/0172-every-cubo-wears-the-accessories.md)). What a child wears is on their profile (`profile.wear`, e.g. `{ hat: 'beanie', neck: 'scarf' }`),
and every Cubo in Orlis reads it from the look (`wornOf(look)`):

| Cubo | where it is drawn | where its accessories come from |
|---|---|---|
| The 2D Cubo: menus, Home, results, every 2D game | `app/src/toolbox/avatar-art.js` | the 2D drawing in `app/src/toolbox/accessories.js` |
| Ninja Course's three-quarter Cubo | `app/src/games/ninja-course/figure-side.js` | the same 2D drawing, turned three-quarters |
| The 3D Cubo: Tiny Dash and the other Run games, Tumble Town, Cubo's Board Game, the sandboxes | `app/src/kit3d/character.js` | the 3D model in `app/src/kit3d/accessories3d.js` |

So a new item is **one 2D drawing and one small 3D model**. Nothing in any game changes.

## Adding an item (five new hats, say)

1. **Draw it in 2D.** In `app/src/toolbox/accessories.js`, add `{ id: 'my-hat', slot: 'hat' }` to `ACCESSORIES` (slot: `hat`, `face` for the eyes, `neck` or
   `back`) and a drawer under the same id in `DRAW`, in the chunky ink-edged look of the others. Palette colours by name only, never a band colour (0106).
   Hats also get a height in `HAT_UP`; back items with a part behind the body go in `BACK_ITEMS`.
2. **Give it its 3D model.** In `app/src/kit3d/accessories3d.js`, add an entry under the same id to `MODELS3D`: `on: 'head'` for a hat or eyes, `'body'`
   for the neck or back, and `build(p, at)` that adds a few rounded blocks, spheres, cones, cylinders or rings (`p.rb`, `p.sp`, `p.cn`, `p.cy`, `p.to`) in the
   same palette colours as the 2D drawing. `at` says where the head's or the torso's top, front and back are (the character faces -z). Keep it light (the
   test allows a few thousand triangles); glasses are frames only, so Cubo's eyes show through.
3. **Add it to the server's list.** `server/src/gifts.js` has the same list in the order the weekly gifts give them out.
4. **Check it.** `cd app && npm test` (the item must have a 3D model on the right part, build in every pose, and show on Ninja Course's Cubo:
   `test/accessories-3d.test.mjs`). Then look at it on every Cubo, side by side:

   ```
   cd app && npx vite --port 5592 --strictPort &
   DRAW_URL=http://127.0.0.1:5592/ node tools/wear-sheet.mjs my-hat,other-hat --out wear-sheet.jpg
   ```

   Each item gets four pictures: the 2D Cubo, the 3D Cubo from the front and from behind (Run games show Cubo from behind, so the back matters), and Ninja
   Course's Cubo.

## The closet's hats

Every hat (all fourteen) is every family's from the start and are picked in Cubo's closet (decision [0175](decisions/0175-closet-hats.md)): `CLOSET_HATS` in
`app/src/ui/closet/closet.js` and the same list in `server/src/gifts.js` (the server lets a child wear these without the gift). To offer another hat there, add its id to
both lists (it needs its 2D drawing and 3D model first, as above).

## Outfits

An outfit is a set of accessories put on in one pick, one for each spot it uses (decision [0182](decisions/0182-cubos-first-outfit-pack.md)): `OUTFITS` in
`app/src/ui/closet/outfits.js`, picked in the closet's Outfits group. Picking one empties the spots it does not use, so Cubo looks just as the tile shows. Outfits
come in packs (`PACKS`), for a later shop; two packs so far, both every family's (decision [0189](decisions/0189-second-outfit-pack.md)). Kids mix their own looks in the mix-and-match mirror (decision [0183](decisions/0183-outfit-mirror.md),
`app/src/ui/closet/mirror.js`), the first tile of the Outfits group: a card for each spot, the outfits and a surprise dice. The server keeps the same outfits (`OUTFITS` in `server/src/gifts.js`) and lets a child wear their pieces without
the gifts (`CLOSET_FREE`). To add an outfit, give every piece its 2D drawing and 3D model first (above), then add it to both `OUTFITS` lists; check it with

```
DRAW_URL=http://127.0.0.1:5592/ node tools/wear-sheet.mjs --outfits --out outfit-sheet.jpg
```

## Colours

The body's colour always comes from the look (`look.colour`), the same for every Cubo, so changing a child's colour in the closet changes every Cubo and
leaves what they wear alone. Accessories have their own fixed palette colours, the same in 2D and 3D.

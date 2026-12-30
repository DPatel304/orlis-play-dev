# Weekly gifts: mock-up for decision 0106

Stills only, for the owner. Nothing in the app changes (the new module `app/src/toolbox/accessories.js` is not called by anything yet).
Make them again with `cd app && node tools/gifts-mock.mjs [--only g1,g4]` (g2 and g3 load the real app: vite on port 6411 and a temp Orlis Server).

| Still | What it shows |
|---|---|
| `g1-accessories.jpg` | The twelve accessories, each on a Cubo of one of the four band colours (three of each colour). |
| `g2-home-presents.jpg` | The real Home the first time it opens in a new week: a row of three wrapped presents. |
| `g3-in-round.jpg` | A real Pop Party round: the present floats in and the pink child's hand orb is right under it. |
| `g4-unwrap.jpg`, `g5-unwrap-2.jpg` | The unwrap after the results: the burst, then Cubo posing in the new party hat. No words at all. |
| `g6-wardrobe.jpg` | Customise Cubo in the dark Home look: Cubo big, the family's items as square tiles, wrapped boxes for what is still to come. Only the child's name. |
| `g7-sheet.jpg` | All of them on one sheet. |

## The twelve items

All drawn in the cube character's own style (chunky shapes, the thin ink edge, a cream paper edge round whatever sticks out past the head), in `app/src/toolbox/accessories.js`:
one drawer per item, palette names only, no network, no dependencies beyond the palette. Where each sits:

| Item | Id | Slot | Colours (palette names) |
|---|---|---|---|
| Party hat | `party-hat` | hat | `thing.purple`, `thing.orange` rings, `shade.card` pom |
| Sun hat | `sun-hat` | hat | `earth.path` straw, `thing.teal` band, a small flower |
| Crown of leaves | `leaf-crown` | hat | `meadow.deep` and `autumn.amber` leaves, `thing.purple` berries |
| Beanie with pom-pom | `beanie` | hat | `thing.orange`, `shade.card` cuff and pom |
| Cowboy hat | `cowboy-hat` | hat | `fur.brown`, `earth.sand` band |
| Chef's hat | `chef-hat` | hat | `shade.card` |
| Round glasses | `round-glasses` | face | `earth.bark` frames, `sea.sunlit` lenses |
| Star sunglasses | `star-glasses` | face | `fur.charcoal` |
| Heart glasses | `heart-glasses` | face | `thing.purple` |
| Bow tie | `bow-tie` | neck | `thing.teal`, `shade.card` dots |
| Scarf | `scarf` | neck | `thing.orange`, `shade.card` stripes |
| Cape | `cape` | back (behind the body, plus a collar in front) | `thing.purple`, `thing.orange` hem |

- **No item is in a player's band colour** (0075, 0106). I checked every colour name used against the four band colours (delta E in Lab, the 0069/0078 bar of 40): all are at least 41
  from the nearest band colour (`meadow.deep` and `autumn.amber` are the closest at 41 and 42; the first draft's `earth.brick`, `autumn.rust` and `meadow.leaf` were 38 or 39 and were replaced).
  White and ink are neutrals. Item tones (`shade`, `light`) come from the palette's rule (0041).
- Each is checked at 480 x 270 (the g1 still): all twelve read at that size, the hats best; the glasses and the bow tie are the smallest and are legible mostly through their colour. The sheet (g7) shows
  g1 at a third of the screen.
- Why a cape and not a backpack or headphones: the backpack hid behind Cubo's arms from the front and read as braces; the cape's two flared wings read at once, and it is the only item with a back layer (so the drawer API has to say
  "behind the body" and "over it").
- Seen from behind (`back: true` in avatar-art) an item would need its own back view; not drawn here.

## Where the presents live on Home (g2)

**A row of its own, first, above Play, with no title** (as Play's row has none). Why not over the New for you row: that row only exists when there is something new, it sits low on the screen and a
family that already has the week's games would not see the presents sit on them; a row of its own is the first thing the remote lands on, it is the same three squares in the same place every week, it is
focused when the app opens in a new week (so the child presses OK on a present and plays, with no hunting), and it goes away when the three presents are opened (or the week ends) and Play is first again.
The three tiles are the real tiles of the featured games, so a present always sits on a cover the child knows:

1. Pop Party (the family has it): the party hat. It is the lit tile (the app's own ring and lift).
2. Beat Bounce (the family does not have it): the star sunglasses, and the small cream "Get" badge of Discover's tiles stays in the corner.
3. Any game: the sun hat on a **plain Orlis tile** (the violet of Discover's own tile) showing **a fan of mini covers behind the present**: the picture says "any of these". No words.

Each present has a round cream tag with the **silhouette** of what is inside in ink, big enough to read from the couch (the first draft's tag was too small). The three wraps are the object colours
(purple, orange, teal), never a band colour. The star pill ("0 of 3 this week") and the challenges splash are gone from this still (0106 removes both).

## The round and the unwrap (g3 to g5)

- g3: the present is drawn by the shell over the real game (a canvas on top, as a `moments.js` stamp is), floating in from the top on a dotted path with a soft glow, hanging just above the pink child's own hand orb. The orb is the
  game's. Any child can pop it: the nearest hand. A real round, four scripted bodies, stepped to a quiet moment (this one is about 14 seconds in).
- g4: the burst: the lid flies off, ribbons stream out, confetti, Cubo pops up out of the box in the new hat (arms up). g5: Cubo big in the middle, one eye winked, a glint on the hat, the emptied box beside him.
  Confetti and ribbons use object colours and white, never a band colour.
- The dark backdrop is the new Home look (a dimmed night meadow under a violet scrim, 0100/0102). **No words** are used on either frame; the 0102 white lettering could stamp "New!" but nothing needs it.

## The wardrobe (g6)

Dark Home look, Cubo big in the middle wearing the lit tile (the star sunglasses), a small caret over the lit tile, the family's items as cream square tiles (picture only) in one row that runs on past the edge as
Home's rows do, then three or more wrapped boxes: **what is still to come is a wrapped box, not a silhouette** (a silhouette would tell a child what is coming; a wrapped box only says "more is coming"). Remote/controller:
left and right move the lit tile, A wears it (or takes it off if it is already worn), B goes back. Only text: the child's name, top left, in Home's title style.

## Open questions for the owner / Opus

1. **How many items at once?** The mock wears one in g6 and g1. Slots make several possible (one hat, one face piece, one neck piece, a cape), and slots stop clashes (two hats). Suggest: one per slot, four slots; the wardrobe tile for a slot swaps.
   A bare option per slot is needed so a child can take things off.
2. **Where does the item show?** Suggest: everywhere Cubo is drawn as the child (Home's face button, the profile sheet, results stands, the line-up and "Who's who", the players' figures in a round) except where
   another look is meant (a game's own characters; stories). The round's figures draw Cubo posed by the camera, so each item needs to follow the head's tilt (the head draws the hat in its own frame, so it follows for free) and
   the torso's lean (neck and cape items are drawn on the torso, so they need the same lean).
3. **Paper cut.** Today the character's cream paper edge (paper-cut.js) is made from the figure drawn flat; items are drawn after it with their own ink edge and a cream edge behind them
   (`halo()`), which looks the same in a still. When it is built, the cleanest is a hook in `drawHead` and `drawTorso` so the items are part of the figure's paper cut and its cache key (a change
   to avatar-art.js; not done here).
4. **Colour of the face pieces over the child's own band colour.** Glasses cover the eyes (star glasses hide them): fine for a still, but `face` expressions (a wink, a gasp) are hidden. Suggest the glasses are
   slightly see-through (round and heart already are) or never worn in the round's figures.
5. **A child with the same item as a sibling** is fine (a shared wardrobe, 0106): two Cubos in the same hat are told apart by their band colour, which is the point of 0092.
6. **Which game gets which item.** The mock pairs an item with a game (Pop Party and the party hat, the beat game and sunglasses). The server's week would say it; suggest the item's name suggests the game so the cover
   and the present "go together", but that is only a nicety.
7. **The third present, "any game".** The fan of mini covers draws from the family's own covers; for a family with a single game the fan has just one cover. Suggest it always shows three of Orlis's own
   covers instead, so it is the same for every family.
8. **When a week's gifts are all opened,** Home's gift row goes. If one is missed it comes back later (0106 item 7); suggest the row keeps showing only the unopened presents until the week ends, so the number of presents left is the count.
9. **Sound and motion** are not in a still: suggest a soft chime and wobble as the present floats in, the ribbon-and-confetti pop with the hands-up cheer on the unwrap, and a "rustle" when the wardrobe's lit tile swaps.
10. **Two items at once in the unwrap** (a child pops two presents in one round): show the unwrap twice in a row, or both boxes at once?

# 0172: Cubo's closet: Left from the bento box picks Cubo, and the box turns into his closet
Status: Accepted
Date: 2026-12-15
## Context
The owner (2026-12-15): "when we move to the left, we should be able to select Cubo and also select him and enter a create an avatar page". From the mock-ups he
picked the side card, then the closet layout (a list of groups down the card's side, the group's things in a grid, sized for 50+ things later), and "when we click on
Cubo, the bento screen turns into this closet screen for a smooth transition". Phase 1 is colours only ("For now just have a few colors as options"), and the
colours are the five player colours, pink not red, so a child's Cubo still matches their wristband (his pick, 2026-12-15).
## Decision
- On the bento Home (0156) a signed-in child's Cubo is a button. Left from the box's left edge lights him (a frosted card behind him with the lit ring); Right goes
  back to the tile the light came from, Up to Cubo's face; OK (or a click) opens the closet. Not signed in, he stays a picture.
- The closet (`app/src/ui/closet.js`): Cubo big on the left, waving; a frosted card on the right with the groups down its left side and the chosen group's things in a
  grid five across; Home (top left, the remote's Back) and Done (top right). Phase 1 has one group, Colour: the five player colours (0108). The lit tile is his
  colour live; OK keeps it on the child's profile at once (as the wardrobe does), with a tick on it. Home's Cubo is then drawn in that colour.
- The way in: Home's tiles fade and sink back, the bento's frosted box grows into the card, Cubo walks out of his corner and grows (0.6 s), then the groups slide in
  and the things pop in one after another (about 1 s in all). The way out is the same backwards. Reduced motion: a crossfade.
- Later groups (hats, glasses, shoes, outfits...) are more entries in the closet's `GROUPS`. The wardrobe (0106, opened from the profile sheet) stays as it is
  for now; when accessories come to the closet, it replaces the wardrobe.
## Consequences
- A child can change Cubo's colour from Home without the profile sheet.
- Accessories drawn by the 2D character show in every 2D game; the 3D Cubo (kit3d/character.js) and Ninja Course's side-on Cubo do not draw them yet, so
  "add a hat once, see it everywhere" needs that work first.

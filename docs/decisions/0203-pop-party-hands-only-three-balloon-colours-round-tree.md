# 0203: Pop Party shows only hands and has no brown balloons; the one tree is smooth and round
Status: Accepted (owner, 2026-12-21)
Date: 2026-12-21
## Context
Going through every game one screenshot at a time, the owner on Pop Party: "We should not see cubo in this level", "the ruffly trees look a little out of place,
can we smooth out the leaves and make them a little rounder and also make the trunk less 'sticky' at the top", and yes to a happier colour than brown and a clear sun.
## Decision
- Pop Party draws no Cubos along the bottom: the children are their hand dots, as in Keep It Up and Leaf Pile.
- Balloons are orange, teal and scarlet, everywhere a balloon is drawn (`balloon-look.js`), and so are the balloon animals. Cocoa is not replaced: yellow and purple are
  player colours (0108), and no other bright colour is clearly apart from all five. Cocoa stays an object colour for blocks and props.
- The one tree (`autumn-tree.webp`, Spring's green one recoloured from it) is redrawn: smooth round leaves, a plain trunk that tucks up into them. Source: `app/art/tree.svg`.
- A cloud passing the sun in Pop Party dips under its face.
## Replaces
Amends 0111 (balloons in four object colours).

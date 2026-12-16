# 0177: Every game shows all year round
Status: Accepted (owner, 2026-12-16)
Date: 2026-12-16

## Context
On 2026-12-14 the owner asked to "hide all games that aren't in the spring or summer theme" for a day of playtesting. That became the theme focus: on by default, Home and All games showed only Spring and Summer games, and Settings > Testing > Theme focus turned it off. With it on, ten Home games (Leaf Pile, Pterry Flight, Last Known Position, Tiny Dash, Glow Beats, Paint Plane, Lost Alien Ship, Pip's Way Home, Tumble Town, Snowman Rescue) did not show for a family. After the all-games playtest the owner asked for every game to show all year round ("Do all of the above", 2026-12-16).

## Decision
- The theme focus is removed: its setting, its switch in Settings > Testing and the filter behind it. Home and All games show every game on Home whatever the season or theme; only the HIDDEN list and the games a grown-up hides in Settings > Games are left out.
- The season still dresses Home (0149, 0156) and its games still lead All games as their own section (0150); that picks an order, it hides nothing.
- A PC that still has the old setting stored shows every game too (the stored value is ignored).

## Consequences
- A family sees all of Home's games in every season.
- Narrowing Home for a playtest is done with Settings > Games > Choose games (family-hidden.js) from now on.

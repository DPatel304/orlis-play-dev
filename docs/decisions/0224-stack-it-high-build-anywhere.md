# 0224: Stack It High: build anywhere, and no block ever disappears
Status: Accepted (owner, 2026-12-23)
Date: 2026-12-23
## Context
The owner: "blocks should never disappear and also we should start with 3 blocks already placed on the ground. Also, we don't need a 'center' area, this is
more open ended so a tower can be built anywhere and we simply measure the height." And of its ending with nothing built: "All it showed was cubo being awkward
for a bit while it made a noise showing it was counting, but nothing displayed."
## Decision
- No marked place. A tower can stand anywhere, several can stand at once, and any of them can lean, be saved and topple. The number is the most blocks high
  any of them stood. One block alone is no tower (0).
- Three blocks (a cube, a plank, a pillar) lie on the grass at the start. More come down only on clear ground, and wait when there is none.
- No block fades away or is taken out.
- The view still pans up with the highest tower (0206). Loose blocks ride up with it on clouds. A tower stays where it was built; one begun up on the clouds
  counts from its own cloud.
- **Every game's ending:** when there is no number to show (nobody scored, or a story), there is no counting sound and no wait for it: the words come about
  3 seconds sooner.
## Replaces
Amends 0206 (one tower in the middle, new blocks at the two sides) and 0088 (the count-up when there is nothing to count).

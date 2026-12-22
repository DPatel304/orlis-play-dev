# 0208: The 2D look is today's painted look, with sunlight on it
Status: Accepted (owner, 2026-12-22)
Date: 2026-12-22
## Context
The owner asked for a look that could compete with the Nex Playground without needing a fast PC. He was shown bold flat shapes, a painted storybook, a glossy 3D garden party
and sunset clouds, each on four games, and picked none: "I think my current 2d look was close. Perhaps improve upon that, but don't stray too much just make it look awesome."
On the lit version of today's look: "Perfect!"
## Decision
- The painted look stays: same pieces, characters and calm scenes. What it gains is light: one sun (or moon) from the upper left on the hills, trees and clouds, richer
  greens and a clearer sky, rounded folds in the big hill, and mist between the hills (`ui/sunlight.js`, used by every theme and place).
- Balloons are shaded in their own deeper colour, so white patterns never turn grey.
- The light is painted into the background picture once, not every frame. Scenery stays less vivid than anything a child touches (0040).
- A day-painted piece in a night scene is drawn `moonlit`.
- Next, 3D joins the same family, with the handmade feel the owner likes in LittleBigPlanet (felt, wood, stitching, soft stage light), all of it our own art.
## Replaces
Amends the muted background trees (`MUTE`, 2026-12-11): they keep nearly all their colour now. 0037 and 0038 stand.

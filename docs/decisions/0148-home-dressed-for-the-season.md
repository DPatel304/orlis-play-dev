# 0148: Home dresses up for the season
Status: Superseded by 0149
Date: 2026-12-12
## Context
The owner asked for Home on a theme "so we can change it out seasonally". The first mock-ups (the season's land faint behind today's Home, then a seasonal bar) were too subtle: "That doesn't look different. It just looks like you've selected a spring game". From ten different Home looks he liked one where the featured game fills the top and the player's character stands in it, with shelves below (look 9, version A). Dressed so the season changes the whole page, he approved it: "Let's do it please".
## Decision
- Home follows the real season by default (northern: spring from March, summer from June, autumn from September, winter from December). Settings > Screen > Home season can hold one season or turn the dressing off, which gives today's plain Home. The choice is kept on the PC (`ui/home-theme.js`).
- Dressed, the whole page wears the season (`ui/home-season.js`, `clean-home.css` `.home.seasoned`):
  - the page behind the rows is the season's painted theme (0144), with big painted pieces at the edges (trees, a cottage, a sandcastle, crabs, a squirrel);
  - a header bar is a band of that land, with the season's edge under it (icicles, grass and blossoms, waves, a leaf garland);
  - the highlighted game's art sits sharp in a window framed in the season's colour, and the rows overlap its bottom;
  - Cubo stands big beside the window in a seasonal outfit made from the avatar parts (a flower and overalls, a cap and glasses, a beanie and scarf), with a greeting by name; he is still the profile button;
  - every game tile wears the season (a snow cap, a blossom, a leaf; nothing in summer);
  - a light flair drifts slowly behind the rows (snow, butterflies, seagulls, falling leaves); with reduced motion it stays still.
- The rows, focus, remote and pop-outs are unchanged (0097, 0098, 0100). Discover keeps the plain look.
- Painted pieces are existing shared art slots (0146, 0147). The icicles, snow caps, snowflakes, blossoms, waves and garland string are drawn by code until the owner asks for painted ones.
## Consequences
Changing the season is a setting, not a release; a new season's look comes from its theme and a few lines in `DRESS`. Neon Night and the other themes are not seasons and are not offered. A bento row (season games, All games, gifts, Make a game) from the mock-up is not built yet: today's rows already reach those places.
## Replaces
Nothing; adds to 0097 and 0100 (Home's top is the header bar and the framed game when dressed).

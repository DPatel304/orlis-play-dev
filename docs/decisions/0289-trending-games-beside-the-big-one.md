# 0289: Home is the big game and the trending games; the rows are one press down
Status: Accepted (owner, 2026-12-29); amends 0156, 0286 and 0288, and replaces 0246 point 1
Date: 2026-12-29

## Context
The owner wanted the three tiles right of the big one changed and Surprise me gone, and then: "What about a 2x2 tile table which shows trending games, and users can keep scrolling right to see more trending games with the same larger 2x2 tile. Also, get rid of the bottom row on the home screen. Instead, there will just be an arrow pointing down, and the arrow is for all games. Same look as now with the rows and the smaller tiles."

## Decision
- **Home is one big game and a 2 x 2 block of trending games beside it.** Right goes on through more blocks of the same size, twelve games in all; the big game and Cubo slide away to the left.
- **Trending** (`trendingGames` in `app/src/ui/home-model.js`) is, in this order: the owner's picks (`ROW_PICKS`, now the playtest's games in playing order), the games new on this TV, the hearted ones, the ones played most recently, the most played, then the season's. The big game is not among them. It knows this TV only, not other families.
- **No row under the box.** The down arrow leads to all the games, in the same rows and tiles as before (0288).
- **Gone from Home:** Surprise me, the Family challenge tile, the Continue playing tag and the Favorites tile. Favorites is still the last row and in the side menu.

## Consequences
- The Family challenge has no place on screen for now. Rounds still count toward it and finishing it still boosts Cubo's level.
- The big covers are drawn at the big tile's new, taller shape (`BIG` in `app/tools/cover-pictures.html`), and only for the games that can have it (`BIG_GAMES`), so the app stays inside its size budget.

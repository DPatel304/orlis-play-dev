# 0150: A bento row on the seasonal Home
Status: Accepted
Date: 2026-12-13
## Context
With Home on the season's land (0149) in place, the owner asked for the bento row from the earlier mock-up (look 9, version A): "Do it", kept calm.
## Decision
- While a season is on, Home has one more row right under Play, with no title: a row of wider tiles, each a way in (`ui/home-model.js` `waysItems`, `clean-home.css` `.bento`).
  - The season's games (two tiles wide): the season's land, "Winter games" and how many, and the first few covers small. It opens All games, where the season's games now come first as their own section.
  - All games (one and a half wide). It moves here from the end of Play, so it is not shown twice.
  - The gifts left to open, while any is (one wide): it goes up to the gifts row.
  - Make a game (one and a half wide), for a player who may make games (0098). The Made by us row keeps its slots.
- The season's games are a short hand-picked list for each season in `ui/season-games.js`; only the family's games show, so games still in LABS appear once they reach Home. A season with none of the family's games has no season tile.
- Season off: no row, and Home is exactly as before (0149). Discover is unchanged.
## Consequences
The season has a place to lead to, not only a backdrop. The lists are small while the library is small; the owner can change them at any time. Tests run with the season off unless a test holds one, so the page tests keep describing the plain Home.
## Replaces
Nothing; adds to 0149 and 0098 (a row under Play while a season is on).

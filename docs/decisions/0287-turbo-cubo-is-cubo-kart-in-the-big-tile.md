# 0287: Turbo Cubo is called Cubo Kart, and has Home's large tile
Status: Accepted (owner, 2026-12-29)
Date: 2026-12-29

## Context
The owner: "Is turbo cubo the kart game? How about changing the name to cubo kart and then that can be the game in the large tile on the home page."

## Decision
- The game's name is **Cubo Kart** everywhere a player sees it. Its id stays `turbo-cubo`, so nobody's plays or hearts are lost, and so do its folder and older records.
- It has the large tile in Home's box in every season (`BIG_PICK` in `app/src/ui/season-games.js`), also when it is the game last played. The season's Featured games come after it, so in winter Pop Party moves to the smaller tile.

## Consequences
- Another game gets the large tile by changing `BIG_PICK`; `null` gives it back to the season's first Featured game.

# 0301: Home shows 500 games as short rows, and See all opens a whole group
Status: Accepted (owner, 2026-12-30; replaces the All games page of 0098, amends 0101, 0288, 0289)
Date: 2026-12-30

## Context
Games will come from the server, and the owner wants to see all of them on Home: "Users would be able to see all 500 on their home UI, but when they select a game, it downloads in real time while it is loading."
With 500 games each row under Home was about 156 games long, and one press of Down took half a second on a slow TV. Of two filmed ways, short rows or one big wall of games, the owner picked "Short rows with See all".

## Decision
- **Each row holds at most ten games**, first the ones no row above has shown. When its group has more, the last tile says "See all" and how many.
- **See all opens the wall** (`app/src/ui/game-wall.js`): that group alone, six across. Holding Up or Down goes faster, a controller's L and R move four lines, and Up from the first line or Back goes Home to the same tile.
- **The rows are** Favorites (first now; it was last, too far down under this many rows), the four moods, the kinds of game, the worlds, then A to Z with every game. A to Z shows a big letter while it is held.
- **Every game has one kind**: dance, race, sport, jump, pop, build or adventure (`KINDS` in `app/src/ui/moods.js`, `kind` in the game's `orlis.json`). A kind gets a row only once it has five games the rows above have not shown, so a small library keeps the rows it had.
- **The side menu** opens a group's wall when its row has See all, else goes to the row.
- **A family's own games look the same whether or not they are on this TV.** Only a game from another family has a download mark.
- **Only what is near the lit tile is on the page**, in the rows and on the wall.

## Consequences
- The All games page, with its mood buttons and sections, is gone.
- With 500 games, moving costs about the same as with today's. This was measured in a browser slowed four times, not on a real TV.

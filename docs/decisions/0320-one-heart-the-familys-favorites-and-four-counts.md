# 0320: One heart, the family's favorites on Home, and four counts a game
Status: Accepted (owner, 2027-01-02); amends 0202, 0289, 0290 and 0303
Date: 2027-01-02

## Context
The owner wants to know which games do well, and a Trending section on Home: "how do you propose we handle things like 'likes' 'favorites' and number of players ... I'd prefer simpler and less." Trending needs many families,
and sending numbers waits for a lawyer's check on children's privacy. He said yes to the part that stays on the TV. Hearts, a play count and a Trending title (this TV's own games under it) were already there.

## Decision
- **One heart is both like and favorite.** It is back on the end screen as a small heart with no words beside Home (0202 took "Love it" off), for a hand, the remote, a controller or a click. On a Home tile a click, the remote's
  Menu key or a controller's X does it.
- **The Favorites row is the hearted games**, and only those.
- **Home's box is titled "Your family's favorites"** until there is a real Trending. After Cubo Kart's big spot: up to eight hearted and most played games, then new games, the owner's picks, and the season's.
  With fewer than three favorites it says "Games to try".
- **Four counts a game:** started (GO), finished (reached its results), Play again, and the heart. Totals in the TV's own storage (`services/game-counts.js`). The owner's page is Settings > Testing > Game counts.

## Consequences
- These counts are sent nowhere. `gameCounts()` is the whole of what anonymous totals would hold, if they are ever sent.
- What already goes to the family's own Orlis Server (rounds and hearts, `docs/privacy-plays.md`) is unchanged.
- The owner's playtest picks no longer lead Home's box once the family has favorites.

# 0171: A game can open games (Cubo's Board Game)
Status: Accepted
Date: 2026-12-14
## Context
The owner asked for "a mario party style board game and within that board game you play mini games already created", featured on Home once promoted. Cubo's Board Game
(LABS, docs/cubo-board/README.md) needs the shell to play one of the family's games in the middle of it and come back. Until now only Create could send a game back
somewhere other than Home (`game.back`).
## Decision
- A game whose metadata says `opensGames: true` gets the list of games it may open from the shell (`create(n, { games })`: Home's games that need no phones, are not
  stories and have a clock; never itself or another game that opens games).
- Its round ends (`over`) with `inst.next = { id }`. The shell then opens that game as a normal round of its own: How to play, Ready Set GO, its 90 seconds, its results.
- The opened game's results go back to the board (`board.gameDone({ kids, winner })`), and its results stage says "Back to the board" (`game.backLabel`). That way back
  comes back to the board the Play-again way (no How to play), after `board.comeBack()`; the board keeps its own state meanwhile, so a play can span many rounds.
- A game opened this way is not counted in the week's numbers (as a game from Create is not).
## Consequences
- The board game is one game made of rounds; the owner can still leave to Home from any results stage.
- The shell change is small and in one place (`gamesForBoard`, `openFromBoard` in app/src/main.js); other games are untouched.

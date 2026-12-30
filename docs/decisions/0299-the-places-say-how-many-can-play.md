# 0299: The places to join say how many can play
Status: Accepted (owner, 2026-12-30); amends 0200 and 0285
Date: 2026-12-30

## Context
The owner: "Remove the 1-4 player label. Instead, we will show how many players each game is on the 'raise hands to play' screen. If it's a two player game, then we only show two cubos who are able to join."

## Decision
- The loading screen has no "1-4 players" label under Cubo.
- "Hands up to play!" shows one grey Cubo for each child who can join: as many as the game's `maxPlayers` (four when it says nothing, and never more than the TV can seat).

## Consequences
- A game for fewer than four must say so with `maxPlayers` (and `minPlayers` when it needs more than one). Today every game is for 1 to 4.
- Home and All games still show the number of players beside a game's name.

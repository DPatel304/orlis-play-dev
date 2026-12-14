# 0162: The goal bar stands up on the right side, in the middle, and is plain
Status: Accepted
Date: 2026-12-14

## Context
The goal bar (the progress bar) lay across the top middle (8,0,4,1) with three stars on it, and the hint words sat under it. The owner did not
like it there: "I don't like the progress bar. Should it move to the right side for all games and it can be vertical?" Mock-ups in five games
with 1 and 4 children (`/mnt/project-files/orlis/progress-rail/`) showed it standing up on the right side, mirroring the move card on the left
(0159). The owner: "I like it, but I don't like the stars being a part of it. Can we make it look more plain and generic?", and of Rapid Riders'
raft: "I do like the custom one for river raft, so keep it plain generally, but also customize it when it makes sense." The five games that
show a goal bar keep it ("All of those are good actually").

## Decision
- **One spot:** the goal bar stands up on the right side, in the middle from top to bottom: column 19, rows 3 to 7 (`SLOTS.goal = [19, 3, 1, 5]`),
  in every game and for any number of players. It fills from the bottom; full is the goal.
- **Plain:** paper, a track and a gold fill. No stars and no icon.
- **Its own kind where it makes sense:** a game may ask for a bar of its own in the same spot. Rapid Riders keeps its river and raft, standing up:
  the river runs up, the finish flag is at the top, the raft climbs (`goal: { fill, journey: 'raft' }`).
- **A right meter** (Tumble Town's winding meter) uses the same spot and size. A game with both a goal and a right meter gets the meter beside
  the goal bar (column 18).
- **The hint words** move up to the top row, in the middle (`SLOTS.words = [6, 0, 8, 1]`).
- The right side, in the middle, joins the shell's areas while a game has a goal bar, so things to touch keep clear of it (`hudZones`,
  the Create engine). Games that show no goal bar today still show none.

## Consequences
- With four children, the child on the far right can reach a hand under the bar, as the leftmost can under the move card.
- Games made in Create get the same spot (the creator kit is rebuilt).
- The three stars on the results stage are unchanged: they still come from the game's goal.

## Replaces
- The goal dock's place (8,0,4,1) and its three stars in 0034, and the hint words' place under it. The rest of 0034 stands.

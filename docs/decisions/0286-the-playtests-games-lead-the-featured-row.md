# 0286: The Wednesday playtest's games lead Home's featured row
Status: Accepted (owner, 2026-12-29)
Date: 2026-12-29

## Context
The owner plays with friends on 2026-12-30. The 11 games for it are on Home (0284), but spread over the rows. The owner: "Let's change the featured row to include the games for Wednesday."

## Decision
The row under Home's box leads with a hand-picked list (`ROW_PICKS` in `app/src/ui/season-games.js`), right after Continue playing and whatever the season: Pop Party, Robot Rope, Telephone Dance, Two-Headed Cubo and
Turbo Cubo in playing order, then Cubo in the Crowd, Museum Heist on Skates, Cosmic Cubo, Crumbs, Sandcastle Guard and Glow Beats. A pick stays in the row when the box shows it too. New games and the family's own come after.

## Consequences
- After the playtest the list can be changed, or emptied to give the row back to the family's own games.

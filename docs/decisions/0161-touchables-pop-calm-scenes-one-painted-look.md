# 0161: One painted look: things kids touch pop, scenery stays calm, painted pieces have no ink edge
Status: Accepted
Date: 2026-12-14
## Context
The owner wants the Base and Spring art finished before any new games: "Cohesiveness and consistency are the name of the game here. This means
across different themes and also between 2d and 3d." A review of the look found four gaps: painted scenery next to flat vector props, covers
that vary, things to touch that blend into the calm backgrounds, and a few busy scenes (Tiny Dash's room). The owner saw mock-ups and said
"Things kids touch: yes" and "Calmer tiny dash: yes". For the fruit with faces and heavy outlines he chose "Repaint in the new look".
## Decision
- **One painted look for every piece:** soft shading, one highlight, no heavy dark ink edge and no face on things (the 24 play pieces, 0157,
  are the reference). The strawberry, pear and apple are repainted to match. This amends 0041's thin ink edge on touchables for painted
  pieces. Code-drawn pieces keep their thin ink edge until they are painted.
- **Things kids touch pop:** a piece a child catches, hits or aims at gets a soft warm glow behind it, a soft shadow under it, and slightly
  richer colours (`drawPop`, `popBehind` in the 2D kit, `ui/touch-pop.js`). Base pieces in the catch, hit and goal groups pop when a theme
  places them. Scenery never pops.
- **Busy scenes calm down:** the far scenery behind the play sits softer and paler, so the track, the obstacles, the players and the things to
  touch read first on a TV. Tiny Dash's room is the first.
## Consequences
Games take the pop when they are next worked on (Apple Catch and Save the Harvest first). The cover titles are decided separately.
## Replaces
Amends 0041 (the thin ink edge on touchables, for painted pieces). Builds on 0157 and 0158.

# 0174: Home's and All games' tiles show each cover close up on its hero
Status: Accepted
Date: 2026-12-15
## Context
The owner (2026-12-15): "The green on all the tiles is starting to look too similar." Many covers share the Spring and Summer meadow: the bottom third of most
tiles was the same green grass and row of trees. From four mock-ups on the real covers (a colour card per game, each game its own ground, a time of day each,
the hero close up; `orlis/tile-covers/` in the project files) he picked the close-up.
## Decision
- A square tile (Home, All games) shows its cover cut close on the game's own subject: the bear in its cave, the whale, the raft, the beach ball. Each game with
  cover art has its square in `CLOSE` (covers.js, `closeOf(id)`: [x, y, size] of the whole square cover). The art is drawn bigger first and cut, so it stays sharp.
- A pop-out piece that is also in the cover (0100's `vacate`) is tucked where it sits in the close-up (`closePose`), so the lit tile still lines up.
- The wide hero and banners keep the whole scene. A game with no cover art of its own (Store, made, shot-based) shows its whole picture.
## Consequences
- A new game's cover needs a `CLOSE` entry for its tile; without one its tile shows the whole cover, as before.

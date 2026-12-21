# 0200: One start screen: the game's name and how many play are on How to play
Status: Accepted (owner, 2026-12-21)
Date: 2026-12-21
## Context
Starting a game showed two screens before play: the Orlis backdrop with the game's name and "1-4 players" in its middle (2026-12-15), then How to play.
The owner: "When I start a game, there is an extra screen which says 'Keep it up' 1-4 players. That information needs to be on the loading screen.
Also, the keep it up loading screen said 'work together' which feels redundant. I want loading screens to be informative, but not too busy."
He was shown four layouts (project files `orlis/loading-screen/`); B, the big title, is built.
## Decision
- The launch backdrop is the plain Orlis backdrop again (the logo only): no name, no players. It is only the moment the game loads.
- How to play (0194) shows, top to bottom: the game's name, big, in the hint line's white-with-ink-edge lettering; how many play
  ("1–4 players", "2 players", "1 player"; none for a story) in a white pill with the people icon under it (a game with steps, 0197,
  has its step dots at the end of this pill); Cubo doing the move, a little smaller (450 high); the hint line; the children along the bottom.
- A team game no longer gets "Work together!" as its how-you-win line: the hint already says what to do together. Other kinds of round keep
  theirs, and a game that sets its own goal keeps it.
## Consequences
- One screen tells the family what the game is, who can play and what to do.
- `home-model.js` `launchInfo` is replaced by `playersLine`; `launch.begin()` takes no `info`.
## Replaces
The 2026-12-15 name-and-players card on the launch backdrop; amends 0194 (the name pill at the top, "Work together!").

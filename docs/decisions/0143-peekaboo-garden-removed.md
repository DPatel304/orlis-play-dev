# 0143: Peekaboo Garden is removed
Status: Accepted
Date: 2026-12-12

## Context
Peekaboo Garden (one hider on a phone, camera seekers on the TV) was built as the first 3D game (0015, 0031) and then
kept out of the beta, hidden from Home with its code kept (0072). Dharmesh asked for it to go (2026-12-12, "delete the
peekaboo garden game please").

## Decision
- Peekaboo Garden is deleted: its game module and 3D world (`app/src/games/peekaboo*`), its tablet program
  (`app/pads/peekaboo/`), its tests and test rigs, its preview scripts, its specs and design pages, and its screenshots.
- The pad page no longer lends `kit.garden`. The pad system itself (hub, join card, session, pad lab fixture) stays,
  so a later phone game can use it.
- The painted tree stays in the Create library; it is no longer listed on the asset review page, which only lists
  pieces a game uses.

## Consequences
No listed game uses phones now. The pad tests keep running against the pad lab and a made-up one-phone game.
The records that describe Peekaboo Garden (0015, 0026, 0031, 0039, 0072, 0119) stay as history.

## Replaces
Amends 0072 (code kept): the code is gone.

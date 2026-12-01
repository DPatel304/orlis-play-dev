# 0081: Downloaded games update themselves when the app starts
Status: Accepted (2026-12-01)
Date: 2026-12-01

## Context
Games downloaded from the Store (the Library) only updated when someone pressed "Update" on a tile in Discover. An old download could keep playing long after a newer version was out (the owner saw an old Pop Party for this reason, though that case was an old download of a game now built in; it is fixed separately, and built-in games always win).

## Decision
- **When Orlis Play starts and can reach the server,** it compares every downloaded game with the Store's list. Any game with a newer version is downloaded and checked in the background, then replaces the old copy. Nobody has to press anything.
- **The old copy stays until the new one is fully downloaded and checked.** If the download fails, or the new version needs a newer Orlis Play, the old copy keeps playing and the app tries again next time.
- **A game being played is never swapped mid-round.** The new version is used from the next round.
- **Offline, nothing changes:** installed games play as they are (0007).
- **Built-in games are never replaced by downloads.**
- Discover's "Update" tiles remain only for a game whose automatic update failed.

## Consequences
- Families always play the newest version the owner approved, so fixes reach them without asking.
- A small download can happen at start. It runs in the background and never blocks Home.

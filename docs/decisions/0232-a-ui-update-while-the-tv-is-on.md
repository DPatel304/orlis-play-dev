# 0232: A UI update reaches a TV that is already on, when Home is idle
Status: Accepted (Claude's pick, 2026-12-24, told to the owner; easy to change)
Date: 2026-12-24
## Context
The update audit (0231): the app looked for its own update only as it started, so a TV left on kept the old Home, and game updates packed for a newer kit waited too. An update found late, just after the
start, went the other way: it restarted the app the moment someone reached Home.
## Decision
1. Once Home, All games, Discover or Who's playing has been left alone for 10 minutes (no remote, keyboard or mouse), Orlis Play looks for an update, at most every 30 minutes, and restarts on it
   (`app/src/ui/idle-updates.js`). One found late as the app started waits for the same idle moment.
2. That restart is quiet: no intro, straight to Who's playing.
3. Never in a game, in Create, while signing in, or when another window is in front.
4. A version that fails to go in is not tried again until the next start.
## Consequences
- A build that changes the app program itself still shows the small "Updating" window while its installer runs.
- The start of the app and Settings > Check for updates work as before.
## Replaces
Amends 0231's table: the app update also arrives while the TV is on and idle.

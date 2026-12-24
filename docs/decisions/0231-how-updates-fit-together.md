# 0231: How updates fit together, and never backwards
Status: Accepted
Date: 2026-12-24
## Context
The owner (2026-12-23): "I want the whole update process to make sense on the server side and client side. Meaning it should make sense when I update the UI and also when games are added or updated". An audit
followed each kind of change from its merge to the TV and found cases where the newest version did not win.
## How a change reaches the TV
| Change | Travels by | When the TV has it |
|---|---|---|
| Home, menus, the kit, shared art, a LABS game | the app update (0223) | the next time Orlis Play starts |
| A game on Home, added or changed | the games feed, through the family's server (0187) | minutes, no restart; if the shared kit changed since the TV's app was built, the next app start |
| A game removed, or moved back to LABS | the same | minutes for a feed copy; the next app start for the copy built in |
| The server | its own update (0223) | within the hour, once nobody has used it for 2 minutes |
Every game on Home is also built into the app, so every merge that touches a game makes an app build too.
## Decision
1. **A TV left on does not count as someone using the server.** Its held request (`GET .../wait`, asked again every 45 s) kept the server from ever being quiet, so neither its update nor its daily backup could
   run while Orlis Play was open.
2. **The server looks for its own update every hour**, not every six, so the app and the server stay close.
3. **A game never goes back to an older copy.** When the feed's newest copy needs the next app update (another kit library), the copy already playing stays; before, the older built-in game came back. And a feed copy
   packed before the app's own code was merged never replaces the built-in game (`at` in the app's build notes; feed versions are merge times too).
4. **A game the signed list no longer names leaves the server's Store.** Before, its last copy stayed for good, and once the app stopped carrying the game it came back on Home as a new one. An empty list removes nothing.
5. **Choo Choo Crew is built into the Windows app** like every other game. It was left out as a try-out of Store games (2026-12-11), so a TV with no server had no such game.
6. **Updates come from the repository's real address.** The app and the server still asked for its old name, which works only while nobody makes a repository with that name.
7. The management page's Settings say when the server last looked at the games feed, and what went wrong.
## Consequences
- The address is in the app's Rust side, so this one app update is a whole installer.
- A new game that uses something new in the kit can still arrive before the app that has it. If it fails it returns Home, and the next app update puts it right.
- Rolling the TV back to `stable` rolls back the app, not the games feed, and the next merge builds a newer beta over it. A release branch before launch (0139) settles both.
## Replaces
Amends 0187 (a kit change no longer brings the older built-in copies back) and the "every few hours" of the server's updates.

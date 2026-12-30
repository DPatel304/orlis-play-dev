# 0304: Shared songs, pictures and models come with Orlis Play; a game downloads only its own
Status: Accepted (owner, 2026-12-30); amends 0300
Date: 2026-12-30

## Context
The owner: "since we are reusing assets across games, let's make sure we are taking advantage of that optimization". 0300 put each game's code in its own download, but every song, painted picture and 3D model was still in the app. Packed inside each game, a picture that ten games draw would be downloaded and kept ten times. The owner then settled where the shared ones live: "I think the shared assets should be downloaded with Orlis play itself".

## Decision
- **The shared ones come with Orlis Play**: those its own screens and Create use, and those two games or more use (`app/kit/download-build.mjs`). The clean-up of old games never touches them.
- **A game's download brings only what no other game uses.** An app built with `ORLIS_GAMES=download` leaves those out, with Home's games: 25 MB instead of 35 MB.
- **A game that needs a shared one the installed app does not have yet downloads just that file**, so a new game never waits for an app update. Shared ones that changed come with the next app update; until then the app's own are used.
- **Each song, picture and 3D model is a file of its own, named by its content**: published once, passed on once by the family's server, and kept once on a device, however many games use it.
- **The signed list says which files each game uses** (`app/kit/game-files.mjs` reads it from the game's code as packed; nobody keeps a list by hand). Picking a game downloads only the files the device does not have yet.
- **A file is deleted from a device only when no game kept there uses it** (the rules of 0300). The feed and the server drop files that no listed game uses.

## Consequences
- The shared ones have a size limit of their own, 13 MB (`sharedFilesMB` in `app/budget.json`, checked by the app tests), so their growth is noticed.
- A name the game puts together as it runs is found by its first part (`'spring-' + k`), so a picture's name in code must be written whole or start with such a part. `node tools/every-game.mjs --packed` with `ORLIS_GAMES=download` plays every game this way.
- The family's server only hands these files to families that get games from the feed (0262).
- **Covers and moving previews** work the same way: those of the games an app was built with come with it, and a newer game's come with the signed list, before the game is on Home, so it is there whole. They go when the game leaves the list. At 500 games all of them come to some 60 MB; before then an app is to bring only some, and the rest come this way.

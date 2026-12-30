# 0304: Songs, pictures and models that games share are stored once
Status: Accepted (owner, 2026-12-30); amends 0300
Date: 2026-12-30

## Context
The owner: "since we are reusing assets across games, let's make sure we are taking advantage of that optimization". 0300 put each game's code in its own download, but every song, painted picture and 3D model was still in the app. Packed inside each game, a picture that ten games draw would be downloaded and kept ten times.

## Decision
- **Each song, picture and 3D model is a file of its own, named by its content.** The games feed publishes it once, the family's server passes it on once, and a device keeps it once, however many games use it.
- **The signed list says which files each game uses** (`app/kit/game-files.mjs` reads it from the game's code as packed; nobody keeps a list by hand). Picking a game downloads only the files the device does not have yet.
- **A changed picture is a new file**, so an old game keeps the one it was made with until its own update is in.
- **A file is deleted from a device only when no game kept there uses it** (the rules of 0300). The feed and the server drop files that no listed game uses.
- **An app whose games are downloaded** (`ORLIS_GAMES=download`) leaves out the files that only those games use (`app/kit/download-build.mjs`): the app is 18 MB instead of 35 MB. It keeps those its own screens, Create and the two starter games draw with.

## Consequences
- A name the game puts together as it runs is found by its first part (`'spring-' + k`), so a picture's name in code must be written whole or start with such a part. `node tools/every-game.mjs --packed` with `ORLIS_GAMES=download` plays every game this way.
- The family's server only hands these files to families that get games from the feed (0262).
- Covers and moving previews are still in the app; they follow.

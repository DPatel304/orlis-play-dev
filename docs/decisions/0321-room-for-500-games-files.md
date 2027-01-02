# 0321: Room for 500 games' files
Status: Accepted (Claude, 2027-01-02, for the owner's 500-game goal: "Users would be able to see all 500 on their home UI, but when they select a game, it downloads in real time"); amends 0304
Date: 2027-01-02

## Context
Trying the code with 500 stand-in games showed that Home and the build hold up, but the files do not. GitHub takes 1000 files in the place the games are published, and 617 were used. And every game's cover pictures and
moving preview came with the app: some 120 KB a game, so 60 MB at 500.

## Decision
- **The app brings each game's tile picture (20 KB), so Home is whole from the first second, also with no server.** The wide scene comes when the game is picked, and the moving preview the first time its tile stays lit for a
  second; both are then kept. Until then a game's tile stands in for its scene. The starters and the test games bring everything, as does the full app (`ORLIS_GAMES` unset).
- **A game newer than the app needs only its tile to be on Home.**
- **Published files spread out.** Once "games" on GitHub holds 900 files, a new one goes to one of 16 more releases, `games-0` to `games-f`, by its name's hash. The server looks in "games" first, then there, so nothing that is
  published already moves, and there is room for some 16,000 files.

## Consequences
- The downloading app is 22 MB instead of 25 MB today, and about 31 MB at 500 games instead of 75 MB or more, before new shared art (13 MB limit, 0304).
- With no server in reach, a game not picked before has no moving preview, and its tile is shown where its scene would be.

## Replaces
In 0304: "those of the games an app was built with come with it".

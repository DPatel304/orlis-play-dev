# 0140: Games live apart from the platform: one public kit, older kits keep running, a folder per game
Status: Accepted
Date: 2026-12-11

## Context
The owner wants Orlis Play to be the platform and the Store, and wants other people to make games for it later, as on
Roblox. Today about 30 games sit in one flat folder (`app/src/games/`) and reach into 61 of the app's own modules
(tracking, ui, the kits, audio). Downloaded games run only if built for exactly the app's kit, so any kit change would
break every published game. Separate repos per game were weighed and put off: while the kit changes almost daily, every
kit change would become a release into every game repo.

## Decision
- **One repo, a folder per game.** Each game moves into its own folder with its art, tests and notes, LABS games first.
  Home games move one per PR, each with the owner's OK.
- **One public kit.** The kit (`app/kit/`, the `Orlis` API creator games already use) is the only thing a game may use
  from the platform. Our own games are built against it too, so it stays honest. A check reports any game that reaches
  into `app/src/` (warn-only at first, blocking once every game has moved).
- **Older kits keep running.** The app and the server take a game built for their kit or an older one, back to
  `MIN_KIT` (`app/src/kit.js`, `server/src/submissions.js`). Kit parts are deprecated, not removed; a real break is a new
  kit number and the old one keeps running. Raising `MIN_KIT` drops old games and is the owner's call.
- Kit parts stay bundled into each `.orlis`, so an approved game looks the same on the TV as on the day it was approved.
- Outside creators never need this repo: they use the kit and the `orlis` command and submit `.orlis` files.
- Games may move to their own repos later, once the kit settles, using the kit as a versioned package.

Plan and steps: "Orlis Play: separating games from the platform" (the owner's plan doc, 2026-12-11).

## Consequences
Shared code a game needs must be added to the kit before the game can move. Each kit change must keep older games
working. Discover submissions for everyone (0008 Phase 2) still need an approval queue before outside creators arrive.

## Replaces
Nothing. Builds on 0008 (publishing), 0081 (Store games update at launch) and 0090 (only our own games).

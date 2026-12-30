# 0300: A game downloads when it is picked, and stays on the TV
Status: Accepted (owner, 2026-12-30); replaces most of 0187's TV side and 0190; amends 0081 and 0090
Date: 2026-12-30

## Context
The owner: "Games would live on the server or marketplace. Users would be able to see all 500 on their home UI, but when they select a game, it downloads in real time while it is loading", and "once a user downloads a game once, it stays stored locally so it's easier to play again". Games, Home and the kit should change without waiting on or breaking each other. Until now every Home game was built into the app, and an updated one played from the feed only while the app had the very same kit library, so any kit change held updated games back until the next app update. A feed copy also ran in the sandbox, which does not pass on everything a game of ours can do (its own results, its phones, its songs).

## Decision
- **Home lists every game from one signed list.** `games.json` (0187) now holds all Home shows of a game: its catalogue entry. The family's server passes the list on as it was signed (`GET /api/own-games`); only to the families that get games from the feed (0262).
- **Picking a game downloads it**, behind the loading window ("Getting Leaf Pile… 40%"). It is kept on the PC and plays from there from then on, with no server and no internet.
- **A game carries the kit parts it was made with** (5 to 131 KB each). It asks the app only for the live ones, those that hold what is happening now: the players, the sound, who is who, the open pictures, three.js (`app/kit/live.mjs`). So a kit change never holds a game back, and never alters a game already out.
- **Our own games play in the page**, exactly as built in, not in the sandbox. So the TV takes only a list signed with Orlis Play's update key (checked by the app's Rust side) and only a file whose hash is on it. Everyone else's games stay in the sandbox (0090).
- **A newer version** of a game kept on the PC comes in the background, and plays from the next round on. A game not kept is not fetched.
- **When something goes wrong:** a download that breaks off is tried three times, then Home is back with a line saying why. With the server out of reach, a game never played says so.
- **Old games are cleared out** (the owner: "if their local storage exceeds a certain number AND a game hasn't been played in 6 months, then we delete the local copy. They can always redownload it again"). Both must be true. The number goes by each device's own disk, since no box is chosen yet: 2% of its size, and no more than a tenth of what is free (counting what the games already take); 250 MB if the disk does not say (`mayTake` in `own-games.js`). All 500 games come to some 450 MB with music and pictures, so a device with 5 GB free deletes none. The one played longest ago goes first, and only as many as it takes. Only its files go, never its best scores, and only if it can be downloaded again. Games made in Create and other families' games are not touched.
- **When the PC's disk itself is full**, the game played longest ago makes room for the new one, even if it was played recently (the owner said yes, 2026-12-30). With no room at all the new game plays, but is not kept.
- A game that is still built into the app plays from there unless the listed one is newer and different. In development the games in your own folder always play.

## Consequences
- Taking a live part's name away breaks games already out, so names are only added there, as in the kit.
- A game that needs a live name the app does not have yet says "This game needs the newest Orlis Play".
- Home's games can now leave the app itself: a build with `ORLIS_GAMES=download` keeps only Pop Party and Sky Painter, which play before anyone is signed in. The builds other families get keep every game until approved versions have a way to reach them (0262).
- Each game's music and pictures are still in the app; they move into its download next.

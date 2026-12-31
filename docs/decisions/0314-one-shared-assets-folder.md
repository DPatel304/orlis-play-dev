# 0314: One shared assets folder; a game's folder holds only what is its own
Status: Accepted (owner, 2026-12-30)
Date: 2026-12-30
## Context
The owner: "there needs to be a shared assets folder which houses this stuff for all games, and then each game will reference these shared assets but each games folder should be much smaller and
handle things more specific to the game (like game mechanics?)". Every picture, model and song was already used by name, but one game's own files sat among everyone's, in two places
(`src/art`, `src/audio`), and nothing noticed a copy, a file nobody used, or a change to one picture that altered ten games.
## Decision
- **`app/src/assets/` is the one shared folder**: `pictures`, `models`, `songs`, `cues`, `voice`, `hits`. A file is there because two or more games, the toolbox or the UI use it.
- **What one game alone uses is in its folder** (`app/src/games/<id>/`): `art/` (pictures and models), `song.ogg`, `clip.webm` and its covers, beside its rules. LABS games count. The day a second game wants one, it moves to the shared folder; its name stays, so no code changes.
- **Names, not files:** a game asks for a slot or a song by name (`drawPic(c, 'autumn-tree')`, `model('base-kart')`, `songFor(id)`) and never knows the folder. One name is one file in the whole app.
- **A shared file is not changed in place for one game's sake: a different look is a new file with a new name.** Changing one for every game (smaller, repainted) is its own pull request and says `Shared on purpose: <why>`.
- **The checks hold it** (`app/test/shared-assets.test.mjs`, `tools/touches.mjs --one-thing`): no file twice, no name twice, one game's art in its folder, shared art shared, no unannounced edit of a shared file. `node tools/asset-use.mjs [game]` says who uses what.
## Consequences
- A theme's song is shared even when it began as one game's (Leaf Pile's, Sky Painter's), and so is one another game's song picker offers.
- A picture the toolbox names is shared, because any game may draw it.
- Ten pictures nothing used are gone (git has them).
- A game's own art and song count toward what a TV downloads for it (`download` and `song` in `app/budget.json`). Its covers and clip, which come with the app, have a limit of 300 KB.
## Replaces
Nothing. Builds on 0151 (art shared, never copied), 0300 and 0311.

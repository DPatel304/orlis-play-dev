---
name: new-orlis-game
description: Use whenever you design, mock up, build or rework an Orlis game (a new built-in or LABS game, a new game type, or a big change to how a game plays). Holds the owner's standing rules and the steps from an idea to LABS.
---

# Making an Orlis game

The owner's rules for every new game, and the order to work in. The how-to is in the docs
linked below; this page is the rulebook. If a request conflicts with a rule here, stop and
ask the owner before building. A rule changes only by a new decision record.

## Read first (keep the start small: every page read here is carried by every later turn)
- This page is the rules card: the rules below are the ones a game needs. Do not read
  `docs/decisions/CURRENT.md` (about 54 KB) or `BACKLOG.md` whole; search them for the topic
  you need (`grep -n "<word>" docs/decisions/CURRENT.md`) and open the record it points to.
- `docs/not-building.md` (short): read it.
- `docs/art-bible.md` (short): what a new game looks like. Read it before choosing a theme or drawing a still.
- `docs/fun-guide.md` (short): what makes people laugh and play again, the score sheet, and how to try an idea rough. Read it before the brief.
- `docs/owner-taste.md` (short): what the owner has sent back and what he likes, in his words. Read it before the brief.
- `docs/kit-words.md` (26 KB) in parts: every piece, scene, move card, sound and colour the kit has, by name.
  `grep -n "^#" docs/kit-words.md`, then read "Pictures: the asset library" and the sections you need, or grep for a
  piece. Pick from it first; open `src/games/assets/` only to change or add an asset.
- `docs/game-recipe.md` only in parts: part 2 (the Game Brief) for the brief, the timeline
  format in part 4 for the pacing check, and your game type's section. Find them with
  `grep -n "^#" docs/game-recipe.md`. Where it still says 3:00 rounds or rests, 0115 wins:
  every round is 90 s.
- One recent game's README as the model, not several: `docs/apple-catch/README.md`, from "The Game Brief" to
  "Not checked yet" only (about 5 KB of its 13).
- `app/tools/README.md`: the tools a game needs. Don't list `app/tools/` (about 260 one-off scripts) or open the
  mock-up scripts of other games.
- Nothing else to start. The start is about 45 KB in all; a thread that reads more should say why.

## The rules (hard)
1. **90-second rounds** for every timed game (0115), with the short-round layers (0079):
   no rests, the first 15 s teach the main move only, the finale is the last 15 s, an
   action every 3-5 s, a surprise every 10-15 s, at most 3 extra moves 30 s apart, never
   more than 3 s of dead air. `node tools/pacing-check.mjs <id>` must pass.
2. **Original ideas only** (0116). A new name, characters, art, music and levels. A genre or
   a mechanic is fine (catching, rafting, racing); a remake of a commercial game or its look
   is not, even renamed. If the idea came from an existing game, say so in the brief and
   say what makes ours different.
3. **Mockups before building.** The Game Brief and 2-3 look stills of the key moments (plus
   a mockup of any new screen), shown to the owner as a private artifact. Build nothing
   until the owner says yes.
4. **LABS first.** A new game goes in `LABS` in `app/src/games/index.js`, never `GAMES` (its id there, a line in
   `SOURCES`, then `node tools/build-catalogue.mjs`, 0199)
   (the owner finds it in Settings > Testing > Test games). It reaches Home only when the
   owner has played it and says so.
5. **No new song unless the owner asks for one** (0116). The game's theme's default song plays
   (set `theme: '<name>'` in the game's metadata, the same name as its theme starter; the songs are
   `THEME_SONGS` in `app/src/audio/songs.js`). When a song
   is asked for: 0080 (original, no artist or show named, made with ElevenLabs Music, built
   with `node tools/build-song.mjs --encode <id>`). Reuse existing sound effects; a new one
   goes in `tools/sfx-levels.mjs`. No spoken cues, never the computer's voice (0082).
6. **Kid-safe and nothing lost** (0013, 0070). Cartoon effects only, nothing frightening.
   A miss costs nothing: a knock is a soft boing, a missed thing floats away happily,
   nobody is out, nobody restarts. No fail screen. No score numbers in play when two or
   more children play (0088).
7. **Body tracking only** (0116). Moves are read from body points (shoulders, hips, wrists,
   knees) with the existing detectors and move cards. No finger or hand-shape detection,
   no hand gestures; reaching and touching with a hand still counts. A whole-body game
   where nothing is touched sets `noHands: true` (0110). The camera picture is never
   shown, kept or sent.
8. **Results show colour only** (0112). The shell's results stage does the ending: the game
   gives `tally()`, `winner()` and, for a team game, `teamTotal()`. Never draw names or an
   ending of your own.
9. **The standard flow and transitions.** The way in, How to play, Ready Set GO (0091,
   0230), the last ten seconds and Finished! (0087) and the results (0088) are the shell's:
   the game does nothing for them. Any screen or overlay change uses `toolbox/transition.js`
   and its two durations (0113). No fades, timings or countdowns of your own.
   The game does give its lesson: `howTo()` with `teach(n)`, a moment for each move, and `needs(seat)`
   for the small Cubo that helps; no move cards (0298, `docs/game-recipe.md`).
10. **The Orlis look.** One kit (2D in Phase 1, 0074/0076); reuse the Orlis set first;
    the HUD is the shell's, by the short rules at the top of `app/src/games/UI-STANDARD.md` (0215);
    palette colours by name; player colours only for players, things in the four object
    colours (0078, 0111); hints and big moments as 0092; a game's name has no "!".
    A 3D game uses the bright 3D look (0130): colours at full strength through `strong(name)` from
    `kit3d/look.js` (no pastel wash), the kit's `LOOK.light` levels (more sun, less flat fill).
11. **Nothing on the not-building list**, ever (`docs/not-building.md`).
12. **Theme starter, existing pieces only** (0146, 0147). Every new game starts from a theme and a
    camera view: `startTheme(name, view)` from `kit2d` ('side', 'top', '25d') or `startTheme3D(name,
    { pic })` from `kit3d`. It gives the whole background, the palette names and the theme's pieces
    to stamp (`themePieces()` lists them all). Use existing pieces only, recolored, resized or flipped in code
    where that helps ("Check what we have first" in `docs/art-bible.md`). **New art (a new piece or a
    new theme) only when the owner explicitly asks for it**; if the game seems to need one, say so on
    the intake card and wait. Backgrounds stay very simple: layers of shared pieces, never one
    picture painted for the game. Name the theme in the game's metadata too (`theme: 'spring'`):
    that gives it the theme's song.
13. **Its own folder, shared art** (0140, 0151, 0314). Every new or reworked game lives in
    `app/src/games/<id>/` (`game.js`, `orlis.json`, its tests) and imports only its own files and the
    kit. Art goes the other way: anything another game already draws (pieces, characters, toys, the cube
    kid, the river set) comes from the kit, never copied into the folder. If the art you need sits in
    another game's folder, move it to a shared place (`app/src/toolbox/`, `kit2d/`, `kit3d/`) and export it
    from the kit first. Copying a little code (rules, a round's plan) is fine; copying art is not.
    Files: a picture, model or song that two or more games or the toolbox use is in `app/src/assets/`; what only this game uses is in its
    own `art/` (or `song.ogg`). Look with `node tools/asset-use.mjs` before making one. Never edit a shared file for one game: a different look is a new file, a new name.
14. **Blender or painted, by how much it moves** (0153). A 3D game's art is Blender models (a script in
    `app/tools/blender/`, palette names on the materials, `model(slot)` from `kit/3d.js`, the code shape as the
    fallback; still scenery bakes its light and is drawn unlit). A character or creature that moves a lot (walks,
    turns, many poses) is made in Blender from the start, in 2D too. Everything else in 2D is a painted picture that
    moves with gentle motion, pose swaps or cut-out parts. Never redo backdrops or UI for this.
    **2D first, always (0158):** any new piece is painted in 2D first (ComfyUI on the owner's PC) and the owner picks it;
    a rough layout only starts the painting. The 3D model is then made in Blender to match the picked painting.
    **Another side of a piece (0220):** when a game needs a side that has no picture (the seagull from the front), never draw or guess it. Build the
    piece in Blender to match its painting, check it beside the painting from the same side, turn it, and render it flat as a 2D picture.
    This needs no new yes from the owner; show the comparison with the result. How: `docs/kit-3d.md`, "Another side".
15. **A look sheet before a second version ships** (owner, 2026-12-13). Before a 3D or a 2D version of a character,
    creature or thing ships when the other version exists (or is planned), it gets a row in `app/src/kit3d/look-sheets.js`
    with both versions side by side, and the sheet is made again (`node tools/look-sheets.mjs <sheet>`, pictures in
    `docs/kit3d/look-sheets/`). Colour, shape, face and pose must agree; a mismatch is fixed or written in the row's note and
    shown to the owner. `test/look-sheets.test.mjs` fails for a 3D model with no row.

16. **The art bible and the layout check** (owner, 2026-12-17). A new game looks like Pop Party and Keep It Up: `docs/art-bible.md`
    (side view on a theme's scene, the open middle for things to touch, scenery small at the edges, painted pieces only, never a
    character or creature drawn in code). Before it is shown or lands, `node tools/layout-check.mjs <id>` (in `app/`) passes: no pieces
    stacked or mostly off the screen, nothing to touch under the score chips, clock, badge or move card, at the very edge, piled up or
    covered. A pair overlapped on purpose goes in the game's metadata as `layoutAllow`, with a comment saying why. Never loosen the check's
    numbers to pass a game.

## One-shot mode: the owner asks for a game by voice (owner, 2026-12-17)
The owner may ask for a game in a sentence or two from his phone, by voice, and wants it to arrive finished. Use this mode whenever a
request names a new game without spelling out the details; it replaces the pre-steps and steps 1-2 that follow. **Ask no questions.**
The only stop is the look check.
1. **Start from the closest Orlis game.** Find the existing game nearest to the idea (its move, its kind of round, its type) and build on its
   rules, pacing and code shape (copying a little code is fine, rule 13). Don't clone it too obviously: a different theme or scene, different
   things to touch, its own surprise and finale. Name the base game in the brief.
2. **Existing assets only, always.** Painted pieces from the asset library, the theme's scene, the theme's song and existing sounds. No new
   art, no new song, no new kit piece in this mode, even if the idea seems to want one: pick the closest painted piece (a bear cub for "a
   bear", the bluebird for "a bird") and say so.
3. **Assume everything else; never ask.** Players 1-4 all at once, 90 s, 30 fps, Cubo's outfits, the shell's way in, How to play,
   countdown, results and ramp, the move his words imply (reach if unsure), body tracking only (rule 7), its own folder, shown on Home with
   the New pill when it lands. Pick the name yourself (no "!").
4. **Write the brief and timeline**, run the pacing check until it passes (step 1 below).
5. **Three looks.** Make 3 different looks for it, each from a different fitting theme in the art bible and existing pieces only, drawn by
   the real draw code: one still each at the surprise, on one contact sheet with a Pop Party still beside them. Check each against the art
   bible and the taste log (`docs/owner-taste.md`), and run the layout check on each before showing them.
6. **The look check (the one stop).** One message with the sheet and a decision card (Look A, B, C, or "None of these"), plus the brief in a
   few sentences, short enough to hear read aloud. While he decides, keep building on the look you recommend.
7. **Build to done without stopping:** steps 3-5 below, every check passing, the layout check included. Then it lands (its own PR,
   auto-merge) and the report goes out with the cost card.
Stop outside the look check only for the "Stop and ask" list at the end of this page.

## Before anything: the pre-steps (one short exchange, phone-friendly)
Do these before reading the long docs or building. They take one message from you and one
reply from the owner, and they stop most revision rounds before they start.
1. **Usage note.** Note the start time and ask the owner to note Settings > Usage.
2. **Intake card**, in one message the owner can answer in a few words:
   - the idea in one sentence (yours, from his words);
   - players: 1-4 together, or turns;
   - path: **quick** (kit words only, `docs/kit-words.md`, published with `orlis test`) or
     **full** (its own code and art, LABS). Recommend quick whenever the idea fits the kit's
     words; say what would need the full path;
   - the theme and camera view (for example "Spring, side view"), and the theme pieces you'd stamp;
     any new art the game would need, as a question (it is made only if the owner asks);
   - the parts you'd use, by name from `docs/kit-words.md` (scene, pieces, move card, sounds),
     and anything missing from the kit.
3. **One-paragraph brief.** What the children do, what happens on a touch, the surprise
   halfway, the finale, and how one child alone still wins. The owner says OK or changes it
   (one round). Nothing is built before this OK.
4. Then: quick path, write `game.js` and `orlis.json` in `app/kit/games/<id>/`, `orlis check`,
   a no-picture run on the engine, the cost card. Full path, go on to the steps below (the
   paragraph becomes the Game Brief; mockups as rule 3).

## The steps
1. **Brief.** Write the Game Brief (`game-recipe.md` part 2) at 90 s, with its timeline as
   a JSON file; run `node tools/pacing-check.mjs brief.json` until it passes. Put the funny moment in one sentence and
   the score sheet (`docs/fun-guide.md`) in the brief; for a new kind of game, film a rough trial of that moment first.
2. **Mockups.** Cover art and 2-3 look stills; publish privately; wait for the owner's yes.
   Put any feedback back into the brief.
3. **Build** on its own branch. Start with `node tools/new-game.mjs <id> "<Name>"` in `app/`: it makes the game's own folder (rule 13) with a small game that already
   plays, its lesson, results, cover, tests and write-up connected, and puts it in `LABS`. Then make it yours: mostly data for its game type,
   shared art from the kit, art only this game uses in its own art file, its line, icon, moods and kind (0303) in its `orlis.json` (then `node tools/build-catalogue.mjs`; never in the menu's files), its cover in its own `cover.js` (then `node tools/cover-pictures.mjs <id>`, 0310), registered in `LABS`. A new detector, a
   new move or a new game type is an engine change: ask first.
4. **Check.** All must pass; never skip or loosen a test:
   - `node tools/pacing-check.mjs <id>`;
   - the game's own `app/test/<id>.test.mjs`;
   - the full suites with `npm run test:quiet` in `app/` and in `server/` (dots, and the full
     story only for a failure); while fixing, re-run only the failing file
     (`node --import ./test/harness/register.mjs --test test/<file>.test.mjs` in `app/`);
     re-run the known flaky ones alone before calling them a failure (`docs/handoff-opus.md`);
   - stills at pixel ratio 1 and 2 (`app/tools/round-capture.mjs --dpr 2`, no transform drift);
   - the layout check: `node tools/layout-check.mjs <id>` in `app/` (rule 16);
   - for a 3D game, **the light check** in `docs/kit-3d.md` (`node tools/what-3d-draws.mjs <id>`): flat pictures for what nobody touches, lighter copies, nothing unseen drawn,
     everything ready before play. Done before the owner sees the game, with what was found in the report (owner, 2027-01-02);
   - the playtest rig for 1c, 2m and 4m (how its people play the game goes in `app/tools/playtest/players/<id>.mjs`), and the other games' rig results unchanged;
   - **`docs/before-the-owner-sees-it.md`**: a fresh helper that did not build the game judges its film by that page. Do this before the
     owner is shown anything: the first moment's film, then the whole game. Fix every "no" first; list each "can't tell" in the report.
5. **Write it up** in `docs/<id>/README.md`, in the shape of White Water's: pitch, brief,
   timeline table, how the motion is read, where it is, not checked yet, pictures.
6. **Record it only if it settles something beyond the game** (0116): a new rule, a change
   to a shared system (a game type, detector or shell hook), or replacing a game. Then write
   a new record, update the README index and `CURRENT.md` in the same commit, run
   `node tools/decisions-page.mjs` and republish the owner's decisions page. Otherwise the
   game's README is its record.
7. **Report** to the owner with stills, a full-round video, the rig numbers, 3-5 things to
   try on the TV, and plainly what was not checked (for example, not seen on the real TV).
   End every report that lands a game (and each later round) with the cost card below.

## The cost card (the owner compares games by it)
At the start, note the time and remind the owner to note his Claude usage (Settings > Usage).
Keep a running tally as you work, and end the report with exactly this, in plain words:

```
Cost card: <game name>, round <n>
- Working time: about <minutes> min (<start> to <end>, the owner's time)
- Revision rounds with the owner: <n>
- Pictures viewed: <n> (contact sheets count as one)
- Files and docs read: <n> (the long ones by name, with their size)
- Full test runs: <n>
- Usage: please check Settings > Usage and compare with the start
```
The usage page shows whole percentages only, so a small game may not move it: the counts above
are what compares games.

## Saving tokens (the owner tracks what each game costs)
Every picture a thread opens costs about 1,500-1,800 tokens and stays in the thread for every
later turn; every long log does the same. So:
- **Look at contact sheets, not single stills.** Make all the stills the owner wants, at full
  size, as before; to look at them yourself, put them on one sheet:
  `node tools/contact-sheet.mjs /tmp/sheet.jpg a.png b.png ... [--cols 3]` (one picture of six
  costs about what one still does). Open a single still only to check a detail.
- **Rig numbers first.** Read the playtest rig's numbers (completion for 1c, 2m, 4m, moments
  cleared, false triggers); open its pictures (as a sheet) when a number looks wrong or for the
  look review, not as a routine.
- **Short output.** `npm run test:quiet`; pipe long tool output through `tail` or `grep`.
- **No repeat runs.** If nothing changed since a run passed, use that result.
- **Don't re-read** a file you already read in this thread unless it changed.

## When the owner sends something back
Add one line to `docs/owner-taste.md` (his words, the game, the date) in the same PR as the fix, so no later game repeats it.
If `docs/before-the-owner-sees-it.md` would have let it through, sharpen a question there too.

## Stop and ask the owner when
- the idea is close to an existing commercial game;
- it needs a new song, a new asset outside the Orlis set, a new move, detector or game type;
- a rule above would have to bend to make it work;
- a test can only pass by loosening it.

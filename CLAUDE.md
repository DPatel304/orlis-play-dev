# Orlis: how the documents fit together

- `VISION.md` - what Orlis is and why (rarely changes).
- `ARCHITECTURE.md` - how the pieces fit together.
- `docs/decisions/` - one record per decision; the authoritative record. See its README for statuses and the index.
  After changing a record, run `node tools/decisions-page.mjs` and republish `docs/decisions.html` (the owner's one-page view).
  When a record is added or changes status, update `docs/decisions/CURRENT.md` ("Where we stand") in the same commit.
- `BACKLOG.md` - ideas and to-dos, plus decisions made before the records existed.
- `docs/game-recipe.md` - how a paragraph becomes an Orlis game (Game Brief, pacing rules 0070, checks).
- `.claude/skills/new-orlis-game/SKILL.md` - the owner's rules and steps for making any new game (0116). Follow it for every new or reworked game.
  `node tools/new-game.mjs <id> "<Name>"` (in `app/`) makes a new game's folder, already playing.
- `docs/fun-guide.md` - what makes a game funny, fair and worth another go; the score sheet for a trial.
- `docs/before-the-owner-sees-it.md` - 16 questions from the owner's own feedback; a fresh helper judges every new game's film by them first.
- `docs/players-eye.md` - how to look at a game so nothing weird gets past: `app/tools/eye.mjs` plays a whole round and finds what jumps, pops or changes size, then a fresh helper looks.
- `docs/art-bible.md` - what a new game looks like (Pop Party and Keep It Up as the model), and `app/tools/layout-check.mjs`, the check
  every new game passes for stacked, off-screen and unreachable pieces.
- `docs/owner-taste.md` - what the owner sent back and what he likes, in his words. Read before a brief or a look; add a line whenever he sends something back.
- `docs/kit-list.md` - the toolbox names most games use; reach for these first. The full list is steady (0312).
- `docs/not-building.md` - what helpers must not build, with the decision behind each line. Read it before taking a package.
- `app/`, `server/`, `spike3d/` (throwaway experiments), `kit/`.
- `app/src/kit3d/` and `docs/kit-3d.md` - the 3D kit (0074): how to write a Run game's art in soft 3D.

**Keep the parts apart (0311):** the director (`app/src/main.js`) shows one part at a time. The parts are the intro, the main menu, loading and How to
play, pause, results, Create, profiles and settings, and each game. The UI's parts each have a folder in `app/src/ui/`, share data through `app/src/services/` and open each other
through `services/doors.js` (0313). A part otherwise uses only the toolbox (`app/kit/`, `app/src/toolbox/`, `kit2d/`, `kit3d/`, `tracking/`, `audio/`,
`games/types/`), never another part. Everything about a game is in `app/src/games/<id>/`; pictures, models and songs that two or more games use are in `app/src/assets/`, once, and are
asked for by name (0314; `node tools/asset-use.mjs`). One pull request changes one game, or none: do the shared
change first, on its own. The checks enforce this; `Shared on purpose: <why>` in the description lets a real exception through.

**When documents disagree:** tests and code (for what is built), then decision records, then ARCHITECTURE.md, then VISION.md,
then BACKLOG.md. If a decision changes, write a new record that supersedes the old one; do not edit history.

**How we work (owner, 2026-11-21):** the owner talks only to Opus. Opus designs, reviews and decides; it hands well-specified build
packages to Sonnet 5.5 helper agents (brief from `docs/handoff-sonnet.md` plus the package), reviews their work, and reports to the owner.

**Light and fast, in every change (owner, 2026-12-30):** "I care a lot about optimization, clean code, less lines of code when possible, lightweight, low storage, fast performance, low resources."
- Load late: Home opens before anything it does not show is fetched; a game's code, pictures and songs come when it is picked.
- A frame makes nothing it could keep: no new canvas, gradient, blur or big array per frame. Draw what stands still once (`toolbox/draw-cache.js`) and reuse it. Blurs and shadows are the slowest.
- Pictures, models and songs as small as they can be with no visible or audible loss; delete the ones nothing uses.
- Stop what is not on screen: timers, listeners, videos, sounds, the camera.
- The limits are in `app/budget.json`, checked on every PR: app size, what loads before Home, each game's and screen's own size, and the drawing work per frame. Raising one needs a reason in the PR.

**Clean, short code (owner, 2026-12-18):** write the shortest clear version. If something can be done in 10 lines instead of
50, do it in 10. Reuse what the kit and shared helpers already have instead of writing a new copy; delete code nothing uses
instead of keeping it "just in case"; no copy-pasted blocks that differ by a number (make a table or a small function).
Short never beats clear: no clever one-liners a reader has to untangle, and never change how a game looks or plays to save lines.

**Check what we have first (owner, 2026-12-30):** before adding a picture, 3D model, song or sound, look for one to reuse, recolor,
resize or flip in code; the steps are in `docs/art-bible.md`, rule 6.

**How changes land (0139):** never push to main. One short-lived branch and pull request per change, auto-merge on; the tests and
the Owner OK check decide. Big or risky changes wait for the owner's yes. See `docs/branching.md`.
**Safeguards (2026-12-13):** games are fenced (own folder + kit only; App tests), every PR plays Home and every game ("Games and Home"
check), and a crash in a game returns to Home. For a PR that touches the kit or shared art, look at the check's before-and-after
pictures before calling it done (see `docs/branching.md`, "Games and Home check").

# How changes land on main

Decided in [0139](decisions/0139-changes-land-by-pull-request.md). Orlis is pre-launch: this keeps main safe without
making the owner (Dharmesh) approve every small change.

## Every change
1. Start a short-lived branch from main, one change per branch (`claude/<what-it-does>` for Claude's work).
2. Open a pull request into main and turn on auto-merge (squash).
3. The **Checks** run: **App tests** (the app, phone pad and Store games must build, then the tests) and **Server tests** (`.github/workflows/checks.yml`), and **Owner OK** (`owner-ok.yml`).
4. When all three pass (the owner's part of Owner OK always passes while the gate is paused, 0141), GitHub merges the PR by itself and deletes the branch. Nobody pushes to main directly.

**What is checked** (`tools/touches.mjs`, `only()`): a change that keeps to a game's own folder, tests and docs, or to documents, runs the shared tests and that game's, and plays Home,
the screens and that game. The fences below keep every other game out of its reach. Anything else (the toolbox, shared art, the screens, the checks themselves, a file it does not know) runs every test and plays every game.
Main is checked in full: every game after a merge (merges that land while it plays are played together next), every test each night (08:30 UTC), and a problem opens an issue labelled `nightly`.

A one-game change runs on one machine for the tests and one for playing. A full run shares the app's tests over five machines and the games over four; **App tests** and **Games and Home** pass only if every part did. The repository is public, so GitHub charges nothing, but it lends about
20 machines at once, so work saved is waiting saved for everybody. A test file is never split: one that takes over two minutes holds everybody up, so split it, as `app/test/cubo-create-e2e-<n>.test.mjs` are (add one more file and the tests share themselves out again).

If a test fails, fix it on the same branch. Never skip, disable or loosen a test to get green.

## The owner's OK is paused (0141)
For now no PR waits for Dharmesh's OK (his call, 2026-12-11): every PR that passes App tests and Server tests merges
itself. **Owner OK** still runs and never waits for him; when `tools/risk-check.mjs` finds a big or risky change (shared
systems, Home games, removals), it lists why in the run's summary, for information. Claude still tells Dharmesh in the
project thread about anything big, and the `stable` tag is the way back from a bad change.
To turn the gate back on, revert the change to `.github/workflows/owner-ok.yml` (0139's version).
Try the risk check on any branch: `node tools/risk-check.mjs origin/main`.

## Fences and flags (the safeguards, 2026-12-13)
- **Fences** (`app/test/game-imports.test.mjs`, part of App tests): a game imports only its own folder and the kit; no game
  reaches into another game's folder; nothing outside a game's folder reaches into it except the catalogue
  (`app/src/games/index.js`); no new files in the flat games folder. The older reaches still there are listed in
  `app/test/fences-known.json`, which may only shrink.
  The toolbox (kit, drawing kits, tracking, sound, game types) uses no part of the UI, and a game never touches the page itself (0311).
- **One game, or none** (Owner OK, 0311): a PR that edits a game's folder and also another game's, the UI or shared code fails. Split it, the shared change
  first, or put a line `Shared on purpose: <why>` in the PR's description. New files and the game's lines in the catalogue and song list do not count.
- **Flags** (Owner OK): a PR that touches Home gets the label `touches Home`, one that touches the kit or shared art gets
  `touches kit` (`tools/touches.mjs` decides). Labels only: they never block or ask for a review.

## Games and Home check (the safeguards, 2026-12-13)
`.github/workflows/games.yml`, required like the tests. On every PR it opens Home, All games, the other screens (intro, loading, pause, results, Create, Who's playing, Settings) and every game in headless
Chromium, plays each for a moment, keeps a picture of each, and does the same for main (kept per commit, so usually
from the cache). `app/tools/games-check.mjs` then judges:
- **Plays cleanly:** a page or console error, a game that never gets past How to play, or a blank picture fails the
  check (unless it was already so on main). The crash catcher's own log line counts as an error.
- **Pictures:** Home and the other screens are drawn the same every time, so a PR that touches only some games' own
  folders fails if any of them looks different. Games never draw exactly the same twice, so a game that looks different is listed
  as a note, never a failure.
- **Kit and shared changes** (`touches kit` / `touches Home`): any picture may change. Nothing fails on pictures; the
  check comments on the PR with the list and the before-and-after pictures inline (kept on the branch
  `pictures/pr-<n>`, replaced each run). **Claude looks at those pictures for every kit or shared-art PR it opens
  before calling it done** (`git fetch origin pictures/pr-<n>`). Only then: no tokens are spent on other PRs.
- **Performance budget** (`app/budget.json`): app size, the songs, pictures and models games share, biggest code file, biggest file, growth in one PR, and a game
  that takes much longer to start and play than on main. Each game and each screen also has a limit of its own (`units`;
  `node tools/sizes.mjs` lists them, the fullest first; test/size-limits.test.mjs). A game on Home also has a limit for what a TV downloads when it is picked,
  and for a song only it plays (`download` and `song`, in KB: one number each for every game, easy to raise). Slowdowns are caught by counting, not timing: the drawing calls, blurs and
  triangles a frame (`work`; `tools/frame-work.mjs`) and what loads before Home (`startKB`) hardly depend on the machine. The real frame rate still needs a look on the TV. Raising a limit is a deliberate change, said in the PR.
  `newIn3D` names games that went from flat to 3D: they are judged against another 3D game, not their flat selves (the owner, 2026-12-22, for
  Snowman Rescue and Cubo's Board Game only; ask him before adding one, and take these out once main has them in 3D).
- **Nightly:** each night (08:00 UTC) it plays every game for 15 s on main, and opens or adds to an issue labelled
  `nightly` if anything is wrong. Actions > Games and Home > Run workflow does the same at any time.
Try it locally from `app/`: `npm run check:games` (pictures in `.games-check/`).

## The "stable" tag
`stable` marks the last build Dharmesh played on the TV and was happy with. Each time it moves, a dated tag
`played-YYYY-MM-DD` is left on the same commit, so the history of good builds stays.

**Move it after a good TV playtest.** GitHub > Actions > **Mark stable** > Run workflow, with the build number the
app shows (e.g. "0.1 Beta - build 27" -> 27). Or tell Claude "build 27 was good" and Claude runs it. Leave the build
empty to mark main as it is now, or give a commit instead. It finds the commit that build came from, moves `stable`
there, and leaves a `played-YYYY-MM-DD` tag beside it. The games' versions at that moment are kept with it.

**Roll the TV back** (fastest, main untouched): GitHub > Actions > **Orlis Play for Windows** > Run workflow >
"Use workflow from": **Tags: stable**, channel **beta** > Run. The beta app updates itself to the stable build on its next start.

**Put one game back** (0305), when only that game is bad: tell Claude, who runs `node tools/undo-game.mjs <game>` from `app/` (add a version, or
`stable`; `all stable` for every game) and opens a pull request with the one line it changes. Minutes after it merges, TVs have the older version. The game stays
there, whatever changes in its code, until `node tools/undo-game.mjs <game> off`, so do that in the pull request that fixes it.

**Roll the code back** when main itself is bad: Claude opens a pull request that reverts the bad PRs (or, for a bigger
mess, puts main's files back to `stable`: `git checkout stable -- . && git commit`). It goes through the Checks like any
other change.

## Releasing to other families (0262)
The owner's TV runs Orlis Play Beta (every merge). Families run **Orlis Play**, which changes only when a build is released:
1. The owner plays a build and says it is good: **Mark stable** with its number.
2. GitHub > Actions > **Orlis Play for Windows** > Run workflow > "Use workflow from": **Tags: stable**, channel **release** > Run.
3. Installed copies update on their next start, and the invite email's link (`releases/latest`) gives the new one.
Only the owner's word starts a release. If a family needs a fix main cannot give yet, branch `release` from `stable`, fix it there, and run step 2 from that branch.
The server is one for everyone: with families on it, **Settings > Automatic updates** is off and the owner presses Update now.

## The GitHub settings behind this
Settings > General: "Allow auto-merge" and "Automatically delete head branches" on.
Settings > Branches, rule for `main`: pull request required (0 approvals); status checks App tests, Server tests,
Owner OK and Games and Home required (branches need not be up to date); "Do not allow bypassing the above settings" on.

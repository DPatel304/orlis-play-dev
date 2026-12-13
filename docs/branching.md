# How changes land on main

Decided in [0139](decisions/0139-changes-land-by-pull-request.md). Orlis is pre-launch: this keeps main safe without
making the owner (Dharmesh) approve every small change.

## Every change
1. Start a short-lived branch from main, one change per branch (`claude/<what-it-does>` for Claude's work).
2. Open a pull request into main and turn on auto-merge (squash).
3. The **Checks** run: **App tests** (the app, phone pad and Store games must build, then the tests) and **Server tests** (`.github/workflows/checks.yml`), and **Owner OK** (`owner-ok.yml`).
4. When all three pass (Owner OK always passes while the gate is paused, 0141), GitHub merges the PR by itself and deletes the branch. Nobody pushes to main directly.

If a test fails, fix it on the same branch. Never skip, disable or loosen a test to get green.

## The owner's OK is paused (0141)
For now no PR waits for Dharmesh's OK (his call, 2026-12-11): every PR that passes App tests and Server tests merges
itself. **Owner OK** still runs and always passes; when `tools/risk-check.mjs` finds a big or risky change (shared
systems, Home games, removals), it lists why in the run's summary, for information. Claude still tells Dharmesh in the
project thread about anything big, and the `stable` tag is the way back from a bad change.
To turn the gate back on, revert the change to `.github/workflows/owner-ok.yml` (0139's version).
Try the risk check on any branch: `node tools/risk-check.mjs origin/main`.

## Fences and flags (the safeguards, 2026-12-13)
- **Fences** (`app/test/game-imports.test.mjs`, part of App tests): a game imports only its own folder and the kit; no game
  reaches into another game's folder; nothing outside a game's folder reaches into it except the catalogue
  (`app/src/games/index.js`); no new files in the flat games folder. The older reaches still there are listed in
  `app/test/fences-known.json`, which may only shrink.
- **Flags** (Owner OK): a PR that touches Home gets the label `touches Home`, one that touches the kit or shared art gets
  `touches kit` (`tools/touches.mjs` decides). Labels only: they never block or ask for a review.

## The "stable" tag
`stable` marks the last build Dharmesh played on the TV and was happy with. Each time it moves, a dated tag
`played-YYYY-MM-DD` is left on the same commit, so the history of good builds stays.

**Move it after a good TV playtest.** GitHub > Actions > **Mark stable** > Run workflow, with the build number the
app shows (e.g. "0.1 Beta - build 27" -> 27). Or tell Claude "build 27 was good" and Claude runs it. Leave the build
empty to mark main as it is now, or give a commit instead. It finds the commit that build came from, moves `stable`
there, and leaves a `played-YYYY-MM-DD` tag beside it.

**Roll the TV back** (fastest, main untouched): GitHub > Actions > **Orlis Play for Windows** > Run workflow >
"Use workflow from": **Tags: stable**, channel **beta** > Run. The beta app updates itself to the stable build on its next start.

**Roll the code back** when main itself is bad: Claude opens a pull request that reverts the bad PRs (or, for a bigger
mess, puts main's files back to `stable`: `git checkout stable -- . && git commit`). It goes through the Checks like any
other change.

## Later, before launch
A separate release branch, so the TV only gets builds the owner promotes (item 4 of the plan; not set up yet).

## The GitHub settings behind this
Settings > General: "Allow auto-merge" and "Automatically delete head branches" on.
Settings > Branches, rule for `main`: pull request required (0 approvals); status checks App tests, Server tests and
Owner OK required (branches need not be up to date); "Do not allow bypassing the above settings" on.

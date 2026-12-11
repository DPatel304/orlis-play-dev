# How changes land on main

Decided in [0139](decisions/0139-changes-land-by-pull-request.md). Orlis is pre-launch: this keeps main safe without
making the owner (Dharmesh) approve every small change.

## Every change
1. Start a short-lived branch from main, one change per branch (`claude/<what-it-does>` for Claude's work).
2. Open a pull request into main and turn on auto-merge (squash).
3. The **Checks** run: **App tests** (the app, phone pad and Store games must build, then the tests) and **Server tests** (`.github/workflows/checks.yml`), and **Owner OK** (`owner-ok.yml`).
4. When all three pass, GitHub merges the PR by itself and deletes the branch. Nobody pushes to main directly.

If a test fails, fix it on the same branch. Never skip, disable or loosen a test to get green.

## Big or risky changes wait for the owner
`tools/risk-check.mjs` decides. A change is big or risky when it:
- touches a **shared system**: anything in `app/src` that a Home game uses, anything in `app/src` that no LABS game owns
  on its own (ui, session, stage, tracking, the kits...), the app shell (`app/client`), the phone pad, the creator kit,
  the server, the build or CI;
- touches a **Home game**: any file a game in `GAMES` (`app/src/games/index.js`) imports, directly or through other files;
- **removes** a file from `app/src`, takes a game out of LABS, or changes which games are on Home.

A new game added to LABS, a LABS game's own files, tests, docs, mockups and art are small changes.

For a big change, **Owner OK** labels the PR `needs owner`, lists why in the run's summary, and fails. The PR waits.
Claude asks Dharmesh in the project thread; when he says yes (or adds the label himself on GitHub), the PR gets the
`owner approved` label, Owner OK re-runs, and the PR lands. Claude never adds `owner approved` without his yes.
Try it on any branch: `node tools/risk-check.mjs origin/main`.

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

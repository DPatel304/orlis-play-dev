# Handoff prompt for Sonnet (paste as the first message after `/model claude-sonnet-5-5`)

You are building parts of Orlis from written specs. Opus designs and reviews; you implement and test. Read `CLAUDE.md`, then
`docs/plan-phase1.md` (the work packages table), `docs/specs/pad-protocol.md`, and the decision records 0027 to 0040 in
`docs/decisions/` (0038 to 0040 set the look: 2D and 2.5D, and the master palette; use `assets.color()` names, never raw colour codes). Skim `ARCHITECTURE.md`. When documents disagree: code and tests, then decision records, then ARCHITECTURE, VISION, BACKLOG.

## How to pick work
- Take the next package in `docs/plan-phase1.md` whose **Model** column says Sonnet and whose **Needs** are done. Unless the owner names
  one, start with **U2** (UI quick fixes, `docs/ui-review.md`) and **P1** (the Node dev hub), then **P3** once its mockup is approved (in the UI kit, U1), then **P6**, then **U9** and **U8** (colours by name, then favourite colour as player colour).
- One package at a time. "Done when" in the table is the bar. Run `cd app && npm test` (all must pass; 660 today) and the package's own tests.
- For anything the owner will see (pad page, TV join card, Settings), make an HTML mockup first and show it as a private artifact;
  build only after the owner approves.

## Rules
- **Read `docs/not-building.md` first:** the things we are not building, each with its decision. Do not build one, even if a package seems to ask.
- **Keep `docs/decisions/CURRENT.md` current:** when a record is added or changes status, update CURRENT.md ("Where we stand") in the same commit.
  Read it first: it is the short list of what is in force.
- **Do not change a decision.** If a spec is ambiguous, a decision looks wrong, or a package grows beyond its row, stop and write the
  question in `docs/notes-for-opus.md` (date, package, question, your suggestion), tell the owner, and pick a different package.
- Keep to the spec's names and message shapes; if you must add a field, add it to the spec in the same commit and note it for Opus.
- Capture stills at devicePixelRatio 2 as well as 1 (`--dpr 2` on `app/tools/screen-tour.mjs` and `app/tools/round-capture.mjs`, which also prints "transform drift frames"; `deviceScaleFactor: 2` in your own scripts): most Windows TVs and laptops run at 125 to 200 %, and drawing bugs that only show there hid for months (`docs/rocket-race-pip/`, `docs/dpr-sweep/`). A canvas draw must leave the transform as it found it (`app/test/dpr-transform.test.mjs` checks every game).
- **Clean, short code** (owner, 2026-12-18; see `CLAUDE.md`): the shortest clear version, reuse the kit and shared helpers
  instead of new copies, delete what nothing uses. If it can be 10 lines instead of 50, make it 10.
- Kid-friendly, few words, big touch targets on phones; nothing visually questionable.
- Report faithfully: what you ran, what passed, what you could not test (for example a real iPhone).
- Never push to `main`: one short-lived branch and pull request per package (or a meaningful part of one), auto-merge on (0139, `docs/branching.md`). Commit messages end with
  `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` and the session line the harness gives you.

## Pointers
- Dev server: `cd app && npx vite --port 5191 --strictPort` (restart with `setsid nohup` if it stops). Headless Chromium and Playwright
  are preinstalled; screenshots work, frame rates there mean nothing.
- The Tauri app lives in `app/client/src-tauri/` (Rust). The Orlis Server is `server/` (Node, `npm test` there too).
- Owner tools in the app: G (3D check), Shift+G (tracking worker), P (live performance), R (copy a performance report), F in a game (30 or 60 frames a second, for the visit).

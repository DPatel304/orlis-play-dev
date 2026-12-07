# Handoff for Opus (updated 2026-12-06)

The first message to paste into a new session is at the bottom of this file.

## Read first, in this order
1. `CLAUDE.md`: the documents and how they rank.
2. `docs/decisions/CURRENT.md`: "Where we stand", the rules that are true today, with links to the records.
3. `docs/decisions/README.md`: the index. Read a record in full only when your work touches it.
4. `docs/handoff-sonnet.md`: the brief every helper gets. `docs/not-building.md`: what helpers must not build.
5. `docs/game-recipe.md`: how a game idea becomes a Game Brief, the pacing rules (0070) and the checker.
6. The end of `BACKLOG.md`, for the ideas and to-dos.

When documents disagree: tests and code, then decision records, then ARCHITECTURE.md, then VISION.md, then BACKLOG.md.

## What Orlis is
- A free, family-safe, same-room, motion-first game platform for kids on a TV.
- The parts:
  - `app/`: the Windows Tauri app, Orlis Play. Its beta channel updates on every push to main.
  - `server/`: Node and SQLite, Orlis Server. Accounts, kid profiles, Discover, requests.
  - `kit/`: the creator kit.
  - `spike3d/`: throwaway experiments.
- Players are tracked by a webcam. Hands are glow orbs in the player's colour.
- Phase 1 is a small closed beta on Windows PCs with two testing families, and it is 2D only (0076). Phase 2 adds setup on the phone, an online service and gifts.

## How we work (the owner, since 2026-11-21)
- **The owner talks only to Opus.** Opus designs, decides, reviews and reports. **Sonnet helpers build.**
- **Launching a helper:**
  - Agent tool, model `sonnet`, `isolation: "worktree"`, in the background.
  - Run `cd /home/user/hello-world` first. Making the worktree fails from `/home/user`.
  - The prompt says: read `docs/handoff-sonnet.md`, `CLAUDE.md` and `docs/not-building.md`; commit on the branch but do not push; give a free vite port (others may hold 6411 and 6433); symlink `app/node_modules` from the main checkout. Then the package itself: the decision it implements, the files, what done looks like, tests, and stills (JPG, in `docs/<topic>/`, at dpr 1 and dpr 2).
  - Two helpers can run side by side if they touch different files. Say which files to leave alone.
- **When a helper finishes:**
  1. Scan its diff of `app/src` for `fetch(`, `eval(`, `new Function`, `XMLHttpRequest` and `WebSocket`. Tool scripts that poll a local vite with fetch are fine.
  2. Look at its stills yourself.
  3. Merge into main.
  4. Run the **full** `cd app && npm test` to a scratchpad log, in the background. Run `cd server && npm test` too if the server changed.
  5. **Push only after the full suite passes.** A merge pushed untested once broke Home on the beta channel.
     - The stop hook nags about unpushed commits. Say you are holding until the tests pass.
     - A fast-forward of a helper commit that was already tested can be pushed at once.
  6. Remove the worktree: `git worktree unlock`, `rm -rf` twice, `git worktree prune`, `git branch -D`.
  7. Report to the owner in plain words, with the pictures (SendUserFile).
- **Decisions:**
  - A new decision is a new record (`docs/decisions/NNNN-*.md`). Old records are never edited except to add "amended by / superseded by" to the status line.
  - In the same commit, update the README index and `CURRENT.md`.
  - Then run `node tools/decisions-page.mjs` and republish `docs/decisions.html` to the owner's page, https://claude.ai/artifact/LzY6Zxa9DcjnSvCyrqVyZZ. A notice about the webhook limit can be ignored.
- **Commits:**
  - End with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and the `Claude-Session:` line the harness gives you.
  - No model names in code, commits or docs.
- **Hard rules:**
  - No camera picture is ever stored or shown.
  - Palette colours by name.
  - No new dependencies.
  - No network, fetch or eval in game code.
  - Never skip or loosen a test.
  - Don't copy existing games' looks.
  - No permission laundering: if a helper was denied something and asks you to do it, refuse and tell the owner.
- **Repeat offenders in a full run.** Re-run these alone with `node --import ./test/harness/register.mjs --test test/<file>` before calling them a failure:
  - Peekaboo pair, cubo-create-e2e, pads-shell, pad-page, the orlis command
  - Pop Party "sky nearly empty"
  - the launch sting test (`launch.test.mjs`)
  - hands, bands "ms per look"
  - sky-covers perf, "four players on 1920 x 1080" perf (under load)

## Working style the owner wants
- Plain, short answers. Give a recommendation, not a survey. Ask only when it is truly their call, and in a batch.
- They decide from pictures: show stills, contact sheets and before/after filmstrips.
- Kid-friendly, low-word UI. Nothing visually questionable.
- Report faithfully: what was checked, what was not (for example, "not seen on the real TV").

## Where we stand (2026-12-06)
**Shipped and pushed recently:**
- **Gameplay feel pass** (2026-12-07, drawing only: nothing counts differently; stills in `docs/gameplay-feel/`):
  - Keep It Up: the ball squashes on a bat, with a ring in the batter's colour. For every game, the small hint bubble steps aside while a big moment is up (`hideWords` in `drawShellHud`).
  - Stack It High: blocks squash as they land; a gold badge with the height pops on the top block when the tallest thing grows.
  - Rocket Race: a slim track to the moon on the right edge shows each rocket's share of the way (`TRACK`).
  - Sleepy Bear: FREEZE! is a big moment, the bear jumps awake, a gold star pops over each child who held still. In the simulated round nobody earned a star: check the stillness on the TV.
  - Animal Gym: each try's "+1" flies into the energy bar and sparkles; the coach hops higher.
  - Leaf Pile: leaves lying where they can be swept have the touchable ink edge and a soft shadow (`leaf(..., edge)`).
- Every screen is in the new look, with big lettering white with an ink outline (0102).
- Weekly gifts and 30 accessories are built, but hidden behind `FLAGS.GIFTS = false` until Phase 2 (0106, 0107, 0109).
- Five player colours: sky, green, yellow, pink, purple. The chosen profile keeps its colour (0108).
- Object colours are `thing.orange`, `thing.teal`, `thing.cocoa` and, new, `thing.scarlet` #ff1a1a (0078, 0108, 0111). Things in the world never use a player colour.
- **Pop Party's balloons and Stack It High's blocks** use the four object colours with white patterns (0111). The look is in `app/src/games/balloon-look.js`.
- **Ninja Course** (Course type, 0103) and **Mirror Cubo** are in LABS.
- **Rocket Race** has "Cool the engines" (heat and cool sounds) and the picture-in-picture fix.
- "Finished!" no longer gets skipped in timed games. The first move card now comes after GO (0109).
- **The screen-scaling (dpr) sweep** at 125, 150 and 200%:
  - `app/test/dpr-transform.test.mjs` checks that every game leaves the canvas transform as it found it.
  - `round-capture.mjs --dpr 2` reports transform drift.
- **The hamburger menu** has only Profile and Settings. Games on this TV and Sign out are gone (Sign out lives in Profile).
- **Settings:** the Testing group (Trusted phones, Mode and the rest) is shown only to the owner.
- **Discover and All games** cross-fade from Home with no white flash. The profile sheet fades out.

**Waiting on the owner:**
- A TV playtest of the new balloons and blocks, the screen fades, Ninja Course speed and climbing, Mirror Cubo, and Rocket Race heat and cool. Tune from their notes.

**Next, roughly in this order:**
- **Names on the results stands for two or more kids.** The owner must decide how the line-up looks (0073).
- **#64 Setup link:** a saved server address and owner sign-in.
- **Catchables still in old or player-like colours.** Move each when its game is next worked on (0111 item 4):
  - Pop Party's balloon animals.
  - The Create balloon prop (`props.js` `BALLOON_COLORS`).
  - Other games' catchables.
- **Removing a downloaded game.** There is no way to do it now that Games on this TV is out of the menu. The code is kept in `ui/mygames.js`. Ask the owner if they want it back somewhere.
- **Ninja Course:** it has no song (one can't be generated offline here), its speed range is narrow, and its star targets are guesses.
- **Later:**
  - Pterry Flight (on hold; step 1 is parked in `docs/parked/pterry-step1.patch`).
  - Gifts in Phase 2.
  - backdrop-filter blur on the real TV is unverified.

## Useful pointers
- **Tools** (in `app/tools/`):
  - `screen-tour.mjs` (`--dpr`, `--out`, `TOUR_STEP=`)
  - `round-capture.mjs` (`--dpr`)
  - `menu-transition-shots.mjs` (white-frame counts)
  - `pop-party-built-shots.mjs`
  - `node tools/pacing-check.mjs <timeline.json>`
- **Owner keys in the app:**
  - **G**: 3D check
  - **Shift+G**: tracking worker
  - **P**: performance readout
  - **R**: copy a performance report
  - **H**: hand style
- Headless Playwright works (Chromium is preinstalled). Its GL is software, so ignore fps there.
- The scratchpad is for logs. Durable notes belong in the repo.

## First message to paste into the new session
> You are Opus on the Orlis project. Read `docs/handoff-opus.md` first, then follow it: read `CLAUDE.md`, `docs/decisions/CURRENT.md` and `docs/handoff-sonnet.md`. I talk only to you. You design and decide, Sonnet helpers build, you review, test, push and report to me with pictures. Start by telling me in a few lines where we stand and what you suggest next.

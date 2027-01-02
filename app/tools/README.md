# app/tools: the ones a game thread needs

About 260 scripts live here. Most are one-off mock-ups and stills for a single game or screen
(`<game>-mock.*`, `<game>-shots.mjs`, `<game>-stills.*`, `<game>-looks.*`, `<game>-movie.mjs`, `*-video.mjs`). They made pictures
for one thread, and the pictures are already in `docs/<topic>/`. **Don't list this folder or open those scripts to start a game.** Copy
one only when you need the same kind of picture, and then open just that one.

Run all of these from `app/`. Each one's first comment has its full usage.

## Every new or reworked game
| Tool | What it does |
|---|---|
| `node tools/pacing-check.mjs <id \| brief.json>` | The 90 s pacing rules (0070, 0115) on a game's timeline or a brief's. |
| `node tools/layout-check.mjs <id>` | Plays a whole 2D round and fails stacked, off-screen, covered or unreachable pieces (rule 16). |
| `node tools/what-3d-draws.mjs <id>` | A 3D game: what a frame is made of, heaviest first, for the light check (`docs/kit-3d.md`). |
| `node tools/eye.mjs <id> <folder> [--who 1a]` | A whole round on film, in sheets, and close up wherever something jumps, pops or changes size (`docs/players-eye.md`). |
| `node tools/playtest.mjs --games <id> --lineups 1c,2m,4m` | The playtest rig: scripted children and adults play the game; numbers per player. `--family` plays with bodies measured from your family's recordings. |
| `node tools/round-capture.mjs <id> <lineup> --dpr 2` | A round frame by frame, at pixel ratio 1 or 2, for stills and transform drift. |
| `node ../tools/contact-sheet.mjs out.jpg a.png b.png ... [--cols 3]` | Many stills on one sheet: look at sheets, not single stills. |
| `npm run check:games` | What CI's Games and Home check does: every game plays, pictures kept in `../.games-check/`. |
| `npm run test:quiet` | The full suite in dots. One file: `node --import ./test/harness/register.mjs --test test/<file>.test.mjs`. |

## Sometimes
| Tool | When |
|---|---|
| `node tools/look-sheets.mjs <sheet>` | A 2D and a 3D version of the same thing (rule 15). |
| `node tools/kit-words.mjs` | Rebuilds `docs/kit-words.md` after a kit change. |
| `node tools/covers-sheet.mjs` | The Home covers side by side, after a new cover. |
| `node tools/build-song.mjs --encode <id>`, `node tools/sfx-levels.mjs`, `node tools/loudness.mjs` | Only when the owner asks for a song or a sound changes. |
| `node tools/replay.mjs <recording>` | A saved tracking recording through the real tracker (Settings > Testing > Save recording). |
| `node tools/family-bodies.mjs <recordings...>` | Your family's real body sizes from those recordings, for the rig's `--family` (`docs/playtest/family-sessions.md`). |
| `node tools/asset-thumbs.mjs`, `asset-scenes.mjs` (`asset-media.mjs` first; the server's build runs that one itself) | After adding or changing a painted piece: the server's asset review page. |
| `node tools/pack-models.mjs`, `node tools/far-models.mjs`, `tools/blender/*.py` | 3D models (0153). |
| `node tools/screen-tour.mjs` | Stills of every screen of the real app. |
| `node tools/draw-bench.mjs`, `home-perf.mjs` | Drawing speed and how heavy Home is. |

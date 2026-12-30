# 0304: A steady list of what games can ask the toolbox for
Status: Accepted (owner, 2026-12-30)
Date: 2026-12-30
## Context
With 500 games, every name in the kit is a promise to all of them. A downloaded game carries its own copy of most of the kit, but asks the app for the live parts as it starts (0300), so those names are a
promise to every TV. The kit has 477 names (355 for every game, 122 for 3D). Three games or more use 88 of them;
over half of the 2D kit's names no game asks for. Nothing noticed when a name was added or lost. The owner said yes to keeping this list short and steady.
## Decision
- **The list is `app/kit/names.json`**, every name in the kit in two groups: the **core**, which three games or more use, and the rest. `docs/kit-list.md` shows the core, the most used first. The live names that downloaded games ask the app for are on it as well.
- **A name never goes** (0140): `app/test/kit-list.test.mjs` fails when one is missing. What is behind a name may be rewritten freely while the name keeps its meaning.
- **A new name is added on purpose:** the same test fails until `node tools/kit-list.mjs --write` puts it on the list, after looking for one that already does the job.
  Something only one game needs stays in that game's folder; it moves to the kit when a second game needs it.
- New games reach for the core first. The core is worked out from the games when the list is written, so it follows what they really use.
## Consequences
- The toolbox can be improved without opening a single game, and a change that would break a downloaded game shows in the tests.
- A live name keeps its old spelling (`ui/crew`) when its file moves: games already out have it written in them.
- Names no game uses stay for now; they cost little.
## Replaces
Nothing. Builds on 0140 and 0301.

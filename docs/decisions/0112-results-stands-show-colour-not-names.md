# 0112: The results stands show colour, not names
Status: Accepted (owner, 2026-12-06); amends 0088 (the stands' name line)
Date: 2026-12-06

## Context
0088 put each child's name under their stand: the profile's name when the seat is known to be that profile, else "Player N". In Phase 1 there is no line-up (0073), so only the one profile picked in Who's playing? is tied to a seat (0108). With two or more children the others showed "Player 2", "Player 3". Four looks were made from the real results stage (`docs/results-names/`): A colour only, B the known name only, C pick everyone and match left to right, D a stand is named when its colour matches a profile's colour.

## Decision
1. **No name is drawn on the results stage (owner chose A).** A child is told by the colour of their stand and avatar, which they keep all round (0092). This holds for two or more children, for one child alone ("Great job!") and for the shared team stand ("We did it!"; no joined list of names).
2. Everything else of 0088 stands: the stands, colours, live avatars, count-up, crown, spotlight, words, sounds and timings.
3. Names stay in the data a game receives, so a game's own summary line may still use them.

## Consequences
- "Player N" is never shown on the stands. Nothing on the stage can be wrong about who is who.
- Revisit when Phase 2 brings a line-up or the avatar maker: options C and D are kept in `docs/results-names/` for then.
- Built: `app/src/games/results-stage.js` (no `nameTag`, `teamName`, `SIZE.nameY`/`nameSize`); `app/test/results-stage.test.mjs` asserts no name is drawn. Stills: `docs/results-names/built/`.

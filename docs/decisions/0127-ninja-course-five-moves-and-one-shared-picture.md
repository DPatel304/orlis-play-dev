# 0127: Ninja Course may teach five moves in one round, and a Course game is one picture that every runner shares
Status: Superseded by [0265](0265-ninja-course-is-endless.md)
Date: 2026-12-08

## Context
Ninja Course (LABS, the first Course game, 0103) taught run plus three moves (jump, duck, climb) on a flat walkway, and gave each of two to four players a lane of their own, stacked. The owner found it boring and asked for a wider view, ups and downs, many more things to jump and duck, more moves, and one lane for everyone. 0070 allows at most three moves besides the main one, the new ones at least 30 s apart, which five moves in a 90 s round cannot meet.

## Decision
1. **Five moves in Ninja Course** (an exception to 0070's new-move rule, for this course only): jump (new at 0:17), duck (0:30), arms out on the balance beam (0:43), arms up for the vine (0:58) and climb (1:18), each new one at least 12 s after the last. The course says so in its data (`newMoves: { extraMax: 5, gap: 12, decision: '0127', reason }`); the pacing checker reads an exception only when it names its decision and its reason, and never looser than five moves 10 s apart. Every other rule of 0070 and 0079 still holds and is checked: something to jump or duck every 2 to 4 s from 0:17, never closer than 2 s.
2. **Two new moves for the Course type, read from body points only** (0116): `balance`, a beam crossed with both arms out to the sides (a new detector, `tracking/arms-out.js`: each wrist out past its own shoulder, near shoulder height, held 0.15 s); arms down, the runner wobbles along at 60% of the pace, never falls. `swing`, a gap crossed on a vine: arms up (the existing ArmsUpWatch) as the edge comes swings across in stride; without it the runner waits at the edge and is helped across after 1.5 s. Both are scored clean, late or missed like the rest, and a miss costs only the wait.
3. **One picture for everyone** (replaces 0103's stacked lanes): every runner is on the one walkway, the camera following the pack. One player is seen at half 0103's one-player scale (the owner's "zoom out 2x"), two to four a little further out (0.42). The runners stand a step apart down the picture and spread across the climbing net, so they do not sit on top of one another.
4. **Nobody leaves the picture:** a runner who drops more than 4.6 u (about 3.5 s) behind the front one is carried along by a breeze (leaves blow past them) until they catch up. A run the breeze carried is never kept as a best or put on the record board. The front runner still wins.
5. **No numbers in play with two or more** (0088 kept): the split signs, the running time and the finish card with the time show only when one child runs alone; the ghost shows only then too (two to four race each other).
6. **The ground is the art's:** the walkway goes up and down stairs and sloped rope bridges between treehouse decks (`ground` in the course data); the engine's timing does not change with it (a place's x is still the second a walk reaches it).

## Consequences
- Pacing: `node tools/pacing-check.mjs ninja-course` passes with the exception printed. A game without its own owner-approved exception is held to 0070 as before.
- The rig (`tools/playtest.mjs`, 1c, 2m and 4m, three seeds each): everyone finishes in 73 to 84 s, nobody is carried at the cap; a slower child in a pack of two to four is carried by the breeze for up to about a third of the round. Stars are now 80 s and 68 s (a perfect run is about 63 s).
- Not checked yet: real children on the real TV (whether arms out is read well side-on to the camera, whether the vine's reach is clear without words, how often the breeze carries a real slow runner).

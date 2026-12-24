# 0243: Cubo levels up as the family plays, and each level opens more of Create
Status: Accepted (owner, 2026-12-24); amends 0056 and 0099 (everything in Create open at once) and 0106 (its "no weekly challenges" now allows one as a bonus); not built yet
Date: 2026-12-24

## Context
The owner: "it starts simple and small and the more you play Orlis, the more create options you unlock", with a very limited first game as a tutorial, and Cubo levelling up as you play and create.

## Decision
The owner picked one set ladder, the same for every family, over three others: picking one of three presents at each level, collecting pieces from each game played, and opening tools by making games.

1. **One Cubo level for the whole family**, not one per child.
2. **Playing any game and finishing a game you made both count**, win or lose. Nothing depends on skill.
3. **The first game is a guided tutorial** with very few choices: Collect, two places, three things, one of three titles.
4. **What opens, in order** (the counts are a first guess, to tune in play):

| Level | Reached by | Opens |
|---|---|---|
| 1 | the start | the guided first game |
| 2 | finishing it | Keep up, how fast, how many, 15 things |
| 3 | about 3 more games | Stack, 2 more places |
| 4 | about 5 more | bombs, sizes, Who wins |
| 5 | about 8 more | mixing two kinds of game |
| 6 and up | a few more each | rule cards, then levels and a boss |

5. **Some games give a bonus piece** when played (a snowman from Snowman Rescue). Most need not.
6. **A weekly challenge may only be a boost**, never the one way to a level or a piece. None is built until the owner has seen it.
7. **Unlocks are a surprise present**: no targets, no progress bars. Nothing is lost, and nothing is sold.
8. **A grown-up can open everything at once.** Games a family has already made keep all their pieces.

## Consequences
- A set ladder ends: new rungs are added as Create gets new pieces and tools.
- The family's level comes from rounds the server already counts per family and game (`play_totals`), so no new facts about children are kept.
- Levels in a game and a boss, shelved on 2026-11-24, are wanted again, as late unlocks.

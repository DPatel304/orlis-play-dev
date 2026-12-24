# 0243: Cubo levels up as the family plays, and each level opens more of Create
Status: Accepted (owner, 2026-12-24); amends 0056 and 0099 (everything in Create open at once) and 0106 (its "no weekly challenges" now allows one as a bonus); the guided first game (point 3) is built, the levels not yet
Date: 2026-12-24

## Context
The owner: "it starts simple and small and the more you play Orlis, the more create options you unlock", with a very limited first game as a tutorial, and Cubo levelling up as you play and create.

## Decision
The owner picked one set ladder, the same for every family, over three others: picking one of three presents at each level, collecting pieces from each game played, and opening tools by making games.

1. **One Cubo level for the whole family**, not one per child.
2. **Real play time is what earns a level**, not a number of games. A minute counts when a round is running and someone in it is moving; menus, results and an empty room count nothing. Games the family made count the same as Orlis's own, and so does a round left early. Nothing depends on winning or skill.
3. **The first game is a guided tutorial** with very few choices: Collect, two places, three things, one of three titles.
4. **What opens, in order** (minutes of play in all, a first guess to tune in play; the usual round is 90 seconds):

| Level | Reached by | Opens |
|---|---|---|
| 1 | the start | the guided first game |
| 2 | finishing it | Keep up, how fast, how many, 15 things |
| 3 | 10 minutes | Stack, 2 more places |
| 4 | 30 minutes | bombs, sizes, Who wins |
| 5 | 1 hour | mixing two kinds of game |
| 6 | 2 hours | rule cards |
| 7 | 3½ hours | levels and a boss |

5. **Some games give a bonus piece** when played (a snowman from Snowman Rescue). Most need not.
6. **Finishing the week's Family challenge adds a boost**, 15 minutes of play as a first guess. It is the challenge already on Home, one a week for the family together, and never the one way to a level or a piece.
7. **Unlocks are a surprise present**: no targets, no progress bars, and the play time is never shown, so nobody stays on longer to fill a clock. Nothing is lost, and nothing is sold.
8. **A grown-up can open everything at once.** Games a family has already made keep all their pieces.

## Consequences
- A set ladder ends: new rungs are added as Create gets new pieces and tools.
- The level is worked out from one number of minutes for the family, against one table of levels, so the measure and the steps are each changed in one place. The server already keeps seconds per family and game (`play_totals`); rounds of made games and rounds left early must be added, and seconds with nobody moving left out. No new facts about children are kept.
- Levels in a game and a boss, shelved on 2026-11-24, are wanted again, as late unlocks.

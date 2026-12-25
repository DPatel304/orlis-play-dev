# 0245: Cubo's levels, as built: five steps, Extras inside Game
Status: Accepted (Claude, under 0243, 2026-12-24); follows 0243 and 0242; more steps added by 0253, 0257 and 0258
Date: 2026-12-24

## Context
0243 set the ladder. Rule cards, mixing two kinds in one game, levels and a boss are not built yet, and the new Create screen (0242) had no way to reach bombs, sizes or Who wins.

## Decision
1. **Five levels for now**, in one table (`app/src/create/levels.js`). Each opens only what exists; the rest of 0243's ladder joins as its tools are built.

| Level | Reached by | Opens |
|---|---|---|
| 1 | the start | the guided first game |
| 2 | finishing it | Keep up, speed and how many, 15 things |
| 3 | 10 minutes | Stack, snow and night, 25 things |
| 4 | 30 minutes | Extras (a bomb, sizes, Who wins), about 35 things |
| 5 | 1 hour | sunset and autumn, every thing |

2. **Extras is a card inside Game**, so the main screen is the same four cards and one Play button at every level.
3. **What is closed is not shown** at all: no locks, no hints.
4. **A minute counts** while the round runs and somebody has moved in the last 10 seconds. The server keeps one number for the family; play while it is out of reach is sent later. A family from before starts with the rounds already counted.
5. **The present comes after a round's results**: Cubo steps out of the box with "New in Create!" and up to four cards.
6. **The grown-up switch** is in Settings: Create, "As you play" or "All open".
7. **A correction to 0243, point 6:** the Family challenge is not on Home (the "This week" box took its place on 2026-12-16). It still counts in the background and gives its boost. Whether it comes back to Home is the owner's to pick.

## Consequences
- Not built yet: bonus pieces from some games, mixing, rule cards, levels and a boss.

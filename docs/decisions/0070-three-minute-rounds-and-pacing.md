# 0070: Games are 3-minute rounds, paced for 3-year-olds in layers (actions every 3-5 s, a surprise every 10-15 s, a new zone every 25-35 s, two rests)
Status: Accepted (2026-11-30)
Date: 2026-11-30

## Context
The owner wants to describe a game in a short paragraph and have Claude build a full Orlis game from it. The look is defined (0038-0041, 0069). Pacing and length were not.
- Pop Party and Tiny Dash both run 2 minutes today. Tiny Dash's "switch it up about every 20 seconds" route (the owner's idea) worked well.
- The owner chose **3-minute games** and **3 years old** as the youngest player.
- A flat "something new every 10 s" is right for surprises, but too fast for 3-year-olds to *learn* new moves.

## Decision
- **A round is 3:00 by default.** The allowed range is 2:00 to 4:00, for a stated reason (for example a short warm-up game). Story adventures like Last Known Position are a separate kind and are not bound by this.
- **Pacing comes in layers** (the youngest player is 3):

  | Layer | Rule |
  |---|---|
  | Actions (jump, duck, catch, lean) | one every **3-5 s** while active; generous windows |
  | Surprise or new event | every **10-15 s** |
  | Zone switch or twist | every **25-35 s**, so 6-7 zones a round |
  | New move to learn | at most one every **30-45 s**. At most **3 moves plus the main one** (run, reach...) per game. The first **20 s** teach the main move only |
  | Rest (calm, little effort: a ride, a float) | **two**, about **20 s** each, around **1:00** and **2:10** |
  | Dead air | never more than **3 s** with nothing to do |
  | Cues | Cubo's card and call come about **2 s** before a move is needed |
  | Energy curve | warm-up (0:00-0:20), build, peak, rest, peak, rest, **finale (last 20 s)**, celebration and results |
  | Finish | always a celebration. No fail screen and nobody out (unchanged) |

- **A game is planned as a Game Brief before it is built**, following `docs/game-recipe.md` (paragraph to brief to build to checks). The brief's timeline must pass these rules.
- **A pacing checker** (to be built) reads a game's timeline and reports any rule broken. It runs with the other checks before the owner sees a game.

## Consequences
- **Existing games:**
  - Pop Party (2:00) and Tiny Dash (2:00) move to 3:00 when next worked on. Tiny Dash gains a second rest and one or two zones.
  - Games already 3:00 keep their length but get checked against the layers.
- **Engines:** the Tiny Dash route engine becomes a reusable "Run" game type driven by a timeline, so a new run game is mostly data.
- **Tuning:** the numbers can change after the home trial with real children; change them by a new record.

# 0271: Pop Party is harder: balloons get away, and big ones are tough
Status: Accepted (owner, 2026-12-29)
Date: 2026-12-29
Changes: [0247](0247-pop-party-toy-works-glow-beats-freshened.md) (Pop Party's twice as many balloons). Follows: [0263](0263-pop-party-slicing-and-bigger-pops.md)

## Context
The owner: "Can we make pop party more challenging so that you don't necessarily pop all balloons? Make it hard to pop multiple at a time, make the big balloons harder to pop and then can float away without being popped. This gives people a reason to keep playing and try and get higher scores".

With scripted players a round was about 500 pops for one child, over half of them within 0.15 s of the one before, and a child waving both arms scored nearly as much as one who aimed.

## Decision
1. **Fewer balloons at a time** (`MORE` 3 to 1.8), popped at their own size (not 15% beyond it).
2. **A pop blows the balloons around it away**, so the next one has to be chased.
3. **Big balloons take three separate hits** (`BIG_HITS`). Each hit is a boing, swells the balloon and knocks it away. They are worth 6 (they were 1).
4. **Balloons leave.** One waits 4 s in reach (2.5 s by the end of the round), then floats up and away. It can still be popped on its way.
5. **The giant takes 8 slaps, and 3 more for each player after the first** (it was 6), and leaves after 10 s (it was 12).
6. Nothing is lost when a balloon gets away: no lives and no points off.

## Consequences
Scripted players, before and after (6 rounds each; not real children):

| | One child, aiming | One child, waving | Family of four, aiming |
|---|---|---|---|
| Balloons popped | 57% to 32% | 51% to 29% | 88% to 67% |
| Big ones popped | 73% to 24% | 69% to 16% | 95% to 56% |
| Pops within 0.15 s of the last | 62% to 26% | 55% to 25% | 51% to 33% |

Scores are lower than before. A family's best score is still kept but shown nowhere (0202), so nothing on screen changes with it.

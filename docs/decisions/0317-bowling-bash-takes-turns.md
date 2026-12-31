# 0317: Bowling Bash takes turns and has no clock
Status: Accepted (owner, 2026-12-31)
Date: 2026-12-31
## Context
The owner asked for a lane ten times as long and a camera that follows the ball. With four children on one lane the camera can follow only one ball. Asked how that should work, he chose "Take turns" over everybody rolling
together and a screen split in four.
## Decision
- **One child bowls at a time,** round the children in the order they stand, and the camera follows that ball.
- **No clock** (`endless`), so that everybody has the same number of balls: 10 alone, 6 each with two, 4 with three, 3 with four. That is about 90 seconds.
- **What is special comes by the time round,** the same for everybody: a giant ball, sliding pins, golden pins last.
## Consequences
- An exception to [0115](0115-every-round-is-90-seconds.md) for this game, as Big Swing's is ([0129](0129-big-swing-turns-of-three-swings-and-no-clock.md)); the pacing rules for timed rounds do not apply to it.
- With four playing a child waits about 20 seconds between swings.
## Replaces
Nothing.

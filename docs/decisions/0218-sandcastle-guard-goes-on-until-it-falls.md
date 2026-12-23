# 0218: Sandcastle Guard goes on until the castle falls
Status: Accepted (owner, 2026-12-23); supersedes [0217](0217-sandcastle-guard-five-minutes-and-losing.md); an exception to [0115](0115-every-round-is-90-seconds.md) (90 s rounds) and to "no fail screen" in [0070](0070-three-minute-rounds-and-pacing.md) for this game; rules 4 (building) and 5 replaced by [0219](0219-sandcastle-guard-ten-levels.md)
Date: 2026-12-23

## Context
The day after 0217 the owner asked: "should I make it unlimited waves, no timer, and families just see how far they can go? But also it's 99% impossible to last more than 10 minutes, and half of the people lose at 5 minutes". Talking the moves through, he settled one job for each: digging builds and repairs, "hands up + wiggle to shake off the crabs", "and then wheels on the bus to shoot faster". Running left the game.

## Decision
1. **No clock and no last wave.** A wave a minute, each ending in a breather, with the wave's number on the screen in place of the clock. The Crab King leads every fifth wave. From the sixth wave on the crabs are 1.6 times as hard to pop and to shake off each wave.
2. **Every round ends with the castle falling**, and that is an achievement: confetti, "You reached wave 6!", and "New record!" when the castle stood longer than it ever has for that many players. Nobody is out on the way, and there is no "game over".
3. **How long it lasts:** about half of first-try families are out by 5 minutes, and almost nobody lasts past 10, measured with the playtest rig's simulated families until real ones have played it.
4. **Each move has one job, and shows that it works.** Dig and lift: the next block rises with each scoop, and with a full turret the sand mends the gatehouse, never above its first height. Wheels on the bus: the turret glows and shoots up to twice as fast. Hands up and wiggle: the crab on the child's turret wobbles more and more, then tumbles off; with none there it helps at the gatehouse or, a bit slower, on a friend's turret.
5. How the crabs take the castle apart is as in 0217: 8 s on a turret, then its top block; a flat turret sends them to the gatehouse.

## Consequences
- The move cards have a new one, `wiggle` (both hands high, the body going from side to side). The game reads it itself: both hands over the nose, and one going from side to side.
- The shell tells a game's `headline()` whether the round was a new record, for any game that wants to say so in the results' big words.
- Not checked yet: how long real families last, and how well a real camera sees the wiggle.

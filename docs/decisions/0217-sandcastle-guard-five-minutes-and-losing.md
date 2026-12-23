# 0217: Sandcastle Guard is five minutes long and can be lost
Status: Superseded by [0218](0218-sandcastle-guard-goes-on-until-it-falls.md) (was Accepted, owner, 2026-12-22); an exception to [0115](0115-every-round-is-90-seconds.md) (90 s rounds) and to "no fail screen" in [0070](0070-three-minute-rounds-and-pacing.md) for this game
Date: 2026-12-22

## Context
The owner, talking through Sandcastle Guard's rebuild: "I want it to take a while to build and upgrade towers, and I want it to take a while to lose. For the first level, the win rate should be 30%", then "Let's go with 5 minutes". Of four ways to be attacked he chose the crabs knocking blocks off the turrets: "I like the first". 90 seconds is too short to build anything slowly, and a win rate needs a way to lose.

## Decision
1. **One round is 5:00**, with its clock on the screen: five waves of a minute, each ending in a breather. A castle that still stands at the end has won.
2. **It can be lost.** A crab that reaches a turret sits on it for 8 s and then takes its top block. When a child's turret is flat its crabs go for the gatehouse, and the castle falls when the gatehouse has crumbled. The Crab King goes straight for the gatehouse and stays until he is shaken off.
3. **Losing stays kind.** Nobody is out, a flat turret still shoots and can be dug up again, the crabs dance on the castle, and the results say how far the family got ("So close! Wave 4 of 5"). No sad picture and no "game over".
4. **Level 1 is tuned to about 30% wins on a family's first tries**, measured with the playtest rig's simulated first-timers until real families have played it.
5. 0115 and 0070 are unchanged for every other game. Another long or losable game needs the owner's word, as this one had.

## Consequences
- `app/test/hud.test.mjs` lists the game's 300 s beside Paint Plane's 180 s. The pacing checker's rules are for 90 s and 3:00 rounds, so the game has no timeline for it.
- Not checked yet: the win rate with real families, and whether five minutes of digging and running is too tiring for small children.

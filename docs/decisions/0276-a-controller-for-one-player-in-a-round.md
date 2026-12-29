# 0276: One player may steer with a game controller during a round
Status: Accepted (the owner, 2026-12-28, who said yes to a pitch where the spotter catches people "using a controller or by pointing"); an exception to the body-only rule in [0116](0116-the-rules-for-making-a-new-game.md) and to "only Start and B count during play" in [0101](0101-controllers-drive-the-menus.md)
Date: 2026-12-29

## Context
The owner asked for a party game that "doesn't solely rely on motion". In Cubo in the Crowd three children hide with their bodies and one looks for them, which a controller suits well. Until now a controller only drove the menus.

## Decision
1. **A game may read a controller for one player's part**, through the kit's `padNow()`: a direction, and whether A is down.
2. **It is never needed.** The same part can always be played by pointing, so a family with no controller misses nothing. The game takes the controller only once somebody uses it.
3. **Start and B stay the shell's** (pause and back), in every game.
4. Every other game stays body tracking only until the owner asks.

## Consequences
- Cubo in the Crowd is the only game that uses it. `app/test/crowd-cubo.test.mjs` checks the stick, the button, and that a controller lying still changes nothing.
- A downloaded game's sealed worker sees no controllers; it gets null there and pointing still works.
- Not tried with a real controller yet.

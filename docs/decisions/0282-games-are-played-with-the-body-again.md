# 0282: No game reads a controller during a round
Status: Accepted (the owner, 2026-12-29); supersedes [0278](0278-a-controller-for-one-player-in-a-round.md)
Date: 2026-12-29

## Context
Cubo in the Crowd let its spotter use a game controller (0278). The owner, a day later: "take out controller support. The fourth player is also playing using motion. They play as a cubo that is a different color and they have to move over the cubo they think is another player and then clap to tag them". A clap was built and measured; then he asked for something easier to read as a "click": "One hand to point, other hand above head to click?", and picked that.

## Decision
1. **Every part of every game is played with the body.** The kit's `padNow()` is gone. A controller still drives the menus, and Start and B still work during play ([0101](0101-controllers-drive-the-menus.md)).
2. **Cubo in the Crowd's spotter** points with one hand and puts the other above their head to tag.

## Consequences
- `app/src/ui/gamepad.js` is as it was before 0278. The body-only rule of [0116](0116-the-rules-for-making-a-new-game.md) has no exceptions again.

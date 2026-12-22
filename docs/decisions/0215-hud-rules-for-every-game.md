# 0215: One HUD for every game, with a short list of extras
Status: Accepted (owner, 2026-12-22)
Date: 2026-12-22
Amends: [0034](0034-hud-anchors-and-docks.md) (the faces never dim; the corner holds only faces)

## Context
The owner, on Snowman Rescue's own sun track and camera window: "the HUD looks vastly different than other games. I want the HUD to be pretty consistent throughout all games". Then: "I want some 'rules' in place as to how the HUD should look for all games ... I want a HUD that is consistent and standard, but allows for some flexibility for different game types", and "if it aint broke don't fix it".

All 26 games were compared side by side. Twenty already matched. Snowman Rescue, Sky Painter, Save the Harvest, Stack It High, Cubo's Board Game and Last Known Position did not. Quiet faces also faded to 70%, which looked like a child the camera had lost.

## Decision
- Six rules hold in every game: faces top left, clock top right, move card left middle, one main meter right middle, no words or score numbers in play, and the shell draws it all.
- Six extras are allowed, each with one place: a second meter (left edge), one team count (under the clock), a count that is the game (top middle), a child's own things (at their feet), turns left (bottom left), a guide's window (top left while they talk).
- The faces never dim.
- The full page is `app/src/games/UI-STANDARD.md`; `app/test/hud-docks.test.mjs` checks every game on Home.

## Consequences
- Sky Painter, Save the Harvest and Last Known Position show the faces. The raven's bar moved to the left edge. Stack It High's tallest tower moved under the clock. Cubo's Board Game lost its corner cards and its big words in play; the eggs of the child whose turn it is sit at their feet.
- Games that already matched were not changed.

# 0146: Themes are painted first, from simple layers: as little scenery drawn by code as we can
Status: Accepted
Date: 2026-12-12
## Context
The theme work (0144) has moved game backgrounds from code-drawn shapes to shared painted pictures: Spring, Summer, Autumn, Winter, Neon Night, the top-down Spring pieces, the painted clouds and sun in 3D Spring, and a test house made of painted pictures on a 3D box (`kit3d/picture-house.js`, 2 draws). More themes are coming (Strange Planet, Playroom, Sketchbook, Dino Valley, Candy Town). The owner set the goal of this work: "So the end goal is to not have too much drawn by code", and: "backgrounds should be very simple and can be made up of multiple assets layers if needed. Is that better than individually painting backgrounds like we used to?"
## Decision
- In every theme, 2D and 3D, scenery is a painted piece wherever one can do the job: skies' objects (sun, moon, clouds, planets), land strips, trees and plants, buildings, floors and walls, props.
- Backgrounds are very simple and built from layers of shared pieces (sky, far, middle and near strips, a few trees or props), not one picture painted for each game. A game picks a theme and its pieces; swapping one piece changes it in every game on that theme. Layers also let the camera slide them past each other (2.5D) and let the game's things stand between them.
- In 3D, painted pictures go on simple shapes (camera-facing cards for far things, boxes and slopes for near things, like the picture house) rather than shapes modelled in code. The kit still loads no file itself: the game hands the pictures in (0144).
- Code still draws what has to move, react or carry the play: the players, the things the children touch, effects, glows, and the sky's gradient. It also draws the fallback when the pictures are not there, so every game still works without art.
- Each theme's before/after says what is still drawn by code in its scenery, so the owner can see what is left to paint.
- Speed stays a rule: painted pieces are packed (one texture where they can share it, one draw where they can) so 3D does not slow down (0144, the Speed check).
## Consequences
Each new theme starts with an art batch from the art PC, and code-drawn scenery is removed game by game as its pieces arrive. Games keep their code-drawn fallback, so tests and machines without the pictures still work. Scenery that is still code-drawn is a to-do, not the finished state.
## Replaces
Nothing; adds to 0144.

# 0201: The camera stays on in standby on Home
Status: Accepted (owner, 2026-12-21)
Date: 2026-12-21
## Context
0049 turned the camera off on Home. The owner: "Is there a way to keep it on while we are in the main menu, but perhaps not utilize as many
resources while it is running?" Each game start then waited for the camera to open again.
## Decision
- On Home and its pages (Home, All games, the Store, Create Pro, Who's playing?) the camera stays open in **standby**: a 320x180 picture,
  5 a second (`STANDBY`, `tracking/budget.js`), and **no tracker** - nothing looks at the picture, nobody is tracked, no hand mode.
- A game takes the same camera back to full size (`applyConstraints`, no new `getUserMedia`), so it starts without waiting for the camera.
  Back on Home it drops to standby again. The intro and a story (a passive game) keep it off.
- A camera picked in Settings while on Home is opened in its place, in standby.
## Replaces
From 0049: the line "No camera on home" (the camera is on, but Home still never tracks or uses it). The rest of 0049 stands.

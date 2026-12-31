# 0316: Every game finds the picture quality this machine can keep up with, and remembers it
Status: Accepted (owner, 2026-12-31)
Date: 2026-12-31
## Context
The owner, on making games run smoother on a weak machine such as the box (0315), said "Do this" to two ideas: let 2D games soften slightly when a machine struggles, as 3D games already did, and remember each
machine's best 3D quality instead of stuttering down to it again every round.
## Decision
- **A 2D game that runs under about 38 frames a second for three seconds is drawn at fewer pixels:** about 1600x900, then 1280x720. Home and its pages stay at full sharpness.
- **What a game stepped down to is kept on that machine,** each game its own, and its next round starts there. A day later it tries one step better, in case the machine was only busy.
- One governor for both (`app/src/toolbox/governor.js`). 3D keeps its own steps (0131).
## Consequences
- A machine that keeps up never sees a difference.
- A game slow for another reason than drawing (the body tracker on the same thread) is softened too.
## Replaces
Nothing. Builds on 0131.

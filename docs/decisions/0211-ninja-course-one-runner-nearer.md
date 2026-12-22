# 0211: Ninja Course's camera comes in a little more for one runner
Status: Accepted (offered to the owner in the tour of every game, 2026-12-22; he has not answered yet)
Date: 2026-12-22
Amends: [0178](0178-ninja-course-camera-comes-in.md) (its one-player number only)

## Context
In the tour of every game (one screenshot each), Ninja Course's runner was small under a lot of empty sky.

## Decision
- `ZOOM.one` goes from 0.6 to 0.68 (`types/course-route.js`). `ZOOM.pack` stays 0.55: any nearer and the last runner of a spread-out pack leaves the picture.

## Consequences
- One runner alone is about 13% bigger, with less of the course in view ahead. A family round is the same size as before.

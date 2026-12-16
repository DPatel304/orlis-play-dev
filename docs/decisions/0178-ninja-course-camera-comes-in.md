# 0178: Ninja Course's camera comes in so runners are big enough on a TV
Status: Accepted (owner, 2026-12-16)
Date: 2026-12-16
Amends: [0127](0127-ninja-course-five-moves-and-one-shared-picture.md) (its zoom only)

## Context
0127 put every runner in one shared picture, zoomed out to half of 0103's one-player lane (`ZOOM.one` 0.5) and a little further for a pack (`ZOOM.pack` 0.42), because the owner asked to see more of the course. The all-games playtest (2026-12-16) found the runners too small to follow from the sofa: in a family round each runner was a small figure, and the four bunched together. The owner asked for all of the playtest's fixes ("Do all of the above").

## Decision
- The camera comes in: `ZOOM.one` 0.6 and `ZOOM.pack` 0.55 (`types/course-route.js`). Everything else in 0127 stands: one shared picture, the camera following the pack, the walkway at the same height.

## Consequences
- In a 4-player round a runner stands about 13% of the picture's height instead of about 9%. Less of the course is in view ahead.
- If the owner wants more of the course back, `ZOOM` is the one number to change.

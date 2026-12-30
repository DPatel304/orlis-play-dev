# 0295: Going down from Home, the All games button becomes the page's title
Status: Accepted (owner, 2026-12-30; amends 0290)
Date: 2026-12-30

## Context
The owner: "how is the transition from home to 'all'. Do the two screens flow well together?" Mostly: it is one smooth scroll. But pressing "All games" led to a page that never said "All games", past an empty stretch of sky.
Shown a video of the two side by side, the owner chose "Only the smoother move" (and not Cubo acting out the highlighted game, which was offered with it).

## Decision
- The All games button slides up with the page and becomes its title, top left, over the first row. Going back up, it slides down and is the button again.
- The title keeps the button's small down arrow. Further down it scrolls away with the rows, and the arrow at the bottom of the screen says there is more, as before.
- With Calmer motion it changes at once, with no slide.

## Consequences
- The first row of games sits 11 units lower than the rows after it do, to leave room for the title.

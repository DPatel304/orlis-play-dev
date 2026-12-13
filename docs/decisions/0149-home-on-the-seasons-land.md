# 0149: Home sits on the season's land
Status: Accepted
Date: 2026-12-12
## Context
Home dressed for the season (0148) was built, then the owner found it "too busy again". Of three calmer mock-ups (Today's Home with a seasonal header; Cubo and the land, with no bar; Today's Home on the land) he picked the third.
## Decision
- Home is today's Home, unchanged: the rows, tiles, focus, remote, pop-outs and the small face in the corner (0097, 0098, 0100).
- When a season is on, the backdrop behind the page is the season's painted land (the theme from 0144, drawn by `ui/home-season.js`) instead of the highlighted game's blurred art, with a lighter scrim so the land shows (`clean-home.css` `.home.seasonal.landed`). Nothing else is added: no header bar, no big Cubo, no tile pieces, no drifting flair.
- The setting stays as in 0148: the real season by default, one held, or off in Settings > Screen > Home season. Off shows the highlighted game's art as before. Discover keeps its own look.
- Until the land's pictures have loaded, Home shows the game's art, then switches to the land.
## Consequences
The season shows as a calm change of scene, and the page reads as it did before. Changing the season is still a setting, not a release; a new season needs only its theme.
## Replaces
0148 (the page's dressing). The season setting from 0148 is kept.

# 0237: The intro's doors open only once Home's land is painted
Status: Accepted
Date: 2026-12-24
## Context
Since Home's lighter loading, the Season window's doors (0184, 0186) could open for a moment onto a dark page, before the season's land was painted.
Having Cubo already standing in the snow as the doors open was tried the same day and the owner turned it down ("I don't like cubo already waiting there in the intro"), so Cubo still rises with the tiles (0188).
## Decision
- The doors stay shut on the logo until Home's land is painted behind them (1.2 s at most, 1.5 s if Home never comes), then open as before: the camera tilts down from the sky, then Cubo and every tile rise together.
- While shut they cast no shadow, so no seam runs down the logo.
## Consequences
- No dark frame between the logo and Home; on a slow start the logo rests a moment longer.
## Replaces
Nothing; 0184, 0186 and 0188 hold.

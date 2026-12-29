# 0288: Home's row tiles are 1.5 times bigger, the box on top a little shorter
Status: Accepted (owner, 2026-12-29)
Date: 2026-12-29

## Context
The owner: "On the main screen, the tiles look small. Should we increase the size of the regular tile by 1.5?" At that size the row under the box ran off the bottom of the screen, so: "Let's do 1.5 and trim top tiles please."

## Decision
- A game's tile in Home's rows is 33 units of the screen's height (356 px at 1080), up from 22, and its name, its "Continue playing" tag and the Favorites heart grow with it. Five fit across.
- The box on top is 50 units high, down from 54.4, and starts a unit higher. Cubo stands a little higher too, so the player's name stays clear of the row.
- Below the box, two whole rows show and a third peeks.

## Consequences
- The sizes are in `app/src/clean-home.css` (Section rows Home) and the rows' places in `GROW_*` in `app/src/ui/home.js`; change them together.

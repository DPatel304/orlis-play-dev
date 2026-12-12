# 0145: Castle Defense and Cubion's Long Way Home are removed
Status: Accepted
Date: 2026-12-12

## Context
Castle Defense (also called Tower Defense: towers on a top-down meadow, the family keeping the castle safe) and
Cubion's Long Way Home (the first Storytime story, read by the Story Player) were both hidden from Home with their code
kept. Dharmesh asked for both to go (2026-12-12, "Delete it please" about the tower defense game, and "Also delete
cubions long way home").

## Decision
- Castle Defense is deleted: its game module and art (`app/src/games/castle-defense.js`, `castle-art.js`), its test,
  its menu tile poster and listings, and its playtest screenshots.
- Cubion's Long Way Home is deleted: the story (`app/src/stories/`, `app/stories/`), the Story Player
  (`app/src/games/story-player.js`, which was built around this one story's places), its tests, its painted cover,
  its menu listings, its entries in the playtest, speed check and screenshot tools, and its screenshots.
- Kept: Cubo and the cube character (`ui/avatar-art.js`, `ui/look.js`), the shell's support for passive games and
  for keeping sitters in, the "Still there?" card (Last Known Position still uses it), and every shared asset.

## Consequences
No listed game is a story read by the Story Player now; a later story would bring its own player. The speed check
no longer plays the story. The records that describe the two games (0021, 0022, 0041, 0086, 0098, 0115) stay as history.

## Replaces
Nothing. Both games were already hidden from Home.

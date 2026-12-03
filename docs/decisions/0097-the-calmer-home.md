# 0097: The calmer Home
Status: Accepted (2026-12-03); amends 0086, 0055, 0057, 0058 and 0069's Featured row on Home; its "a child has no Create row" is superseded by 0099
Date: 2026-12-03

## Context
The owner found Home still busy (logo, Play and Create tabs, an accent bar, Featured and My library and Made by us rows). The mock-up in `docs/home/calm-mock/` set the direction; the owner approved layout B (full-size tiles, Home scrolls), then asked that the focused row be bigger and the others smaller, mostly off screen.

## Decision
- **The top is the hero only.** No "Orlis Play" logo, no Play / Create tabs, no purple accent bar over the game's name. The hero (the game's big name, blurb and players over its art) is as 0086. Top right: the weekly-challenge pill and Cubo's face, the profile / settings button that shows who is playing, about 15% smaller (8.84 units, was 10.4). Up from the first row reaches Cubo's face by remote or keyboard; down returns.
- **Three rows** (`home-model.js`, a list of `{ id, title, items }`, so more rows can be added later without touching `home.js`):
  - **Play:** the game last played first, tagged "Play again"; then all the family's games (built in and installed from the Store), the most recently played first; then the never-played, in library order. No game twice. ("Played" times are kept on this PC in `orlis.played`; `orlis.lastGame` stays.)
  - **New for you:** two picks, then the Discover tile. Picks come from the server's Featured slots (the owner's pins, an empty slot filled from the weekly rotation, 0058 / 0069): first a featured game the family does not have (a Get tile) or has but has never played, in slot order; then, if fewer than two, a game on this PC never played; then a featured game already played; then the games played longest ago. The game last played (it leads Play) is never offered. A pick is not the same game as the tile right above it in Play when another will do. No Featured and nothing to offer: just Discover. A pick may also be in Play if it is installed.
  - **Create** (only a grown-up who may create: not a child, not a profile waiting to be let in, not the Creator app, and only when the Create page can be opened): the family's made games first (with the maker's face, as "Made by us" had, 0057), then open slots, three tiles at least; with three or more made games, all of them and one open slot at the end. An open slot is a game tile's size, frosted, a dashed outline, a "+" in a soft disc and "Make a game"; focused, the hero says "Make a game" with a one-line blurb; picking it opens the Create page. A child, who has no Create row, finds the family's made games at the end of Play.
  - "Testing" (a creator's game on this TV) stays below the others while it is live.
- **The focused row is big; the others are small.** The focused row shows full-size tiles. Every other row's tiles are about 70% size and slightly dimmed. The rows above scroll up off screen; the row below only peeks at the bottom edge (its title and the top of its small tiles); any further rows are below the screen. The hero stays big above the focused row. Moving to another row grows it and shrinks the one left, with a smooth 0.3 s ease (transform and opacity). With Calmer motion on (0095) nothing travels or grows: a quick crossfade. Works for any number of rows, and a long row slides sideways to keep the focused tile in view.
- **The tile zoom (0095)** measures the tile at its final full size: if its row is still growing or sliding, the rows jump to the final state for that moment.
- **Nothing is lost:** Discover by its tile (Store); Create and Create Pro by an open slot / the Create page's own tabs; profile, Settings, Sign out by Cubo's face. Discover (the Store page) is unchanged: its Home button, its category rows and its banner.
- The Create page, Create Pro and Discover keep their own top bars and tabs.

## Consequences
- "Kids can create" (0057) no longer shows a Create row on Home for children; Create stays reachable by the Create page for anyone who gets there. If the owner wants children to have the row again it is one switch (`mayCreate`).
- With nothing played, New for you shows library games after the first ones; as the family plays, it moves to what they have not tried.
- The logo is no longer on Home: only the launch sting and the dev stamp say "Orlis" there.

## Replaces
0086's Featured never-thin row and "whole library" row; 0055's Play and Create tabs on Home; 0058's Featured row (Play again, slots, Discover) and "My library" row; 0057's "Made by us" row and its kids-have-Create-tabs line, for Home; 0086's accent bar and logo.

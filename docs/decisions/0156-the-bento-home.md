# 0156: Home is a full-screen bento box while a season is on, with Cubo, and the rows by mood below it
Status: Accepted
Date: 2026-12-13

## Context
Reviewing Home in Spring and Summer, the owner found the season "still too subtle" and wanted Cubo as the hero. From several rounds
of mock-ups (`orlis/home-seasons/` in the project files) the goals became: it must be obvious at a glance which season is on, without
saying it in words ("I don't want to literally say spring or summer, I just want to show it more visually"); the last game played and
a few featured games must be clear on arrival; and the layout must work with 4 games and with 50+. The owner picked a full-screen
bento box ("Bento should fill the screen. But the user should know they can still scroll down to see more"), with no All games tile,
and agreed that the tiles keep fixed sizes and shapes so a child always finds the same spot ("Sounds good").

## Decision
- While a season is on (Settings > Screen > Home season; the real season by default), Home is the **bento box**: five columns and
  three rows of fixed spots that fill the screen to the right of a big **waving Cubo** (no speech bubble: the owner, 2026-12-13). Every game tile in the box has a
  small **players badge** top right (the people icon and "1-4"), so how many play shows without words from Cubo. The spots never change; what is in them does
  (`home-model.js bentoItems`):
  - **big** (two by two): the game last played (Play again), else the first of the family's games;
  - **f1-f4**: featured, the season's games first (`season-games.js`), then the family's other games;
  - **tall**: **Surprise me**, a game picked at random (never the one last played);
  - **m1-m3**: three more of the family's games, the latest played first; with fewer games, the empty spots become one
    **Get more games** tile across them;
  - **wide**: **Make a game** for a player who may make one, else Get more games.
- Below the box is the "all games" view: the gifts while any is left, a row for each mood, New for you, Made by us, Testing. The first
  row **peeks at the bottom edge**, so it is clear there is more; **Down** from the box's bottom row scrolls to the rows (Cubo steps
  away and the rows are as on today's Home), Up comes back. In the box the remote moves one cell at a time (`bentoMove`).
- **The season is shown, never said:** no haze over the land, a livelier picture, a sky tint, and a sun (Summer) or blossoms and petals
  (Spring), still.
- No pop-outs in the box (its tiles are of other sizes). Not customizable for now.
- Home season **Off**: today's Home, unchanged. Discover and the page for a family still waiting to be let in: as before.

## Consequences
The Play row and 0150's bento row are not on Home while a season is on (All games is still the page the mood rows and Discover lead
to). A library of 50 games is still one screen of box and a few rows; a new mood adds a row, never a new spot.

## Replaces
Amends 0149 (Home with a season on is no longer "today's Home on the land") and replaces 0150 (the bento row under Play) while a
season is on.

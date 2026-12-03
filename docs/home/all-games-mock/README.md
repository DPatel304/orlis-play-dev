# The "All games" page: mock-up (stills and a short video, 2026-12-03)

Owner's ask: "When they click All games, I'm picturing a more busy page that has tiles/rows covering the whole screen." This mocks that page at 1920x1080, for the Home being built (rows Play / New for you / mood rows / Create; the **All games** tile ends the Play row). No app code is changed.

## Files
- `g1-top.jpg`: the top of the page, the first tile focused, **with the mood chips**.
- `g2-scrolled.jpg`: scrolled to Wind down / Quick games / Made by us, a tile in Wind down focused (chip "Wind down" lit).
- `g3-no-chips.jpg`: the same as g1 **without the chip strip** (the header is slimmer, so the first section starts higher and a little more of the page shows).
- `scroll.mp4`: 6 s, 30 fps, 1920x1080, no audio. Focus moves along the first line, then down through every section; the ring and lift ease in, the page scrolls smoothly after the focus.
- `allgames.html` + `render.mjs`: the build. `node docs/home/all-games-mock/render.mjs` (starts the app's vite on port 6198; needs ffmpeg for the video). `allgames.html` is not a standalone page: the script loads the real app and puts the page on top, so the CSS, Outfit, `.htile` styles, covers and palette are the app's own.

## Layout
- **Ground**: Home's dark ink, with the focused game's own art blurred and tinted by its accent colour behind everything (it changes as the focus moves), as on Home.
- **Header** (slim, fixed): "All games" left (Outfit 700); on the right a Back hint (pill with the app's `back` chevron, the remote's Back) and Cubo's face (the profile button, same 15% smaller size as in the calm Home mock). The **mood chip strip** sits under the title: one chip per section with its mood colour dot, the current section's chip lit. (On the remote a chip would jump to its section.)
- **Sections**: a heading (a small bar in the mood's colour, the name, the count) and its tiles in a **7-wide grid** that wraps to as many lines as needed. Tiles are Home's tile (16:10, cover art without painted title, the name as words over it, Home's long-name rule) at about 0.9 of Home's width. Between sections 3.6 units; at 1080p three to four sections' worth of tiles show at once.
- **Focus**: Home's treatment, scaled down: lift, scale 1.08, white ring plus the game's accent ring, glow. Nothing big at the top: the page is for browsing.
- **Caption bar** (bottom, fixed): the focused game's name (700) and its one-line blurb, with an accent bar over it; on the right a note for a Store game ("Not on this PC yet: Get it") or "Made by us".
- **Scrolling**: focus on the first line of a section brings its heading to the top; a later line sits near the top; always clear of the header and caption bar.

## The 24 games and the six sections
- Built-in (14), with covers from the app's `covers.js` (`makeCover(...).art`) where it has art: Pop Party, Rocket Race, Leaf Pile, Sky Painter, Keep It Up, Pterry Flight, Stack It High, Animal Gym, Sleepy Bear, Cubion's Long Way Home, Last Known Position. **`covers.js` has no art for Save the Harvest, Peekaboo Garden or Tower Defense** (it never drew them; the owner hid them), so, as Home's `worldOf` does, they get the app's generated cover in their icon colours with their glyph (apple, balloon, a sparkle). Tell me if you want painted covers for them in the real build.
- Made by us (5): drawn by the app's `madeCover` from real recipes: Apple Catch Party, Bubble Bounce, Snowball Stack, Firefly Catch, Cupcake Tower. (Real made tiles also carry the maker's face badge; not shown.)
- Store placeholders (5, "Get" pill like Home's Discover tiles): Dino Stomp, Jelly Jump, Wiggle Worms, Moon Hop, Pizza Pals; generated covers (`generatedArt`) in invented colours.

| Section | Tiles | Who is in it (invented for the mock) |
|---|---|---|
| Get moving | 11 (2 lines) | Pop Party, Rocket Race, Pterry Flight, Animal Gym, Sky Painter, Keep It Up, Dino Stomp, Jelly Jump, Last Known Position, Sleepy Bear, Save the Harvest |
| Play as a team | 10 (2 lines) | Keep It Up, Leaf Pile, Tower Defense, Save the Harvest, Stack It High, Peekaboo Garden, Snowball Stack, Pizza Pals, Cupcake Tower, Bubble Bounce |
| Head to head | 7 | Pop Party, Rocket Race, Save the Harvest, Apple Catch Party, Bubble Bounce, Sleepy Bear, Wiggle Worms |
| Wind down | 7 | Sky Painter, Sleepy Bear, Leaf Pile, Cubion's Long Way Home, Peekaboo Garden, Firefly Catch, Moon Hop |
| Quick games | 7 | Pop Party, Keep It Up, Apple Catch Party, Bubble Bounce, Cupcake Tower, Firefly Catch, Stack It High |
| Made by us | 5 | the five family-made games |

A game can sit in several sections (Pop Party is in three). Section assignments are my guesses for the mock, not a considered rating of each game.

## How a game's mood labels would be set (proposal)
- Each game gets a small list of **moods** in its metadata (`moods: ['move', 'team']`), from a fixed set that matches the sections: `move`, `team`, `duel`, `calm`, `quick`. Built-in games: set in the game's module (or a table next to `BLURB` in `menu.js`), by us. Store games: the author sets them in the game's manifest and a human reviewer checks them at publish time. Family-made games: no labels to pick; **Made by us** is automatic (everything made here), and the game gets labels derived from its recipe (for example every Keep-up or Stack job gives `calm`/`team` hints, a bomb or "who wins" mode gives `duel`, a 1 minute length gives `quick`), which the maker never sees.
- The page builds each section from the labels: a section is simply "all games with this mood", in library order; an empty section does not show (and its chip does not). **Made by us** and **Quick games** can be computed (made flag; round length under about 2 minutes).
- The same labels would feed the Home mood rows (2-3 of them): the Home row picks its moods from these, so there is one source.
- "Play as a team" versus "Head to head" depends on the modes a game actually has; a game with both (Pop Party) takes both.

## Worth knowing
- The mock has 24 games and fills the page; a family with 6 live games would see most sections with one short line, which is a good deal emptier than this. Sections with fewer than 3 tiles could merge or hide in the real build.
- Chips versus none (g1 / g3): chips add a way to jump on a remote (select a chip, OK) but cost one extra focus stop and about 8 units of height; with the sections' headings already showing, g3 is the quieter page.
- The names in the Home mock and this one (Pterry Flight, Tower Defense, Peekaboo Garden) are the games' real names; "Castle Defense" in the brief is `castle-defense`, shown as Tower Defense.

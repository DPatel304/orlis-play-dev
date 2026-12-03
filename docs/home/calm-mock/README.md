# A calmer Home: mock-up (stills only, 2026-12-03)

Owner's ask: Home still feels busy. Remove the Play / Create tabs; Create becomes a third row with three open slots (a click goes to the Create page); maybe drop the logo, and then put the double-square mark where Cubo's face is.

These are stills of the real Home (the real app, 1920x1080, a grown-up signed in), with the page changed from the script only. No app code is changed. Rebuild with `node docs/home/calm-mock/render.mjs`.

## What changed against today's Home
- The "Orlis Play" logo and the Play / Create tabs are gone (top left is empty; the game's big name now starts higher).
- A third row, **Create**, under My library, in the same row style. Three **open slots**, the size of a game tile: frosted, dashed outline, a big "+" in a soft disc, the words "Make a game". The focused slot gets the same lift, white-and-accent ring and glow as other tiles, with the hero text switching to "Make a game" and a one-line blurb. (In the real build a click on a slot goes to the Create page.)
- To fit three rows on a 1080p screen the rows sit closer (19.8 units apart, was 24.8), the tiles are 12% narrower (21.4 units, was 24.4), and the hero name and blurb sit slightly higher. Everything else (hero art, name, blurb, players, Featured, My library, Discover tile) is the real Home. All three rows are whole on screen at rest, so no scrolling is needed and `a-create-focused.jpg` is the same page with a slot focused.

## Files
- `a-home.jpg`: variant A at rest. No logo; Cubo's face top right, 15% smaller.
- `a-create-focused.jpg`: variant A, the middle open slot focused. (The first slot focused lifts over the "Create" label, as the first tile of any row does; this shot uses the middle one so the label stays clear.)
- `a-made-by-us.jpg`: variant A where the first Create slot holds a family-made game (a cover drawn by the app's own `madeCover`, name "Apple Catch Party") and two open slots remain. Real made-game tiles also carry the maker's small face badge; not shown here.
- `b-home.jpg`: variant B. No logo; the top-right is the two-square Orlis mark (the `.lm` mark from `brand.js`) at the same size as Cubo's face today, on a soft frosted tile so it reads on any picture.
- `a-vs-b.jpg`: top strip of each, with the top-right corner enlarged.
- `render.mjs`: the script.

## Worth knowing before choosing
- The top-right face is not decoration: it is the **profile / settings button** and it **shows who is playing** (Cubo's face is the signed-in profile's avatar; it also makes small idle faces, decision 0086). Variant B removes the "who is playing" cue from Home, and the button would need a different way to say whose profile it is (for example a small name or colour dot), or the cue moves elsewhere.
- Variant A at 15% smaller keeps that cue and is a quieter corner; the mock shrinks only the button, not its hit area rules.
- The mark in B is white on the dark art; on a very bright game picture the frosted tile carries it.
- Once the logo is gone, nothing on Home says "Orlis" except the launch sting and the dev stamp.
- Create-row slots are mock-only: the model (`home-model.js`) has no such row yet, and "Made by us" (0057) would merge into this row if the owner picks it.

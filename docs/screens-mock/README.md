# Three screens in the new Home look (mock-ups)

Owner-approved package: Discover, the Create landing and the pause card, redone to feel like the same product as the new Home (0100): dark, the focused thing's art behind and softly dimmed, square tiles with pop-out-style ring, a minimal top, Outfit, no heavy white cards. **Mock-ups only: no app code was changed.**

`node docs/screens-mock/render.mjs [discover,create,pause,compare]` makes all of it (1920x1080 JPEGs). It loads the real app (vite on port 6411, a temp Orlis Server with a faked signed-in family, as `app/tools/screen-tour.mjs` does) and restyles it with injected CSS/DOM; no network, no new dependencies. Helpers: `world.mjs` (server and page), `create.mjs`, `pause.mjs`, `virtual.mjs` (the tour's virtual clock), `compare.mjs`.

## Discover: `d1-discover.jpg`, `d2-discover-owner.jpg`, `before-after-discover.jpg`
- Same layout as Home: the focused game's art full screen behind (dimmed with Home's own scrim), its name and the players icon small at the top left (no paragraph), small row titles, rows of square covers (26.7 units, six across), the focused tile at x1.1 with the white ring. The CSS is Home's own pop-out rules from `ui/menu/home.css`, aimed at Discover.
- Rows are the ones Discover has today (New, High energy, Music & dance, Together, Calm, Little kids). The first is titled **"New this week"** here, as the brief asked; today's code calls it "New" (`app/src/services/store.js`), a one-word change if approved.
- Each tile has a small cream **Get** badge (download arrow) in its top right corner instead of the big pill; "Try it" in the owner's row is the same small badge. The game's name is drawn on the cover in the cover lettering (bold caps, dark outline), because a Store cover does not carry its own title.
- Way back: a small **"< Home"** pill (frosted, white text) at the top left with the name and players right after it; Cubo's face at the top right as on Home. (The alternative, Back on the remote only, would leave the pill out; the remote's Back already does this today.)
- `d2` is the owner view: the first row is **"Waiting for your OK"** (Try it badges); the family view `d1` hides it.
- Stand-in games: the tour's gradient-and-glyph Store covers (the temp server has no real Store art), so the covers are plainer than real ones would be.

## Create landing: `c1-create.jpg`, `c2-create-with-games.jpg`, `before-after-create.jpg`
- No tabs, no logo, no blue banner, no white page. A dark screen with a soft, dimmed kit world behind (the meadow scene from `assets.scene`, sky, sun and hills, no pieces).
- **Cubo large** on the right, waving (the real Create canvas, with the arms-up ring), "**Make a game**" big on the left and one line, "**Raise both arms to start**" (the arms version; with a controller or remote it would read "Press A to start", not drawn).
- The family's games and open slots are one row of square tiles (Home's size, shadow and lit ring): made games show their cover with the name in the art (the real cover painter with its title), open slots are the frosted dashed "+ Make a game" tiles Home already uses. "Our games" with a small "0 of 3" / "2 of 3" sits above. `c1` has three open slots (first one lit), `c2` two made games and one open slot.

## Pause card: `p1-pause.jpg`, `p2-still-there.jpg`, `before-after-pause.jpg`
- The game (a real Pop Party round, stepped to mid-round) blurred behind, as the results and How to play do. Centred: big **"Paused"** in the round-start lettering shape but in the logo's colours (owner, 2026-12-04: yellow is the games' own big moments; Orlis's own words use the logo). Look A (`p1-pause.jpg`, `p2-still-there.jpg`): the blue to violet gradient, ink outline, white edge. Look B (`p1-pause-b.jpg`): white, violet outline, soft blue glow. at about three quarters of Ready's size, the game's name small under it with the time left, and **Keep playing** (dark) / **Home** in the results stage's cream bar (the real buttons moved into the real `.rbar` style). Cubo is small **above** the word (calmer than beside the buttons, which pulls the eye sideways).
- `p2` is the "Still there?" variant (the shell does have one, `stillOverlay`): same layout, the words "Still there?" and the card's own line "Wave or step back in to carry on".

## Noticed
- The game's own HUD (corner faces, the clock) shows blurred at the top of the pause still; the results stage has none. A real build would hide the HUD under the pause card.
- The hand-glow orb (`#over` canvas) is hidden in the Create and pause stills; in the real app it would show wherever the player's hand is.
- Discover's first row focus, scroll and "Home" behaviour are only drawn, not built: the real page still has its old classes (`.home.discover`) and would need `home.js` to stop treating Discover as a separate look.

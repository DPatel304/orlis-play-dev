# 0102: All big lettering is white with an ink outline; Discover is built on Home's rows; the pause card hides the game's HUD
Status: Accepted (owner, 2026-12-04); supersedes only the yellow colour of the big lettering in 0087, 0091 and 0092 (their other rules stand, and their text is not edited); builds on 0095, 0097, 0098, 0100 and 0101
Date: 2026-12-04

## Context
The owner approved mock-ups (`docs/screens-mock/`) that restyle three screens to feel like the new Home (0100): Discover, the Create landing, and the pause card with "Still there?". Looking at the pause word, the owner tried three looks for Orlis's own words (the logo's gradient, white with a violet outline and a blue glow, and plain white with an ink outline) and chose the simplest, then widened it: the big lettering should be one look everywhere, not yellow for the games and something else for Orlis. Until now the round-start lettering (Ready, Set, GO!), Finished!, Winner! and the big moments were yellow (`touch.sunflower`, 0087, 0091, 0092).

## Decision
1. **All big lettering is white with an ink outline.** Outfit 800 or 900 as before, a white fill (`earth.snow`, `--surface`), a rounded outline in ink (`shade.ink`, `--ink`), and only a soft drop shadow: no gradient, no white outer edge, no glow, no yellow. This is the lettering of Ready / Set / GO!, Finished!, Winner! / It's a tie! / We did it! / Great job!, the big moments stamp (`moments.js`), and the words Orlis itself says (Paused, Still there?, and later sign-in, error and settings headings).
   - On a canvas it is `lettering()` in `games/results-stage.js` and `finishedStamp()` in `games/round-end.js` (the moments stamp calls `lettering()`): an ink stroke with the soft shadow, then the white fill. In a page it is the one shared class `.orlis-word` (`clean-screens.css`, built by `orlisWord(text)` in `ui/screens.js`; the outline is the word drawn again behind it in a ring of shadows, because a text stroke has sharp corners). The two must look the same; to change the look, change those places only.
   - Colours by name (palette names, CSS variables), never new raw hex in app code.
   - **Kept as they were:** the gold crown, the last ten seconds' red clock, the players' colours, game covers' own title lettering.
2. **Discover is built on Home's own rows and tiles**, not a separate look in `home.js`: the same small top (the focused game's name and the 1 to 4 players icon beside it, no blurb), the same row layout and focus (the focused row big, the next peeking), the same square covers (`squares.js`, `popout.js`, `clean-home.css`) with a small cream "Get" badge in the top right corner (Try it, the same, in the owner's row), the focused game's art full screen and softly dimmed, Cubo's face top right. A small frosted "Home" pill (with a back arrow) sits top left, with the name right after it. The first row is named **"New"**. Remote, keyboard and controller behave exactly as on Home (0101): arrows, A, B goes back to Home, L / R jump rows, Select opens the profile. A focused first tile never covers its row's title (Home's title band, 0098 and 0100).
3. **The Create landing** is a dark screen with the kit's meadow softly dimmed behind, Cubo large on the right, waving, "Make a game" big and "Raise both arms to start" under it, then "Our games  N of 3" and the family's slots as Home's square tiles (a made game shows its cover with its name in the art; an open slot is Home's frosted "+ Make a game"). Behaviour is as before (0099; `canMake` gating unchanged). It has the same small frosted "Home" pill instead of the tabs.
4. **The pause card and "Still there?"**: the game blurred and veiled behind (as How to play and the results do), Cubo small above, the big word, the game's name and the time left (for "Still there?": "Wave or step back in to carry on"), then Keep playing (dark) and Home on the results stage's cream bar. **The game's HUD (the corner faces, the clock) is not drawn under the card.**

## Consequences
- 0087, 0091 and 0092 still say "yellow" in their text; this record wins for the colour. Nothing else in them changes.
- The Discover page is Home's page with a different list of rows (`discoverRows`), so a fix to Home's rows or tiles is a fix to Discover. The old 16:10 Discover tile and its CSS are gone.
- Pause blurs the live game once per frame like How to play does (half-size picture, blurred); the game is not stepped while paused.
- Stills of all of it, built and side by side with the mock-ups, are in `docs/screens-built/` (tool: `app/tools/screens-built-shots.mjs`).
- Not decided: Settings, profile, challenges, sign-in and the error pop-up get this lettering when they are redone (a later package).

## Replaces
The yellow fill of the big lettering in 0087, 0091 and 0092. Discover's own 16:10 look (0055, 0097 "Discover is unchanged", 0100 "Discover's tiles are unchanged").

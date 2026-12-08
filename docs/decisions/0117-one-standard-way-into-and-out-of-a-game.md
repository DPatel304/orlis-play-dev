# 0117: One standard way into and out of every game: a fade through the Orlis backdrop
Status: Accepted (2026-12-07, owner approved the proposal: "yes")
Date: 2026-12-07

## Context
The owner, 2026-12-07: "Transitioning from ready set go to the game is weird, because the game is shown blurry in the background but then it 'flips' at the last second to the real game but it's a totally different look. Maybe the blurry background can show something else so that it doesn't suddenly flip when the game starts. I don't know if I love the zoom in and out to start and stop games, is there something a little more generic we can do? ... I want them to be more generic and standard so we don't get weirdness like what I mentioned above."

Both problems came from the same idea in 0095: the way in tried to preview the game (the tile's cover growing to the screen, then softened behind How to play and Ready... Set... GO!; on Play again the live game blurred). A cover is a poster, not the game, so on GO the picture changed. The way out shrank the game back into its tile. Proposed in the project chat: one neutral look everywhere; the owner approved it.

## Decision
1. **The Orlis backdrop.** One plain, branded screen (`app/src/ui/backdrop.js`): a soft wash of Orlis blue to Orlis violet (20 per cent over white), a few large, very faint rounded squares (the logo's shape), and the logo (two squares and "Orlis Play") small at the top centre, clear of Cubo, the hint line, the lettering and the avatars. It never moves. No game is ever previewed: no cover, no blurred game.
2. **The way in, for every game and from every screen.** Built-in, LABS, sandboxed, downloaded and Create-made games alike; from Home, All games, Create, the results stage (Play again), the line-up and the phones' join card. Whatever is on screen fades to the backdrop with the standard page fade (0.3 s, `PAGE_S`, opacity only). The Orlis launch sting strikes as it lands (not on Play again). The backdrop is the loading screen: it stays until the camera is ready (at least 0.8 s; 0.25 s on Play again).
3. **How to play and Ready... Set... GO! happen on the backdrop**, unchanged otherwise (0095's layout C, 0096: Ready Set GO! alone). **On GO the backdrop fades into the live game** over the same 0.3 s. Play again is Ready... Set... GO! on the backdrop.
4. **The way out** (Home or Back to Create, from the results stage, the pause card or "Still there?"): the game fades to the backdrop (0.3 s), it holds 0.15 s, and it fades to the next screen (0.3 s). No zoom, no shrink, no sound. A game made in Create goes back to Create the same way.
5. These are fades already, so the OS reduced-motion setting and Calmer motion change nothing here (0113 point 4). The results stage's own choreography (0088), the power-on signature (0089, 0094) and the pause card's blur (0113) are not part of this and are unchanged.

## Consequences
- Built in `app/src/ui/backdrop.js` (the picture), `app/src/ui/launch.js` (`begin`, `takeCover`, `drop`, `leave`; the tile zoom, the cover, its drift and soft copy and the shrink are removed), `app/src/main.js` (`leaveGame` / `exitGame` for every way out; every round takes the backdrop), `app/src/games/round-start.js` (the backdrop is drawn plain, no veil; `START.coverOut` is `PAGE_S`), `clean.css`. `ui/cover-full.js` is removed (nothing used it any more). Home, All games and Create call `launch.begin()` with nothing of the game.
- The order of 0089 stands: the camera starts only after the backdrop is in and painted; the sting is started from the launch clock (capped steps) and never cancelled; the backdrop is the one screen that may freeze.
- Tests: `launch.test.mjs`, `round-start.test.mjs`, `home-page.test.mjs`, `all-games.test.mjs`, `clean-menus.test.mjs`, `pop-home.test.mjs` were changed for this record. The real app is checked and filmed by `app/tools/backdrop-shots.mjs` (stills and two short videos in `docs/launch/backdrop-real/`), which replaces `zoom-shots.mjs`.
- A launch is quicker to read: the backdrop is up in one frame, the round began about 1.3 s after the pick in headless Chromium.

## Replaces
0095's tile zoom, the cover as the loading screen and How to play's background, the cover's drift and the shrink home (its points 1 to 4 and 6; its How to play layout, the signature at power-on only and the motion rules stand). 0091's "Play again: Ready Set GO! over the blurred world". 0113's exemption of the tile zoom and cover (the way in and out now use the standard page fade).

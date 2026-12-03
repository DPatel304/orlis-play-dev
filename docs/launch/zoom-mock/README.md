# A continuous way into a game (and back out): a mock-up (not built)

The owner (2026-12-03): "The transition into a game still looks weird to me. Maybe when a tile is selected, a subtle 'zoom' transition is the way to go. The tile grows and fills the whole screen. The transition from logo into the loading screen and then into the game is awkward too. I need the screens to look more consistent."

This shows the proposal in Pop Party. Nothing in the app changed. No audio in the files (the sound is noted below). 1920x1080, 30 fps.

Files: `into-game.mp4` (12.1 s), `back-home.mp4` (2.1 s), `power-on.mp4` (2.5 s), stills `z1` to `z7`.
Rebuild: `node docs/launch/zoom-mock/render.mjs [--work DIR] [--only plate|into|back|power|stills]` (starts the app's vite on 6294; needs ffmpeg and Playwright; the real-app parts take a minute and are kept in `--work`).

## The idea in one line

Every screen from the pick to the first play is the game's own art, and each one grows out of the one before: the tile becomes the cover, the cover becomes the world, the world becomes the play. The logo plays only at power-on.

## Timeline of `into-game.mp4` (seconds from the start of the video)

| Time | Still | What happens | Sound that would play |
| --- | --- | --- | --- |
| 0 to 0.9 | z1 | Real Home, Featured row, the Pop Party tile picked (lifted, ringed). Standing still | none (the tile sound `sfx.nav` is the pick) |
| 0.9 to 1.65 | z2 | **Tile zoom (0.75 s).** The tile grows from its place to the whole screen, edge to edge: a soft start, a quick middle, a small overshoot (about 3 per cent) and a settle. Its own look (name over the art) gives way to the full cover over the first half; the corners go from rounded to square. The rest of Home recedes behind it: 5 per cent smaller, blurred a little, dimmed | the **Orlis launch sting strikes as it lands** (1.65 s) |
| 1.65 to 3.15 | z3 | **The cover is the loading screen** (1.5 s hold). The game's full-bleed cover, drawn at 1920x1080 by `covers.js` (`makeCover` with `w: 1920, h: 1080`), with its own title lettering (Pop Party's is the tilted pink-edged one). The art drifts slowly, 1.00 to 1.03. Nothing else moves. This is where the camera and the body tracker would start (`pose.wake()`) | the sting rings (about 3 s) |
| 3.15 to 3.95 | z4 | **The cover dissolves into How to play (0.8 s).** The cover fades into the game's real world, which blurs in under it. The title lifts off the art, straightens and travels to the top middle while it turns from the cover's lettering into How to play's name, landing where the name lives (104 px, white, ink edge). Then the move card, the line and the avatars come in as they do today | none |
| 3.15 to 8.5 | z5 | How to play (0091), about 5 s, the real app's frames | the whoosh as the avatars rise |
| 8.55 / 9.25 / 9.95 | | Ready... Set... GO! | three beeps, the GO horn, the song starts |
| 9.95 to 12.1 | z6 | GO!, the blur clears, then 2 s of real play | the game's own |

(z5 and z6 are the app's own pictures: real avatars copying scripted bodies, the real Pop Party world. In the video the game's name is the one thing drawn by the mock, over them, so the cover's title can land in its place; it follows the app's own docking and fly-away numbers.)

## `back-home.mp4`: the way out

The results stage (0088; a real still from `docs/round-end/real/r6-buttons.jpg`) holds 0.9 s with the Home button pressed. Then the whole screen shrinks into the Pop Party tile (0.65 s, ease in and out), the corners rounding as it goes, the results frame giving way to the tile's own look in the middle of the shrink; Home un-dims as it lands. The reverse of the zoom (z7). Home's own tile sound is the only sound; the sting does not play.

## `power-on.mp4`: the only place the logo plays

The existing signature (0089), the real `launchScene()` drawn by the real `drawSignature()`: the cubes' three hops into the logo, the ring, the sparks, then it fades into Home (the dark scene fading away and growing a touch, as `boot.js` hands over). It is 2.5 s, not the 2 s asked: 2.0 s of the signature (from T -1.5, the first hop, to T +0.5, with the lettering half in) and a 0.5 s hand-over; the real one hands over at T +2.05. The launch sting plays on the strike, as today.

## What changes in the app, compared with today (0086, 0089, 0091)

- The launch sequence for a game (dark veil, cubes, logo, white card) goes away. **The logo plays only at power-on.** The card is replaced by the full-screen cover.
- The cover keeps the 0089 rules for the screen that may freeze while the camera starts: nothing on it is moved by JavaScript; the drift is compositor-only CSS.
- Everything after the cover is 0091 as built; only the cover-to-How-to-play dissolve is new.
- The sting moves from "the logo lands" to "the cover lands". It still plays once per launch, never on returning to Home.

## How it would be built

1. **The zoom is transform and opacity only.** On the pick, make one overlay element (`position: fixed`, 1920x1080 design size, `transform-origin: 0 0`) holding the cover image. Measure the tile (`getBoundingClientRect`) and start the overlay at `translate(tile.x, tile.y) scale(tile.w / W)`, then animate to `translate(0, 0) scale(1)` with the Web Animations API or a CSS transition (`transform`, about 0.75 s, `cubic-bezier(.2,.8,.2,1)` with a touch of overshoot at the end). The tile is 16:10 and the screen 16:9, so the overlay is cropped a little at the start (a `clip` on the tile's box, not animated by JS). The tile's own face (the name over its art) sits on top of the cover and fades out (`opacity`) in the first half; the cover's title fades in a little after it, so the two names never overlap.
2. **Rounded to square:** the corner radius cannot be animated on a scaled element without being squashed, so it is done with a mask that is the one non-transform part: either `clip-path: inset(0 round r)` animated (whether it stays off the main thread has to be measured on the owner's PC; it is the one thing here that is not plain transform or opacity), or, to keep it strictly compositor-only, four small corner pieces in the Home's colour that scale away. The mock shows the clip version.
3. **Home recedes:** one extra layer over Home, `opacity` 0 to 0.62 of the ink colour, and Home's own container `transform: scale(.95)`. No CSS `filter: blur` on the live Home (the mock blurs the plate for the look; in the app use the opacity veil only, or bake one blurred copy of Home at the pick), so Home's heat stays as in 0086.
4. **The hold:** the overlay's `transform: scale(1)` to `scale(1.03)` over 2.3 s with `animation-timing-function: linear` (compositor only, so it keeps moving while `pose.wake()` blocks the main thread). The camera starts two frames after the cover is painted, as 0089 already does.
5. **The dissolve:** the real world is already drawn underneath by the shell (0091's start); the overlay's `opacity` goes 1 to 0 over 0.8 s. The title is a second element (the cover's lettering drawn on its own canvas, as `covers.js` can do by drawing `TITLES` without its foot shade) animated by `transform` to the name's place while its `opacity` crosses with the name drawn by the shell. The shell's own name fade-in (round-start.js, `nk`) is set to start at the end of the dissolve so there is one title, not two.
6. **Back home:** the reverse, on the results stage's last frame (kept as a snapshot) shrinking to the tile with the same easing in reverse; Home's veil and scale reverse.
7. **Games that do not have painted art:** the same flow with `makeCover`'s fallback (a still of the game, or `generatedArt`), which already gives every game a cover with a title.

## Reduced motion, and Windows "Animation effects"

The owner may have Windows "Animation effects" off, which makes the browser report `prefers-reduced-motion: reduce`. Today 0089 makes the launch sequence a simple fade for that (no hops, no breathing), so with the setting off the owner may not be seeing the launch as designed. This is a proposal:

- **Orlis's own short transitions play regardless of the operating-system setting.** The zoom (0.75 s), the dissolve (0.8 s) and the shrink (0.65 s) are short, one-direction, never repeating, and they carry meaning (where the game came from and where it goes back to); they are not decoration, parallax or looping motion.
- **The OS setting only turns off what loops or drifts:** the cover's slow drift, the tile bob and the hero's pan (0086), Cubo's idle faces, the logo's breathing.
- **A crossfade is the fallback only for an Orlis setting** (Settings, for example "Calm motion": off by default): with it on, the zoom and shrink become a 0.3 s crossfade (opacity), nothing travels, and nothing drifts.
- The question for the owner is whether the OS setting should be honoured at all for the short transitions. If yes, the fallback is the same crossfade.

## What to know

- The Home is a real screenshot of the app (the family faked in storage, as `app/tools/home-shots.mjs` does), with the Pop Party tile picked. Pop Party is in the Featured row (second, after the last-played game). The tile's rectangle and radius are measured from the real page. The Home is a still while it recedes (the app's Home drifts a little; the difference would not show in 0.75 s).
- The cover is the real `makeCover` at 1920x1080, split into its art, its foot shade and its title (the layers add up to `covers.js`'s own cover within 2/255). Its title lettering's colour is `COLS['pop-party']` in `covers.js`, which does not export it, so the mock repeats the value. The title font is the cover's own stack (`Segoe UI Black`, `Arial Black`, falling back to the system font on this machine), so on Windows it will be heavier than the stills.
- The real-app frames (How to play, Ready Set GO, play) are a fresh capture from `real-start.mjs`, driven like `app/tools/round-start-shots.mjs` (scripted bodies, seeded, the page's clock moved by hand); for this capture the game's name is blank so the mock can draw it. It is a different bot run from `docs/round-start/real/`, so the avatars' arms differ.
- The 1.5 s hold is an estimate of the camera start; on a slow PC the cover stays longer (0089's rule: until the camera is ready), and a quick one shows it for at least 1.2 s so the landing and the cover are always seen.
- Not shown: the cover for a game with no painted art, the zoom from Library (the same, from the lower row), a keyboard or remote pick (the same, from the focused tile), and the Play again path (it has no zoom: results stay, the world blurs in as 0091 says).

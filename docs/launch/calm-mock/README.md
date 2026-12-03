# Calmer ways into a game and the How to play screen: a mock-up (not built)

The owner (2026-12-03), after the zoom mock-up: "tile zoom looks better - it still feels a little busy and complicated. What can we reduce or eliminate to help. I think the title transition feels unnecessary. Is there a way we could re-orient this screen to feel less busy? Can you mock up a few other options".

Nothing in the app changed. 1920x1080, 30 fps, no sound. Pop Party, three players (Maya blue, Leo green, Ava yellow).

Files: `flow-a.mp4` (the whole simplified flow with option A, 12.1 s), `c-cubo.mp4` (4 s), stills `a-one-card.jpg`, `b-do-this.jpg`, `c-cubo.jpg`, `d-words.jpg`, and the contact sheet `options.jpg` (2 x 2).
Rebuild: `node docs/launch/calm-mock/render.mjs [--work DIR] [--only plate|stills|flow|cubo]` (starts the app's vite on 6295; needs ffmpeg and Playwright; the real-app part takes a few minutes and is kept in `--work`).

## What was cut, compared with the zoom mock (`docs/launch/zoom-mock/`)

| Zoom mock | Now |
| --- | --- |
| The cover dissolves into a separate live world (a second picture) | **Gone.** The cover itself softens and is the How to play background: one picture from tile to GO |
| The cover's title glides to the top and becomes the game's name, which then docks and flies off | **Gone.** The cover's title just fades out as the cover softens. No game name on How to play at all (the child chose the game a moment ago) |
| Name, move card, hint bubble, three avatars with names, all at once | **One idea per option**, see below: no name; no hint bubble (plain text); names gone or very small |
| The world blur starts under the dissolve | The same 11 px blur and veil, but it is the cover being softened (0.8 s) |
| Live world appears behind How to play | The live world first appears at GO: the blur clears over 0.4 s while the cover crossfades to the live game (0.5 s) |

Unchanged: Home, the tile zoom (0.75 s, the launch sting as it lands), the 1.5 s cover hold, the timings of How to play (5.4 s), Ready... Set... GO! (0.7 s apart, the app's lettering and stamps), and the fly-away on GO.

The flow, `flow-a.mp4`: 0 to 0.9 Home with the tile picked, 0.9 to 1.65 zoom, 1.65 to 3.15 the cover (title, drift), 3.15 to 3.95 the cover softens and its title fades, How to play A to 8.55, Ready 8.55, Set 9.25, GO 9.95, then 2.2 s of the live game.

## The four options

Common to all: generous empty space, no HUD pills, no clock, no game name; avatars are the app's own copying avatars (the camera's landmarks moved onto a stand, arms exaggerated by `ARM_GAIN`), the card is `drawCard`, Cubo is `cuboFigure`, the text uses the app's font and name-tag edge.

- **A. One card** (`a-one-card.jpg`). The move card is the only big thing, in the centre; one plain line under it ("Pop the balloons!", no bubble); three small avatars along the bottom, no names. The most like today with the least added. In the flow video it docks up and shrinks when Ready... begins, as the real start does.
- **B. Do this / you** (`b-do-this.jpg`). A split screen: a small "Do this" over the card on the left, the three avatars close together on the right, big, copying it. No bubble, no names. Says "you" without a word: the avatars are the children. Costs the most width; the avatars' raised arms nearly touch at this spacing.
- **C. Cubo shows you** (`c-cubo.jpg`, `c-cubo.mp4`). No card at all: Cubo, large, does the reach (the move's own four drawings with the arrows beside the arms), one line under him, the children small along the bottom copying. The warmest; the card's "picture in a box" is gone. Cubo's stop-motion (five drawings a second) keeps its own beat; the children follow it smoothly a moment behind.
- **D. Words only** (`d-words.jpg`). One big line in the round-start lettering ("Reach up high!", at half the size of Ready), the avatars along the bottom, no card, no bubble. The calmest, but the move is only in words, which the youngest cannot read; it needs the voice (the hint is spoken today) to carry it. The lettering matching Ready... Set... GO! may make the two read as one thing.

## How it was built

- `zoom.mjs` of the zoom mock-up draws Home, the zoom and the hold, unchanged (the real Home screenshot and the real `makeCover` layers).
- `calm.mjs` draws the softened cover (art and foot shade blurred 11 px under the veil of `round-start.js`, with a slow drift continuing from the hold; the title layer fades out inside the blur), the four layouts, and Ready... Set... GO! with the app's `lettering` and stamp sizes. All a pure function of time.
- The avatars use the app's `standLandmarks`, `armsBigger` and `figure`, fed synthetic reaching landmarks (a child raising both arms), not the camera.
- After GO, the live game is the real Pop Party: `real-start.mjs` (the zoom mock-up's) plays the real start in the page with scripted bodies, a picture every 1/30 s. Only its play after GO is used (from 0.57 s after GO, when the app's own fly-away is over), so the live game in the clip is already about half a second into its round.

## Things to know

- The stills are taken at the moment the avatars' arms are at the top of the reach; the clips show the whole motion.
- Option A's clip has the avatars' reach in time with Cubo's card, not with a real child; real children will be less regular.
- The cover's title font falls back to the system font on this machine (heavier on Windows), as in the zoom mock.
- Not decided here: which option, whether the game name is ever shown on How to play (all four drop it), and whether the voice reads the hint (it does today; D depends on it).

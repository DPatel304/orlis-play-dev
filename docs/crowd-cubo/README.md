# Cubo in the Crowd: three hide, one looks for them

**Pitch.** Twenty Cubos who look exactly the same dance about in the snow. Three of them are children. The hiders sneak to the cupcakes without being noticed; the spotter
looks for the ones who don't quite fit in, and points a magnifying glass at them. Then somebody else is the spotter.

**Where it came from.** The owner asked for "a good party game that could get people laughing and moving ... or one that doesn't solely rely on motion", and named Hidden in Plain
Sight as one he likes. From it we took only the idea of hiding among look-alikes. Ours differs in all the rest: the children hide with their bodies, by dancing along; the spotter
takes turns and nobody is ever out; and the place, cupcakes, dances, scoring and rules are our own. The owner then said: "Move forward with cubo in the crowd, but make it 3v1 please."

## The owner's notes
- **Snow, from higher up (2026-12-29).** "Let's do snow party, but make it more top down so the ground takes up most of the screen (similar to our tower defense game)". Picked from
  three looks (meadow, snow, beach). The snow now fills about nine tenths of the picture, under a thin strip of sky, pines and two cottages, as Sandcastle Guard's sand does.
- **No jerky Cubos (2026-12-29).** "I don't know if this game will work, because cubo acts jerky when he is tracking players." A hider's Cubo never copies the body: see "How the motion is read".

## The Game Brief
- **Type:** party game, 2D, 1 to 4 players, always three hiders against one spotter (pretend hiders fill in; a child alone is always the spotter). **Moods:** versus. On Home since 2026-12-29 (0283).
- **Moves:** lean to walk and copy the crowd's dance with your arms; reach to point the glass. No words or move cards in play. `noHands: true`.
- **Round:** 90 s in four turns (three with three players), so everybody is the spotter equally often. A turn: 4 s with the spotter's eyes shut, when the hiders' Cubos light up in
  their colours; the hunt; 1.5 s when the hiders are shown. The winter theme's song plays.
- **Score:** a cupcake 1, a golden one 3, a hider caught 2. A caught hider is another Cubo of the crowd 1.4 s later. A wrong guess is a honk and a dizzy glass for 2 s, and costs no points.
- **Art:** existing pieces only: the shared Cubo (`CubeKid`), the cupcake, `pine-snow`, `snow-cottage-a` and `-b`.

| Time | Stage | What happens | Move |
|---|---|---|---|
| 0:00 | First hunt | The first spotter shuts their eyes; the hiders find themselves. At 0:04 the crowd dances | lean |
| 0:11 | | A golden cupcake pops up, 7 s into every hunt | lean, reach |
| 0:15 | | More cupcakes for the last seconds of the hunt | |
| 0:21 | | The hiders are shown | |
| 0:22, 0:45, 1:07 | Next turns | The next spotter; the same again | lean, reach |
| 1:28 | The end | The last hiders are shown | |

## How the motion is read
- **The hiders.** The camera only chooses which of the crowd's moves a Cubo does: standing, walking left or walking right (`LeanWatch`), and the nearest of the seven arm moves (`MOVES`). The
  same drawing plays at the same speed for the crowd and the children. A new move has to be held for 0.25 s (`STEADY`) and is then kept for at least 0.6 s (`KEEP`), so a camera that flickers
  shows nothing. The crowd itself is 0.25 to 1.4 s late to each dance and gets one in seven wrong, which hides the delay and a child's small mistakes. Nobody steers nearer or further away: a
  Cubo drifts to the cupcake it is closest to. A child the camera loses dances on with the crowd.
- **The spotter.** The higher hand, measured from the shoulders, moves the glass; holding it on somebody for 1.2 s is the guess. Or a game controller: the stick, and A to guess (0278).

## Where it is
`app/src/games/crowd-cubo/` (`game.js`, `art.js`), `app/test/crowd-cubo.test.mjs`, the pretend players in `app/tools/playtest/rig.mjs`, the controller in `app/src/ui/gamepad.js` (`padNow`).

Rig (seeds 1, 2, 3; points for each child, c a child and a an adult): 1c 12 / 2 / 2; 2m a6 c9 / a2 c8 / a5 c5; 3m a7 c9 a7 / a7 c10 a6 / a9 c3 a4; 4c 5 5 6 3 / 3 7 8 12 / 7 5 3 10;
4m a3 c8 c10 a4 / a10 c10 c9 a4 / a10 c5 c3 a5.

## Not checked yet
Real children, a real camera or the TV; a real controller; whether hiders can keep track of their own Cubo in a crowd of twenty; whether 4 s is long enough to find it.

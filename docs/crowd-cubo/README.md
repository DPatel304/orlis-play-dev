# Cubo in the Crowd: three hide, one looks for them (LABS)

**Pitch.** Twenty Cubos who look exactly the same wander about in the snow. Three of them are children, and nobody is told which: you lean, jump and duck until you spot the Cubo that does what
you do, without giving yourself away. The spotter has five guesses to find all three. Then somebody else is the spotter.

**Where it came from.** The owner asked for "a good party game that could get people laughing and moving ... or one that doesn't solely rely on motion", and named Hidden in Plain
Sight as one he likes. From it we took only the idea of hiding among look-alikes. Ours differs in all the rest: the children hide with their bodies, and first have to find themselves; the spotter
takes turns and nobody is ever out; and the place, cupcakes, moves, scoring and rules are our own. The owner then said: "Move forward with cubo in the crowd, but make it 3v1 please."

## The owner's notes
- **Snow, from higher up (2026-12-29).** "Let's do snow party, but make it more top down so the ground takes up most of the screen (similar to our tower defense game)". Picked from
  three looks (meadow, snow, beach). The snow now fills about nine tenths of the picture, under a thin strip of sky, pines and two cottages, as Sandcastle Guard's sand does.
- **No jerky Cubos (2026-12-29).** "I don't know if this game will work, because cubo acts jerky when he is tracking players." A hider's Cubo never copies the body: see "How the motion is read".

- **Find yourself, no dancing, five guesses (2026-12-29).** "skip the step where it shows you who you are. The only thing people do is lean to move and duck or jump to move. Players will simply have to
  move around to figure out for themselves who they are. The person with the controller gets five tries to guess the three players. Also, this means cubos on screen only lean and jump and duck."
  Our reading: a jump hops a step up the snow and a duck goes a step down it. Pointing stays, for a family with no controller, and so do the cupcakes, which give the hiders a reason to move.

## The Game Brief
- **Type:** party game, 2D, 1 to 4 players, always three hiders against one spotter (pretend hiders fill in; a child alone is always the spotter). **Moods:** versus. LABS only.
- **Moves:** lean to walk left or right, jump to go up the snow, duck to come down it; reach to point the glass. No words or move cards in play. `noHands: true`.
- **Round:** 90 s in four turns (three with three players), so everybody is the spotter equally often. A turn is the hunt, then 1.8 s when the hiders are shown. It ends early once all three are found or the
  five guesses are gone; the turns still to come share the time that is left, and the round is over with the last one (`finishLine`). The winter theme's song plays.
- **Score:** a cupcake 1, a golden one 3, a hider found 2, a hider never found 2. A hider who is found shows in their colour and still walks about, but eats no more. A wrong guess is a honk and a dizzy
  glass for 1 s, and one guess less (the dots under the spotter's face at the top).
- **Art:** existing pieces only: the shared Cubo (`CubeKid`), the cupcake, `pine-snow`, `snow-cottage-a` and `-b`.

| Time | Stage | What happens | Move |
|---|---|---|---|
| 0:00 | First hunt | The first spotter's face comes down with five dots; the crowd wanders, and the hiders move about to find themselves | lean, jump, duck |
| 0:09 | | A golden cupcake pops up, 9 s into every hunt | lean, reach |
| 0:15 | | More cupcakes for the last seconds of the hunt | |
| 0:21 | | The hiders are shown | |
| 0:22, 0:45, 1:07 | Next turns | The next spotter, and three new hiders in the same crowd (sooner if a turn is over early) | lean, reach |
| 1:28 | The end | The last hiders are shown | |

## How the motion is read
- **The hiders.** The camera only chooses which of the crowd's three moves a Cubo does (`LeanWatch`, `JumpWatch` with the light `HOP` touch, `DuckWatch`). The same drawing plays at the same speed for the crowd and
  the children. A lean has to be held for 0.12 s (`STEADY`), and the walk then lasts at least 0.4 s (`KEEP`), so a camera that flickers shows nothing. Everybody in the crowd jumps or ducks every 1 to 3.6 s, so a child who
  does is never alone. A child the camera loses wanders on with the crowd.
- **The spotter.** The higher hand, measured from the shoulders, moves the glass; holding it on somebody for 1.5 s is the guess; a hand below the chest
  guesses nobody, so a hand on a controller doesn't either. Or a game controller: the stick, and A to guess (0278).

## Where it is
`app/src/games/crowd-cubo/` (`game.js`, `art.js`), `app/test/crowd-cubo.test.mjs`, the pretend players in `app/tools/playtest/rig.mjs`, the controller in `app/src/ui/gamepad.js` (`padNow`).

Rig (seeds 1, 2, 3; points for each child, c a child and a an adult; the pretend hiders already know who they are): 1c 14 / 12 / 16; 2m a16 c14 / a12 c19 / a18 c12; 3m a13 c11 a12 / a14 c15 a13 / a11 c13 a16;
4c 7 8 17 9 / 19 10 11 12 / 14 18 12 11; 4m a10 c9 c21 a13 / a15 c15 c18 a7 / a16 c15 c14 a2.

## Not checked yet
Real children, a real camera or the TV; a real controller; how long people take to find themselves among twenty, and whether a turn of about 22 s leaves enough time after that.

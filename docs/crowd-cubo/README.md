# Cubo in the Crowd: three hide, one looks for them (LABS)

**Pitch.** Twenty Cubos who look exactly the same wander about in the snow. Three of them are children, and nobody is told which: you lean, jump and duck until you spot the Cubo that does what
you do, without giving yourself away. The spotter is a Cubo in their own colour, who walks up to somebody and claps to tag them, with five guesses to find all three. Then somebody else is the spotter.

**Where it came from.** The owner asked for "a good party game that could get people laughing and moving ... or one that doesn't solely rely on motion", and named Hidden in Plain
Sight as one he likes. From it we took only the idea of hiding among look-alikes. Ours differs in all the rest: the children hide with their bodies, and first have to find themselves; the spotter
takes turns and nobody is ever out; and the place, cupcakes, moves, scoring and rules are our own. The owner then said: "Move forward with cubo in the crowd, but make it 3v1 please."

## The owner's notes
- **Snow, from higher up (2026-12-29).** "Let's do snow party, but make it more top down so the ground takes up most of the screen (similar to our tower defense game)". Picked from
  three looks (meadow, snow, beach). The snow now fills about nine tenths of the picture, under a thin strip of sky, pines and two cottages, as Sandcastle Guard's sand does.
- **No jerky Cubos (2026-12-29).** "I don't know if this game will work, because cubo acts jerky when he is tracking players." A hider's Cubo never copies the body: see "How the motion is read".

- **Find yourself, no dancing, five guesses (2026-12-29).** "skip the step where it shows you who you are. The only thing people do is lean to move and duck or jump to move. Players will simply have to
  move around to figure out for themselves who they are. The person with the controller gets five tries to guess the three players. Also, this means cubos on screen only lean and jump and duck."
  Our reading: a jump hops a step up the snow and a duck goes a step down it. The cupcakes stay, and give the hiders a reason to move.
- **The spotter plays by motion (2026-12-29).** "take out controller support ... They play as a cubo that is a different color and they have to move over the cubo they think is another player and then clap to tag
  them. Can we make sure this is accurate so players don't accidentally waste a turn?", then "Don't do clap and hold, just do clap" (0282).

## The Game Brief
- **Type:** party game, 2D, 1 to 4 players, always three hiders against one spotter (pretend hiders fill in; a child alone is always the spotter). **Moods:** versus. LABS only.
- **Moves:** lean to walk left or right, jump to go up the snow, duck to come down it; the spotter claps to tag. No words or move cards in play. `noHands: true`.
- **Round:** 90 s in four turns (three with three players), so everybody is the spotter equally often. A turn is the hunt, then 1.8 s when the hiders are shown. It ends early once all three are found or the
  five guesses are gone; the turns still to come share the time that is left, and the round is over with the last one (`finishLine`). The winter theme's song plays.
- **Score:** a cupcake 1, a golden one 3, a hider found 2, a hider never found 2. A hider who is found shows in their colour and still walks about, but eats no more. A wrong guess is a honk and a dizzy
  glass for 1 s, and one guess less (the dots under the spotter's face at the top).
- **Art:** existing pieces only: the shared Cubo (`CubeKid`), the cupcake, `pine-snow`, `snow-cottage-a` and `-b`.

| Time | Stage | What happens | Move |
|---|---|---|---|
| 0:00 | First hunt | The first spotter's face comes down with five dots; the crowd wanders, and the hiders move about to find themselves | lean, jump, duck |
| 0:09 | | A golden cupcake pops up, 9 s into every hunt | lean, clap |
| 0:15 | | More cupcakes for the last seconds of the hunt | |
| 0:21 | | The hiders are shown | |
| 0:22, 0:45, 1:07 | Next turns | The next spotter, and three new hiders in the same crowd (sooner if a turn is over early) | lean, clap |
| 1:28 | The end | The last hiders are shown | |

## How the motion is read
- **The hiders.** The camera only chooses which of the crowd's three moves a Cubo does (`LeanWatch`, `JumpWatch` with the light `HOP` touch, `DuckWatch`). The same drawing plays at the same speed for the crowd and
  the children. A lean has to be held for 0.12 s (`STEADY`), and the walk then lasts at least 0.4 s (`KEEP`), so a camera that flickers shows nothing. Everybody in the crowd jumps or ducks every 1 to 3.6 s, so a child who
  does is never alone. A child the camera loses wanders on with the crowd.
- **The spotter.** Moves the same way, but up to twice as fast, and a small lean is a slow walk. Whoever they stand by has a ring round their feet, an arrow over their head and is drawn in front of everybody, so it is
  always clear who a clap would tag. A clap (`ClapWatch`: the hands from apart to together) only counts with somebody in the ring for 0.3 s already, the hands in front of the chest, and no jump or duck going on; there is 0.8 s
  between two tags. With nobody in the ring it costs nothing.

How well claps are read, with pretend bodies through the real tracker (children and grown-ups, one to four at once, with little and with a lot of camera noise; 3 rounds of 40 s each): standing still 95 to 100% of claps
count, small claps 100%, claps while leaning 89 to 96%, and none counted twice. By accident: none in standing, leaning, jumping, ducking, pointing, waving, swinging the arms or scratching a chin; about one in ten
minutes for hands held low; and one duck in 12 to 20 when the hands are brought together in front of the chest during it.

## Where it is
`app/src/games/crowd-cubo/` (`game.js`, `art.js`), `app/test/crowd-cubo.test.mjs`, the pretend players in `app/tools/playtest/rig.mjs`.

Rig (seeds 1, 2, 3; points for each child, c a child and a an adult; the pretend hiders already know who they are): Rig (seeds 1, 2, 3; points for each child, c a child and a an adult; the pretend hiders already know who they are): 1c 17 / 16 / 12; 2m a18 c10 / a16 c13 / a15 c17; 3m a6 c11 a14 / a14 c14 a13 / a14 c15 a16;
4c 12 15 11 13 / 12 16 12 17 / 13 14 20 11; 4m a8 c11 c19 a16 / a10 c23 c13 a12 / a6 c17 c11 a7.

## Not checked yet
Real children, a real camera or the TV; how long people take to find themselves among twenty, and whether a turn of about 22 s leaves enough time after that.

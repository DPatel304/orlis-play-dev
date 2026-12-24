# Dance Like Cubo: dance with Cubo, then copy his pose

**Pitch.** A dancing game for kids and grown-ups together, at a night party on Glow Beats' planet. Cubo dances in front of a wall of lights and everyone dances along. The music stops, Cubo
freezes in a pose, and everyone copies it at once, where they stand. His outline round each child glows gold as they match it. Every good copy pops a star and the
closest wears the crown. A miss is a honk and dizzy stars: funny, never a telling-off, nothing lost. The game is camera only.

**How it got here.** It was a fairground mirror show where the children took turns to lead (2026-12-08). On 2026-12-23 the owner sent back its move card, its star and its
idea bubble, picked the evening garden party from three Spring looks (Cubo on the grass, not on a tree trunk), and then asked: "can mirror me be a dancing game? Cubo on
stage doing some dancing and then strikes a pose that everyone needs to copy?" So Cubo always leads now, and nobody waits for a turn.
The same evening he asked for more stages, and then: "Perhaps this can be in the glow beats theme?" From four of those he picked the wall of lights.

**How it differs.** Toy Works brings a wall with a hole down a belt. Sleepy Bear asks for dancing and then stillness. Here the freeze is a pose to copy. It shares the cube
kid (`kidBody`, `drawKid`) and the kind angle matching with Toy Works. It shares the night planet with Glow Beats and Cosmic Cubo, but everyone stands on the ground: no
road, no pads, nobody flying.

## The Game Brief
- **Type:** a fixed-stage 2D game of its own. **Moods:** move, versus. **Players:** 1 to 4, side by side on the ground, left to right as they stand. Round 90 s
  (0079/0115). The song is Moon Bounce, borrowed from Glow Beats (`BORROWED` in `audio/songs.js`): 90 s at 120 bpm. Whole body, nothing touched: `noHands` (0110).
- **A turn is 8 s, four bars of the song:** Cubo dances for 4 s, on the beat (six dances, never the same twice in a row). The music stops dead, he freezes with a white
  edge round him, and everyone copies for 3 s while the coloured bulbs go out one by one. The music comes back with the stars, and he dances again.
- **The lights play the song:** each bar on the wall jumps to a new height on the beat and the floor's squares swap. When the music stops, the wall drops to one row and
  the floor waits.
- **Only Cubo dances.** The children's figures do what the camera sees and nothing else: no squash, no wobble, no dance of their own (2026-12-24).
- **Dancing along** is free: a child whose arms move with the music has notes float off them. It scores nothing and costs nothing.
- **Score:** a good copy is a star (two when it is golden: a gold edge, a gold floor, sparkles). The crown is for show. No numbers in play with two or more children
  (0088); the end shows the family's stars together.
- **No words and no move card** in play (0210): Cubo shows it all.

| Time | Zone | What happens | Surprise | Energy |
|---|---|---|---|---|
| 0:00 | Warm-up | Dance, freeze, copy: reach poses | 0:10 a great leap / 0:20 a golden pose | warm |
| 0:25 | Build | Leaning joins at 0:36 | 0:33 a trick: Cubo freezes, then dances on / 0:42 Cubo goes wobbly all over as he dances | build |
| 0:50 | Peak | Golden from 0:55 | 0:55 golden / 1:05 Cubo dances so hard he topples over, and springs up | peak |
| 1:12 | Finale | A new golden pose every 3 s and the music never stops; the leg-out shapes are new here | 1:12 the quick poses | finale |
| 1:27 | Party | Everyone dances | | finale |

`node tools/pacing-check.mjs mirror-me` passes all rules with one warning (the surprises at 1:05 and 1:12 are 7 s apart).

## How the motion is read
- **The body:** each child's arms (upper and fore), legs (thigh and shin) and lean, as directions only (the kit's `bodyAngles`). A pose asks for a leg or a lean only
  when it really uses one, so nobody is marked down for how they happen to stand.
- **The copy:** Strike a Pose's kind match (`MATCH`: an arm within 22 degrees is full marks, falling to nothing over 45 more; legs 10 and 30; lean 9 and 22; a copy
  counts at a mean of 66), but every part must be at least **60** (Strike a Pose: 50), because a free pose often has one arm simply down and an arm 40 degrees
  out should not pass for a hand on the hip (`matchPose`). The copy must be
  held for 0.35 s, so a dance that passes through the pose is no copy (`HOLD`).
- The children see themselves mirrored, so copying Cubo as he looks on screen is copying him as a mirror would.
- Size and place never count: a small child copies a grown-up as well as the other way round (tested).

## Where it is
- `app/src/games/mirror-me/game.js` (the game), `round.js` (the plan, the dances, the match, the timeline), `art.js` (the planet, the stage, the lights, the frozen
  Cubo, the outline, the cover). Tests: `app/test/mirror-me.test.mjs`.
- Stills and film: `app/tools/mirror-me-shots.mjs` (the real app, with scripted bodies).
- `music.hold()` now stops a game's own song as well (it only stopped the family's own music), which Sleepy Bear's freezes needed too.

## Not checked yet
- **On the real TV with real children and a camera:** whether 3 s is enough for a 3-year-old to see and make a pose, whether 60 per part and the 0.35 s hold are kind
  enough with real tracking wobble, and whether the notes come for small dancers (`GROOVE`).
- How the song sounds when it stops and starts, on the TV's speakers.
- A blue child looks like Cubo (0042). Cubo is on the stage and they are in front of it.

## Pictures
1920x1080 from the real app: `how-to-play`; one child (`one-dancing`, `one-copying`, `one-leap`, `one-golden`, `one-finale`, `one-party`); two (`two-dancing`,
`two-golden`, `two-stars-and-honk`); four (`four-dancing`, `four-freeze`, `four-copying`, `four-stars-and-honk`, `four-trick`, `four-wobbly`, `four-topple`,
`four-finale`, `four-party`).

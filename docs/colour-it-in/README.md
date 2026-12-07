# Colour It In (LABS test game)

A calm colouring book as big as the TV, painted with the arms. Owner-only for now (Settings > Testing > Test games), like Ninja Course and Mirror Cubo.

- **What you do:** a picture in thick ink lines fills the screen (a fish, a house, a rocket, a butterfly). Wave a hand over a space and it paints in that space's own colour. Paint never crosses a line: a stroke only paints the space the hand is in.
- **What happens:** when most of a space is painted it fills in smoothly, with a soft bell (a note higher each time) and a sparkle. A finished picture comes alive for a few seconds (the fish swims, the sun turns, the butterfly flaps, the rocket lifts off), then the page turns.
- **Calm (0104):** moods `calm` only. No winner, no per-child numbers; the badge counts the family's pictures and the results show one shared stand. The clock stays soft (`hud().softClock`: no red, no pops) and there are no ticks (`lastTicks: false`); the music stays low and winds down in the last ten seconds. No new song.
- **Nobody gets stuck:** spaces nobody can reach (the sun, high up) fill themselves in at half a picture; after 6 s with nothing filled in, the most-painted space fills in, and after 12 s any space.
- **Round:** a short round (0079) of 1:30 (the owner's answer to "2 or 3 minutes?": every game is 90 s; it was 2:00), so a younger child stays with it; about 25 s a picture for a child alone, two or three pictures in the round; the last 15 s colour in what is left as a gift (not counted), then a gallery of the family's pictures. `node tools/pacing-check.mjs colour-it-in` passes every rule.
- **Playtest rig** (`node tools/playtest.mjs --games colour-it-in`, 3 seeds): a child alone 3 pictures, a grown-up alone 2, an adult and a child 3, the family of four 4-5, four children 6-7 (these counts were measured at 2:00 and need a fresh run at 1:30: expect about three quarters of them).

Files: `app/src/games/colour-it-in.js` (the game), `app/src/games/colour-pictures.js` (the pictures as data), `app/test/colour-it-in.test.mjs`, the rig's brain in `app/tools/playtest/rig.mjs`. Stills: `colour-it-in-in-play.jpg` (a round, two players, 200 %), `dpr1-*` (one grown-up, 100 %), `dpr2-*` (two players, 200 %).

Not seen on the real TV yet. To check there: how far kids reach (the band decides what counts), whether 1:30 is the right length, and whether the brush size feels right.

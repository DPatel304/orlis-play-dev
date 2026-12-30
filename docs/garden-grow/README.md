# Garden Grow: wave your arms to make rain, and the flowers bloom (LABS)

**Pitch.** A calm cool-down game on the Spring meadow. Each child has a soft cloud above their own part of the garden. Waving their arms makes
it rain, and the sprout the rain lands on drinks, grows a bud and opens into a flower with a soft bloom chime. One team, no losing: stopping just
pauses the rain.

**Where it came from.** Idea 10 on the coordinator's list of games built on Spring, Summer and the play pieces; the owner picked it with Mole
Meadow ("Make 5 and 10 please", 2026-12-14). Making things grow by waving is a mechanic, not one game; ours is original (name, art, music, round).

**The owner's choices (2026-12-14).** Full path in LABS; Spring, side view; the Spring song; new painted flowers (a sprout, a bud and an open
flower, painted in 2D first on the owner's PC, 0158; the grey bud and petals are recoloured into the object colours).

## The brief
- **Players:** 1 to 4 together, one team. The garden is split into one part a child, left to right as they stood when first seen; one child
  gets the whole garden and one big cloud.
- **Main move:** wave (both arms over the head is full rain; arms low count a little less).
- **Extra moves:** reach up tall (0:28-0:38: the sun comes up), lean side to side (0:58-1:08: each sway is a breeze that blows petals and
  plants a new sprout). Two extras, 30 s apart.
- **On a bloom:** a soft bloom chime (a note of a gentle scale), a little burst of petals in its colour, and a new sprout comes up nearby.
- **The surprise halfway:** a big bud in the middle that everyone's rain fills; it opens into a big flower (3 for the team). It opens by
  itself at the finale if it isn't open yet.
- **The finale:** Big bloom, golden rain and flowers open twice as fast; at 1:24 everything still growing opens at once.
- **Nothing is lost:** no fail, no score taken away. A flower never closes. The results show the team's garden (colour only, 0112).
- **HUD:** the move card at left-middle (0159), the plain goal bar on the right (0162), the score chips at the top. Goal: 20, 34, 46, 56
  flowers for 1-4 children.

## Timeline (90 s, short round, 0079; `node tools/pacing-check.mjs garden-grow` passes)
| Time | What happens | Move |
|---|---|---|
| 0:00-0:25 | First rain: a flower can open about every 4 s | wave |
| 0:13 | A butterfly visits | |
| 0:25 | A bluebird flies across | |
| 0:28-0:38 | Reach up tall: the sun comes up | reach |
| 0:37 | Sunshine: open flowers turn to the sun, the sun helps every sprout | |
| 0:49 | A big bud in the middle | wave |
| 0:58-1:08 | Lean side to side: breezes, petals, new sprouts | lean |
| 1:01 | Breeze | |
| 1:13 | A flock of butterflies | |
| 1:15-1:30 | Big bloom (finale): golden rain, twice as fast | wave |
| 1:24 | Everything opens: the celebration | |

## How the motion is read
- **Wave:** the faster wrist's speed between frames (screen widths a second), 0.12 or less is no rain and 0.5 or more is full rain, eased over
  about a fifth of a second; wrists below the shoulders count 0.6 as much. With no body points (the mouse) the hand's speed.
- **Reach:** both wrists above the nose is 1, one is a half; the team's average raises the sun in its window.
- **Lean:** the kit's lean (`riderLeanOf`); past 0.35 to the other side from the last is a sway.
- Each child's rain waters the flower in their part that has drunk the most (front row first). Nothing is touched, but the hand orbs show.

## Where it is
- `app/src/games/garden-grow/game.js` (the game) and `orlis.json`; the garden pieces (a flower in three stages, painted and recoloured, with
  a code fallback; rain; a rain cloud; a petal) are shared in the kit, `app/src/toolbox/garden.js` (exported from kit2d); registered in `LABS` (`app/src/games/index.js`); the cover in `app/src/toolbox/covers.js`.
- Tests: `app/test/garden-grow.test.mjs`. The playtest brain: `'garden-grow'` in `app/tools/playtest/rig.mjs`.
- Mock-ups: `app/tools/garden-grow-mock.html` (+ `.mjs`), stills in `docs/garden-grow/mock/`. The brief's timeline: `brief-timeline.json`.

**The one-by-one review (2026-12-22):** the clouds ride lower, whole on the screen and clear of the faces, the clock and the meter, and each child's own Cubo peeks over
theirs; the sun rests top middle; the flowers are several kinds (tulips, sunflowers, daisies, round ones) at different heights, not one row of the same one.

## Not checked yet
- Not seen on the TV or with real children; the wave thresholds come from the rig's bodies.
- Whether 90 s of waving is too tiring for a cool-down (the sun and the breeze give the arms a rest).

# Game Brief: Keep It Up! (beach)

Status: built (2026-12-01), in LABS for the owner. Timeline as data: `docs/games/keep-it-up-brief.json`; the game's own `timeline()` (made from its schedule) passes every pacing rule: `cd app && node tools/pacing-check.mjs keep-it-up`. Stills of each stage: `docs/keep-it-up/game/`.

1. **Name and pitch.** Keep It Up! Everyone keeps the beach balls in the air together on a sunny beach.
2. **Game type.** Keep it up. **Kit:** 2D (0076).
3. **Players.** 1-4 on camera. **One shared ball for everyone** (the owner, 2026-12-01): anyone can bat any ball.
   - Fair play with a grown-up: a player who just batted can't bat the same ball again until someone else has, or until it falls back down past their chest. The ball drifts gently toward whoever has gone longest without a hit.
   - Alone: the same game; the extra balls just come a little slower.
4. **Moves.** Main: **bat** (reach up and tap, one hand or both). No other moves: this is a game a 2-year-old can play.
5. **Setting and colours.** A sunny beach: pale sky, a calm sea strip, light sand. The scenery is lighter and less vivid than every player and object colour (0069). The beach balls are white with **purple, orange and teal** wedges, the object colours of 0078. Player colours appear only on the hand orbs and pills.
6. **Timeline (90 s, a short round, 0079).**

   | Time | Stage | What happens | Surprise | Energy |
   |---|---|---|---|---|
   | 0:00-0:25 | More balls | One big ball to learn on. A second ball joins at 10 in a row, a third at 20 | 0:12 a seagull glides across the sky | warm-up |
   | 0:25-0:50 | Giant ball | A huge, slow, bouncy ball floats in. Everyone bats it together, and it shows a big "+1" on each hit | 0:25 the giant ball arrives; 0:37 a crab pops out of the sand and waves | build |
   | 0:50-1:15 | Breezy | The breeze carries the balls gently sideways, so kids lean and step to follow | 0:50 the wind picks up (the sun's hat blows off); 1:02 a dolphin jumps in the sea | peak |
   | 1:15-1:30 | Ball rain (finale) | Lots of small balls rain down; bat as many as you can. Confetti | 1:15 the rain starts; 1:26 the celebration: the sun winks, and fireworks of beach balls | finale |

   - Bats come every 3 to 4 seconds all the way through. The cue is the ball's "hit me" ring and shadow, about 2 s before it reaches you.
   - The round never stops. A ball that lands just bounces back up (no fail, as today).
7. **Rests.** None: short rounds don't need them (0079). The giant ball is the calmer stage: slower and floatier.
8. **Finale and celebration.** Ball rain for the last 15 s, then the celebration and the results.
9. **Scoring.** One team number, "in a row", with cheers at 10, 25 and 50. The best run of the round earns the stars. Each player's pill counts their own hits. Nothing ever takes points away.
10. **Sounds and Cubo.**
    - At the start: "Keep it up!"
    - A soft "boop" on each bat, a seagull call, a splash for the wave, a dolphin squeak.
    - Cubo's lines: "Here comes a big one!" (2 s before the giant ball) and "It's raining balls!" (2 s before the finale).
11. **Assets.**
    - **From the Orlis set:** the beach ball, the sun and the cloud, if the owner keeps them, plus the hand orbs and confetti.
    - **New candidates** (added to the library for the owner to keep): the beach scene (sand, sea, sky), seagull, crab, dolphin, the giant ball, a sun hat.
12. **Risks.**
    - **Sharing:** one shared ball can let an older child or grown-up hog it. The re-bat rule and the drift toward the quiet player are the fix; the rig and the home trial check it.
    - **Breeze:** it must stay gentle, or small children chase balls out of the camera's view.
    - **Ball rain:** many balls at once must stay readable and cheap to draw: at most about 12, each baked once (draw cache).

## As built (2026-12-01)

- **Code:** `app/src/games/keep-it-up.js` (the game and its schedule), `app/src/kit2d/beach.js` (the art), tests in `app/test/keep-it-up.test.mjs`. The song is `app/src/audio/songs/keep-it-up.ogg` (from the owner's master, `docs/songs/audio/keep-it-up.mp3`); the schedule is read from its sections (0, 14, 26, 38, 52, 64, 78) in `app/src/audio/songs/data.js`.
- **Schedule:** 0:00 one big ball; 0:14 seagull; 0:26 giant ball (banner "Here comes a big one!" at 0:24); 0:38 crab; 0:52 breeze and the sun's hat blows off; 1:04 dolphin; 1:18 ball rain (banner "It's raining balls!" at 1:16), twelve small balls, one every 0.75 s; 1:28 celebration (sun winks, confetti). Text banners only; no spoken lines (0080).
- **One shared ball.** Anyone can bat any ball. Fairness: the last batter (with three or more here, the last two) can't bat that ball again until someone else has, or it has gone up past and come back down below their chest, and never within 1.5 s; after 2.5 s or a landing it is free to all. A ball drifts toward, and a bat is aimed at, the player who has gone longest without a hit. One player bats at most every 0.6 s. A bat sends the ball up only as high as the shortest player here reaches; a ball that lands bounces back up to that height (never lost). Balls stay within 0.3 of the outermost players. Alone: the same game, the 2nd and 3rd balls at 13 and 26 in a row instead of 10 and 20, and the breezy stage's second ball 5 s later.
- **Playtest rig** (`app/tools/playtest.mjs`, `docs/playtest/results.json`): the Keep It Up probe now reports hits per player, each player's longest time without a hit and hits by stage.

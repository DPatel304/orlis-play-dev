# Game Brief: Keep It Up (beach)

Status: built (2026-12-01), in LABS for the owner. Timeline as data: `docs/games/keep-it-up-brief.json`; the game's own `timeline()` (made from its schedule) passes every pacing rule: `cd app && node tools/pacing-check.mjs keep-it-up`. Stills of each stage: `docs/keep-it-up/game/` (two of the finale, 07 and 07b/07c).

1. **Name and pitch.** Keep It Up Everyone keeps the beach balls in the air together on a sunny beach.
2. **Game type.** Keep it up. **Kit:** 2D (0076).
3. **Players.** 1-4 on camera. **One shared ball for everyone** (the owner, 2026-12-01): anyone can bat any ball.
   - **No rules about who may hit (the owner, 2026-12-01):** anyone can hit any ball whenever, as often as they can reach it. Only gentle, invisible helpers: a ball drifts toward whoever has gone longest without a hit, a bat is aimed a little toward them, the rain's balls come down over the players in turn.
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
    - No spoken lines (0080). No caption before the giant ball or the ball rain (0120: they were "Here comes a big one!" and "It's raining balls!").
11. **Assets.**
    - **From the Orlis set:** the beach ball, the sun and the cloud, if the owner keeps them, plus the hand orbs and confetti.
    - **New candidates** (added to the library for the owner to keep): the beach scene (sand, sea, sky), seagull, crab, dolphin, the giant ball, a sun hat.
12. **Risks.**
    - **Sharing:** with no locks, a quicker or taller player (a grown-up) can take most of the hits. The owner chose this knowingly; the gentle drift and aim and the rain's turns are all that help. The rig (below) measures it; the home trial shows whether it matters.
    - **Breeze:** it must stay gentle, or small children chase balls out of the camera's view.
    - **Ball rain:** many balls at once must stay readable and cheap to draw: at most about 12, each baked once (draw cache).

## As built (2026-12-01)

- **Code:** `app/src/games/keep-it-up/game.js` (the game and its schedule), `app/src/games/keep-it-up/beach.js` (the art), tests in `app/test/keep-it-up.test.mjs`. The song is `app/src/assets/songs/keep-it-up.ogg` (from the owner's master, `docs/songs/audio/keep-it-up.mp3`); the schedule is read from its sections (0, 14, 26, 38, 52, 64, 78) in `app/src/audio/songs/data.js`.
- **Schedule:** 0:00 one big ball; 0:14 seagull; 0:26 giant ball; 0:38 crab; 0:52 breeze and the sun's hat blows off; 1:04 dolphin; 1:18 ball rain, twelve small balls, one every 0.75 s; 1:28 celebration (sun winks, confetti). No caption before the giant ball or the rain (0120); no spoken lines (0080).
- **One shared ball, and free hitting.** Anyone can bat any ball whenever (owner, 2026-12-01): no re-bat lock and no gap between a player's hits. Kept, because they are not restrictions: a ball drifts toward, and a bat is aimed at, the player who has gone longest without a hit; the rain's balls come down over the players in turn; the single-touch rule (a ball is deaf to hands for 0.25 s after a bat, so one hand passing through counts once). A bat sends the ball up only as high as the shortest player here reaches; a ball that lands bounces back up to that height (never lost). Balls stay within 0.3 of the outermost players. Alone: the same game, the 2nd and 3rd balls at 13 and 26 in a row instead of 10 and 20, and the breezy stage's second ball 5 s later.
- **On the beat** (like Pop Party; `audio/beat.js`, the song's grid in `songs/data.js`; reduced motion turns all of it off): new balls (the 2nd and 3rd, the giant ball, each rain ball) are made on the schedule but come in on the next beat (at most one beat, 0.5 s, late). The sun lifts and swells a little, the clouds lift and drift a hair, the wave line rises and sways, the umbrella leans a hair, the sandcastle's flag flutters, each a little more on a bar's first beat. Balls in the air squash 3.5 % on the beat. From 78 s a small confetti burst from each bottom corner on every downbeat. The end celebration (confetti, the sun winks, the cheer) lands on the song's last big hit (87.03 s, `lastHit`), not at 88 s. The HUD and the banners do nothing on the beat. Evidence: `node tools/keep-it-up-beat-video.mjs`.
- **The finale, tidied.** The big "in a row" number behind the rain is gone: the count has moved again (below). Banners are one at a time: a new one waits until the one up has been read for 1.6 s, then replaces it. Rain balls come in over a player (the spot with most room within a hand's width), peak at four different heights, and nudge apart sideways, so a dozen never lump. Fewer confetti bursts in the rain (two at its start, six for a milestone).
- **Playtest rig** (`app/tools/playtest.mjs`, `docs/playtest/results.json`): the Keep It Up probe now reports hits per player, each player's longest time without a hit and hits by stage.
  What free hitting does (rig, seeds 1-3, a 90 s round; hits per player, longest wait without a hit, in seconds): **one child** 138-151 hits, longest wait 1.8-3.1. **A grown-up and a child (2m):** grown-up 230/285/271 hits, child 43/7/47; the child's longest wait 49/44/26 s. **The family (4m, two grown-ups and two children):** the grown-ups 337/269/250 and 156/142/195, the children 11/24/24 and 14/12/5; the children's longest waits 29-40 s. The team's own longest gap stays under 2 s: the balls are always being hit, by the grown-ups. With the locks the same rig gave a child 41-76 hits and waits of 4-10 s. The home trial says whether this is what the owner wants.
- **The team count: big, top centre, no words (owner, 2026-12-02).** The "in a row" count is look B of the mock-ups (`docs/keep-it-up/count-mock/`, art in `app/src/games/keep-it-up/count-looks.js`): the bare giant number with a thick white outline and a soft shadow, top centre in every stage, with no "in a row" label and no bottom-right badge. The game draws it over its picture each frame (`_count`), so it sits over balls and confetti; the shell's banner goes on top of it. Nothing shows before the first hit or after a ball lands. It bounces a little on every count-up (0.32 s), and bounces big with a ring of sparkles at a milestone (10, 25, 50, then every 25; 0.9 s); with reduced motion it does not move. Banners sit just under it (the game passes `row` in `hud().words`, worked from the count's lowest edge). **The ceiling:** a ball never goes up behind the count (at its biggest bounce, lowest edge 0.293 H) or, while a banner is up (4 s), behind the banner (lowest edge 0.365 H): in the strip under them its top stays below that edge, off to the side it is as free as before; the ceiling under a banner eases in and out (0.4 H a second) so a ball is pressed down, not snapped. The shortest player's reach rule is kept (a ball is only ever kept lower, and a hand can always reach a ball that low). Stills: `docs/keep-it-up/game/09-count-mid-round.jpg`, `10-count-milestone.jpg`, `11-count-finale.jpg`.

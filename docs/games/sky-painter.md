# Game Brief: Sky Painter (the calm one, tightened)

Status: built (2026-12-02, owner approved the brief and the mock-up). The game: `app/src/games/sky-painter.js` (90 s, one team number), its twenty pictures `app/src/games/sky-pictures.js`, the new art `app/src/kit2d/sky-painter-fx.js`; stills of the real game `docs/sky-painter/game/`, how the work was tuned `docs/sky-painter/game/rig.md`. Decided while building: the paper round a picture counts for less (a grown-up alone has twice a child's sky, not twice the work), tough patches shield the cover under them until they break, and the finale's gift is shown but is not in the gallery.

1. **Name and pitch.** Sky Painter. The sky is covered over; scrub it away with both hands to uncover the hidden picture, and it comes alive. As many pictures as your team can uncover.
2. **Game type.** Uncover (cooperative). **Kit:** 2D (0076).
3. **Players.** 1-4 on camera, one team. Every hand is a brush.
4. **Moves (owner, 2026-12-02).** Scrub with your hands, any way: big strokes, circles, even jiggling all count (forgiving).
   - **Two hands are stronger:** a spot scrubbed by both hands at once wears about three times faster than one hand alone. One hand still works.
   - **Tough patches:** each picture has a few thicker patches (a lump of ice, a heap of sand, a glob of foam) that give way much faster to two hands; they crack and fall away in a burst when they break.
5. **Setting and colours.** As today: the covers (clouds, frosty window, deep snow, car-wash foam, beach sand), a different one each picture. Scenery lighter than player colours (0069); things use the object colours (0078).
6. **Timeline (90 s, a short round, 0079).** No fixed schedule of pictures: a new picture comes in as soon as the last is uncovered.
   - The work per picture scales with the number of players. **Harder (owner, 2026-12-02):** a picture takes about 2.5 times the scrubbing it did: one child alone uncovers 1-2 pictures in a round, a family of four 1-2, a hard-working team 2-3 (numbers: `docs/sky-painter/game/rig.md`). A picture nobody can finish is still helped along after 12 s.
   - **The cover is edge to edge (owner, 2026-12-02):** every layer covers the whole screen (no clear strip above, no gap for the move card, which simply draws on top). The picture sits where the shortest player can reach, and only that paper is counted; the cover above their reach thins slowly by itself and clears with the rest when the picture is done.
   - **"What is it?"** When a picture is about half uncovered, a big "What is it?" bubble pops up for a few seconds while everyone keeps scrubbing (nothing pauses; owner): kids shout their guesses.
   - **Reveal:** each finished picture comes alive with its own little animation and sound (the whale splashes off, the balloon drifts up), then the next cover rolls in.
   - **Finale (last ~8 s):** everything clears in one sweep; a half-finished picture is revealed as a gift (it does not count); a gallery of every picture the team uncovered.
7. **Rests.** None (short round). The game is calm by nature.
8. **Scoring.** One team number: pictures uncovered (owner). No per-player numbers. Nothing ever takes away.
9. **Sounds and music.** Satisfying scrubbing: bits fly off under each hand (frost flakes, foam bubbles, sand grains, cloud puffs), a scrubbing sound that brightens the faster you go, a crunch-and-sparkle as each layer gives way, a pop when a tough patch clears. **Music (owner):** cozy-game instrumental with ukulele, no lyrics; it does not need to follow the gameplay. Its own sound (0084).
10. **Assets.** The pictures and covers of `sky-covers.js`; new: tough patches per cover, the "What is it?" bubble, the gallery.
11. **Risks.** Pictures too slow for one child or too fast for four: tune with the playtest rig. Two-hand scrubbing must not need the hands to touch (camera noise); "both hands near the same spot" is enough.

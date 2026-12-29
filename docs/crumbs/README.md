# Crumbs (and Crumb Clash)

You are tiny, on a dining table. Behind you stand giants eating, so tall you cannot see their heads. Sweep, or be covered. How long can you last?

**In LABS** (Settings > Testing > Test games) until the owner has played it. The owner, 2026-12-29: "Cubos are small, sitting on a dining table. There's a couple of giants behind them in the background eating
cookies and crumbs are falling on the table and cubos have to furiously sweep to keep the table clean." And after the first versions, the same day: "let's just have other giants occasionally come by and drop a plate of new stuff.
Where there are too many crumbs, cubos get covered and then the team loses. The goal is to see how long you can last." So the sneeze, the stare, the fist, the birthday cake and the 90 s clock are gone.

## The Game Brief
- **Type:** a fixed stage in the 2D kit, with no clock (`endless`). **Moods:** Crumbs is together, Crumb Clash is head to head. **Players:** 1 to 4, all at once.
- **Move:** sweep, with both hands from side to side. The broom goes where the hands go, read from the middle of the child's own shoulders in their own torso lengths, so a 3 year old reaches as far as a grown-up. The Cubo walks after its broom.
- **A stroke** knocks up to 5 things off the near edge. A crumb takes one stroke, a bigger bit (a chocolate chip, a cherry, a watermelon seed) three, a whole cookie or slice five for every child playing.
- **The giants:** one eats cookies all along. The others come by in turn, one every 14 s, each with a plate of something new: pizza, popcorn, cupcakes, watermelon. The plate lands with a thump that makes everybody hop, and some of it comes off; every other plate, a whole one as well. They stay longer and longer.
- **Losing:** the meter on the right is how full the table is. Full for more than 1.2 s and the Cubos are covered up to their eyes. The crumbs get thicker all the time (`rate` in `plan.js`), so in the end they always win.
- **The score** is how long the team lasted, counted top right, with the best to beat on the results.
- **A child who walks off** leaves their part of the table to the others after 4 s.
- **Crumb Clash:** the table is cut in two, and what you sweep lands on the other side (once: the second sweep has it off the table, and a bigger team sends over no more than a smaller one can take). The side that is covered first has lost. The side that is behind is let off a little (`CATCH_UP`): fewer new crumbs, and fewer from the other side, so a grown-up against a child wins about two rounds in three, not every one. A child alone gets the whole table.

`node tools/pacing-check.mjs crumbs crumb-clash` checks the first 90 s, and passes.

**The look:** the dining room. The owner turned down giants who sit (Cubos, bears and Gumdrops), 2026-12-28: "It should start with one giant who slowly moves and their head is off screen. Another giant approaches and you see their face when they approach but once they are at the table they are too tall to see their head. Giants are standing and tall. As more giants come, more crumbs happen." Then, 2026-12-29: "Their arms look weird. Make the giants rounder and the view different so we see more of the table and less of them. Get rid of the milk glasses." So the view is from higher up, the table takes two thirds of the picture, and the giants are all curves. The heads that came down to sneeze and stare went the same day ("Remove this entirely").

## Where it is
- `app/src/games/crumbs/`: `plan.js` (who comes when, and how thick the crumbs fall), `game.js` (the rules), `art.js` (the picture), `versus.js` (Crumb Clash). Tests: `app/test/crumbs.test.mjs`. The playtest rig's brain is `crumbs` in `app/tools/playtest/rig.mjs`.
- The room, window, food and Cubos are the kit's. The table, brooms, plates and giants' bodies are simple shapes drawn in code.
- A Cubo look may say `paint` (any palette colour), so the giants are in colours no child plays in. The results' "Best to beat" is written as a time for a game whose numbers are times.

## Playtest rig (seeds 1 and 2): how long they lasted
| Line-up | Crumbs | Crumb Clash |
|---|---|---|
| One child | 1:53, 1:54 | (as Crumbs) |
| One grown-up | 2:18, 2:11 | (as Crumbs) |
| A grown-up and a child | 1:56, 1:53 | 2:08, 2:08 |
| Four children | 1:44, 1:53 | 1:42, 1:28 |
| Two grown-ups, two children | 1:54, 1:53 | 1:40, 1:53 |

The rig never tires, so a real child will be covered sooner. Standing still, the table is full in 12 to 45 s (a test checks it).

## Not checked yet
Not played by real children or seen on the TV. Watch how tired everybody is after a round, whether the camera keeps up with fast sweeping, and whether standing close together makes the brooms cross too much.

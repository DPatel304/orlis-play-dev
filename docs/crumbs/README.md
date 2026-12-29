# Crumbs (and Crumb Clash)

You are tiny, on a dining table. Behind you stand giants eating cookies, so tall you cannot see their heads. Sweep, or be buried.

**In LABS** (Settings > Testing > Test games) until the owner has played it. The owner, 2026-12-29: "Cubos are small, sitting on a dining table. There's a couple of giants behind them in the background eating
cookies and crumbs are falling on the table and cubos have to furiously sweep to keep the table clean." The sneeze, the milk, the fist, the salt shakers, the cake and the second mode were our additions; he said "yes please" to all of it.

## The Game Brief
- **Type:** a fixed stage in the 2D kit. **Moods:** Crumbs is together, Crumb Clash is head to head. **Players:** 1 to 4, all at once.
- **Move:** sweep, with both hands from side to side. The broom goes where the hands go, read from the middle of the child's own shoulders in their own torso lengths, so a 3 year old reaches as far as a grown-up. The Cubo walks after its broom.
- **Two moves that come later,** each with a move card: **duck** when a giant is about to sneeze, and **freeze** when one leans in to look (a Cubo that stands still is a salt shaker).
- **A stroke** knocks up to 5 things off the near edge. A crumb takes one stroke, a chocolate chip three, a whole cookie or a slice of cake five for every child playing.
- **Nobody is ever out:** blown or flicked away, a Cubo is back on the table 2.3 s later. A child who walks off leaves their part of the table to the others after 4 s.
- **The meter** on the right is how full the table is. Full for more than 1.2 s and they are buried up to their eyes, and the round ends. Crumbs come thicker while the table is clean and thinner while it is not, so a good team is stretched and a small child is not swamped.
- **Crumb Clash:** the table is cut in two, and what you sweep lands on the other side (once: the second sweep has it off the table, and a bigger team sends over no more than a smaller one can take). Nobody is buried. When the giants are done, the cleaner side wins. A child alone gets the whole table.

- **Winning and losing (Crumbs):** last until the giants are full (90 s) and they burp, blow the table clean and walk off. Buried is losing.
- **The giants** come one at a time, walking in from the side of the room with their faces showing; at the table only their bellies and arms fit in the picture. Their hands go up out of the picture with a cookie and the crumbs rain down. A head comes down into the picture only to sneeze, to stare, and for the burp at the end. The more giants, the more crumbs (`RATES` in `plan.js`).

| Time | Giants | What happens |
|---|---|---|
| 0:00 | one | slow bites; chocolate chips at 0:11, the first sneeze at 0:18, the second giant sets off at 0:21 |
| 0:26 | two | the second giant drops chocolate chips at 0:29, a whole cookie lands at 0:36, the third giant sets off at 0:43, and at 0:48 something you sweep hits a giant, who leans in to look |
| 0:48 | three | a fist on the table at 0:58, a sneeze from the other giant at 1:06, the last giant sets off with the cake at 1:10 |
| 1:15 | four (finale) | the birthday cake: pink and white crumbs, a whole slice at 1:20 |
| 1:27.5 | | the burp, confetti, and they walk off |

`node tools/pacing-check.mjs crumbs crumb-clash` passes; it warns that some surprises are less than 10 s apart.

**The look:** the dining room. The owner turned down giants who sit (Cubos, bears and Gumdrops), 2026-12-28: "It should start with one giant who slowly moves and their head is off screen. Another giant approaches and you see their face when they approach but once they are at the table they are too tall to see their head. Giants are standing and tall. As more giants come, more crumbs happen." Then, 2026-12-29: "Their arms look weird. Make the giants rounder and the view different so we see more of the table and less of them. Get rid of the milk glasses." So the view is from higher up, the table takes two thirds of the picture, and the giants are all curves.

## Where it is
- `app/src/games/crumbs/`: `plan.js` (the round), `game.js` (the rules), `art.js` (the picture), `versus.js` (Crumb Clash). Tests: `app/test/crumbs.test.mjs`. The playtest rig's brain is `crumbs` in `app/tools/playtest/rig.mjs`.
- The room, window, cookie, cherry and Cubos are the kit's. The table, brooms, cake, giants' bodies and salt shakers' tops are simple shapes drawn in code.
- One change to the kit: a Cubo look may say `paint` (any palette colour), so the giants are in colours no child plays in.

## Playtest rig (seeds 1 and 2)
| Line-up | Swept, each child | How full the table was, on average (at most) |
|---|---|---|
| One child | 362, 399 | 0.17 (0.99) |
| One grown-up | 444, 438 | 0.08 (0.57) |
| Two grown-ups | 387 to 413 | 0.15 (0.73) |
| Four children | 334 to 399 | 0.16 (0.62) |
| Four grown-ups | 355 to 415 | 0.14 (0.61) |

Nobody was buried. Standing still gets them buried (a test checks it).

## Not checked yet
Not played by real children or seen on the TV. Watch whether a small child understands the sneeze in time to duck, whether the camera keeps up with fast sweeping, and whether standing close together makes the brooms cross too much.

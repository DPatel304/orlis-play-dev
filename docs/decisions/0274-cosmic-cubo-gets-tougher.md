# 0274: Cosmic Cubo gets tougher for whoever is doing well, and the Robot King can get away
Status: Accepted (owner, 2026-12-28: "I like challenging games", choosing the games for the 2026-12-30 playtest; the details below are Claude's, for him to judge on the TV); changes item 5 of [0121](0121-a-scroll-game-type-and-twinkle-sky.md) (the boss always gets beaten) and items 2 and 4 of [0138](0138-paint-plane-three-lives.md) (out for the round; one spark at a time), adds to [0132](0132-paint-plane-the-gloom-fires-back.md)
Date: 2026-12-28

## Context
Played by the rig's simulated players (12 rounds a line-up), Cosmic Cubo was hard in the wrong places. One player alone was out at 1:40 on average, some at 0:40, mostly from bumping into aliens, even in the first seconds. Three or four players were popped about once or less in three minutes, burst whole waves over the top edge before anyone saw them, and beat the Robot King every time, because his bar filled by itself.

## Decision
1. **The first 30 s cost nothing.** Bumping an alien while learning to steer is only a boing.
2. **Each child has their own heat.** It climbs from nothing to full in 70 s of flying without being popped, and drops by 0.4 with each pop. The hotter a child, the quicker and bigger the waves over them and the more, and faster, the sparks at them. A small child and a grown-up can play the same round.
3. **More players, more aliens.** After 0:30 each beat brings a wave per player instead of one for everybody, the Giant Alien takes more dots, and an alien can only be hit once it is on the screen.
4. **The Robot King has to be beaten.** Only dots that land and Rainbow Bursts fill his bar (60, 130, 360 or 640 dots for one to four players). He throws fans of three sparks, faster as the bar fills. At 2:55 he gets away if it is not full. The results say "You beat the Robot King!" or "The Robot King got away!".
5. **The two calm stretches bring everyone a heart** (1:03 and 2:01), never more than they started with, and a child who is out comes back in with it, as Ninja Course's flags do. When everyone is out at once the round still ends.

## Consequences
- Rig, 12 rounds each: the king is beaten in 4 or 5 of 12 rounds alone, 6 with two players, 7 with three, 9 with two adults and two children, 5 with four children. A lone player lasts 2:14 on average (was 1:36). With three or four players each is popped 3 to 4 times a round (was once or less).
- The Scroll type gains `heat`, `fireBack.ease`, `boss.hits`, `boss.fan` and the surprises `refill` and `leave`; `boss.fullBy` and `boss.perHit` are gone. Cosmic Cubo is its only game.
- Not checked yet: real people in front of a real camera.

# Two-Headed Cubo

Two children share one floppy Cubo, and each is one arm, one leg and one head of it. Get dressed, make breakfast and hop to the car before the other pair does.

**On Home** since 2026-12-29 (0284), for the owner's playtest with friends, and in 3D since that evening (0291); the 2D one is hidden (`?game=two-headed-cubo-2d`). The owner, 2026-12-29: "make two headed cubo. Let's make the game a race to get ready in the morning with three stages (get dressed,
make breakfast, then walk to the car out front). Make it comical like octodad please". Round 2, the same night: "how about each player is one arm and one leg. The player has to hold both arms together in order
to move one of cubos arms. In order to move one leg, they have to jump. So for two headed cubo, each child has to alternate jumping in order to walk. Perhaps there is a check list of 3 things in each stage of
things to do before we walk on to the next stage." (In round 1 one child was both arms and the other both legs.)
Round 3, the same night: "Zoom out about 3x. Split screen should be top and bottom. Cubo moves left to right through each stage. When you reach the end of the stage, you go through a door and the camera pans, cubo
pauses, camera pans to the right to reveal the next room ... each level is walking to the right together, then pausing to complete a task. The 'to the car' tasks make no sense", and "There should be opportunities
to mess up and drop things on the floor and you have to work together to move over and pick up the thing you dropped".
Round 4, the same night: "Can we make sure most tasks involve both players working together? One player holds a shoe for the other players foot, etc".
From Octodad we take only the comic, hard-to-steer body; the character, the place, the jobs and the two children in one body are ours.

## The Game Brief
- **The house** is one long row of rooms seen from the side. The Cubo hops to the right, stops for each job, and goes out through the door; the camera waits a moment and pans to the next room. Two pairs have a house
  each, one above the other, with a whole room in view (the Cubo is about a third of the size of round 2); one Cubo alone is seen a little closer, and the camera goes along.
- **Type:** a side view in the 2D kit; the bedroom and kitchen from the playroom's pieces, the Autumn theme outside, and its song. **Moods:** play as a team, head to head. **Players:** 1 to 4.
- **Who is what:** of a pair, the child on the left is the left arm, leg and head, the child on the right the right ones, each in their own colour.
- **How many:** four are two pairs. Three are a pair against one child who is both sides. Two share one Cubo with no race ("We did it!"), and one child is all of him. If a partner walks off, the other is both.
- **An arm** moves while its child's two hands are held together, and goes where they go, on a loose spring; hands apart, it hangs limp. It is sticky: a touch picks a thing up, and it comes off where it belongs.
- **A leg** kicks when its child jumps (the kit's jump detector, the light touch). **To walk they jump in turns:** the same leg twice only wobbles, and both at once sits the Cubo down for a moment.
- **A child alone** is both sides: each hand is the arm on its own side, together or apart, and the height is enough (near what glows the arm goes to it). The legs take turns by themselves. (The playtest, 2026-12-29:
  "it just stayed stuck at the beginning", when a child alone had to hold both hands together out to one side.)
- **The list:** three jobs in each stage, on a card at the top with pictures and no words. They are done in order, and every one of them takes
  both children: they help each other, take turns or do it at the same moment. What glows is what to do: a thing, a place to bring it, or a foot.
- **Dropped:** hands that come apart for half a second let go of what the arm holds, a sit-down throws it, and toast or a pear nobody catches falls too. It tumbles a hop away, and they hop there together, pick it up
  and hop back. Nothing is ever lost: it waits on the floor and glows.
- **Score:** a job is 1, nine in all; the pair in the car first gets 3 more and wins together.
- **The end:** a pair in the car keeps driving and can wave. The round ends 3 s after everybody is away, or at 90 s.

| Room | The list |
|---|---|
| Bedroom | pull the shirt down together, a hand on each sleeve at the same moment; put a hat on the other one's head; hold the boot at the other one's foot while they jump into it |
| Kitchen | swap the fruit, hand to hand, and put it in the bowls; one's jump pops the toast for the other to catch; carry it along and feed it to the other head |
| Front yard | one's jump shakes a pear from the tree for the other to catch, for lunch; push the garden gate open at the same moment; one holds the hose on the tyre while the other jumps on the pump, two jumps each, then they change over and drive off |

A child alone does both parts at once: both hands on the job, and a jump where one is needed.

A squirrel, a bird or a ball goes by every 12 s, and the car honks at 1:15. A pair goes at its own speed; `node tools/pacing-check.mjs two-headed-cubo` passes on about these times (a stage every 25 s).

## Where it is
- The rules are `app/src/games/two-headed-cubo/game.js` (the jobs are the table `STAGES`), the picture `art.js` beside it; the tests are `app/test/two-headed-cubo.test.mjs`; the rig's brain is `two-headed-cubo` in
  `app/tools/playtest/rig.mjs`.
- Existing pieces: the rooms, furniture toys, fruit, tree, gate (a fence panel), pump, house, car, creatures and hats. Drawn in code as simple shapes: the shared body, shirt, boots, toast, toasters, bowls, doors, shelves and tables.
- The results' "Winners!" for a pair is the shell's (`winner()` gives a list of seats).

## In 3D
**This is the one on Home** (`two-headed-cubo`, 0291). The owner, 2026-12-29: "Should 2 headed cubo be 3d and the view be from behind, and split screen is side by side?", then
"Let's do a 3d version, but don't replace the 2d version".
- Seen from behind and a little above, so a child's left is the Cubo's left and "walk on" is away from us, through the door at the end of the room. Two pairs play side by side.
- The rules, the jobs and their times are the painted game's (`3d/game.js` extends `game.js`). Only two places differ: the gate is pushed with a hand on either side, and hands meet over the heads for the fruit,
  where his back does not hide them. The heads look at each other to chat, and turn to us to be fed, so the faces are seen.
- Whose is whose (the owner, 2026-12-29: "Can we make it so that it is obvious that each shoe needs to be on a specific foot and same with the hats?"): each boot and hat is in its owner's colour, and a see-through one
  shows where it belongs, on that foot or that head, until it is on. A gold ring says "take this"; a ring in a child's colour says "here, on this one".
- `3d/view.js` is the picture: the kit's Cubo heads and hats, the library's Spring models (trees, fences, hedges, cottage, kart, fruit, squirrel, ball, bluebird), and simple shapes for the house. It is out in Spring
  because the library has 3D models for Spring and none for Autumn. With no WebGL it draws the painted picture.
- Rig, in the car at (seeds 1 to 6): one child 45 to 53 s, two 59 to 77 s, three 50 to 71 s, four (two of each) 57 to 76 s (one pair not).
- Not checked: how smoothly it runs on the TV's computer with two halves drawn, and whether children find things ahead of them easier or harder than things beside them.

## Playtest rig (seeds 1 to 6: the second each pair was in the car; "not": not within 90 s)
| Line-up | |
|---|---|
| One child | 75, 65, 57, 57, 54, 63 |
| One grown-up | 55, 57, 67, 58, 54, 58 |
| Two (one of each) | 70, 78, 71, 65, 62, 77 |
| Three (mixed) | 70 and 53, 78 and 57, 71 and 59, 56 and 63, 62 and 59, 75 and 66 |
| Four children | 55 and 68, 73 and 59, 68 and 58, 64 and not, 65 and 68, not and 72 |
| Four (two of each) | 70 and 74, 72 and 62, 71 and 78, 60 and 74, not and 71, 81 and 69 |

The pretend players know what to do and only take a moment to react, so real children will be slower, and some may not reach the car in 90 s; the pair with more jobs done wins then.
In one of the rounds that were not finished (four, two of each, seed 5) a child hopped for 25 s without the kit's jump watch seeing it: they stood lower in the picture than the standing height it remembered, which comes
down only slowly.

## Not checked yet
Not played by real people or seen on the TV, and nobody has heard its sounds. The layout check stands nobody in front of the camera, so it only looks at the bedroom; the other stages were looked at in stills.
Watch whether the camera keeps seeing two hands held together, and whether four people have room to jump side by side.

![Three looks for outside (pictures from round 1, before the zoom); A is built](three-looks.jpg)

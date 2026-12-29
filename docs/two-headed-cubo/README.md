# Two-Headed Cubo

Two children share one floppy Cubo, and each is one arm, one leg and one head of it. Get dressed, make breakfast and hop to the car before the other pair does.

**In LABS** (Settings > Testing > Test games) until the owner has played it. The owner, 2026-12-29: "make two headed cubo. Let's make the game a race to get ready in the morning with three stages (get dressed,
make breakfast, then walk to the car out front). Make it comical like octodad please". Round 2, the same night: "how about each player is one arm and one leg. The player has to hold both arms together in order
to move one of cubos arms. In order to move one leg, they have to jump. So for two headed cubo, each child has to alternate jumping in order to walk. Perhaps there is a check list of 3 things in each stage of
things to do before we walk on to the next stage." (In round 1 one child was both arms and the other both legs.)
Round 3, the same night: "Zoom out about 3x. Split screen should be top and bottom. Cubo moves left to right through each stage. When you reach the end of the stage, you go through a door and the camera pans, cubo
pauses, camera pans to the right to reveal the next room ... each level is walking to the right together, then pausing to complete a task. The 'to the car' tasks make no sense", and "There should be opportunities
to mess up and drop things on the floor and you have to work together to move over and pick up the thing you dropped".
From Octodad we take only the comic, hard-to-steer body; the character, the place, the jobs and the two children in one body are ours.

## The Game Brief
- **The house** is one long row of rooms seen from the side. The Cubo hops to the right, stops for each job, and goes out through the door; the camera waits a moment and pans to the next room. Two pairs have a house
  each, one above the other, with a whole room in view (the Cubo is about a third of the size of round 2); one Cubo alone is seen a little closer, and the camera goes along.
- **Type:** a side view in the 2D kit; the bedroom and kitchen from the playroom's pieces, the Autumn theme outside, and its song. **Moods:** play as a team, head to head. **Players:** 1 to 4.
- **Who is what:** of a pair, the child on the left is the left arm, leg and head, the child on the right the right ones, each in their own colour.
- **How many:** four are two pairs. Three are a pair against one child who is both sides. Two share one Cubo with no race ("We did it!"), and one child is all of him. If a partner walks off, the other is both.
- **An arm** moves while its child's two hands are held together, and goes where they go, on a loose spring; hands apart, it hangs limp. It is sticky: a touch picks a thing up, and it comes off where it belongs.
- **A leg** kicks when its child jumps (the kit's jump detector, the light touch). **To walk they jump in turns:** the same leg twice only wobbles, and both at once sits the Cubo down for a moment.
- **A child alone** does the same on both sides at once indoors, and the legs take turns by themselves.
- **The list:** three jobs in each stage, on a card at the top with pictures and no words. They are done in order, each has a half for each side, and what glows is what to do: a thing, a place to bring it, or a foot.
- **Dropped:** hands that come apart for half a second let go of what the arm holds, a sit-down throws it, and toast or a pear nobody catches falls too. It tumbles a hop away, and they hop there together, pick it up
  and hop back. Nothing is ever lost: it waits on the floor and glows.
- **Score:** a job is 1, nine in all; the pair in the car first gets 3 more and wins together.
- **The end:** a pair in the car keeps driving and can wave. The round ends 3 s after everybody is away, or at 90 s.

| Room | The list |
|---|---|
| Bedroom | a sleeve each, a hat each on their own head, a boot each (jump) |
| Kitchen | a fruit each into the bowl; one's jump pops the toast for the other to catch; carry it along and feed it to the other head |
| Front yard | one's jump shakes a pear from the tree for the other to catch, for lunch; push the garden gate open together; pump up the car's flat tyres, three jumps each, and drive off |

A squirrel, a bird or a ball goes by every 12 s, and the car honks at 1:15. A pair goes at its own speed; `node tools/pacing-check.mjs two-headed-cubo` passes on about these times (a stage every 25 s).

## Where it is
- The rules are `app/src/games/two-headed-cubo/game.js` (the jobs are the table `STAGES`), the picture `art.js` beside it; the tests are `app/test/two-headed-cubo.test.mjs`; the rig's brain is `two-headed-cubo` in
  `app/tools/playtest/rig.mjs`.
- Existing pieces: the rooms, furniture toys, fruit, tree, gate (a fence panel), pump, house, car, creatures and hats. Drawn in code as simple shapes: the shared body, shirt, boots, toast, toasters, bowls, doors, shelves and tables.
- The results' "Winners!" for a pair is the shell's (`winner()` gives a list of seats).

## Playtest rig (seeds 1 to 3: the second everybody was in the car)
| Line-up | |
|---|---|
| One child | 61, 57, 52 |
| One grown-up | 54, 59, 57 |
| Two (one of each) | 55, 61, 67 |
| Three (mixed), the pair and the one alone | 55 and 56, 64 and 56, 70 and 59 |
| Four children | 64 and 62, 57 and 62, 63 and 53 |
| Four (two of each) | 55 and 71, 67 and 64, 70 and 64 |

The pretend players know what to do and only take a moment to react, so real children will be slower, and some may not reach the car in 90 s; the pair with more jobs done wins then.

## Not checked yet
Not played by real people or seen on the TV, and nobody has heard its sounds. The layout check stands nobody in front of the camera, so it only looks at the bedroom; the other stages were looked at in stills.
The kit's jump watch can wait for ever for a child who lands further back than they took off (found with the rig); this game lets go after 0.7 s (`AIR`), other jumping games may want the same.
Watch whether the camera keeps seeing two hands held together, and whether four people have room to jump side by side.

![Three looks for outside (pictures from round 1, before the zoom); A is built](three-looks.jpg)

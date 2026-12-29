# Two-Headed Cubo

Two children share one floppy Cubo, and each is one arm, one leg and one head of it. Get dressed, make breakfast and hop to the car before the other pair does.

**In LABS** (Settings > Testing > Test games) until the owner has played it. The owner, 2026-12-29: "make two headed cubo. Let's make the game a race to get ready in the morning with three stages (get dressed,
make breakfast, then walk to the car out front). Make it comical like octodad please". Round 2, the same night: "how about each player is one arm and one leg. The player has to hold both arms together in order
to move one of cubos arms. In order to move one leg, they have to jump. So for two headed cubo, each child has to alternate jumping in order to walk. Perhaps there is a check list of 3 things in each stage of
things to do before we walk on to the next stage." (In round 1 one child was both arms and the other both legs.)
From Octodad we take only the comic, hard-to-steer body; the character, the place, the jobs and the two children in one body are ours.

## The Game Brief
- **Type:** a fixed stage in the 2D kit; the bedroom and kitchen from the playroom's pieces, the Autumn theme outside, and its song. **Moods:** play as a team, head to head. **Players:** 1 to 4.
- **Who is what:** of a pair, the child on the left is the left arm, leg and head, the child on the right the right ones, each in their own colour.
- **How many:** four are two pairs. Three are a pair against one child who is both sides. Two share one Cubo with no race ("We did it!"), and one child is all of him. If a partner walks off, the other is both.
- **An arm** moves while its child's two hands are held together, and goes where they go, on a loose spring; hands apart, it hangs limp. It is sticky: a touch picks a thing up, and it comes off where it belongs.
- **A leg** kicks when its child jumps (the kit's jump detector, the light touch). **To walk they jump in turns:** the same leg twice only wobbles, and both at once sits the Cubo down for a moment.
- **A child alone** does the same on both sides at once indoors, and the legs take turns by themselves.
- **The list:** three jobs in each stage, on a card at the top with pictures and no words. They are done in order, each has a half for each side, and what glows is what to do: a thing, a place to bring it, or a foot.
- **Score:** a job is 1, nine in all; the pair in the car first gets 3 more and wins together. Nothing is lost: toast nobody catches drops back into the toaster.
- **The end:** a pair in the car keeps driving and can wave. The round ends 3 s after everybody is away, or at 90 s.

| Stage | The list | On to the next |
|---|---|---|
| Get dressed | a sleeve each, a hat each on their own head, a boot each (jump) | 6 jumps, in turns |
| Breakfast | a fruit each into the bowl; one's jump pops the toast for the other to catch; feed it to the other head | 6 jumps, in turns |
| To the car | both bat the giant teddy away; 4 jumps on; jump the leaf pile flat, three each; 4 jumps on; a present each into the car | they drive off |

A squirrel, a bird or a ball goes by every 12 s, and the car honks at 1:15. A pair goes at its own speed; `node tools/pacing-check.mjs two-headed-cubo` passes on about these times (a stage every 25 s).

## Where it is
- The rules are `app/src/games/two-headed-cubo/game.js` (the jobs are the table `STAGES`), the picture `art.js` beside it; the tests are `app/test/two-headed-cubo.test.mjs`; the rig's brain is `two-headed-cubo` in
  `app/tools/playtest/rig.mjs`.
- Existing pieces: the rooms, furniture toys, fruit, teddy, leaf pile, presents, house, car, creatures and hats. Drawn in code as simple shapes: the shared body, shirt, boots, toast, toasters, bowls, shelves and tables.
- The results' "Winners!" for a pair is the shell's (`winner()` gives a list of seats).

## Playtest rig (seeds 1 to 3: the second everybody was in the car)
| Line-up | |
|---|---|
| One child | 45, 44, 48 |
| One grown-up | 54, 54, 55 |
| Two (one of each) | 66, 58, 53 |
| Three (mixed), the pair and the one alone | 62 and 54, 64 and 55, 54 and 57 |
| Four children | 58 and 53, 67 and 64, 56 and 50 |
| Four (two of each) | 66 and 52, 64 and 58, 55 and 51 |

The pretend players know what to do and only take a moment to react, so real children will be slower.

## Not checked yet
Not played by real people or seen on the TV, and nobody has heard its sounds. The layout check stands nobody in front of the camera, so it only looks at the bedroom; the other stages were looked at in stills.
Watch whether the camera keeps seeing two hands held together, and whether four people have room to jump side by side.

![Three looks for outside (pictures from round 1); A is built](three-looks.jpg)

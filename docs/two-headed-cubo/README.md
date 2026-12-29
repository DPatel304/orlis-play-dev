# Two-Headed Cubo

Two children share one floppy Cubo: one is the arms, the other is the legs. Get dressed, make breakfast and walk to the car before the other pair does.

**In LABS** (Settings > Testing > Test games) until the owner has played it. The owner, 2026-12-29: "make two headed cubo. Let's make the game a race to get ready in the morning with three stages (get dressed,
make breakfast, then walk to the car out front). Make it comical like octodad please". From Octodad we take only the comic, hard-to-steer body; the character, the place, the jobs and the two children in one body are ours.
The code starts from Goalie Rush (hands read from the child's own shoulders) and Puff Up (everyone at once, each in their own place).

## The Game Brief
- **Type:** a fixed stage in the 2D kit; the bedroom and kitchen from the playroom's pieces, the Autumn theme outside, and its song. **Moods:** play as a team, head to head. **Players:** 1 to 4.
- **Who is what:** of a pair, the child on the left is the arms and the left head, the child on the right the legs and the right head, each in their own colour.
- **How many:** four are two pairs. Three are a pair against one child who is both the arms and the legs. Two share one Cubo with no race ("We did it!"), and one child is all of him. If a partner walks off, the other is both.
- **Moves:** reach (the arms) and march (the legs). How to play shows both; there are no words in play: what glows is what to fetch.
- **The arms** go where the child's hands go, on a loose spring, so they lag, overshoot and wobble. Hands are sticky: a touch picks a thing up, and it comes off where it belongs. A hat stays as crooked as it was put on.
- **The legs:** the left knee up is a step to the left, the right knee to the right; on the path every step goes forward. A foot steps into a boot, and stamps on the toaster's pedal.
- **Score:** a job is 1, fifteen in all; the pair in the car first gets 3 more and wins together. Nothing is lost: toast nobody catches drops back into the toaster, and a thing in the way only bumps them back.
- **The end:** a pair in the car keeps driving and can wave. The round ends 3 s after everybody is away, or at 90 s.

| About | Stage | What happens |
|---|---|---|
| 0:00 | Get dressed | a shirt and two hats for the arms, two boots for the legs; a globe to knock off its shelf |
| 0:25 | Breakfast | three pieces of fruit into the bowl; two slices of toast that the legs stamp up and the arms catch; a clock to knock over |
| 0:50 | To the car | a ball, a giant teddy, a cone and a rocking horse in the way for the arms to bat off while the legs march; then into the car |
| every 12 s | | a squirrel, a bird or a ball goes by; the car honks at 1:15 |

A pair goes at its own speed; `node tools/pacing-check.mjs two-headed-cubo` passes on these times.

## Where it is
- The rules are `app/src/games/two-headed-cubo/game.js`, the picture `art.js` beside it; the tests are `app/test/two-headed-cubo.test.mjs`; the rig's brain is `two-headed-cubo` in `app/tools/playtest/rig.mjs`.
- Existing pieces: the rooms, furniture toys, fruit, house, car, creatures and hats. Drawn in code as simple shapes: the shared body, shirt, boots, toast, toaster, bowl, shelves and table.
- The results' "Winners!" for a pair is the shell's (`winner()` gives a list of seats).

## Playtest rig (seeds 1 to 3: the second everybody was in the car, "-" for not within 90 s)
| Line-up | |
|---|---|
| One child | 72, 72, 79 |
| One grown-up | 58, 76, - |
| Two (one of each) | -, 83, 84 |
| Four children | 87 and -, 75 and 76, 70 and 79 |
| Four (two of each) | 73 and 79, 83 and 63, - and - |

## Not checked yet
Not played by real children or seen on the TV, and nobody has heard its sounds. The layout check stands nobody in front of the camera, so it only looks at the bedroom; the other stages were looked at in stills.
Watch whether children find out by themselves who is the arms and who is the legs, and whether four people have room to march side by side.

![Three looks for outside; A is built](three-looks.jpg)

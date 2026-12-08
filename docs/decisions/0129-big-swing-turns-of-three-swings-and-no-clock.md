# 0129: Big Swing has no clock: three swings a turn, three turns each, the longest hit wins; a raised camera that follows the ball
Status: Accepted (owner, 2026-12-08, after playing the first build: "the caption 'look a puppy' needs to go. In general I want to get rid of any unnecessary captions. Also, the game is boring as it stands. The view needs to change to be a little higher so we can get a better view, and then the pitch needs to have an animation to it so there is some buildup. Once cubo hits the ball, the camera should follow the ball and see where it lands. No timer for this game, we should limit it to strikes/outs"; then: "Each player gets three swings on their turn, then it goes to the next player. There are 3 turns, so everyone gets 3x3 swings and the person who hits the ball the furthest is the winner"); an exception to [0115](0115-every-round-is-90-seconds.md) for this game
Date: 2026-12-08

## Context
Big Swing (LABS; `docs/big-swing/`) was a 90 s round (0115): Lobbo pitched every 4 s, everyone batted together and then took turns, with a puppy, a seagull and balloons as the surprises and a hint for each. The owner found it boring and wordy, and asked for batting rounds instead of a clock.

## Decision
1. **No clock** (`endless`, `hideClock`): one child bats at a time, **three balls a turn**, round the children in seat order, **three turns each** (9 balls). A ball not hit is a swing used: a soft boing, never anything worse (no strike-out, nobody is out). The game ends itself after the last child's last ball, with fireworks; then the shell's Finished! and results.
2. **The longest hit wins**: each child's score is their longest hit in metres (`tally()`), the most metres is the winner (`winner()`, a tie is -1). How far a hit goes comes from its timing: right on the ball clears the fence (a home run), early or late goes less far.
3. **A child who has stepped away when their turn comes is skipped after 2.5 s** and that turn passes, so the game always ends (nobody moving: 18 balls for two children, about 2 minutes).
4. **The pacing rules (0070, 0079) do not apply**: they are written for timed rounds. Big Swing keeps their spirit: something happens every few seconds (wind-up, pitch, flight, the fetch), and the first balls show the swing card.
5. **The look**: the camera is higher and looks down over the whole diamond (`kit2d/ballfield.js`, a small perspective world instead of the painted backdrop); Lobbo winds up for 1.7 s before every ball (squashes down, shakes, sparks circle faster and faster, the camera pushes in), then springs and lobs; after a hit the camera rises and follows the ball to where it lands, a fielder runs to fetch it, a flag in the batter's colour says how far it went, then the camera comes back to the plate.
6. **Captions**: no hints at all; one big moment, "Home run!". The distance flag is the game itself (like Keep It Up's count), so it shows with two or more children too (0088's rule is about score totals).

## Consequences
- This exception is Big Swing's alone; 0115 holds for every other timed game.
- No new detector, move, sound or game type: the swing is still River Row's stroke reading; existing sounds only (windup, spring, whoosh, fanfare, cheer, boing, sparkles).
- `app/test/big-swing.test.mjs` checks the turns (three balls, three turns, in order), that nobody moving still ends the game, the longest-hit score and winner, and the camera going out and back.
- The playtest rig takes about 1:15 alone, 2:25 with two children and 5:00 with four.
- Not checked yet: the real TV and camera (whether children waiting on the bench for up to three turns stay happy; how the moving camera feels on a big screen).

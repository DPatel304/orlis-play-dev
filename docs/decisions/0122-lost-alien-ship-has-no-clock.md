# 0122: Lost Alien Ship has no clock: its rooms open when they are solved
Status: Accepted (owner, 2026-12-08, answering the Lost Alien Ship mock-ups: "1. Shared 2. Plain 3. Team 4. Yes. The 90 sec limit doesn't apply here, change it to what makes sense. There doesn't necessarily have to be a timer at all."); an exception to [0115](0115-every-round-is-90-seconds.md) for this game
Date: 2026-12-08

## Context
0115 makes every timed game a 90-second round. Lost Alien Ship (LABS; brief and pictures: `docs/lost-alien-ship/`) is an escape-room-style team game: Zib's crashed ship is mended room by room (wires, fuel, antenna, then blast off). A countdown fights that idea: a room that opens on a timer is not solved, and a room that is solved early has to wait. The owner said the 90-second limit does not apply to it and that it need not have a timer at all.

## Decision
1. **No clock.** Lost Alien Ship is `endless` for the shell, as the games with no clock already are (Tower Defense, Save the Harvest): no countdown on screen, no last ten seconds; the game ends itself after the ship lifts off and Zib waves goodbye, and then the shell's results stage shows one team stand.
2. **Each room opens the moment it is solved**, never on a timer.
3. **Nothing can get stuck.** Everything that waits gives a hint by itself after 3 s (a dotted ghost hand to a plug, the pumps glowing, a curved arrow for the lean, the gauge's next lamp twinkling), helps after a few more seconds (a plug floats to the nearest hand, the dish turns by itself, the tank and the gauge fill slowly on their own), and a plug nobody reaches plugs itself in at 14 s. So a round where nobody moves still ends (about 2 min 20 s); a family playing takes about 40 s to 2 min.
4. **0115 is unchanged for every other game**, and so are the pacing rules (0070, 0079): they are written for timed rounds. Lost Alien Ship keeps the spirit of them (the first room teaches the main move only, one new move a room, never more than about 3 s with nothing to do) but has no timeline for the pacing checker. A future game without a clock needs the owner's word, as this one had.
5. The owner's answers to the mock-up questions: the wires are **shared** (with two or more children each wire hangs between two neighbours and needs both), the pumps take **plain jumps** (the existing detector, no jumping jacks), and the antenna follows the **team's** average lean.

## Consequences
- `app/test/hud.test.mjs` already lets an `endless` game skip the 90 s check, so no test changes; `app/test/lost-alien-ship.test.mjs` checks that a round with nobody moving still ends.
- The shell's music builds over the game's `secs` (set to 120, a typical round) and stays there.
- Not checked yet: real children and the real TV (how long a family really takes; whether two children find the wire between them; whether leaning together is clear without words).

# The new round ending: a mock-up (not built)

A video of the shared ending the owner approved, shown in Pop Party with three players (Maya, Leo, Ava; blue, green, pink). Nothing in the app changed.
The first 4.5 s are the real game (the last two seconds before the clock, then "Finished!" as built today, 0087); everything after is drawn by `ending.mjs`
with the app's own avatar art, palette names, font and "Finished!" lettering style, and the real results page's buttons. No audio in the files.

Files: `ending-3-players.mp4` (14 s), `ending-tie.mp4`, `ending-team.mp4`, stills `m1` to `m8`.
Rebuild: `node docs/round-end/mock/render.mjs [--work DIR] [--only players|tie|team|stills]` (starts the app's vite on 6292; needs ffmpeg and Playwright; the real-game part takes a few minutes and is kept in `--work`).

## The timeline (seconds after the clock hit 0)

| Time | What happens | Sound that would play |
| --- | --- | --- |
| 0 to 2.5 | "Finished!" stamps in, the remaining balloons burst, hold (0087, built) | the horn fanfare (built) |
| 2.5 to 3.3 | the world blurs and dims; three stands rise from the bottom, an avatar on each, names under them | a soft whoosh as the stands rise |
| 3.3 to 7.3 | the count-up: every number starts at 0 together and eases out; Maya stops at 2.6 s into the count, Ava at 3.3 s, Leo (the leader) at 4.0 s; each stop settles with a bounce; the stands grow with the numbers. With two still climbing, the climbing numbers shake a little and glow | a drumroll under the whole count, getting faster as the climbers drop to two; a short high "ding" at each stop (a little higher for each, the leader's last, a bigger one) |
| 7.7 | the reveal begins: the scene dims, a soft spotlight and beam on the winner | the drumroll ends on a cymbal swell; a short silence is fine |
| 8.2 | the crown drops on the winner's head and bounces | a "boing" and a bright ding on the landing |
| 8.6 | "Winner!" stamps in (the winner's name and colour are shown by the stand, not the words); confetti in the winner's colour | the fanfare (the finale's own horn, brighter), a confetti pop |
| 9.6 | Play again and Home fade in over half a second | none |
| about 12 | the picture holds | the song's outro music, if any, fades up |

Tie: both leaders get a spotlight, a crown, and "It's a tie!"; confetti in both their colours. Team game: one shared stand with the three avatars, one team number counting to 24, "We did it!", confetti in all three colours, no crown. Same sounds as above.

## What to know

- **"Every count takes the same total time span regardless of size" and "lower scores stop first"** are read this way: the time a count takes does not depend on the score (287 is not slower than 28); the numbers stop in order of rank, lowest first (at 2.6, 3.3 and 4.0 s of the count). A tie stops together.
- The count's curve is ease-out (1 minus (1 minus x) to the power 2.2): fast at first, then crawling the last half second.
- The real first seconds have the game's own scoreboard (a third, yellow player and scores of about 230); the mock's numbers and the pink third player start when the blur begins. The balloon bouquets of 0087's outro are not in this ending (the winner would show in their size).
- The blurred world behind is frozen (a picture of the game at the end of the hold), with the real avatars of the round faintly behind the stands.
- The buttons sit on a cream bar so Play again (dark) reads over the dimmed world; the results card itself is not used.
- "Winner!" is drawn smaller than "Finished!" (66 % of its size) so it clears the crown; same lettering style.

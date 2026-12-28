# 0269: Ninja Course: the same trail every time, to get further each go
Status: Accepted (owner, 2026-12-27); changes [0265](0265-ninja-course-is-endless.md)'s random trail, adds to [0268](0268-ninja-course-one-miss-and-ninja-stars.md)
Date: 2026-12-27

## Context
The owner named the feeling he wants, from the N game and Super Meat Boy: "Basically fast gameplay that is pretty tough to get far, so you play over and over again and slowly make more progress." And: "A miss sending you to the results screen is correct."

## Decision
1. **The trail is the same every time**, so it is learnt by playing it. It still has no end. Everything on it is ours: only the idea of learning a hard course comes from those games (0116).
2. **A gold flag stands at the furthest place that many players have reached** on this device. Running past it is confetti and a sound, and the results say "Furthest ever!".
3. **A faster start**: 1.6 u a second at GO (it was 1.3) and things a little closer together; after a minute it is about as before.
4. The results screen after a miss stays as it is.
5. A change that moves anything on the trail gets a new `COURSE` number (`track.js`), so an old furthest place never stands on a new trail.

## Consequences
- Longest times from the random trail do not count towards the gold flag.
- Not checked yet: real people in front of a real camera.

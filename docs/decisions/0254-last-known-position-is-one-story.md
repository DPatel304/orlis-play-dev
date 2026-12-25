# 0254: Last Known Position is one full story, and nobody can lose
Status: Accepted (owner, 2026-12-25)
Date: 2026-12-25

## Context
The owner: "how can we complete LKP. I think it's in a rough state". A full play took 13 and a half minutes, children only watched for the first minute and a half, the robots woke and then vanished, and it stopped at an old placeholder screen. The owner was shown every scene and read the whole script before saying go.

## Decision
1. **One full story of about 8 minutes**: wake up, find the Star Core, meet the giant, fly back on her, fix the ship and fly home. The robots stay asleep.
2. **Children are moving within 20 seconds**, and every scene has one clear thing to do. Nova's long explanations are gone.
3. **Nobody can lose.** A bump is a boing and a moment's slowing down. There are no health bars, no getting hurt and no level ups; the crystals are simply counted. If nobody jumps at the gorge, the team flies across all the same.
4. **The giant is called Zubu.**
5. **Nova has a recorded voice** (ElevenLabs, "River"), in this game only (amends 0082). Still never the computer's own voice.
6. The robots' chapter (fights, doors, the Sweeper) is built and tested but not played. It may come back as chapter two.

## Consequences
- The robots' chapter keeps its own rules (health, getting hurt, level ups) behind `ROBOTS.on` in `game.js`.
- It lands in steps: the shorter story first, then the new ending, then the voice, then the weaker art.

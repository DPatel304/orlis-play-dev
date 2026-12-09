# 0137: Pip's Way Home replaces Treasure Trail: a five-minute story with four forks, every way leads home, no clock; the narrator is on-screen text until recordings are chosen
Status: Accepted (owner, 2026-12-09, in the project chat: "Treasure trail is pretty bad right now. I'm thinking it needs to be a story that is 5 minutes long and within the story the player has 3-4 decisions to make that fork things"; picked the lost penguin story and "penguin story only"; "Story is good, change the name. ElevenLabs, but keep it text only for now. I want to play test it before narrating the game"); supersedes 0123
Date: 2026-12-09

## Context
Treasure Trail (0123) was a short treasure hunt with one winning ending and silly endings that sent the family back to the start. The owner found it weak and asked for a story of about five minutes with three or four choices that fork it. He chose the lost penguin outline (Pip, a baby penguin, drifts away on an ice floe and the children walk the trail to bring him home) and asked for a new name. Every timed game is 90 s (0115) and a miss costs nothing (0070).

## Decision
1. **Pip's Way Home takes Treasure Trail's place in LABS.** `treasure-trail.js` stays on disk but is listed nowhere. Its silly endings and restarts (0123) are gone.
2. **One story, four forks, eight journeys, and every way leads home.** The forks are picked by leaning (two ways) or by standing under a way and jumping (two or three ways); the most children decide, and if nobody picks in 20 s the story picks for them. The last fork is the igloos: a wrong igloo opens on a friendly surprise (a seal, two snowmen) and the children pick again. Nothing is lost, nobody restarts (0070 holds).
3. **No clock** (`endless`, as 0123 allowed): the story is about 4 to 5 minutes and ends when Pip is home, then the shell's Finished! and one team stand.
4. **The narrator is on-screen text for now**, shown in the shell's hint words. Recorded narration (made with ElevenLabs and chosen by the owner, 0082) comes only after the owner has play-tested the story. No computer voice.

## Consequences
- The no-clock exception now belongs to Pip's Way Home. Any other game that wants one needs the owner's yes and its own record.
- Not checked yet: real children on the TV (whether five minutes holds the youngest, whether leaning to pick a way is clear), and the narration itself.

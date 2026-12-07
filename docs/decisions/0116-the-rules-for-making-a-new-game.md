# 0116: The rules for making a new game
Status: Accepted (owner, 2026-12-07: "1. Yes 2. Correct", and "yes" to recording a game only when it settles something beyond itself)
Date: 2026-12-07

## Context
New games (Colour It In, Bunny Blanket, River Row, White Water, Strike a Pose) are built by helper sessions from a brief. Most of the owner's standing rules for a new game were already records (0013, 0070, 0079, 0088, 0091, 0095, 0112, 0113, 0115), but three lived only in chat, in the Opus handoff or in single games' READMEs, so each helper relied on being told. The owner asked for one written guide that every game helper follows.

## Decision
1. **Original ideas only.** A new game has its own name, characters, art, music and levels. A genre or a mechanic is fine (catching, rafting, racing); a remake of a commercial game or its look is not, even renamed. If an idea came from an existing game, the brief says so and says what makes ours different. (This widens the Opus handoff's "don't copy existing games' looks"; 0080 already makes songs original.)
2. **No new song unless the owner asks for one.** A new game plays the Orlis music and reuses existing sound effects. When the owner asks for a song, 0080 applies. (Until now this was only in the Colour It In, Bunny Blanket and River Row READMEs.)
3. **Body tracking only.** Games read moves from body points (shoulders, hips, wrists, knees) with the existing detectors and move cards. No finger or hand-shape detection and no hand gestures. Reaching and touching with a hand still counts. (Separate from 0110, which hides the hand dots in whole-body games.)
4. **A new game gets a decision record only when it settles something beyond itself:** a new rule, a change to a shared system (a new game type, detector or shell hook), or replacing a game (as White Water and River Row may replace Rocket Race). Otherwise the game's own README in `docs/<game>/` is its record.
5. **One guide.** The skill `.claude/skills/new-orlis-game/SKILL.md` gathers every rule for a new game and the steps from brief to LABS; `CLAUDE.md` points to it. It links to the records; the records stay the authority.

## Consequences
- Helpers no longer depend on being told the rules; a request that breaks one is a question for the owner before anything is built.
- The decisions page does not fill with "added a game" entries; each game's README carries its brief, its timeline and what is not yet checked.
- Not built as code: nothing checks originality or song use automatically. The body-only rule is held by review: a game uses the existing pose detectors, and a new detector is already an engine change the owner sees.
- `docs/game-recipe.md` still describes 3:00 rounds with rests in places; 0115 wins where they differ.

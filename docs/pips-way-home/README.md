# Pip's Way Home

**Pitch.** Pip, a baby penguin, slides too far and drifts away on an ice floe. The children walk the trail behind Mum and the friends they meet (Tumble the snow hare or Wally the walrus) and choose the way at four forks, until they find Pip in one of three igloos and bring Pip home to a party. About four to five minutes, no clock, every way leads home. In LABS, in Treasure Trail's place (decision [0137](../decisions/0137-pips-way-home-replaces-treasure-trail.md), which supersedes 0123).

The owner's outline: https://claude.ai/artifact/QTKiVLYAMUM2x4z6ReJS2k

## The brief
- **Who:** one to four players, a team. No score numbers in play; one team stand at the end (`tally`, `winner` null).
- **The narrator** speaks in on-screen text through the shell's hint words (`hud().words`), 4.5 s a line. Recorded narration comes after the owner's playtest (0082: recordings the owner chooses, never a computer voice).
- **Nothing lost:** a move missed just gives no sparkle; a wrong igloo is a friendly surprise (a sleepy seal sneezes, or two snowmen) and the children pick again; if nobody picks in 20 s the story picks.
- **No new song,** the Orlis music plays; sound effects are the existing ones.

## The story (8 journeys, 4 choices each)
| Part | What happens | Moves |
|---|---|---|
| The colony (9 s) | Pip slides, the ice cracks, Pip floats away | watch |
| Waddle (about 45 s) | Behind Mum: waddle, hop the cracks, grab the fish | run, jump, run |
| **Fork 1** | "Which way did Pip go?" the hills or the shore | lean |
| Hills, or shore (about 45 s) | Hills: duck the icicles, jump the drifts. Shore: hop the cracks, run | duck/jump, or jump/run |
| A friend (6 s) | Tumble the snow hare, or Wally the walrus with Pip's fish | watch |
| **Fork 2** | Hills: sled or snowball. Shore: ride Wally or the whale | stand by a way and jump |
| The ride (about 45 s) | Sled: lean, duck. Snowball: run, jump. Wally: lean, jump. Whale: reach, lean | as listed |
| The bay (5 s) | "Pip's footprints go two ways" | watch |
| **Fork 3** | The ice cave or the northern lights | lean |
| Cave, or lights (about 45 s) | Duck through the tunnel and touch the glowing ice, or jump the glowing stones and catch stars | duck/reach, or jump/reach |
| **Fork 4: the igloos** | "Which igloo is Pip in?" Pip is in one of three, shuffled each game | stand by an igloo and jump |
| Home (about 15 s) and the party (7 s) | Pip leads the way home; Mum hugs Pip; confetti | run |

Each trail part is three 14 s activities with a thing to do every 2 s (`BEATS`), so an action every 2-4 s and a new scene or choice about every 45 s.

## How the motion is read
- Existing detectors only (rule 7): `JumpWatch(HOP)`, `DuckWatch`, `ArmsUpWatch` (reach), `RunWatch` (running on the spot) and White Water's `leanOf` (shoulders over hips). `noHands: true`.
- **Lean forks:** each child's lean past 0.3 votes for that side; the most votes wins, a tie goes to the summed lean. The pick holds 1.8 s before it is taken.
- **Jump forks:** a jump votes for the way the child stands by (a step from where they stood, else their half of the picture); the igloos use thirds of the picture.
- **The trail:** a move within about 0.6 s of a beat gives a sparkle in that child's colour. Nobody moving costs nothing.

## Where it is
- The game `app/src/games/pips-way-home/game.js` (the story is data in `STORY`); the art `app/src/games/pips-way-home/art.js`; the cover in `app/src/ui/covers.js`; tests `app/test/pips-way-home.test.mjs`; the rig's brain in `app/tools/playtest/rig.mjs`.
- Stills `app/tools/pips-way-home-stills.mjs` (writes `docs/pips-way-home/stills/`), the video `app/tools/pips-way-home-movie.mjs`.
- Treasure Trail's files stay on disk (`treasure-trail.js`) but it is listed nowhere.

## Checked
- The game's tests (10): LABS, the 8 journeys of 4 choices, the igloo deal, the vote rules, a whole story with a surprise, the narrator lines, the auto pick, sparkles, total length 210-320 s, every phase draws.
- The rig, 3 seeds each: 1c 261-278 s, 2m 242-259 s, 4m 263-279 s; every run reached home, no false-score or stuck issues.
- `node tools/playtest.mjs --games pips-way-home --lineups 1c,2m,4m --seeds 1,2,3 --force --out /tmp/pips.json`
- Round capture 1c (pixel ratio 1) and 2m (pixel ratio 2), both whole stories with no transform drift; stills at pixel ratio 1 and 2. The full app and server suites pass.
- No pacing check: the game has no clock (0137), and `pacing-check.mjs` is for 90 s rounds.

## Not checked yet
- **On the real TV with real children.** Whether five minutes holds the youngest, whether leaning or standing by a way and jumping reads clearly, whether the text lines are read in time (young children may need a grown-up to read them until the narration is recorded).
- The narration itself (to record with ElevenLabs once the owner has played it).

## Pictures
![The colony](stills/splash-5.5-4p.jpg)
![Fork 1](stills/cross-4p.jpg)
![The igloos](stills/igloos-4p.jpg)
![A surprise](stills/surprise-seal-2.2-4p.jpg)
![Home](stills/party-2.5-4p.jpg)

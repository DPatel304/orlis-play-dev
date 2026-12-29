# Robot Rope: everyone jumps the same rope

**Pitch.** Two friendly robots turn a long rope on their little planet. Everyone stands in the middle and jumps it together. It comes slowly at first and faster all the time, and soon it plays tricks:
it hangs in the air, dawdles, or changes direction. One hit and you fly off the screen. Now and then it turns to gold, and whoever jumps the golden rope floats high over it.

**Where it came from (owner, 2026-12-24).** He asked for ideas for a new game with Mario Party as the inspiration, saw four mock-ups and picked three ("Do all except for heave ho"); this is one of
them. Jumping a turning rope is a playground game, and Mario Party has a minigame of it. Ours differs: the robots, planet, Cubos and their flights are our own, and the tricks, the golden rope and
"the higher the team's run, the higher we float" are new.

## The Game Brief
- **Type:** a fixed side view, 2D kit, Outer World theme and its song. **Moods:** move, team. **Players:** 1 to 4 at once, side by side. On Home since 2026-12-29 (0284).
- **Move (body tracking only):** jump. `noHands: true`. No words and no move card in play: the rope is the cue. The Cubos follow jumps and nothing else, never arms or legs (the owner, 2026-12-29).
- **Score:** a star a rope, three for a golden one. A team total (`teamTotal`, quiet rows), no winner. Every 5 ropes the whole team clears in a row is a cheer, and each clean one floats them higher.
- **A miss: one hit and you're out** until the next round (the owner, 2026-12-29: "they are completely out once they get hit"; this game's exception to "nobody is out"). The Cubo flies right off the
  screen, one of three ways in turn (`fly.js`): up to the stars, splat against the glass, or round the planet. The child keeps their stars, and the round ends when nobody is left. A jump up to `LATE`
  after the rope still saves them.
- **The rope is a new plan every round** (`turns.js`): plain at first, quicker all the way, and from 0:18 some turns hang high and drop, slow down just before the feet, or change direction.
- **One child alone** plays the same round. A Cubo stays on screen all round: while the camera cannot see a child, theirs hops along by itself, then rests in grey (0279), and cannot be hit until a second after they are seen again.
  A child unseen for 10 s is no longer waited for once everybody else is out.
- **Pieces:** the robots are Block Bots and the little aliens are Gumdrops, new pictures in the Cubos' own style, picked by the owner from four looks each (2026-12-24: "I don't like the look for the
  robot or the alien creature"). The looks and how a pick becomes a picture: `app/tools/robot-rope-looks.mjs`. Lost Alien Ship and Cosmic Cubo wear them too (his yes, the same day). Only the rope is
  drawn in code. Existing sounds.

## Timeline (90 s at most; `plan(seed)` in `turns.js`, `timeline()` in `game.js`; `node tools/pacing-check.mjs robot-rope`)
| Time | Zone | What happens | Energy |
|---|---|---|---|
| 0:00 | Slow | Plain ropes, 3.3 s apart. 0:12 a Gumdrop joins in. From 0:18 the first rope that hangs, by itself. Near 0:26 a golden rope | warm |
| 0:25 | Tricks | The first slow-down (from 0:27) and change of direction (from 0:36). 0:40 a second Gumdrop, then a golden rope | build |
| 0:50 | Quick | Any trick at any time, about half the turns. 0:54 a sky jelly drifts over. Near 1:05 golden | peak |
| 1:15 | Fast | A plain rope every 2 s, down in 0.6 s, with tricks between, and a golden one to end | finale |

Ropes are never under 2 s apart (0070), so "faster" is mostly the way down: 1.5 s at first, 0.6 s at the end. The pacing check passes for 60 different plans (the game's test), warning only that surprises come close together.

## How the motion is read
`JumpWatch` with the usual `HOP` numbers, unchanged. A jump counts from 0.6 s before the rope is under the feet (0.85 s at the first plain ropes) to 0.35 s after, because the tracker is a moment late.
The child's Cubo floats until the rope has gone by, so a jump that counts always looks like one that cleared it. Mouse: a click jumps.

## Rig numbers (stars won before being hit, seeds 1 to 3; `node tools/playtest.mjs --games robot-rope --lineups 1c,2m,4m`)
| Line-up | Children | Adults |
|---|---|---|
| One child | 0, 1, 1 | |
| Child and adult | 1, 10, 4 | 6, 24, 32 |
| Two and two | 1 to 11 | 6 to 32 |

The pretend children look away and miss a plain rope now and then on purpose, so with one hit and out a child alone is often out within 15 s. Without going out, the same children cleared about half the ropes.

## Not checked yet
- **On the real TV with real children and a camera.** Above all: whether a small child is out too soon to have fun, and whether the tricks can be read at all.
- Four children jumping side by side in a real room, sound on a speaker, and the frame rate on the TV.

## Pictures
`stills.jpg` (four children). The round on film: `node tools/robot-rope-video.mjs out.mp4` in `app/`.

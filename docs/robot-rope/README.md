# Robot Rope: everyone jumps the same rope

**Pitch.** Two friendly robots turn a long rope on their little planet. Everyone stands in the middle and jumps it together. It comes slowly, then steadily, then twice in a row, and at the end as
fast as it goes. Now and then it turns to gold, and whoever jumps the golden rope floats high over it.

**Where it came from (owner, 2026-12-24).** He asked for ideas for a new game with Mario Party as the inspiration, saw four mock-ups and picked three ("Do all except for heave ho"); this is one of
them. Jumping a turning rope is a playground game, and Mario Party has a minigame of it. Ours differs: nobody is ever out, the robots, planet and Cubos are our own, and the golden rope and
"the higher the team's run, the higher we float" are new.

## The Game Brief
- **Type:** a fixed side view, 2D kit, Outer World theme and its song. **Moods:** move, team. **Players:** 1 to 4 at once, side by side. In LABS (test games).
- **Move (body tracking only):** jump. `noHands: true`. No words and no move card in play: the rope coming down in front of the children is the cue, always `FALL` (0.9 s) long.
- **Score:** a star a rope, three for a golden one. A team total (`teamTotal`, quiet rows), no winner. Every 5 ropes the whole team clears in a row is a cheer, and each clean one floats them higher.
- **A miss (0013):** a boing, a tumble and dizzy stars for a moment. Nothing is lost and the rope never stops.
- **One child alone** plays the same round. A child who leaves keeps their place for when they are back.
- **Pieces:** the robots are Block Bots and the little aliens are Gumdrops, new pictures in the Cubos' own style, picked by the owner from four looks each (2026-12-24: "I don't like the look for the
  robot or the alien creature"). The looks and how a pick becomes a picture: `app/tools/robot-rope-looks.mjs`. Lost Alien Ship and Cosmic Cubo wear them too (his yes, the same day). Only the rope is
  drawn in code. Existing sounds.

## Timeline (90 s; `BEATS`, `GOLD` and `timeline()` in `game.js`; `node tools/pacing-check.mjs robot-rope`)
| Time | Zone | What happens | Energy |
|---|---|---|---|
| 0:00 | Slow | A rope every 4 s from 0:04. 0:12 a Gumdrop joins in | warm |
| 0:25 | Steady | A rope every 3 to 4 s. 0:26 and 0:43 golden ropes. 0:36 a second Gumdrop | build |
| 0:50 | Doubles | Ropes in pairs, 2 s apart. 0:54 a sky jelly drifts over. 1:05 golden | peak |
| 1:15 | Fast | A rope every 2 to 3 s, and the golden one at 1:27 | finale |

The pacing check passes with one warning: the surprises at 0:36 and 0:43 are 7 s apart.

## How the motion is read
`JumpWatch` with the usual `HOP` numbers, unchanged. A jump counts from 0.85 s before the rope is under the feet to 0.4 s after, because small children jump early and the tracker is a moment late.
The child's Cubo floats until the rope has gone by, so a jump that counts always looks like one that cleared it. Mouse: a click jumps.

The Cubos copy the children's arms through the shared `armsBigger`, which turns each arm part 1.7 times as far from straight down. The first film's pretend children stood with their elbows folded in,
and that made it a sharp kink (the owner, 2026-12-24: "why do cubos arms look weird in the video"). They now hang their arms straight and fling them out in a jump.

## Rig numbers (stars of 36, seeds 1 to 3; `node tools/playtest.mjs --games robot-rope --lineups 1c,2m,4m`)
| Line-up | Children | Adults |
|---|---|---|
| One child | 23, 23, 27 | |
| Child and adult | 28, 26, 28 | 35, 33, 35 |
| Two and two | 24 to 30 | 29 to 36 |

## Not checked yet
- **On the real TV with real children and a camera.** Above all: whether 0.9 s of rope is enough warning for a 3 year old, and whether the pairs from 0:50 are too quick for them.
- Four children jumping side by side in a real room, sound on a speaker, and the frame rate on the TV.

## Pictures
`stills.jpg` (four children). The round on film: `node tools/robot-rope-video.mjs out.mp4` in `app/`.

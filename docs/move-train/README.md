# Choo Choo Crew: ride the train, drive it together

**Pitch.** A toy train runs along the sea shore with Cubo at the controls, and every child rides in a carriage of their own. Rolling their arms is the engine. Low footbridges come down the
line and reach one carriage after another, so each child ducks just as it gets to them; later come arches with a bell to ring. One team, one total, and the train never stops.

**Why it changed (owner, 2026-12-23).** "Move train and mirror me still seem too similar to me." Both had one child lead and everyone copy. Of three ways apart (ride the train, a pure memory
game, or dropping Choo Choo Crew) he picked **Ride the train**, from a mock-up. The first version (copy a growing chain of moves from cards, 2026-12-08) is in git before this change. No game with a
leader or with poses to copy: that is Dance Like Cubo's (and Toy Works' shapes).

## The Game Brief
- **Type:** a fixed side view, 2D kit. **Moods:** move, team. **Players:** 1 to 4, a carriage each, the child furthest right in front. On Home.
- **Moves (body tracking only):** roll the arms (main), duck (from 0:21), both arms up (from 0:53). `noHands: true`. No move cards and no words in play (0210): Cubo ducks in his window first.
- **Driving:** the more of the children roll their arms, the faster the train goes (0.8 to 1.2 times its speed) and the more the chimney puffs. It never stops.
- **Score:** a team total (`teamTotal`, quiet rows). A star for a duck, a bell, and every 3 turns of the arms; the golden bell is two. The long covered way asks for a duck held half its length.
- **A miss (0013):** a child still standing under a low bridge is bumped down with a boing and pops up after it. Nothing is lost, and a late duck still wins the star.
- **Setting:** the seaside place, the toy train; the bell is the painted one; Orlis music, existing sounds only.

## Timeline (90 s; `TRACK` and `timeline()` in `game.js`; `node tools/pacing-check.mjs move-train`)
| Time | Zone | What happens | New move | Energy |
|---|---|---|---|---|
| 0:00 | Shore | Roll to drive. 0:10 over the water | roll | warm |
| 0:21 | Bridges | Low bridges every 4 to 6 s. 0:34 the long covered way. 0:45 a cow ambles by | duck | build |
| 0:50 | Bells | Bells and bridges in turn. 1:05 the golden bell | arms up | peak |
| 1:15 | Full steam | The fastest: a bridge or a bell every 3 s. 1:27 the celebration, rolling still counts | | finale |

The times are when a thing should reach the front carriage. Each is let in at the right edge just early enough for the train's speed then, so it comes within a second of the plan.

## How the motion is read
`CrankWatch` (arm rolls), `DuckWatch` (a duck held), `ArmsUpWatch` (both arms up), unchanged. A move counts from 0.15 s before the thing is over the child to 0.2 s after.
Mouse: a sweep rolls, a click ducks and reaches.

## Rig numbers (seed 1)
See the pull request for the table; `node tools/playtest.mjs --games move-train --lineups 1c,2m,4m`.

## Not checked yet
- **On the real TV with real children and a camera.** Above all: whether small children's arm rolls are read well enough, and whether they duck for a bridge without being told
  (How to play shows only the arm roll).
- Sound on a speaker, and the frame rate on the TV.

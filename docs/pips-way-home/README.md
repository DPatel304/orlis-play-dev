# Pip's Way Home

**Pitch.** A puppet show in a little theatre. The curtains open and paper puppets act out how Pip, a baby penguin, floats away on a piece of ice and is brought home. The children's Cubos sit in the front row. Kids mostly watch; five times the show asks them to join in. About three minutes, no clock, no words, no score.

The owner (2026-12-22): "The goal is to have more of a story that kids watch and don't really have to interact with much. it's a very passive 'game' and is more a story which just has a few moments of interaction". He picked the little theatre over a pop-up book, a cartoon and a snow globe. It replaced the five-minute walk with four forks (decision [0137](../decisions/0137-pips-way-home-replaces-treasure-trail.md); what still holds from it: no clock, every show ends with Pip home, a wrong igloo is a friendly surprise).

## The show
| Act | What the puppets do | Join in |
|---|---|---|
| The ice (30 s) | Pip slides and slides, the ice cracks, Pip floats away; Mum flaps | Reach up and wave to Pip |
| The sea (30 s) | Big waves, then a whale comes up and pushes Pip along | Jump over the waves |
| The snow (31 s) | Pip is alone; a friend pops out of a snowdrift and brings a sled | Duck under the icicles |
| The night (30 s) | Dark and still; the northern lights come out, and far away Mum sees them too | Sway from side to side |
| The igloos (about 20 to 35 s) | Mum and the friend look for Pip | Jump by the igloo Pip might be in |
| Home (21 s) | Everyone is on the ice, a hug, confetti, two bows, the last curtain | (watch) |

- **A moment to join in** lasts 8 s (`JOIN`). The shell's move card shows the move, the puppets do it too, and a child who does it gets a sparkle in their own colour. Nobody has to: the show is the same length either way.
- **The igloos:** a jump opens the igloo the child stands by. A seal or two snowmen pop out of a wrong one, then another can be opened. If nobody jumps for 8 s one opens by itself, Pip's last. Pip's igloo gives a little shake now and then.
- **What changes from show to show:** the friend (Tumble the snow hare or Wally the walrus) and Pip's igloo.
- **No words on the screen and nothing spoken** (the owner, 2026-12-22). A recorded narrator could be added later (0082: recordings the owner chooses).
- No new song or sound; the winter theme's music plays.

## How it is made (`app/src/games/pips-way-home/`)
- `show.js`: the acts as data. Each puppet has keys (when, where, which pose); `stateAt` moves it between them. To change the story, change this file.
- `stage.js`: the theatre (curtains, boards, paper waves), the places behind the puppets, and the puppets: each pose is drawn once with a white paper edge and kept as a picture, so a frame only lays pictures down.
- `game.js`: the flow, the children's moves, the igloos, the front row. `art.js`: the characters and polar places.
- Moves are read with the existing detectors (`ArmsUpWatch`, `JumpWatch(HOP)`, `DuckWatch`, `riderLeanOf`). `noHands: true`.
- Stills: `app/tools/pips-way-home-stills.mjs`. Tests: `app/test/pips-way-home.test.mjs`.

## Not checked yet
- On the real TV with real children: whether the story is clear without words, and whether three minutes of mostly watching holds the youngest.

## Pictures
![Pip floats away](stills/ice-20-4p.jpg)
![The sled](stills/snow-18.4-4p.jpg)
![The igloos](stills/igloos-11-4p.jpg)
![Home](stills/home-6-4p.jpg)

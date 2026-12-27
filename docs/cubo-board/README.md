# Cubo's Board Game (LABS)

**Pitch.** A Spring party board game for 1 to 4 children, played between their own Orlis games. Everyone jumps to roll, the Cubos hop round a small Spring board,
and the children race for golden sunflowers. After every turn a wheel picks one of the family's games for a normal 90-second round, then everyone comes back to the board.
An original game in a familiar genre (party board games): our own board, characters, rules and look; no franchise names, pieces or music.

**Where it is.** `app/src/games/cubo-board/`: `board.js` (the board and the rules, no drawing), `game.js` (the game), `view25d.js` (the 2.5D look), `view3d.js` (the 3D look),
`planet.js` and `planet3d.js` (the cube planet), `game3d.js` (the 3D entry). Both are test games (Settings > Testing > Test games): "Cubo's Board Game" and "Cubo's Board Game 3D". **V** switches the look while playing.
The shell hook that opens a game and comes back: decision 0171. Mock-ups and the owner's 16 rounds of feedback: branch `party-path`, `docs/party-path/`.

## The cube planet (the owner, 2026-12-27: "Instead of a flat board game, could it be a cube shape and it'll be like it's one of cubos home planets?", then picked "Path goes round the planet")
The board in play now (`BOARD_KIND = 'planet'`; the pond and the square are kept, `opts.board: 'pond'` or `'square'`). It took the place of the floating slab of the same day ("The background and look still feels boring").
- **The path:** 30 clean plum spaces (3.6 across, 8 apart): a loop of 24 round four sides (over the top, down the left, along the front, up the right), and a 6-space shortcut from the middle of the top over its front edge (one fork).
- **How it works** (`planet.js`, no drawing): each side has its own flat map, and X says which side (100 x side + x), so the rules and the game still use X and Z. `fold` and `unfold` go over an edge, `place` gives the real point and which way is up, leaning smoothly near an edge.
- **The look** (`planet3d.js`, over View3D): existing 3D models grow straight out of every side; a stream runs from the top's pond over the edge to the front's; bluebirds fly round it; two round planets with a swirled pattern and nothing on them hang far off, faded into the violet (never a Saturn: "too familiar").
- **The sky** is painted outer space (`planet-sky.webp`, made by `app/tools/planet-sky.py`; the owner: "an interesting outer space background, so it really looks like we are on another planet"): a faint glow of gas and a few stars, kept calm after "a little too busy". It slides up when the camera is close in, so its glow stands on the planet's edge. A bunch of rocks tumbles across in two minutes and a comet comes the other way in a minute and a half (the owner: "things that gently/slowly move"); they and the planets are real 3D, hung on the camera (`_hang`). The camera behind a Cubo is low (`TIP`), to show more of it.
- **The camera** follows behind whose go it is, looking the way they go, and tips over an edge just before they do. Between goes it backs off to the whole planet, the last child's side on top. The light comes with it, so the side being played is the sunny one.
- **A hopping Cubo** looks where it goes, and turns to us when it stands.
- **The cube pointer** (the owner: "a speech bubble looking thing that has a picture of a 2d version of the rainbow cube"): on a child's go, when the nearest crystal by hops is out of sight or round the back, the bubble at the screen's edge points the way.
- **The 2.5D look** (and a machine with no WebGL) draws the same spaces as a flat square with the shortcut across it (`board.flat`).

## Round the pond (the owner, 2026-12-26: "I want a game to last 30mins", then picked "2 Round the pond" of three layouts)
The board now (`BOARD_KIND = 'pond'` in board.js): a winding loop of 30 spaces round a big pond, spaced half as far apart again as the square's (POND_STEP; the owner, 2026-12-26: "spread the spaces out about 50% more so the board feels bigger"), clockwise from the front left. At the top-left corner it forks:
the top way behind the pond, or the bend in front of it, which joins again at the top right. Everyone begins on the grass off the front-left corner. Two crystals
wait at once (`cubes: 2`; a new one never lands within the hops its taker has left), and four spaces do something (two springs, a gust, a gift). At the fork the
arrows point along each way; leaning picks one, and after HELP_AT seconds with nobody leaning the way nearer a crystal fills by itself (`Rules.bestWay`).
Numbers (a simulation of the built board, 4,000 plays, and one timed headless play with the mini games stood in for by 140 s each):
- 2 players, 10 rounds: about 3.7 crystals each, 5% end with none; about 29 to 31 minutes.
- 3 players, 10 rounds: about 3.0 each, 8% none; about 31 minutes.
- 4 players, 9 rounds: about 2.4 each, 15% none; about 30 to 33 minutes.
The square below stays (`makeBoard('square')`, or `opts.board: 'square'`) until the owner has played the pond board; most tests play it.

## The square board (kept for now)
The owner, 2026-12-15: "make the board a square with 5 pieces on each edge ... nail down the gameplay mechanics first before we get fancy with the boards."
`BOARD_KIND = 'square'` in `board.js`: 16 spaces round a square (5 on each edge, corners shared), on a flat meadow with no river or high ground, no forks. Everyone begins on the grass just off the top-left corner (no tile) and steps onto the corner. Turns go one child at a time: roll, hop, land, then the next child. Cubos sharing a spot stand apart (in a row at the start, a shallow V on a tile).
The full board is kept as `makeBoard('meadow')`; set `BOARD_KIND` back to `'meadow'` to bring it back. Pictures: `square-25d.jpg`, `square-3d.jpg`.

The board look is shared with Snowman Rescue (0216, `app/src/ui/board-game.js`). Since the one-by-one review (2026-12-22) the whole board stays on the screen with a
still camera, the pond is its middle, birds keep to the sides, and the move card shows only the first time a move is asked for.

## The handover between goes (the owner, 2026-12-26)
After a Cubo lands (LAND_SECS), the camera pulls out to the whole board for PASS_SECS (1.2 s), then glides to the next Cubo. Once it is there (SAY_AT, 0.8 s into
the intro) "Blue's turn!" pops up at the top in that child's colour beside their Cubo's face, and Nova says it (recorded with `app/tools/record-voice.mjs`, one line
per player colour; 0082 allows recordings, never the computer's voice). The die comes only after (INTRO_SECS 3.0). These are the only words in play, by the owner's
ask (0210 lets a game add words). While the die is about, a winking or closed-eyed Cubo has its eyes open, watching it.

## A mini game's prize, and a crystal's moment (the owner, 2026-12-26)
- The winner of a mini game (every winner on a tie, everyone in a team game) goes first next turn and rolls **two dice** on that go, once (`Rules.two`). One jump
  throws both; the hops count down on them, the right die first, then the left; with two, hops are a quarter quicker (PAIR_HOP), so 12 hops take about 4.5 s.
- Reaching the crystal stops the Cubo for a party (BUDDY_SECS 2.2: confetti, a cheer, the crystal joins their ring); the camera goes to the new one as it pops up
  (REVEAL), comes back (RESUME), and the hops left go on, still shown on the dice (never a new spin). With none left, the next turn. The new crystal always lands
  further than the hops that Cubo has left (`_place(last, s, reach)`), so one move never takes two.
- Mini games are still off (`miniGames: false`); this waits for them.

## Playtest mode (for now)
The owner, 2026-12-14: "I want to be able to move with the arrow keys ... I press space to jump with the dice. Don't go into a mini game for now."
- **Arrow keys** step your Cubo (the first seat) to the next space that way, forwards or back along the paths. At a fork while hopping, an arrow picks the way.
- **It opens in 3D** on Home since 2026-12-22, so both board games look the same (0216; it opened in 2.5D before). To go back, make the default look in `game.js` `'25d'`.
- **The size is not settled** (the owner, 2026-12-22): the board "will be larger than just a square"; the small square was to nail down the gameplay and the look. The 3D camera fits any board (`Board3D.fit`).
- **Space** rolls your die (it no longer rolls by itself for you once you've used the keys). **V** switches 2.5D and 3D.
- **No game times:** `miniGames: false` in `game.js`; the turns just go on. Set it back to true to play the family's games between turns.

## Brief
- **The opening (about 6 s; no words in play since 2026-12-22, 0210: the title and three rule cards are gone, How to play says it all):** the whole board, each Cubo
  hops once, then everyone jumps at once and the highest die goes first (it grows and hops).
- **A turn:** everyone jumps (each child rolls their own die, 1 to 6; the dice roll by themselves after 7 s). Then each Cubo hops in seat order. At a fork (three on the board),
  that child leans left or right and holds it; after 6 s the fork takes the main way.
- **The prize: rainbow crystal cubes (the owner, 2026-12-26; no eggs at all since 2026-12-25):** one crystal cube waits, floating and twinkling, over a glowing space.
  It is free: the first Cubo to reach or pass it takes it, with a little party (a hop, confetti), and it joins their crystals: on their go these circle them slowly on the ground, just outside the turn ring, and move with them (the owner:
  "Rainbow cubes should circle around the active player on the ground"); between goes they sit still and small in a row behind their Cubo; a new one appears elsewhere, at least 3 hops ahead of everyone if there is room. It is a treasure from Cubo's homeland, made for any game (the owner: "something
  I can use in other games too"): the kit's `crystalCube3D()` (kit3d/crystal.js) and `crystalCube(c, x, y, size, t)` (ui/crystal.js, in the 2D kit). Rainbow, so it is no
  one child's colour. Before it: Golden Cubos ("gold looks similar to yellow"), then Silver Cubos; the owner picked the crystal cube over a rainbow diamond and a rainbow
  balloon. The corners count crystals.
- **Game time:** after each turn the wheel picks a game the family has not had yet this play (Home's games with a clock and no phones). Its winner goes first in the
  next turn (a head start to the next crystal; my pick, not yet the owner's), then "Back to the board".
- **Length:** ten game times for 1 to 3 players and nine for 4 (`GAMES_PER_PLAY`), then one last turn: about 30 minutes with the games (the owner, 2026-12-26). The biggest bunch of crystals wins. The shell's results show who won.
- **The roll and whose go it is (the owner, 2026-12-26, from a list of six ideas he picked these two):** the die spins, fast then slower (1.1 s), and lands on its
  number with a bounce, a drum and a ring of the child's colour bursting out. In 3D the die is a real one ("the die should be 3d"): a classic die, white with dark dots and the same for every child, 1.5 times the first size with the dots further in from the edges
  (the owner, 2026-12-26, after looking at coloured dice and other shapes). It is thrown up high and tumbles with a trail of stars, then lands with a squash, its number to the camera, and gold sparkles ("the dice should look more exciting"; the big number over it went: it "seems out of place"); the 2.5D look keeps the flat die. On a child's go the
  camera zooms in on their Cubo (2.05 times the whole board: 1.8 was a little far, 2.3 too close), with a ring of their colour round its feet, and goes back out to the whole board once they land.
  The child whose go it is stands in the middle of their space for the whole go. Meanwhile the other Cubos (and their crystals) step off their space to its outside edge, side by side, so the one moving has the road to themselves, and walk back on when the go ends.
- **A turn takes its time (the owner, 2026-12-26: "Why do the turns feel so rushed compared to Mario party"):** the camera finds whose go it is and their Cubo hops and
  cheers (1.3 s) before the die appears; the number holds 1.4 s; each hop takes 0.5 s with the hops left over the Cubo; the camera stays on the landing while the Cubo
  cheers (1.6 s). No words: the camera, the ring and the wave say whose go it is (0210). About 10 to 12 s a go.
- **Spaces that do something: off for now** (the owner, 2026-12-26: "Cleanup all board game pieces. I want them all to be empty please"; `SPECIAL_ON` in board.js brings them back) (board.js `SPECIAL`, two of each on the square, never where a crystal waits): ending a move on one, its sign bounces (1.1 s), then
  a **spring** (teal, a coil) bounces the Cubo 3 spaces on in big leaps, a **gust of wind** (pale sky, clouds) floats it 2 on with speed lines, and a **gift** (orange,
  a parcel) gives another roll. Once a go: a spring onto a spring doesn't bounce again. Passing a crystal on the way still takes it. Nothing ever takes anything away.
- **The richer square board (the owner, 2026-12-26: "Can we get closer to this look", a lush party board; "Finish squar board first"):** the kit's `dressMeadow`
  (kit3d/meadow-dress.js) lays a wide sandy path with uneven edges, soft round grass clumps (no spikes), flower beds and round bushes right up to it, inside the
  square too, and three wooden arrow signs; it follows the board's lines, so a later winding board reuses it. The spaces are glossy (`spaces3D(..., glossy)`), and
  every space is an empty disc (the white flowers went with the clean-up). All instanced, and only bushes and signs cast shadows, to stay smooth on a TV. 3D only (the 2.5D look is unchanged).
- **Nothing lost:** nobody is sent back and nothing is taken. One child alone plays every turn and collects as many crystals as they can.
- **Moves:** jump (JumpWatch) and lean (LeanWatch) only; a whole-body game (noHands). With the mouse: a click rolls, the pointer's side leans.

## The board
A clockwise loop, a lane up the left (five stumps up the bank: one hop), a road across the middle, an orchard cut to the front. The back row is on high ground that dips gently
to the river; the river is crossed on lily pads. One pond (with a sleeping bear), one cottage, bluebirds, butterflies and squirrels. Spaces are evenly spaced and plain green;
only the golden space glows.

## Not checked yet
- Not seen on the TV; jump and lean read by real children not tried.
- The way back from a game ("Back to the board") is exercised by the tests and follows the Play-again path, but has not been clicked through in the real app.
- The 3D look has a dark shadow smudge on the high ground at the far zoom; it is a first port of the 3D mock for comparison.
- No pacing check: the board has no clock (like Snowman Rescue); the games it opens keep their own 90-second pacing.

## Pictures
`roll-25d.jpg` (jump to roll), `game-time.jpg` (the wheel), `stack-it-high-from-board.jpg` (a game opened from the board), `board-3d.jpg` (the 3D look).


## No golden space (the owner, 2026-12-15)
The golden space and the golden sunflowers are gone entirely ("sunflowers still exist, get rid of them"; he chose "No gold space at all"). The spaces and the game
times give eggs, and the most eggs wins; a fork with nobody choosing takes the main way. The third rule card is now "Collect eggs! The most eggs wins". Where the
brief above still speaks of sunflowers or the golden space, this section wins.

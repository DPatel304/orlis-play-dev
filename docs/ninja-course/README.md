# Ninja Course

**An endless climb from the grass through one world after another, to a cube planet almost nobody reaches ([0270](../decisions/0270-ninja-course-worlds.md)), the same trail every time so it can be learnt ([0269](../decisions/0269-ninja-course-learn-the-trail.md)) (owner, 2026-12-27, decision [0265](../decisions/0265-ninja-course-is-endless.md)).** Cubo runs by himself; leap over the holes, duck the stars the ninja throws back, reach up with both arms for the vines. It gets faster until nobody is left running. One mistake and you're out; a flag brings friends who are out back in ([0268](../decisions/0268-ninja-course-one-miss-and-ninja-stars.md)). The longest runner wins.

- The trail, its pace and what comes when: `app/src/games/ninja-course/track.js`. The rules and the timing of the moves: `game.js`. The pictures: `stages.js`, `art.js`, `figure-side.js`.
- Look at any second: `app/tools/ninja-course-play.html?t=40&players=2` on the dev server.
- **The ninja, exact moves, hills, slides and wall jumps** (owner, 2026-12-27): decision [0266](../decisions/0266-ninja-course-chase-the-ninja.md). The jumps are leaps over holes: [0267](../decisions/0267-ninja-course-leaps-over-holes.md).
- How long people last: `node tools/playtest.mjs --games ninja-course` in `app/`. On 2026-12-28, 10 runs each: one grown-up 20 to 69 s (middle 45), one child 18 to 31 s (22), a family of four 25 to 83 s (55), four children 25 to 59 s (31), about 14 s of it the ponds. They never learn the trail, as people will. The tool's child looks away for a second or more every so often, and now that ends a run alone.

- The worlds are the table `WORLDS` in `stages.js`: a new one is one row; how long each lasts is `WORLD_SECS` in `track.js`.

**The first treetop look (owner, 2026-12-08): the Treetop Trail** (option C of `looks/`). What follows, and `built/`, `looks/`, `side/` and the briefs, are the history of the fixed course the game was until 2026-12-27; the scripts that drew those pictures are gone.

# The backyard look (mock-up, the first look)

Look stills for a new game idea, **Ninja Course**, in the look the owner chose on 2026-12-04: a homemade backyard obstacle course. This is a mock-up only: no game, no app code changed. Phase 1 is 2D only (0076), so everything is drawn in the 2D kit.

The idea in one paragraph: a fixed course you run on the spot, side-on, left to right, 60 to 90 s. Separate obstacles are joined by short running stretches, and each obstacle has its own body move. You never fall and restart: a fumble costs a little time and a comic stumble. A see-through ghost of your best run runs beside you, and split times show at flags ("0.8 behind"). Up to four lanes stack one above the other.

## The stills (1920 x 1080)

| File | Shows |
|---|---|
| `n1-course.jpg` | One player (blue) mid-course, running right. The ghost of the best run is a little ahead, see-through. A flag the player has just crossed carries the split "0.8 behind". Ahead: two cushion hurdles, the cardboard-box wall, and the plank beam over the paddling pool. The ginger cat watches from the fence. The standard HUD: the player's face (no number: faces only, 0088), the course-progress bar, the hint "Jump!", the clock. |
| `n2-four-lanes.jpg` | Four players (blue, green, yellow, pink) in four stacked lanes at the laundry-line duck bar, each lane on its own camera so the runners stand in a column and each bar is somewhere else: blue ducking under it now, green running up as it swings his way, yellow just past it, pink clipped it (a comic stumble, tipped back, a puff and stars; no restart). Every lane has its own ghost and a flag in its player's colour at the start. |
| `n3-wall.jpg` | The big moment, close up: the player climbing the cardboard-box wall hand over hand, each hand in a hand slot, the ghost a row higher, a purple finish flag on top and the cat sitting up there watching. Hint "Climb!". |

Redraw them with `cd app && node tools/ninja-course-mock.mjs` (it serves the app folder with a tiny server of its own, needs no network and no dev server; `--only n1,n3` for some). The art is in `app/tools/ninja-course-art.js`, the three frames in `app/tools/ninja-course-mock.html`. I checked every still at full size and at 480 x 270 (TV distance): the course, the lanes and the wall read at that size.

## The look, and the rules it keeps

- **2D kit only** (0074, 0076), the plain cube character in the four band colours (blue, green, yellow, pink), no hair, no cheeks (0073, 0075); it wears what the child wears, with the kit's own accessory drawings (0172). The ghost is the same character drawn at 40% opacity.
- **Palette by name only** (0040). No raw colour codes in the art.
- **Thin ink edge on characters only**: the players, the ghost and the cat. Obstacles and scenery have no edge (0041). The sun is upper left, so light is on the left of every shape and the shade and cast shadows fall right and down.
- **Obstacles use the three object colours** (0078): purple, orange, teal (the cushions, the buckets, the pool, the noodle bar), plus plain cardboard and wood. So no obstacle can be taken for a player. The band colours appear only on players: the character, the face in the HUD, and each lane's start flag. The scenery is paler and calmer than the players and the obstacles: a mint house, a white fence, pale lawn, sky.
- **One big chunky toy.** Few, large, bold obstacles; the only clutter is a fence, a house wall, a tree and one cat. The hose lying on the grass is the lane rope.
- **Warm late-afternoon light:** a pale peach glow low in the sky, soft beams from the sun, the sun itself pale with a warm halo.
- **The standard HUD** from `drawShellHud` (`app/src/games/hud.js`): the clock sits where the standard puts it, top right (not top centre; the grid has no clock dock at the centre, and 0046 puts it at the right). The top centre holds the progress bar (the goal dock) and the hint words.
- It is our own look: nothing here copies an existing game or TV show.

## The obstacle list and the move for each

Drawn in the stills: the first five. The last two are only named (they share the same parts).

| # | Obstacle (made of) | Body move (move card) | Drawn in |
|---|---|---|---|
| 1 | **Cushion hurdles**: couch cushions piled two or three high in teal, orange and purple | Jump (`jump`) | n1 |
| 2 | **Laundry-line duck bar**: a pool noodle on two cords from the line between two clothes-poles, swinging; sheets hang on the line | Duck (`crouch`) | n2 |
| 3 | **Cardboard-box wall**: boxes in a running bond, a hand slot in each, tape and labels, one with a crayon smiley | Climb with the arms (reach up, alternate hands) | n3, n1 |
| 4 | **Plank beam**: a plank on two purple buckets over the paddling pool (a fumble is a splash, never a fall out of the game) | Lean to keep balance (`lean`) | n1 |
| 5 | **Monkey bars**: the swing-set frame, the bars in orange | Swing the arms | not drawn |
| 6 | **The big pendulum**: a stuffed teddy-bear sack on a rope from the tree's branch | Freeze (`freeze`) while it passes | not drawn |
| 7 | **Running stretches** between them: the mown path with chalk lines, the hose beside it, a flag at each split | Run on the spot (`run`) | n1, n2 |

Course flow for the brief: six obstacles with a stretch between each, about 60 to 90 s (a short round, 0079). The flags between obstacles are the checkpoints where the split shows.

## Choices worth knowing

- **Side-on with a front-facing character.** The cube character is drawn front-on everywhere in the kit (there is no profile view), so the runner faces us while running right, as in Pop Party's paper-stage games. It reads fine and keeps one character; the question is below.
- **The ghost** is the same character at 40% opacity, in the same pose family, so it needs no new art. The split sign has a small see-through cube as its icon.
- **No-fail comedy:** the pink stumble in n2 (tipped back, puff, stars) and the pool under the beam carry the "fumble costs time, never ends the run" rule.
- **Four lanes with their own cameras** (n2): a player's lane scrolls with that player, so a quick player is not held up by a slow one and the lanes stay readable. The runners sit in a column; the obstacles come at different distances.
- **Per-player numbers:** the HUD shows faces only (a child alone would normally see a number, 0088), because a course is scored in time, not points. Everyone who misses the same thing gets the same time, wherever they run in the line: a tie.

## Open questions for the owner

1. **A new game type?** `docs/game-recipe.md` lists Run, Catch/Pop, Dodge, Keep it up, Freeze and Fly; Ninja Course is a fixed side-on course with a ghost. A new type is "a separate, bigger decision". Is it a Run variant (the Run type is behind the runner, in 3D) or its own type?
2. **A side view of the character.** The kit has only the front and back views. Side-on running could use a true profile later (a small asset job for the owner and Claude), or stay front-facing as here. Which do you prefer?
3. **Obstacle accent (0069, the one-accent-per-world rule).** I used the three object colours for obstacles, so an obstacle is never a player colour. If you want one single accent colour for "the thing to deal with" instead, it needs a new palette entry that is 40 delta E from every player colour and touchable (no existing colour passes both tests except the Tiny Dash slate, which looks wrong on a lawn).
4. **The clock** is top right as in every game; the top centre holds the progress bar. Is that what you meant by "top centre"?
5. **Ghost against your best:** the see-through ghost is one's own best run. In a family game, should the lanes also be able to show another player's ghost (a sibling's best run)? It needs no new art.
6. **The pendulum and the monkey bars** are not drawn yet. The pendulum is a teddy-bear sack on a rope; do you want it harmless-looking and silly (as drawn in the list) or something else, such as a swinging bucket?
7. **Pacing against 0070.** Six obstacles means six different body moves; 0070 allows a main move plus at most 3 more, and a new move at most every 30 to 45 s. A 60 to 90 s course with six new moves would break both. The Game Brief has to choose: fewer distinct moves (the hurdles, the duck bar and the beam repeat), a longer round, or the owner allows an exception for this game.
8. **The cat** is the one extra character. A cat is fine for the stills; should it do anything in the game (blink, swish its tail, sit in a different place each round)?

## The side-on character (build step 1 of 0103)

The cube character in profile (run, jump, duck, climb, stumble, cheer, walk, and the ghost) is drawn in `app/src/games/ninja-course/figure-side.js`; its stills, a short clip and notes are in `side/` (`side/README.md`). They replace the front-facing runner of these three look stills.

## The built game

The first build (LABS only) is described in `built/README.md`, with stills of every zone, the "New best!" moment, the results stage and a full round video (`built/round.mp4`).

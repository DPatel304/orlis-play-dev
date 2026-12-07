# 0115: Every game is a 90-second round
Status: Accepted (owner, 2026-12-07: "all games should be 90 second rounds"); supersedes the round length of 0070 and 0079, amends 0114
Date: 2026-12-07

## Context
0070 made 3:00 the default round; 0079 allowed short rounds of 60 to 120 s by the owner's choice, and Pop Party, Keep It Up, Sky Painter, Leaf Pile and Pterry Flight moved to 90 s. Sleepy Bear, Stack It High and Animal Gym were still 3:00, Rocket Race was its song's 98.1 s, made games were 1, 2 or 3 minutes (60 s by default), and the LABS games were mixed (Tiny Dash 3:00, Colour It In 2:00, Pad Lab 60 s). The owner wants one length: 90 s for every game.

## Decision
- **Every timed game is 90 s**, built-in, LABS and made in Create. All of them use 0079's short-round layers: no rests, the first 15 s teach the main move only, the finale is the last 15 s; actions every 3 to 5 s, twists every 25 to 35 s, at most 3 moves besides the main one with new moves 30 s apart, never more than 3 s of dead air.
- **Not timed, so not changed:** games with no clock that end on their own (Tower Defense, Save the Harvest, Peekaboo Garden, Last Known Position, the stories) and the owner's measuring tools (Mirror Cubo, Look-off).
- **Made games have no length to pick.** The Rules step never showed one; the "longer" and "shorter" voice words are gone. A game saved before this plays 90 s too.
- **A made game's shape at 90 s (amends 0114):** warm-up 0 to 15 s (only the main thing, half the rate, slower); the normal flow; the surprise at 35 s and again at 55 s ("Golden rush!", "Here they come!", "Watch out!"; Keep up's "Another one!" only at 35 s, so a child never has more than one extra ball); "Last bit!" and the busier finale for the last 15 s, from 75 s. A big moment about every 20 s.
- **How each game was cut to 90 s:**
  - Sleepy Bear: dances 5 to 8 s (were 6 to 11), first dance 7 s; shorter dances in the last 15 s; no freeze starts that the round would cut short. About 8 freezes.
  - Stack It High: a new block every 3.5 to 5 s (was 4.5 to 6.5), a quarter quicker in the last 15 s.
  - Animal Gym: the reach warm-up lasts at least 15 s; then jump, flap and squat (three animals, not five), three bars each; a 15 s cool-down stretch is the finale.
  - Rocket Race: the song recut to 90.0 s: the full countdown from 10, the four spurts (arms 14.3 s, the others 15 s), four 3 s freezes (were 4 s), the finale 8.7 s. The song's wordless intro and silent tail were trimmed; every cut lands between sung lines.
  - Tiny Dash (LABS): start, rug, bridge, shelf, slide, dash, finish. The train, block city, under the bed and the balloon float are cut, so lean goes; jump at 0:18, duck at 0:56.
  - Colour It In (LABS): three pictures of 25 s (were 35 s), the finale the last 15 s.
  - Pad Lab: 90 s.

## Consequences
- The pacing checker's 3:00 profile stays for any future game the owner makes long again, by a new record.
- Strike a Pose (not yet on main) moves to 90 s on its own branch before it lands.
- Not tried with children: whether 90 s of Animal Gym and Sleepy Bear feels too short, and how many pictures a child finishes in Colour It In. The Tiny Dash cut from the bridge straight to the shelf has not been seen on the TV.
- Tests: `hud.test.mjs` ("every timed game is a 90 s round", built-in and LABS), `made-shape.test.mjs`, `create-recipe.test.mjs`, and each game's own tests.

## Replaces
The 3:00 default of 0070 and the 60 to 120 s choice of 0079 (their pacing layers still hold); the 60 s round and the half-way surprise of 0114.

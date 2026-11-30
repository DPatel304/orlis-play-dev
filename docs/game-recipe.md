# The game recipe: from a paragraph to an Orlis game

The owner writes a short paragraph. Claude turns it into a **Game Brief**, the owner approves it, and the game is built from a game type and checked automatically. Rules this recipe follows:
- length and pacing: decision 0070;
- the look: 0038-0041 and 0069 (flat, the bright clean palette, runners boldest, one obstacle accent);
- no-fail and no-camera-picture: unchanged;
- what not to build: `docs/not-building.md`.

## 1. The paragraph (the owner)
Two to five sentences. Say who the players are, where they are, what they do, and how it ends. For example: *"Kids are bees flying through a garden, collecting pollen, dodging sprinklers, and ending at the hive."* Anything unsaid is filled in from the rules below.

## 2. The Game Brief (Claude writes it; the owner approves it)
A one-page brief with these parts, in this order:
1. **Name and one-line pitch.**
2. **Game type:** one of the ready types.
   - **Run**: a route seen from behind (Tiny Dash).
   - **Catch/Pop**: things to reach and touch (Pop Party).
   - **Dodge**.
   - **Keep it up**.
   - **Freeze** (Sleepy Bear).
   - **Fly** (Pterry Flight).

   A new type is a separate, bigger decision.
3. **Players:** 1-4, each in their own lane or space. It works for one 3-year-old alone.
4. **Moves:** the main move, plus at most 3 more, each with the move card it uses (run, reach, jump, duck, lean, side, arms up, squat, flap...).
5. **Setting and colour plan:** the place, 6-7 zones (or phases), and each zone's 2-3 hues plus its one obstacle accent (0069 rules).
6. **The timeline** (the heart of the brief). A table, one row per zone or set piece, covering 0:00-3:00. Each row gives:
   - the time;
   - the zone;
   - what happens;
   - the actions and their spacing;
   - the surprise;
   - which move is new (if any);
   - the energy (warm-up, build, peak, rest, finale).
7. **Rests:** the two rests (around 1:00 and 2:10, about 20 s each), and what makes them calm (a ride, a float, a slow drift).
8. **Finale and celebration:** the last 20 s and the ending moment.
9. **Scoring:** what earns points, plus the team or personal goal. Never a penalty that ends play.
10. **Sounds and Cubo's lines:** the cues, about 2 s ahead.
11. **Risks:** anything hard to track or hard to draw. Anything that could break the rules.

Before the build, the owner also sees **2-3 look stills** of the key zones (as for Tiny Dash).

## 3. The build (helpers)
- A game is mostly data for its type: zones, moments, scenery lists and the timeline. It is not new engine code.
- Art: flat toys and props in the house style, baked rooms and sprites, drawing cost at or below Pop Party's.
- Wiring: the game starts in LABS (owner-only test games). It moves to Home only when the owner approves.

## 4. The checks (before the owner sees it)
| Check | Passes when |
|---|---|
| Pacing checker | The timeline meets every 0070 rule (layers, rests, new moves, dead air, cue lead) |
| Colour test | The accents are far from player and catchable colours; floors are calmer than the runners; touch colours only on catchables |
| Lanes | No prop in any lane for 1-4 players, except deliberate obstacles |
| Drawing cost | Every zone and transition is at or below Pop Party in the same run; no hitches over 45 ms |
| Test players (rig) | Completion 3/3 for 1c, 2m and 4m; moments cleared reported; false triggers about 0 |
| Other games | Rig results byte-identical |
| Tests | `cd app && npm test` and `cd server && npm test` |

## 5. The owner's review
The owner gets stills of every zone, a full-round video, the rig numbers and 3-5 things to try on the TV. Feedback goes back into the brief (a new row, a changed zone) and the loop repeats.

## Worked example: Tiny Dash
- **Paragraph:** "Players are tiny and run through a giant playroom: out of a crayon box, along the rug, through a block city, under the bed, up the bookshelf, a ride on the toy train, and a jump into the toy box."
- **Type:** Run.
- **Moves:** run (main), jump, duck, lean, plus arms up for the train's whistle.
- **Timeline (today's 2:00):** see `docs/tiny-dash.md`.

  Under 0070 it grows to 3:00:
  - add a second rest (for example a float on a balloon, or the train ride split into two shorter rides);
  - add one or two zones, keeping each at 25-35 s;
  - stretch the warm-up to 20 s.

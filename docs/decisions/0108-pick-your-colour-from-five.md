# 0108: Each child picks Cubo's colour from five (blue, green, yellow, pink, purple); the chosen profile keeps theirs in a round, the others take the nearest free one; purple leaves the object colours
Status: Accepted (owner, 2026-12-04); amends 0073 (four band colours in Phase 1), 0078 (the object colours) and 0092 (whose colour wins a clash)
Date: 2026-12-04

## Context
The owner wants children to choose their Cubo's colour, while every player still has a distinct colour in a game. The code already keeps a favourite colour per profile and settles clashes (`tracking/player-colours.js`), but Phase 1 fixed the players to four band colours (0073). Red was considered and failed the 40 delta E rule (34 from pink, 35 from the orange object colour); purple passes against every player colour (68 or more) but is one of the object colours (0078).

## Decision
1. **Five player colours: blue (sky), green, yellow, pink, purple.** A child picks theirs in the wardrobe (Customise Cubo, 0106/0107), picture-only. It is their colour everywhere: their Cubo, Home, hands, pop-ups, stands, the HUD faces.
2. **In a round, the profile chosen in "Who's playing?" keeps its colour** (owner). Every other player takes the nearest free colour of the five; How to play already shows each child in their colour before GO, and colours stay frozen from GO to the end of the round (0092).
3. **Purple leaves the object colours.** Objects use orange and teal and one new object-only colour that is at least 40 delta E from all five player colours (and clearly different from orange and teal); every game and asset that coloured an object purple moves to it.
4. Red, orange and teal are not player colours. A sixth player colour may come later, after it has been seen in real games.

## Consequences
- The colour tests (`thing-colours`, `colours`, `consistency`, each game's own colour test) move to five player colours and the new object colour.
- Accessories stay out of all five player colours (0075, 0106): purple accessories move too.
- Default colours for guests and seats keep the first four (blue, green, yellow, pink) so a family that never picks sees no change.

# 0301: Cubo is orange when he plays along
Status: Accepted (owner, 2026-12-30: Cubo gets his own colour; orange is Claude's pick, the owner has not seen it yet); amends 0042
Date: 2026-12-30

## Context
Cubo is the blue one (0042), and blue is also a player's colour. In Dance Like Cubo, Telephone Dance and Museum Heist he is on the screen with the children, so two blue Cubos stood there and only one was a child. Museum Heist lent him a free player colour instead, which looked like another child.

## Decision
- When Cubo plays along with the children he is **orange**, with his own face: the leader in Dance Like Cubo, the first dancer in Telephone Dance, the partner of a child without one in Museum Heist. The two dances' covers show him so too.
- Orange is never a player's colour (0108), and stands well apart from all five.
- Everywhere else he stays blue: Home, the pause card, the loading screen, Create. The small Cubo who shows a move keeps the colour of the child he is showing it to (0298).

## Consequences
- One look for it, `CUBO_PLAYS` (and its colour, `CUBO_COLOUR`), in `app/src/ui/look.js`, given to games by the kit. A new game in which Cubo plays along uses it.

# 0293: Games teach by showing, one move at a time, and a small Cubo helps whoever is stuck
Status: Accepted (owner, 2026-12-30); amends 0159, 0230 and 0233, game by game
Date: 2026-12-30

## Context
The owner: "how about you just go through each move one by one, rather than simply playing the game", "we shouldn't show move cards while we are 'teaching'", "I like how Mario party's tutorials are very clear visuals and they teach by
showing. Let's try to use as few words as possible", and "if we have a good enough tutorial, we shouldn't need move cards in game". From the pictures he picked the Cubo "At the side". Help "when someone is stuck, or when a
move appears mid game sounds perfect", on a split screen too, and not to wait for the playtest.

## Decision
- **The loading screen teaches one move at a time.** For each line of `howTo()` the game sets up its own moment with `teach(n)` (true when the picture jumps), one pretend player does the move, and one big Cubo beside the
  window does the same move at the same time, leaning the way the game needs. The lines are said, not written.
- The window is a little smaller (1260 wide) so that this Cubo can be big, in every game. He grows into his place from where he stands on Home.
- **No move cards in play** in a game that teaches this way. A small Cubo, the child's own, does the move in that child's part of the screen, near the bottom and clear of the road (`drawHelper`): when they have not done a move
  they need for 3 seconds, or the first time a new one comes up. No card, no words, and it goes when they do it.
- In a game with one picture for everybody the shell draws that small Cubo at the child's feet (`needs(seat)`, `ui/helper.js`): for a new move at once, else after 4 seconds of standing still while a move is wanted.
- A game loses its cards only together with its new teaching. The first: Cubo Kart, Two-Headed Cubo, Cubo in the Crowd, Museum Heist, Sandcastle Guard, Telephone Dance, Pop Party, Robot Rope, Cosmic Cubo, Crumbs and
  Glow Beats. The other games follow.

## Consequences
- The test for a tutorial: with the words hidden, a child who cannot read still knows what to do and what happens.

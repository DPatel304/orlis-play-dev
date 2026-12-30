# 0292: Cubo shows the real move
Status: Accepted (owner, 2026-12-30)
Date: 2026-12-30

## Context
The owner: "Can we do an audit on cubos movements and make sure they actually match what they are trying to convey? Lean looks weird to me as an example." Of the moves on the cards and the loading screen, twelve did not show
what the child has to do: the lean barely tipped, arms "in front" went out to the sides, holding hands was a clap, rolling the arms was washing a window. He picked all twelve, before the party.

## Decision
- On the move cards and the loading screen Cubo does what the player's body really does, big, in four drawings, with an arrow for the way. The twelve: lean, steer, arms in front, arms up, wiggle, squat, roll the arms, shoot,
  hold hands together, swing a bat, sweep with a broom, and point then hand up (`ui/teach-cubo.js`).
- A move whose arms come out in front cannot be read from the front: there he is the 3D Cubo, turned and made 2D again.
- Each game names the move it really wants: Two-Headed Cubo hold, Crowd Cubo tag, Basketball Shootout shoot, Crumbs broom, Big Swing swing, and roll in Choo Choo Crew, Sandcastle Guard, Tumble Town and Last Known Position.
- The Cubos inside the games are unchanged.

## Consequences
- A new move gets its drawing here when the 2D Cubo cannot show it plainly.
- Teaching the moves one by one while a game loads comes next, with these drawings and as few words as possible.

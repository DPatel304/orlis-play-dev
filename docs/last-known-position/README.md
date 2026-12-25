# Last Known Position

A story game on a far planet: the ship has crashed, Nova talks the crew through finding its Star Core.

## Who the children are (owner, 2026-12-22)

"last known position should feature cubo as the main character. Please swap them out and make cubo face forward."
"For last known postion, cubo is facing the camera which is wrong. Fix that" (2026-12-24)

- Each child is their own Cubo, in their colour and wearing what they wear, seen from behind, facing the way they go, in every scene: running,
  climbing, the lookout, the healing pond, the zip line, the team jump, the treasure room. They face us only in the ship at the start, where
  they look round and wave. On the giant's wing they run to the right, seen from the side (`sideBody`, turned a little so the face shows, 0250). The little astronauts are gone.
- One drawing does it all: `drawCrew` in `cast.js`, on the kit's `body`. What they can be doing is the `POSE` table there.
- In the opening each Cubo still copies its own player's arms, legs and lean (`mirrorBody`).
- Cubo is wider than the astronauts were, so the group stands further apart (the walk to the rocks, the lookout, the giant's wing, the
  opening), and the pond's view is moved over so the move card covers nobody.
- The Cubos are big (`CREW_SIZE`, 0.3 of the screen's height), under giant mushrooms and plants (`PLANET_TREES`). Hanging on the zip line they are
  smaller, so a chain of four fits; past the sleeping giant they stay small against her (0250).
- Nova, on the video screen, is a lilac Cubo with silver hair, a headset and a mint flight suit (0251). The picture is `nova-portrait`, drawn by `app/tools/nova-looks.js`.

## Not checked yet

On the real TV with the real camera.

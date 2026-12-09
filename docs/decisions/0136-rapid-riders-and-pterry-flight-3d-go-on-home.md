# 0136: Rapid Riders and Pterry Flight in 3D go on Home; the 3D Pterry Flight takes the painted one's place
Status: Accepted (owner, 2026-12-09)
Date: 2026-12-09

## Context
The owner asked which LABS games are ready for Home. The review (every game, its recent changes and what is still open) recommended two now: Rapid Riders, which replaced Rocket Race on 2026-12-08 and so filled the gap Rocket Race left, and Pterry Flight in 3D, which the owner chose over the painted game ("pterry flight looks awful"). With 3D allowed on Home (0135), the owner said yes to both, with the 3D game replacing the painted one.

## Decision
- **Rapid Riders** (`white-water`) leaves LABS for Home. It sits second in the catalogue, after Pop Party, so a new family sees it in the first row.
- **Pterry Flight in 3D** leaves LABS and takes the painted game's place on Home. It takes its id, `ptero-flight`, and its name, **Pterry Flight** (no "3D"), so the cover and pop-out, the Featured slot, the server's built-in list, tuning, sound levels and what each family has played carry over unchanged.
- The painted game (`games/ptero-flight.js`) stays in the code as the 3D game's base class and its no-WebGL picture. It is listed nowhere.
- The server's built-in list gains Rapid Riders.

## Consequences
- Neither game has been played by real children on the TV yet. Rapid Riders' lean (dead zone and full lean) and Pterry Flight's frame rate on the family PC are the first things to watch.
- The game contract test now allows a team game with no Head to head mood to have no winner (`null`), as Rapid Riders does.
- `?game=pterry-sky` no longer opens anything; use `?game=ptero-flight`.

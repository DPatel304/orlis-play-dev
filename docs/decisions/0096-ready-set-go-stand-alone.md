# 0096: Ready… Set… GO! stand alone
Status: Accepted (2026-12-03); amends 0095 (How to play) and 0091
Date: 2026-12-03

## Context
Under 0095, Cubo and the hint moved up and shrank when Ready… began, and the children's avatars stayed along the bottom until GO. The owner: "When the screen shows 'ready set go', I want the avatars and instructions to be gone completely, so that all you see is ready set go."

## Decision
How to play (Cubo doing the move, the hint line, the children's avatars and the floor shade under them) fades away completely over the 0.35 s before Ready… stamps in (`START.howOut`). Ready…, Set… and GO! are then alone over the softened cover. Nothing docks up any more. A game with its own countdown (Rocket Race) keeps How to play up until its own GO, as before.

## Consequences
- The children are not shown copying themselves during Ready… Set…; they are already moving by then.
- Play again (no How to play) is unchanged: Ready Set GO! over the softened world.

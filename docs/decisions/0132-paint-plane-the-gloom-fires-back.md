# 0132: Paint Plane's gloom fires back, and a plane can be popped
Status: Accepted (owner, 2026-12-09: "Can we make the enemies fire back and for the player to be able to die by being shot or by touching an enemy"); an exception to 0013/0070's "a knock is a soft boing" for Paint Plane only
Date: 2026-12-09

## Context
In Paint Plane (0124, 0126) the grey drizzle clouds and the Big Balloon dripped soft drops, and a plane that met one got a squash and a boing and lost nothing. Things that slid down past a plane went through it. The owner wants the enemies to shoot back, and a plane to "die" when it is shot or touches an enemy. Our rule is that a miss costs nothing and nobody is out, so this is done the gentlest way that still makes dodging matter, and it is recorded as an exception.

## Decision
1. **The gloom fires back.** From 0:15 (the first 15 s teach the lean only), every grey thing on screen shoots a grey blob down at the nearest plane, every 2.2-3.6 s each (spaced out more with more players), aimed with a capped sideways speed, so a plane that keeps moving can dodge. At most two aimed blobs per plane are on screen at once. Nothing fires in the last second.
2. **A plane is popped, briefly.** A plane hit by a blob or a drop, or flying into a grey thing (a painted, happy one floats by harmlessly), pops into confetti in its child's colour with a soft boing. It is gone for 2 s, then flies back in from below and blinks for 1.5 s while nothing can hit it. **Nothing is taken away**: the score, the Rainbow Burst charge, triple paint and the buddy plane are kept. Nobody is out, nobody restarts, there is no lives counter and no fail screen.
3. The Scroll type gains two options, `fireBack` and `knockOut` (defaults `FIREBACK`, `KNOCK` in `types/scroll.js`). Without them a Scroll game keeps the soft bump.

## Consequences
- `app/test/paint-plane.test.mjs` checks the pop and the return with everything kept, the safe blink, that touching grey gloom pops and happy gloom does not, that nothing fires in the first 15 s, and that blobs aim at the nearest plane, two at most per plane.
- The rig's players dodge blobs and things coming down at them (with a child's slower, partial reactions). A solo rig child is popped about 15-20 times in a 3:00 round, two players about 10-17 each, four about 2-9 each, and still gets 3-5 Rainbow Bursts and a Big Balloon that wakes by 2:46.
- If the owner picks a harsher version (the charge emptied, or lives), that is a new record.
- Not checked yet: whether real children dodge by leaning in time, and whether the rate feels fair rather than frustrating on the TV.

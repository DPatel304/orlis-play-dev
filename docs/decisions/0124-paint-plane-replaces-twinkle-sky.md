# 0124: Paint Plane replaces Twinkle Sky (the Scroll type's game), with real colours, smaller planes and four places
Status: Accepted (owner, 2026-12-08: asked for a new theme, chose Paint Plane, "1. Replace 2. Real colors"; on the mock-ups "1. Keep" (the Big Balloon's face) "2. Yes" (different enough from Sky Painter); "Can we make planes half the size and closer to the bottom of the screen"; "The level down below looks boring, can we add variety"); amends 0121 point 7
Date: 2026-12-08

## Context
Twinkle Sky (0121) was the first game of the Scroll type. The owner asked for a different theme and picked Paint Plane from the ideas offered: toy planes flying over a town that has lost its colour, painting it back. The brief and look stills: `docs/paint-plane/`.

## Decision
1. **Paint Plane replaces Twinkle Sky in LABS.** Twinkle Sky's game, art and test are removed; its docs stay as history. The Scroll type stays and keeps all of 0121's rules (free movement, things that are never shot or broken, soft drops only bounce, arms up for the big one charged by your own landed shots, 2-3 a round, a boss you help and that always finishes in time, own scores).
2. **Paint brings back the real colours.** A painted thing shows its own colours from the palette (a red roof, a green tree, a blue pond), not the children's colours; a quick ring of the painter's own colour shows whose paint it was. The grey is each palette colour's own grey (`dull()` in `paint-plane-art.js`), so one drawing serves both.
3. **Smaller, lower planes.** A Scroll game may set its flyers' line and size (`spec.pod`); Paint Plane's planes are half the size of Twinkle Sky's pods and fly at 0.92 of the picture's height.
4. **Four places in one round** (variety): town streets (0:00), a park with a river (0:25), a farm (0:50, where the Big Balloon arrives), the fairground (finale). The ground under the planes changes with them and each place has its own things to paint.
5. **Ground things.** A kind may be `ground: true`: it sits on the scrolling town, does not bob, and once painted stays and slides on with the ground (the type records who finished it and when). Also new, optional, on the type: `superWord` / `superHint` (Paint Plane's "Rainbow Burst!"), `dropTint`.
6. **The Big Balloon** is the boss: a giant grey hot-air balloon, asleep with a face, whose eight stripes come back as everyone's paint fills the shared bar; it wakes up grinning, and then the whole town gets its colour.

## Consequences
- `app/src/games/index.js` lists `paintPlane` in LABS where `twinkleSky` was; the cover, menu line, rig player and probe moved to `paint-plane`.
- `app/test/no-purple-no-hand-dots.test.mjs` lists Paint Plane in Twinkle Sky's place.
- Not checked yet: the real TV and children; whether the grey reads as "waiting for paint" rather than dull on a real screen; the move card over the leftmost plane (worse now the planes are lower).

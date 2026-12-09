# 0133: Paint Plane becomes the desk set, level 1: pencils over a line-art map, all erasers, a halfway boss and the Eraser King
Status: Accepted (owner, 2026-12-09: picked "4: Adventure map"; "If we go the coloring book route, I don't want the background to change color at all"; "Should our planes be colored pencils instead? Can enemies be more in theme too?"; "The eraser boss is great! Remove ink blot and ink bottle"; "the first level should just be erasers ... Mini erasers and then a big boss eraser. Can we add a .5 boss too?"; "Let me play test one level and finalize it more before we build more levels"); amends 0124 and 0126 (the look, the gloom and the brightening ground), keeps 0126's 3:00 with no clock, 0128's lean and 0132's fire back
Date: 2026-12-09

## Context
The owner found the grey town too distracting. From the mock-ups (app/tools/paint-plane-ground-mock.js, app/tools/paint-plane-stationery-mock.js) he picked an adventure map in colouring-book lines that never changes colour, coloured pencils for the players and stationery for the enemies, with the Eraser King as the boss. He wants more levels later, each bringing something new, so level 1 is erasers only; he will play it before more levels are built.

## Decision
1. **The ground** is an adventure map in soft line art on paper (a river with bridges, a dotted trail, pine woods, hills, and by stretch a village of rooftops, a lake, a windmill and fields, a castle with tents). It never changes colour; 0126's brightening ground is gone.
2. **Each child flies a coloured pencil** (their player colour), tip first, with little wings and a short crayon trail; it lets fat dots of its colour fly. A gold ring round it shows the Rainbow Burst filling.
3. **Level 1 is all erasers**: sketch-grey mini erasers (one dot), erasers (two), chunky erasers (three) and golden erasers (worth three), which burst into their colours, smile and float away when painted. They flick grey eraser crumbs back (0132).
4. **A halfway boss** (owner: "a .5 boss"): at 1:28 the Big Eraser comes down, stops mid-sky and sways across it for 20 s, flicking crumbs three times as often; every dot that lands scores; a Rainbow Burst takes 10 of its 40 dots; after 20 s it cheers up and floats away anyway (nothing is lost). The Scroll type gains `kinds[k].hold` and `kinds[k].fire` for it.
5. **The boss is the Eraser King** (from 2:24, as the Big Balloon was): sketch-grey with a grey paper crown, he colours in pink and blue with a gold crown as everyone paints him, and floats away when happy.
6. **The gifts** are a crayon star (triple dots) and a rainbow paint drop (a buddy pencil).
7. Ink blots and the ink bottle are not used (owner). Levels 2-10 are not built until the owner has played level 1.

## Consequences
- `app/test/paint-plane.test.mjs` checks the erasers, the halfway boss (stops, every dot scores, always cheers up), that the map draws the same before and after everything is painted, and the rest as before; pacing passes.
- Not checked yet: whether the line art is quiet enough on the TV and the pencils and erasers big enough from a sofa.

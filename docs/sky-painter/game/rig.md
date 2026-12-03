# Sky Painter: how the work per picture was tuned (2026-12-02)

The Game Brief asks that one child alone and a family of four each uncover about 3-4 pictures in the 90 s round playing normally, and a hard-working team 5 or more.
Measured with the playtest rig's Sky Painter probe (`cd app && node tools/playtest.mjs --sky [--hard] [--lineups 1c,2m,4m] [--seeds 1,...,12] --out /tmp/x.json`;
`--trace` adds the covered share every 5 s). The people are the rig's scripted bodies (hand speed, reach and reaction times as in `tools/playtest/rig.mjs`); 30 fps, the game's own
dice and the bodies' dice seeded; 12 seeds. Pictures are counted as the badge counts them (the finale's gift is not).

**Normal play** (`SKY` in `rig.mjs`): they scrub a place that is still covered for 1.2-2.5 s, going back and forth about 0.1 of the screen's width and 0.06 of its height at about
1 screen height a second; about 6 times in 10 with both hands side by side, otherwise one hand; 4 times in 10 the place is a tough patch (always with both hands).
**Hard-working** (`--hard`): always both hands, 6 times in 10 a tough patch, 0.7-1.3 s a place, bigger and faster strokes.

| line-up | normal: pictures a round (mean, min-max) | first picture done at (median) | hard-working |
|---|---|---|---|
| 1c, one child | 3.3 (2-4) | 19 s | 4.1 (3-5) |
| 1a, one grown-up | 2.7 (2-3) | 21 s | - |
| 2m, a grown-up and a child | 3.3 (3-4) | 19 s | 3.9 (3-5) |
| 3m, two grown-ups and a child | 3.3 (3-4) | 19 s | - |
| 4m, two grown-ups and two children | 3.8 (3-4) | 17 s | 4.3 (4-5) |
| 4c, four children | 4.0 (4-4) | 17 s | - |

What was set: `THICK` 0.85 (the covers' thickness, in passes), `PLAYERS` 1.8 (each extra player adds 1.8 players' worth of thickness: more hands, but not that many times quicker),
`BRUSH` 0.36 (screen heights across), the paper's share counting: the picture's own box in full and the rest of the sky `AROUND` = 0.12 as much, so a grown-up alone (twice a child's
sky) does not have twice the work. The tuning sliders (Settings > Tuning) default to these numbers.

What the probe could not say: how real children scrub (the rig's strokes are a model: vigour and the share of two-handed scrubbing move the numbers a lot), and why a lone grown-up comes out lowest (2.7; the rig's grown-up walks to a place before scrubbing it). Worth a look with the first family trial.


## 2026-12-02: the owner asked for scrubbing about 2.5 times harder, and the cover edge to edge

Changes: `THICK` 0.85 -> 2.125 (2.5 times; the tuning slider's default is the same), the stall help `SPREAD` 0.45 -> 1.125 (so a stuck picture is helped as soon as before), the cover goes over the
whole screen (only the reachable paper is counted; the move card's corner is paper like the rest), the rig's people no longer scrub the cover above everyone's reach (the picture is where they
look). 24 seeds, normal play, pictures a round (mean, min-max), first picture done at (median):

| line-up | before | after |
|---|---|---|
| 1c, one child | 3.4 (2-4), 18 s | 1.8 (1-2), 36 s |
| 2m, a grown-up and a child | 3.4 (3-4), 18 s | 1.2 (1-2), 43 s |
| 4m, two grown-ups and two children | 3.7 (3-4), 17 s | 1.3 (1-2), 39 s |

Hard-working (12 seeds): 4.1 / 3.9 / 4.3 before, 2.0 / 1.8 / 1.9 after. A lone child still finishes at least one picture in every seed (1-2, mean 1.8); the stall help is unchanged in time.


## 2026-12-03 (0093): three see-through layers, no tough patches

The owner found the tough patches' clumps awkward and asked for three layers a picture, each more see-through, harder but with progress to see. Changes: the tough patches (and the rig's
going for them) are gone; the three layers are drawn at 1, 0.68 and 0.4 (`LAYER_ALPHA`); a layer melts away when 0.65 of the paper is through it (`LAYER_CLEAR`); `THICK` 2.125 -> 2.0 and `SPREAD`
1.125 -> 1.05 with it. 24 seeds, normal play (`node tools/playtest.mjs --sky --lineups 1c,2m,3m,4m --seeds 1,...,24`), pictures a round (mean, min-max), first picture done at (median):

| line-up | before (0092 build) | after |
|---|---|---|
| 1c, one child | 1.8 (1-2), 36 s | 2.1 (2-3), 30 s |
| 2m, a grown-up and a child | 1.2 (1-2), 43 s | 2.0 (1-2), 30 s |
| 3m, two grown-ups and a child | 1.1 (1-2), 44 s | 2.0 (2-2), 31 s |
| 4m, two grown-ups and two children | 1.3 (1-2), 39 s | 2.0 (2-2), 30 s |

Hard-working (`--hard`, 12 seeds): 1c 2.0 -> 2.9, 2m 1.8 -> 2.6, 4m 1.9 -> 2.8 (before and after, 12 seeds). The target was about 2 for a family of two or three. Draw time (`node tools/sky-painter-timing.mjs`,
headless Chromium, 30 s of play, five covers): 9.4 ms before, 10.1 ms after on average (p95 15.6 -> 17.6 ms); the three layers are all drawn every frame now.
The rig's people scrub a spot for 1.2-2.5 s whatever the layer, so one spot goes through all three layers in one visit; children who sweep the whole picture will see the layers go in waves.

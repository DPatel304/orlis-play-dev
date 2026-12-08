# 0119: Four test games leave LABS
Status: Accepted (2026-12-08, owner asked); amends 0074, 0076
Date: 2026-12-08

## Context
The owner, 2026-12-08: "drop peekaboo, look-off, phone stick, and color it in." These four were in LABS (Settings > Testing > Test games) and no longer needed there: Peekaboo Garden's 3D test (the K1 TV measurement), Look-off (one Run slice in four graphics styles, the place 0074 kept to compare looks), Phone stick (the pad lab, plan package S1) and Colour It In (a calm colouring book). Sky Painter, Tiny Dash, Ninja Course and the other LABS games stay. River Row left LABS separately the same day, for White Water.

## Decision
- **Peekaboo Garden (3D test)**, **Look-off** and **Colour It In** are removed: their code, their tests, their covers, blurbs and icons, the playtest rig's Colour It In player, the Look-off tools and the Settings > Testing > "Look-off style" row. The real Peekaboo Garden (`games/peekaboo.js`, 0072) is not touched.
- **Phone stick** leaves LABS and every list, but its code stays as a **test fixture**: the pad tests open it with `?game=pad-lab` to prove the join card, the pause pill and Trusted phones end to end (Peekaboo Garden still uses phones). `byId` finds it; nothing shows it.
- The 3D kit (`app/src/kit3d/`, 0074) stays. It came from the Look-off's style D and no longer depends on it. The Look-off's evidence pictures in `docs/lookoff/` stay, because 0074 cites them.

## Consequences
- 0074's "the look-off stays in LABS as the place to compare looks" and 0076's "the look-off stays in LABS, paused" no longer hold. A future look comparison starts from the 3D kit, and the old Look-off code is in git history.
- LABS is now Mirror Cubo, Tiny Dash, Ninja Course, Bunny Blanket, White Water and Glow Beats.
- Tests changed with the facts: the Test games switch is checked with Mirror Cubo and Ninja Course, the pad lab is checked to be in no list yet opened by id, and the owner's Settings rows no longer list Look-off style.

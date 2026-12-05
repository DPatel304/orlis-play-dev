# Tidy-up stills (three small fixes)

All round stills are 960 x 540 pages, the playtest rig's bodies on a virtual clock (`app/tools/round-capture.mjs`, jumped forward with `ff` so the interesting moment is reached quickly); `dpr2` files are at pixel ratio 2 (1920 x 1080 files). No transform drift in any run.

## 1. Stack It High: no purple block (0108)
- `1-stack-it-high-play-before.jpg` - 4 players at about 1:25 left: purple arch (bottom right) and purple dome, from `touch.grape`.
- `1-stack-it-high-play-after.jpg` - the same game after: the arches are cocoa brown (`thing.cocoa`), nothing purple.
- `1-stack-it-high-cover-before.jpg` / `1-stack-it-high-cover-after.jpg` - the home cover; the arch on the left was grape, now cocoa.

## 2. Ninja Course finish-time cards
- `2-ninja-4p-finish-card-dpr1-before.jpg` - 4 players, dpr 1, before: lane 1's card is cut off at the top edge, over the hud chips.
- `2-ninja-4p-finish-card-dpr1-after.jpg` / `2-ninja-4p-finish-card-dpr2-after.jpg` - after: in the crowded lanes the card sits beside the runner, over the pool, whole and inside its lane.
- `2-ninja-3p-finish-card-dpr1.jpg`, `2-ninja-2p-finish-card-dpr1.jpg`, `2-ninja-1p-finish-card-dpr1.jpg` - 3, 2 and 1 players: the card stays over the runner's head where it fits.
- `2-ninja-4p-results-dpr1.jpg`, `2-ninja-4p-results-dpr2.jpg`, `2-ninja-2p-results-dpr1.jpg`, `2-ninja-2p-results-dpr2.jpg` - the results stage with 4 and 2 players: "Winner!" and the crown on the fastest runner (the crown does show; see the report).

## 3. Join card QR
- `3-join-card-qr.jpg` - the TV join card (Peekaboo Garden) with a scannable QR. The blank square was the tour only: the browser tour has no pad hub, so the card had no address to draw; the tour now passes `?padhub=...&padhost=...`.

# 0315: A cheap box to sell; Orlis runs on a small ready-made system, and Android and Linux are tried side by side
Status: Accepted (owner, 2026-12-31)
Date: 2026-12-31
## Context
The owner: "I need a cheap box to sell to the public." And: "I'm very interested in Linux but curious to see if we can make Android work. I'd love to sell a box that boots straight into Orlis play and
has nothing else installed." The box being tested against is one with the Rockchip RK3576 chip (test unit: NanoPi M5, 4 GB); nothing is ordered.
## Decision
- **Orlis will be sold as a box as well as run on the family's Windows PC.** Orlis is not an operating system: it runs on a stripped-down one and is the only thing on it.
- **One Orlis on either system.** The games, the page and its files are the same everywhere and know nothing of the system under them. Each system has a thin shell of its own: `app/client/` (Windows), `android/`.
  What shells share (the phones' hub, finding the server, checking signatures) is written once, in `app/client/src-tauri/`.
- **Android or Linux is chosen on the test unit,** by start-up time, free memory, and smoothness with four players.
- **Body tracking moves to the box's AI chip, with the tracker we have.** Both of MediaPipe's models (find the people; place the 33 points) convert whole for the RK3576 (`android/tracker/`): every step runs on the
  AI chip, and on a test photo its simulator gave the same points to within 0.2 of a pixel in 256. Rockchip's tool estimates about 6 ms to find people and 3 ms a person. Not measured on a real chip yet.
  Google's model card gives them under Apache 2.0, which allows selling. The model in Rockchip's own examples (YOLO) needs a paid licence, so it is not used. The runtime it needs exists for Android and Linux.
## Consequences
- The Android app is built and played on a virtual device in the checks (`.github/workflows/orlis-play-android.yml`, `android/check.mjs`). A virtual device says nothing about speed.
- Until the AI chip's tracker is written (it needs the test unit), the Android app tracks on the graphics chip as Windows does. On the virtual device that way finds nobody, with no error, while the same tracker on
  the processor finds the person exactly; the first thing to run on the test unit is `node android/check.mjs`, which says which of the two work there.
- Still to do for a box: updating itself, a kept signing key, starting the camera without a question (set by the box's own system), accounts without the owner's server.
- Children's-privacy, radio and safety checks come before any sale.
## Replaces
The "no console box" part of 0066, and 0067's wait for a home trial before a native tracker (for a box only; Windows keeps the web tracker).

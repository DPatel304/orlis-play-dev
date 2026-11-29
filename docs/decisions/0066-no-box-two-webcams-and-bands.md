# 0066: No box to buy - Orlis runs on the family's Windows PC; one webcam always works, two webcams and coloured bands are the recommended setup
Status: Accepted (2026-11-29)
Date: 2026-11-29

## Context
0003 planned an Orlis Box (an off-the-shelf mini PC sold with Orlis on it) and 0053 made "Orlis sold as a box" Phase 2. Since then the
owner (2026-11-25 to 2026-11-29) worked through the hardware options with Claude: a box plus a pad is too big a price hurdle; families
already own PCs and webcams; tracking problems (jitter, who's who, kids hidden behind grown-ups) are best met with software first and cheap
add-ons second. Measurements (docs/hardware-research.html) showed game logic is tiny and drawing plus tracking are the cost, so a separate
camera device can free a PC for graphics. A simulated infrared test (docs/ir-pose-test.md) found the body tracker loses people in grey
pictures, so the colour webcam stays for bodies. The owner chose two webcams plus coloured silicone bands (2026-11-29).

## Decision
- **Orlis sells no console box.** It runs on the family's own **Windows PC** (laptop or desktop), which can be anywhere in the house: the
  picture reaches the TV by an HDMI cable, or by in-home game streaming (Moonlight/Sunshine or Steam Link) where the PC is far from the TV.
- **One webcam always works** and is the free way to play: the PC's own webcam or any USB webcam.
- **The recommended setup is two identical USB webcams plus coloured bands:** two webcams of the same model (e.g. a Logitech C922 pair: 720p
  at 60 fps), mounted at the same height on either side of the TV or along its bottom edge; matte silicone bands in the four player colours
  on both wrists.
- **Every add-on is optional and found automatically.** Second webcam, bands, wearables (PineTime, Joy-Con), gamepads and phone pads add to
  what one webcam does; players can mix (one with bands, one without); if an add-on drops out mid-game, tracking carries on with what is
  left. No game requires an add-on: each has a one-webcam version.
- **What Orlis may sell:** its own branded coloured silicone bands first (the cheapest physical product); webcams, controllers and mounts
  are recommended with affiliate links, not stocked.
- **Later, only with evidence from the home trial and the beta:** a USB camera bar (two cameras and a hub in one case, calibrated in the
  factory); after that possibly a bar that tracks on its own and sends only body points over Wi-Fi (Raspberry Pi class), and infrared bands
  with an infrared camera for the most precise hands.
- Unchanged: the camera picture is never shown, kept or sent; only the tracker reads it (0011, 0044).

## Consequences
- Supersedes 0003. Replaces the "Orlis sold as a box" line of 0053's Phase 2; the rest of Phase 2 (an online service, setup on the phone,
  children's-privacy rules) stands, set up on a PC rather than a box.
- Two-camera tracking (both webcams, a walk-around calibration, matching people across views) is built behind a Testing switch and becomes
  the default only once the owner's recordings show it helps.
- Setup help must cover high, wall-mounted TVs: cameras on the TV or along its bottom edge, USB extension cables in a cord cover, or the
  PC beside the TV.
- The band business needs a trademark, children's-product testing and exact Pantone colours tested with the tracker before a production run.

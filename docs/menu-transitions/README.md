# Menu and transition fixes (owner, 2026-12-05)

Stills and filmstrips of the real app (vite, headless Chromium, 1920x1080) from `app/tools/menu-stills.mjs` and `app/tools/menu-transition-shots.mjs`
(a recorded video per transition, cut into frames; the number on each frame is the time since the press, 80 ms apart; the tool also counts frames that are mostly paper-white).
Capture only: neither tool changes app code. The family is faked in the page's storage and there is no Orlis Server, so Discover shows "Loading Discover..." (it is the page change that matters).

## Menu
- `menu-before.jpg`, `menu-after.jpg`: the profile (hamburger) menu. Before: Profile, Settings, Games on this TV, Sign out. After: Profile, Settings (Exit stays in the Windows app).
- `settings-testing-before.jpg`, `settings-testing-after.jpg`: Settings scrolled to its Testing group. Trusted phones is now its first row (it used to sit in a group of its own, Phones, higher up).

## Transitions (filmstrips: 12 frames, 80 ms apart, from just before the press)
`<page>-<go|back>-<before|after>-dpr<1|2>.jpg`: `discover` and `all` are Home to the page (`go`) and back to Home (`back`); `profile` is the sheet opening (`go`) and closing (`back`).

| | before (mostly-white frames, press on) | after |
|---|---|---|
| Home > Discover > Home, dpr 1 | 4 | 0 |
| Home > Discover > Home, dpr 2 | 3 | 0 |
| Home > All games > Home, dpr 1 | 2 | 0 |
| Home > All games > Home, dpr 2 | 4 | 0 |
| Profile sheet open and close, dpr 1 and 2 | 0 (no white; the close was a snap) | 0 (fades both ways) |

## Cause
- Home, Discover and All games are dark pages, but between them the old page was cleared at once, so the new one faded in (0 to 1 over 0.2 s) over the paper-white page behind (`body`, and the stage canvas, are `--paper`).
- The crossfade the app has for page changes (`.ghost` and `#ui.paging`, style.css) never worked: `#ui > .screen { animation: screenin }` has an id, so the plain `.screen.ghost` rule lost to it and the old page faded IN from nothing; and when `.paging` came off 380 ms later the new page's animation name changed (pagein to screenin), which starts the animation again from nothing: a second dip to the paper. (Home, Discover and All games were also left out of it on purpose, "the tabs have their own slide", which no longer exists.)
- The profile sheet faded in but was removed at once on close (Escape, click outside), a pop.

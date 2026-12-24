# What we are not building

Written 2026-11-29. Helpers: **do not build anything on this list**, even if a package, a mockup or an old note seems to ask for it.
If a package really seems to need one of these, stop and write the question in `docs/notes-for-opus.md` (see `docs/handoff-sonnet.md`).

Each line says what, why, and where the decision is. The decision records (`docs/decisions/`) are the authority; this page is a map to them.
To add a line, there must be a decision record or an owner's answer behind it. To drop a line, write a new record that supersedes the old one.

## Never (the owner's rules)

| Do not build | Why | Where |
|---|---|---|
| Ads to children, selling data, loot boxes, purchases by children | The owner's "never" list | BACKLOG.md, "The product" |
| The camera's picture shown, kept or sent (a live camera background, a corner view, saved clips, a face on screen) | The camera is for finding body points only; every game draws avatars and paper figures. Showing the camera was weighed and shelved by the owner (2026-11-24), none of the four options chosen | 0011, 0044, 0066, 0067; BACKLOG.md "Showing yourself on screen"; `app/test/no-camera-picture.test.mjs` |
| Anything that identifies a real child: birthday, age, photo, surname, contact details. Child sign-up or sign-in | A profile is only a nickname and a cube avatar; only a grown-up's account creates, edits or deletes profiles | 0044 |
| Online play, two houses playing together, chat | Orlis is about people moving in the same room; the Store, sign-in and updates are the only uses of the internet | 0014 |

## Hardware and platforms

| Do not build | Why | Where |
|---|---|---|
| A console box, or any custom hardware | Orlis runs on the family's own Windows PC. One webcam always works; two webcams plus coloured bands are the recommended extra. Products Orlis may sell: its own bands first; everything else is recommended, not stocked | 0066 (supersedes 0003) |
| A native tracking helper (a Windows program that reads the cameras) | Only if the home trial shows the web tracker falls short on frame rate, delay or the bands in living-room light. Until then the stack stays as it is | 0067 |
| A game engine (Unity, Godot) or Electron in place of Tauri and JavaScript games | Harder for Claude, kids and parents to write for; bigger downloads; breaks sealed packages. Electron is about ten times bigger than Tauri for nothing gained | 0067 |
| Phone as the tracking camera | Declined by the owner. (Peekaboo Garden's phone view is a game camera for the hider, not tracking, and stays: 0039.) Reopened only as a test: the owner asked for the LABS "Phone camera (lag test)" on 2026-12-20, to measure a phone as a wireless camera for a handheld Orlis | Owner, declined (2026-11-29); test asked (2026-12-20) |
| Upside-down camera detection | Declined by the owner | Owner, declined (2026-11-29) |
| Watches as controllers | Shelved: a camera already sees the whole body and phones cover the rest; not in Phase 1 or 2 | 0009 |
| Apple (iOS / Mac) support in Phase 1 | Deferred to Phase 2 | 0018 |

## Games, Create and the home screen

| Do not build | Why | Where |
|---|---|---|
| Weekly challenges as targets, stars, trophies or progress bars, or as the only way to a level or a piece (but for the one Family challenge a week on Home, with its bar, which only adds a boost to Cubo's level); or anything a child must read or a grown-up must unlock to open a gift | The owner replaced them with gifts (2026-12-04): three accessories a week, unlocked by playing a round, never by skill; kids do all of it with no reading and no grown-up gate | 0106, 0107 (supersede 0051, 0065), 0243, 0246 |
| Skins, patterns, body colours or hair from the gifts; an accessory in a player's band colour (blue, green, yellow, pink); two presents in one round | Accessories only (hats, glasses, neck pieces, a cape); the band colour tells the players apart everywhere; one present a round, a game's own first | 0106, 0107, 0073, 0075 |
| Phone seats in Pop Party | It stays camera-only; phones are for games that need them (Peekaboo Garden's hider). The built work is kept in `docs/shelved/s2-pop-party-phones.patch`, not merged | 0043 |
| Kids' profiles moved onto the family's PC | They stay on the owner's server. Before a public launch the owner checks children's-privacy rules with a lawyer. Shelved: `docs/shelved/s3-kids-on-the-box.patch` | 0044 |
| Hand or motion navigation on Home, or the camera running on Home | Home is remote, keyboard, game controller and mouse only; the camera starts only for games, scores and the camera check | 0049, 0101 |
| A toon-shaded 3D redraw of Pop Party; a fully paper-only look | Pop Party stays painted; the look is two siblings (painted 2D, painted-style 3D) | 0037, 0038 |
| Faked 3D (raycast, pseudo-3D, billboards) for views that need a free camera | Rejected by the owner: no free camera is a deal-breaker. Flat games stay painted 2D; free-camera games use real 3D | BACKLOG.md "Faked 3D: rejected" |
| Creators making new assets (pictures, colours outside the palette) | A description is only matched to what is in the kit; only the owner with Claude adds to the kit. "Request a picture" is the way to ask. Raw colour codes in game code: use `assets.color()` names | BACKLOG.md "Style kit"; 0040, 0041 |
| Hearts and stars per level in Create; levels or a boss in a made game before Cubo's levels are built | Shelved by the owner (2026-11-24); levels and a boss are wanted again, as late unlocks (2026-12-24) | 0243, BACKLOG.md "Create: more depth, no AI" |
| A sound check, sound-delay setting or any correction for laggy speakers (Bluetooth, TV audio delay) | The owner (2026-12-01): not accounted for; people with laggy speakers live with it. Beat-synced games time the picture to when the sound is sent | Owner, 2026-12-01 |
| Any entry point to Create Pro (its page, "Open in Claude Code", Test on the TV, Connect Claude Code, the Creator app mode) or to "Request a game" while their flags are off; a text box anywhere in the picture maker | The picture maker is the one way to make a game, for everyone, kids included, with nothing typed. The other two are hidden behind `FLAGS` in `app/src/flags.js` and come back only by the owner's word | 0099 |
| "Open game file", sideloading, drag-and-drop or a folder of games from outside; an upload that skips Create and the owner's OK | Only built-in games, the family's own server's Store and drafts, games made in this family's Create, and other families' made games the owner approved (0249) exist in the app. Anything else is refused and never listed, with no "open anyway" | 0090 |

## Not yet (Phase 2 or later)

| Do not build yet | Why | Where |
|---|---|---|
| The setup flow (plug in, Wi-Fi, account on the phone) and an Orlis online service | Phase 2; the setup spec and mockup are kept, not built | 0053, `docs/specs/setup.md` |
| Automatic daily Featured picks | Phase 2; the owner picks the three slots by hand today | 0058; BACKLOG.md "Phase 2: automatic daily Featured picks" |
| A USB camera bar, a bar that tracks on its own, infrared bands | Only with evidence from the home trial and the beta | 0066 |
| Two-camera tracking as the default | It sits behind a Testing switch until the owner's recordings show it helps | 0066, 0067 |
| A way of making money (prices, subscriptions) | Open, deferred until after Phase 1 | 0010 |

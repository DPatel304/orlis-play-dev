# Where we stand

The rules that are true today, in one place, by topic. Each line points to the record behind it. The records are the authority and are never edited; if this page and a record disagree, the record wins. Updated 2026-12-06 (0102-0113).

## What Orlis is and the business
- Orlis is a family motion-game platform. Kids move, the camera sees them, the TV shows the game. ([0004](0004-seats.md))
- Phase 1 is a small closed beta on Windows PCs with two testing families. Phase 2 is later: setup on the phone and an online service for accounts, Discover and requests. ([0053](0053-two-phases.md), [0017](0017-closed-distribution.md))
- Orlis sells no console box. It runs on the family's own Windows PC. ([0066](0066-no-box-two-webcams-and-bands.md))
- Orlis may sell its own coloured wrist bands. Other hardware is recommended, with affiliate links, not stocked. ([0066](0066-no-box-two-webcams-and-bands.md))
- Phase 1 is free. How Orlis makes money is not decided; that waits for real family feedback. ([0010](0010-money.md))
- Never: ads to kids, selling data, loot boxes, purchases by kids. ([0010](0010-money.md))
- No online play between houses. The internet is for the Store, sign-in and updates. ([0014](0014-no-online-play.md))

## Hardware and setup
- The picture reaches the TV by an HDMI cable, or by in-home streaming (Moonlight/Sunshine, Steam Link) when the PC is far away. ([0066](0066-no-box-two-webcams-and-bands.md))
- One webcam always works. It is the free way to play. ([0066](0066-no-box-two-webcams-and-bands.md))
- Recommended: two identical USB webcams, and matte silicone bands in the four player colours on both wrists. ([0066](0066-no-box-two-webcams-and-bands.md))
- Every add-on is optional and found automatically. No game needs one. If one drops out, tracking carries on with what is left. ([0066](0066-no-box-two-webcams-and-bands.md))
- Two-webcam tracking sits behind a Testing switch. It becomes the default only when the owner's recordings show it helps. ([0066](0066-no-box-two-webcams-and-bands.md))
- The stack stays: Tauri on WebView2, JavaScript games (2D canvas or three.js), MediaPipe tracking in the app, Node with SQLite, sealed game packages. ([0067](0067-keep-the-stack-native-tracker-only-with-evidence.md), [0029](0029-drawing-2d-painter-and-three-js.md))
- A native tracking helper is built only if the home trial shows the web tracker struggles with two webcams. ([0067](0067-keep-the-stack-native-tracker-only-with-evidence.md))
- Windows asks once to allow Orlis Play on private networks. Guest Wi-Fi that isolates devices blocks phones. ([0027](0027-the-pad-link.md))

## Tracking and the camera picture
- The camera picture is never shown, kept or sent. Only the tracker reads it. ([0066](0066-no-box-two-webcams-and-bands.md), [0067](0067-keep-the-stack-native-tracker-only-with-evidence.md), [0044](0044-profiles-stay-on-the-server.md))
- Up to 4 players are tracked by camera. Games see seats, never "the person at the camera". ([0004](0004-seats.md), [0028](0028-sessions-and-seats-in-code.md))
- Tracking runs in its own worker whenever a 3D game runs on the TV. ([0029](0029-drawing-2d-painter-and-three-js.md))
- Hands are glow orbs in the player's colour: smoothed, a short trail on fast moves, impact bursts, a pull toward targets (drawing only), hover glow and a whoosh. ([0062](0062-hands-are-glow-orbs.md))
- Ninja Course draws no hand orbs (a whole-body game: nothing is touched); Pop Party has no purple balloons. ([0110](0110-no-purple-balloons-no-hand-dots-in-ninja-course.md)) Pop Party's balloons and Stack It High's blocks are the four object colours with white patterns (stripes, dots, stars, hearts, bands, two-tone) for variety; the giant and rainbow balloon too. ([0111](0111-patterned-balloons-and-scarlet.md))
- A player who steps out of the camera's view greys out in their pill and returns in colour when seen. ([0034](0034-hud-anchors-and-docks.md))
- Home does not use the camera. It starts only for games, their scores and the camera check. ([0049](0049-home-is-remote-and-mouse-only.md))

## The look
- All big lettering is white with an ink outline and a soft drop shadow: Ready / Set / GO!, Finished!, Winner!, the big moments, and Orlis's own words (Paused, Still there?, later sign-in, error and settings headings). One canvas lettering (`lettering()`) and one CSS class (`.orlis-word`). Yellow is no longer the lettering colour; the gold crown and the red last-ten-seconds clock stay. ([0102](0102-big-lettering-white-with-an-ink-outline.md), supersedes only the yellow of [0087](0087-last-ten-seconds-and-finished.md), [0091](0091-the-standard-round-start.md), [0092](0092-one-consistent-look-across-the-live-games.md))
- The pause card and "Still there?": the game blurred behind, Cubo small above, the word, the game's name and the line, Keep playing and Home on the cream bar; the game's HUD is not drawn under it. The Create landing is a dark meadow with large Cubo, "Make a game" and square slots. ([0102](0102-big-lettering-white-with-an-ink-outline.md))
- Two kits: the 2D kit, and a soft, cute 3D kit (rounded, soft light, no outlines). Each game uses one: games that move through a space (Tiny Dash) in 3D, fixed-stage games (Pop Party) in 2D. Palette, character, HUD and effects are shared. ([0074](0074-two-kits-2d-and-soft-3d.md), [0038](0038-two-looks-one-family.md))
- Phase 1 is 2D only. The 3D kit, Tiny Dash and the look-off stay in LABS, paused. ([0076](0076-phase-1-is-2d-and-an-asset-library.md))
- The Orlis set: a few assets the owner keeps in the Assets section of the management page. New games reuse them first; new assets enter only once the owner keeps them. ([0076](0076-phase-1-is-2d-and-an-asset-library.md))
- The four band colours belong to players only (character, hand orbs, pills). Colourable things (balloons, future catchables) use four object colours far from them: orange, teal, cocoa, scarlet (purple left them in 0108; scarlet #ff1a1a joined in 0111). One asset per shape. ([0111](0111-patterned-balloons-and-scarlet.md), [0078](0078-object-colours-never-player-colours.md), [0077](0077-four-colours-for-colourable-assets.md))
- Game types are 2D, 2.5D and, much later, true 3D. ([0039](0039-3d-moves-like-a-paper-stage.md))
- Run games are real 3D in the 3D kit. Other 2.5D ideas keep the paper stage. ([0074](0074-two-kits-2d-and-soft-3d.md), [0039](0039-3d-moves-like-a-paper-stage.md))
- One master palette. Games use colour names, never raw codes. Touchables are the brightest things. ([0040](0040-the-master-palette.md))
- Colours are bright and clean, as bright as Pop Party. No dusty or beige scenery. Players and runners stay the boldest. ([0069](0069-bright-clean-palette.md))
- One base colour per object. Shade and highlight come by rule. Gradients only in big backgrounds. Chunky shapes. ([0041](0041-style-rules-one-colour-per-object.md))
- 2D kit: a thin ink edge on characters and touchables only, never on scenery; the 3D kit has no outlines. The sun is upper left in both looks. ([0038](0038-two-looks-one-family.md), [0041](0041-style-rules-one-colour-per-object.md))
- Every player is the same cube character; no skin tones. Cubo is the blue one. ([0042](0042-one-character-many-kids.md))
- Phase 1: four players in the four band colours (blue, green, yellow, pink), the plain cube character told apart by colour alone: no hair, no cheeks; accessories only from the weekly gifts (0106), never in a band colour. Other customising waits for the avatar maker in Phase 2. ([0073](0073-four-band-colours-no-avatar-maker-yet.md), [0075](0075-no-accessories-no-cheeks.md))
- Each child picks Cubo's colour from five: blue, green, yellow, pink, purple. In a round the profile chosen in Who's playing? keeps its colour; the others take the nearest free one, frozen from GO. Objects never use a player colour: orange, teal and cocoa, a chestnut brown (`thing.cocoa`, 55 or more delta E from all five player colours). A child picks in the wardrobe's colour row. ([0108](0108-pick-your-colour-from-five.md))

## Music
- The computer's voice (Windows text-to-speech) is never used anywhere in Orlis, store games included. Only recorded audio may speak; for now nothing is spoken. ([0082](0082-no-computer-voice.md))
- Stepping out of the camera's view never stops a game: the round plays on and that player's face goes grey. ([0083](0083-pop-party-score-and-off-camera.md))
- No per-player score numbers in play when two or more children play: the corner pills are faces only (a child alone keeps their number; a game's own count, rockets' places and pop-ups stay). The numbers come at the end. ([0088](0088-the-results-stage.md), supersedes 0083's numbered score)
- A game may have its own sound; the Orlis sound stays the default. Rocket Race's is a fast arcade breakbeat with a high, cheerful male voice. ([0084](0084-rocket-race-own-sound.md))
- Cubo may speak short recorded cues where a song can't carry them: Rocket Race's countdown from 10 and FREEZE!. Everything else is sung. ([0085](0085-cubo-recorded-cues.md))
- Each game has its own song, as long as its round, in one Orlis sound: happy kids' pop-rock, one warm solo female singer, simple repeatable lyrics. Songs and singing only: no spoken cues or cheers over them. The game's stages follow the song. Made with ElevenLabs Music, shipped as files. ([0080](0080-one-song-per-game.md))

## Pacing and game length
- A round is 3:00. The allowed range is 2:00 to 4:00, for a stated reason. Story adventures are a separate kind. ([0070](0070-three-minute-rounds-and-pacing.md))
- Short rounds of 60 to 120 s are allowed when the owner chooses: no rests, a 15 s warm-up and a 15 s finale; the other layers hold. Pop Party is 90 s. ([0079](0079-short-rounds.md))
- Actions every 3 to 5 s. A surprise every 10 to 15 s. A zone or twist every 25 to 35 s. ([0070](0070-three-minute-rounds-and-pacing.md))
- A new move to learn at most every 30 to 45 s. At most 3 moves plus the main one. The first 20 s teach the main move only. ([0070](0070-three-minute-rounds-and-pacing.md))
- Two rests of about 20 s, around 1:00 and 2:10. Never more than 3 s of dead air. ([0070](0070-three-minute-rounds-and-pacing.md))
- Always a finale and a celebration. No fail screen. ([0070](0070-three-minute-rounds-and-pacing.md))
- Every game is planned as a Game Brief (`docs/game-recipe.md`) that passes these rules. The pacing checker is still to be built. ([0070](0070-three-minute-rounds-and-pacing.md))

## The games
- Pop Party is the one perfected Phase 1 game. It is painted 2D and camera only: no phone seats. ([0033](0033-phase1-3d-is-a-trial.md), [0043](0043-pop-party-stays-camera-only.md))
- Peekaboo Garden (one hider on a phone, camera seekers on the TV) stays built but is not in the beta. ([0072](0072-no-peekaboo-in-the-beta.md))
- Peekaboo's phone view is a guided camera, not first person. A round is 90 seconds. ([0039](0039-3d-moves-like-a-paper-stage.md), [0031](0031-peekaboo-garden-architecture.md))
- The other games (Save the Harvest, Storytime, Animal Gym, Sky Painter, Sleepy Bear, Pterry Flight, a runner) are the roadmap, finished after release. ([0021](0021-phase1-six-games.md), [0022](0022-phase1-one-perfect-game.md))
- Sky Painter hides every picture under three see-through layers (opaque, about 2/3, about 2/5), each worn through in turn; a mostly-worn layer melts away with a soft whoosh and sparkles (no words); there are no tough patches or falling clumps, only soft puffs and sparkles; a family of two or three uncovers about 2 pictures in 90 s. ([0093](0093-sky-painter-three-see-through-layers.md))
- Last Known Position and Tower Defense are not reworked onto the palette. ([0041](0041-style-rules-one-colour-per-object.md))
- Every game is safe for any age: cartoon effects only, no harm, no gore, nothing frightening. The age tag is advice, not a lock. ([0013](0013-safety-floor.md))
- The FPS is the owner's own store game, family-safe. No free camera, first person or open worlds in the kit for now. ([0039](0039-3d-moves-like-a-paper-stage.md))
- Course is a game type: a fixed side-on course in the 2D kit, raced against your own ghost (each profile's best run, on this PC); no fail, mastery by time; the fastest wins. Ninja Course (the backyard: run, jump, duck, climb) is the first. ([0103](0103-a-course-game-type-and-ninja-course.md))
- Pterry Flight is cozy exploring: a together result, about eight different dinosaurs that react, a living world, finds drawn from a pool that changes every flight (some rare), no journal kept between rounds. ([0104](0104-calm-games-end-gently-and-pterry-flight-explores.md))

## Players, seats and phones
- Up to 8 players: up to 4 tracked, the rest on phones or tablets. A game says what it needs. ([0004](0004-seats.md))
- Phones are optional in every game. A phone is a "PlayPad" on screen ("Orlis PlayPad" is the official name). ([0004](0004-seats.md), [0054](0054-orlis-playpad.md))
- The phone page is a web page served by Orlis Play on the PC. It works on iPhone and Android, with no store. ([0019](0019-browser-pads-first.md), [0027](0027-the-pad-link.md))
- Minimum phone: an iPhone 15 or an equivalent Android (a 2023 flagship chip), for every role. ([0030](0030-phase1-pad-devices.md))
- Joining: tap the same three pictures the TV shows. After that the phone is trusted and rejoins by itself. ([0032](0032-joining-without-typing.md), [0028](0028-sessions-and-seats-in-code.md))
- If a phone a game cannot do without drops, the game pauses with a friendly message and resumes on rejoin. After 2 minutes the TV offers to end the round. ([0028](0028-sessions-and-seats-in-code.md))
- One device hosts each game session. In Phase 1 that is the PC running Orlis Play, with a small local hub. ([0005](0005-session-host.md), [0027](0027-the-pad-link.md))

## Create
- No AI in Create for Phase 1. A game is built from picture choices and runs at once. ([0056](0056-create-phase1-picture-built.md))
- Create is "Cubo's Create": motion steps guided by Cubo (Where, the game, What, Rules, Name, play). Rules can be skipped. ([0060](0060-cubos-create.md), [0057](0057-create-screens-phase1.md))
- One kind per game: Collect, Dodge, Keep up or Stack. Pick 1 to 5 things. Names are goofy and 3 to 5 words. ([0060](0060-cubos-create.md), [0059](0059-create-items-with-roles.md))
- Controls are reach-and-hold and both arms up, with targets from chest to just above the head. The remote is a backup. ([0061](0061-cubos-create-motion-controls.md), [0060](0060-cubos-create.md))
- Only the first player builds. One way to make a game: the picture maker, for everyone, kids too. Create Pro (and with it the Creator app mode) and Request a game are hidden behind flags (`app/src/flags.js`); nothing in the app leads to them. ([0099](0099-one-create-mode-the-picture-maker.md), [0060](0060-cubos-create.md), [0057](0057-create-screens-phase1.md))
- A child makes games unless a grown-up switches "Can make games" off on their profile (on by default; kept on the server, sent as `canMake`; only a grown-up changes it; a grown-up always can). Nothing a child makes is typed: names come from a wheel through the word filter, and the server filters again. What they make stays in the family; sending a game out is a grown-up's act through Create Pro's stamp and the owner's OK, as before. ([0099](0099-one-create-mode-the-picture-maker.md))
- 3 slots per family. Made games stay in the family, in a "Made by us" row. When slots are full, Create says so. ([0056](0056-create-phase1-picture-built.md), [0057](0057-create-screens-phase1.md))
- Only library pieces, existing worlds and first-person games. No drawing and no free text. ([0056](0056-create-phase1-picture-built.md))
- Only three kinds of game exist anywhere in the app: built in, from the family's own server (the Store the owner approves, the family's own drafts), and made in this family's own Create. A game from outside (an emailed file, a copied folder, a file dropped on the PC or in the server's folders, an upload that skipped Create) is refused and never listed, with no warning shown. The family's server stamps every game started in Create and seals every file it keeps; there is no "open a game file". Everything that is not built in runs in the sandbox. ([0090](0090-only-our-own-games.md))
- Dodge games have no score. Each hit takes a tenth of the health bar. An empty bar puts that player out for the round. The round ends on time or when everyone is out. ([0064](0064-dodge-out-when-empty.md))
- Voice commands are paused. No subscription in Phase 1. Publishing to Discover, creator credit and asset submissions wait for Phase 2. ([0057](0057-create-screens-phase1.md), [0056](0056-create-phase1-picture-built.md))

## Home, Play and the store
- Downloaded games update themselves in the background when the app starts and can reach the server. The old copy plays until the new one is checked, never swapped mid-round. Built-in games are never replaced by downloads. ([0081](0081-store-games-update-at-launch.md))
- Home has no logo, no tabs and no accent bar: the top is only the focused game's name, small, top left, with the players icon and number next to it (no blurb, no "Full body"), and Cubo's face (the profile button, smaller) top right. Rows, in this fixed order for every family: the weekly gifts row first while a present is unopened (no title, 0106, 0107), then Play (Play again, then the family's games, latest played first, ending with an All games tile), New for you (two picks from Featured, a game not had or not played first, then Discover), Get moving, Play as a team, Head to head, Wind down (the family's games with that mood, latest played first, then by name; an empty row is left out) and Made by us (made games first, then open "Make a game" slots, three tiles at least, none once the three slots are full; a slot opens the picture maker; shown to kids too unless the profile's "Can make games" is off). The focused row is full size, the others about 70% and dimmed, scrolled off; the next row peeks at the bottom edge; Calmer motion crossfades. Play has no title and nothing is titled big behind the tiles: the other rows have a small title above their tiles. Discover is Home's own page for the app store: the same small top, rows and square covers (a small Get badge), a frosted Home pill top left, the first row "New"; remote, keyboard and controller work as on Home. ([0102](0102-big-lettering-white-with-an-ink-outline.md), [0097](0097-the-calmer-home.md), [0098](0098-fixed-mood-categories.md), [0100](0100-square-tiles-and-pop-outs.md), replaces [0055](0055-play-create-tabs-featured-row.md)'s tabs and [0058](0058-featured-row-last-played-and-owner-slots.md)'s rows on Home)
- Every game has moods from a fixed set (Get moving, Play as a team, Head to head, Wind down), the same for every family and never by the time of day: built-in games declare them, Store games say them in the manifest (the owner can change them when approving), made games get them from their recipe where it maps, and are in those rows and sections as well as in Made by us. The All games page (the Home tile) lists every installed and built-in game by mood, with mood buttons that jump to a section, and Made by us. A lit first tile never covers its row's title, and neither does its pop-out: the title slides right, clear of the pieces, while the tile is lit. ([0098](0098-fixed-mood-categories.md), [0105](0105-the-owner-is-who-is-playing-and-other-tour-fixes.md))
- No Play button: picking the tile starts the game. The screen is never empty: the focused game's painted art fills it (drifting slowly, cross-fading), dimmed so the tiles and the small name stand out. ([0047](0047-home-without-play.md), [0086](0086-home-art-hero-and-launch-sequence.md), [0100](0100-square-tiles-and-pop-outs.md))
- Home's and All games' tiles are square covers (about 290 px at 1080 high, six across on Home, seven on All games) with the game's own title lettering in the art and no label on the tile; the lit tile grows 10% with a white ring. For Pop Party, Rocket Race, Leaf Pile, Keep It Up, Sky Painter and Pterry Flight, pieces of the art step out over the lit tile (a separate, unclipped layer, about 0.25 s); a game without a pop-out just grows; Calmer motion: only the ring. A pop-out is an optional `popout` in a game's cover recipe. ([0100](0100-square-tiles-and-pop-outs.md))
- Picking a game zooms that tile's cover to fill the screen (0.75 s, the Orlis sting as it lands); the rest of Home recedes under a veil (no blur). The full-screen cover (the game's art and its own title, drifting very slowly) is the loading screen until the camera is ready, then it softens into How to play; no title glide. Home's button on the results or pause card shrinks the screen back into the game's tile. ([0095](0095-the-way-into-a-game.md), replaces the launch of [0086](0086-home-art-hero-and-launch-sequence.md))
- The order is zoom, then cover, then camera: the camera and tracker start only after the cover has landed and is painted (two frames), and the cover is held at least 1.2 s. The zoom's clock caps each frame's step so a stall never skips it, the sting is never cancelled, and the cover is the one screen that may freeze (moved by CSS only: a slow drift of transform; no spinner or words). ([0095](0095-the-way-into-a-game.md), [0089](0089-one-orlis-signature.md))
- Cubo's face on Home does a small idle face every 12 to 25 s (none with reduced motion). ([0086](0086-home-art-hero-and-launch-sequence.md))
- Home is driven by remote, keyboard, game controller and mouse only. ([0049](0049-home-is-remote-and-mouse-only.md), [0101](0101-controllers-drive-the-menus.md))
- A game controller (the 8BitDo Micro, any Gamepad-API pad) drives the menus like the remote: D-pad and left stick move, A is OK and B is Back by the button's label (Nintendo-layout pads told by id; unknown = standard; no swap setting), Start pauses a game, Select opens the profile, L and R jump a row on Home and a section on All games. During play only Start and B count. ([0101](0101-controllers-drive-the-menus.md))
- Each game shows a people icon with a number and a "how you play" row (Move, PlayPad, Phones, Sit back), at most three items. A tablet mark sits on tiles that need a PlayPad. ([0052](0052-how-you-play-row.md), [0054](0054-orlis-playpad.md))
- The owner approves every game that reaches the store. Premium games come from vetted developers and are reviewed. ([0008](0008-publishing.md), [0012](0012-two-ways-games-are-made.md))
- No weekly challenges. The weekly gifts (accessories) are built but hidden behind `FLAGS.GIFTS` until Phase 2: no gifts row, no presents, no unwrap; Customise Cubo shows only the colour row. ([0109](0109-gifts-hidden-and-the-move-card-after-go.md), [0106](0106-weekly-gifts-unlock-cubo-accessories.md))
- The gifts' details (the owner, 2026-12-04): up to four items worn at once, one for each spot (head, eyes, neck, back); they show everywhere the child's Cubo is drawn as that child (Home and the profile sheet, How to play, the games' avatars, the results stands, the unwrap and the wardrobe), neck and back items following the torso's lean; glasses sit a bit lower and see-through so the eyes and expressions show; never two presents in one round (a featured game's own present first; the any-game present never in a round of a game that still has its own unopened one). The shell floats the present in at a calm moment (never in How to play, Ready Set GO, the last ten seconds, Finished! or the results, nor over the middle), a reach pops it, else it drifts to a hand; the unwrap follows the results with no words. The server's week picks the three items (two with the featured games, one for any game, preferring what the family has not got); the family's wardrobe is stored with the family and each child's worn items on their profile, kept for offline. Kids do all of it with no reading and no grown-up gate. The weekly challenges (screen, splash, star pill, trophies, results line) and their server endpoint are removed. ([0107](0107-weekly-gifts-the-owners-details.md))

## Menus and the HUD
- "The owner" in the app is the owner playing: the owner-role account's own grown-up profile. A child (or another grown-up) on the owner's PC never sees Discover's Waiting for your OK, the Testing rows in Settings (Tuning, Speed check, Two cameras, Record tracking, Show tracking details, Last round and the rest) or the owner's keys. The owner's smoothness numbers are not on the results screen: Settings > Testing > Last round holds them. ([0105](0105-the-owner-is-who-is-playing-and-other-tour-fixes.md))
- Menus are clean and modern: the two-squares logo and the Outfit font. Games stay painted and keep their own lettering. ([0045](0045-clean-menus-two-squares-outfit.md))
- On every screen but Home, the logo's place is a big Home button. Pause is a card on the left. ([0045](0045-clean-menus-two-squares-outfit.md))
- The Orlis signature (the cubes' hops, the logo on the paper ground, ring, sparks, "Orlis Play" lettering and the launch sting) plays only at power-on; a game launch never shows the logo. ([0095](0095-the-way-into-a-game.md), [0094](0094-signature-on-white.md), [0089](0089-one-orlis-signature.md))
- Every screen and menu transition follows one standard: a page change is one 0.3 s crossfade over the held old page, never through white, black or a grey wash, with nothing moving after it; overlays (sheet, Settings and its sub-pages, wardrobe, pause card, dialogs, toasts) fade in and out in 0.2 s and never cut, one at a time, Back returning to where you came from; blur is always eased; reduced motion and Calmer motion keep the fades. ([0113](0113-one-standard-for-transitions.md))
- Orlis's own short transitions (the signature, the tile zoom and the shrink, the cover's drift, Cubo's demonstration) play whatever Windows' "Animation effects" says; Settings > Screen > Calmer motion (off by default) turns them into crossfades. ([0095](0095-the-way-into-a-game.md))
- The HUD has fixed anchors and docks on the 20 x 11 grid. Games ask by dock, never by cell. ([0034](0034-hud-anchors-and-docks.md))
- The clock is numbers in a thin sun ring, with no pill, top right. Hint words ease away after the start. ([0046](0046-calmer-home-and-hud.md), [0034](0034-hud-anchors-and-docks.md))
- The last ten seconds of a timed round: the clock grows (2.8 x), turns red on a soft white backing and pops each second, with a tick for each second (the last three higher; twice as loud as first built); no spoken countdown. ([0087](0087-last-ten-seconds-and-finished.md), [0088](0088-the-results-stage.md))
- Calm games (the `calm` mood) end gently: the clock stays soft (no growing, red or ticks) and the music winds down; "Finished!" still comes, softly. A Course game hides the countdown and ends at the finish line. ([0104](0104-calm-games-end-gently-and-pterry-flight-explores.md), [0103](0103-a-course-game-type-and-ninja-course.md))
- Every round starts the same way, in every game: How to play (the first round of a game; about 5 s: the cover softened behind, Cubo large in the middle doing the game's first move, the hint as one plain line, the children small along the bottom as avatars copying them, the arms drawn bigger; no name, card or bubble), then Ready... Set... GO! (three rising beeps and a horn). The game's clock, its song and its music start on GO and nobody can score before. Play again skips How to play. ([0095](0095-the-way-into-a-game.md), [0091](0091-the-standard-round-start.md))
- After GO every game shows its first move card, even though How to play just showed the move. ([0109](0109-gifts-hidden-and-the-move-card-after-go.md))
- Ready… Set… GO! stand alone: Cubo, the hint and the avatars fade away completely just before Ready… (0096); Rocket Race keeps How to play up to its own countdown's GO.
- The first move card and hint are not shown again over the opening of play; later ones come in as always. Rocket Race has no Ready, Set, GO!: its own countdown from 10 and "Blast off!" are its GO (its song starts with the countdown). ([0091](0091-the-standard-round-start.md), [0085](0085-cubo-recorded-cues.md))
- Someone who walks in after GO waits for the next round (they are not in the round or on the results); during How to play newcomers are still in; a child already playing who steps out keeps their place. ([0091](0091-the-standard-round-start.md))
- A child keeps one colour for the whole round, everywhere (pill, avatar, hand orbs, pop-ups, confetti, stand, How to play): the crew's colour, frozen at GO and let go at the next round or Home. ([0092](0092-one-consistent-look-across-the-live-games.md))
- Two levels of words in play: hints stay in the small bubble and never cover the action; big moments (`hud().moment`) stamp in the Finished!/GO! lettering at 0.6 x, upper middle, about two seconds, with a short warning sound just before (none where Cubo's recording or a fanfare already says it). ([0092](0092-one-consistent-look-across-the-live-games.md))
- One score pop-up in every game: the points gained as one number ("+9"), in the player's colour, rising and fading; no "x3" (a combo is size and sparkle). ([0092](0092-one-consistent-look-across-the-live-games.md))
- No "!" in a game's name ("Keep It Up", "Rocket Race"); sentences keep theirs. ([0092](0092-one-consistent-look-across-the-live-games.md))
- Songs are -14 LUFS integrated (within 1 LU) with a true peak of at most -1 dBTP; recorded cues are -13 LUFS over the song ducked to half; synthesised effects are in line by class (`tools/loudness.mjs`, `tools/sfx-levels.mjs`). ([0092](0092-one-consistent-look-across-the-live-games.md))
- At 0 the song stops and "Finished!" stamps in with a short fanfare; players can no longer score; the screen holds 2.5 s. A game that hides its clock ends as before. Pop Party pops every balloon left at "Finished!"; it has no bouquet outro (a game's own outro moment, if any, stays under about 3 s). ([0087](0087-last-ten-seconds-and-finished.md), [0088](0088-the-results-stage.md))
- Then the results stage, the same in every game that tallies: the live game blurs behind, a stand rises for each child with their avatar copying them through the camera, the numbers count up over about 4 s as the stands grow (lowest score stops first, ties together), then a spotlight, a crown and "Winner!" ("It's a tie!" with a crown each; "We did it!" on one shared stand for team games; "Great job!" for a child alone), confetti, and Play again and Home about a second later (not selectable before). A grown-up can skip with the remote's Back or OK. Stories keep the plain card. ([0088](0088-the-results-stage.md))
- No name is drawn on the results stage: no name under any stand (two or more, alone, or the team stand), never "Player N". A child is told by their stand's colour. ([0112](0112-results-stands-show-colour-not-names.md), amends [0088](0088-the-results-stage.md))
- Player pills keep a fixed order and show each kid's avatar face with a colour ring. ([0034](0034-hud-anchors-and-docks.md))

## Accounts, kids' data and safety
- An account is required. The first sign-in needs the internet. After that, installed games work offline. ([0007](0007-accounts-and-data.md))
- All profiles live on the owner's server. A profile is only a nickname and a cube avatar look. ([0044](0044-profiles-stay-on-the-server.md))
- No birthday, age, photo, surname or contact details. Only a grown-up's account makes, edits or deletes profiles. Children never sign in. ([0044](0044-profiles-stay-on-the-server.md))
- Deleting a profile, account or family deletes the rows. ([0044](0044-profiles-stay-on-the-server.md))
- Before any public launch, the owner checks children's-privacy rules (for example COPPA) with a lawyer. ([0044](0044-profiles-stay-on-the-server.md))
- Creators use only what is in the kit. The word filter and prompt guard stay. Nothing visually questionable. ([0008](0008-publishing.md), [0013](0013-safety-floor.md))

## Updates and release
- The beta installer is not code-signed. Windows shows a warning; the welcome email tells testers to click More info, then Run anyway. ([0068](0068-beta-installer-not-signed.md))
- Updates inside the app are checked with Orlis's own update signing key. They show no warning. ([0068](0068-beta-installer-not-signed.md))
- Code signing comes back as a decision before any public release. ([0068](0068-beta-installer-not-signed.md))
- Phase 1 builds go only to invited people, with a short beta note shown once before installing. ([0017](0017-closed-distribution.md))
- The iPad and iPhone app, with Apple's developer account, waits for Phase 2. Until then phones use the browser page. ([0018](0018-apple-support-in-phase-2.md), [0019](0019-browser-pads-first.md))

## The beta
- Peekaboo Garden (the phone game) is not in the beta: hidden from Home. ([0072](0072-no-peekaboo-in-the-beta.md))
- The beta starts on **1 February 2027**. That date is the gate; earlier target dates are gone. ([0071](0071-clarifications-dates-pads-edge-testers.md), [0053](0053-two-phases.md))
- Two testing families install Orlis Play on their own Windows PCs and join the owner's server over the internet with today's sign-in and approval. ([0053](0053-two-phases.md))
- No new setup flow is built. The owner helps in person or by phone, with a one-page guide. The setup spec waits for Phase 2. ([0053](0053-two-phases.md))
- The owner's home trial measures three things first: frame rate with both webcams, delay from movement to screen, and whether the bands hold in living-room light. ([0067](0067-keep-the-stack-native-tracker-only-with-evidence.md))

## Open
- Money: how Orlis earns, any subscription, any in-game currency. Decide after Phase 1. ([0010](0010-money.md))
- Watches as controllers are shelved. Revisit only if four-person testing shows identity problems. ([0009](0009-watches.md))
- A native tracking helper, a camera bar and infrared bands wait for evidence from the home trial and the beta. ([0067](0067-keep-the-stack-native-tracker-only-with-evidence.md), [0066](0066-no-box-two-webcams-and-bands.md))
- No record is Proposed right now.

## Open questions
- **For later:** how Orlis is distributed and protected after the beta. 0017's "sold kit with signed packages" was written for a box, and 0066 has no box.
- **Technical:** can a made game mix kinds? 0064 says games that mix Dodge with other kinds keep points; 0060 says one kind per game.
- **Technical:** how to pause during camera play. 0034 left it open, and 0045 describes the pause card but not how it is opened.

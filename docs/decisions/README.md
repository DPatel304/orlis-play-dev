# Decision records

One short file per decision. They are the authoritative record of what Orlis has decided, and why.

**Authority order when documents disagree:** tests and code (for what is built), then these records, then
`ARCHITECTURE.md`, then `VISION.md`, then `BACKLOG.md` (ideas and to-dos).

**Statuses:** *Accepted* (decided), *Proposed* (the assistant's recommendation, waiting for the owner), *Open* (a question
with options, not decided), *Superseded by NNNN* (replaced; kept, never deleted).

**To add one:** copy the shape below, take the next number, and add it to the index. To change a decision, write a new record
that supersedes the old one.

```
# NNNN: Title
Status: Accepted | Proposed | Open | Superseded by NNNN
Date: YYYY-MM-DD
## Context      (what forced the decision)
## Decision     (what we do)
## Consequences (what it costs, what it enables)
## Replaces     (earlier decisions or backlog sections, if any)
```

## Index
| # | Decision | Status |
|---|---|---|
| 0001 | The phases: family beta first, then a sold dev kit | Accepted |
| 0002 | The platform runs on any operating system (web stack); Windows first | Accepted |
| 0003 | The Orlis Box: a ready-made console, eventually | Superseded by 0066 |
| 0004 | Seats: up to 8 players, up to 4 tracked, any mix of devices | Accepted |
| 0005 | A session is hosted by any one device; the Box by default | Accepted |
| 0006 | Pairing: automatic discovery on the home network, a confirmation code the first time | Accepted |
| 0007 | Accounts and data: sign in once online; offline after; kid data on the owner's server | Accepted (beta sign-in via the owner's server) |
| 0008 | Publishing and guardrails | Accepted |
| 0009 | Watches as controllers | Shelved |
| 0010 | How Orlis makes money | Open (deferred to after Phase 1) |
| 0011 | Children's profiles stay in the house | Replaced by 0044 (camera pictures still never leave the device) |
| 0012 | Two ways games are made: Create and premium | Accepted |
| 0013 | A safety floor for every game; age fit is separate | Accepted |
| 0014 | No online play | Accepted |
| 0015 | The first 3D game is Peekaboo Garden | Accepted |
| 0016 | An Android app first, for Phase 1 | Accepted |
| 0017 | Phase 1 is a closed beta; in Phase 2 the platform is sold only as a kit | Accepted (beta note approved) |
| 0018 | Apple support is deferred to Phase 2 | Accepted |
| 0019 | Phase 1 pads are a browser page; a native app follows if time allows | Accepted |
| 0020 | The stage is built; existing flat games are not migrated yet | Superseded by 0029 |
| 0023 | The Orlis Box draws 2D only; 3D lives on the pads | Superseded by 0029 |
| 0021 | The games roadmap (six core, three added) | Accepted as roadmap; Phase 1 scope superseded by 0022 |
| 0022 | Phase 1 ships one perfected game and a finished platform | Accepted (gate confirmed, hand mode added) |
| 0024 | Phase 1 also ships one perfected 3D game, on the Box and pads with no camera | Superseded by 0025 |
| 0025 | Phase 1 is 2D only; 3D is private experiments for now | Superseded by 0026 |
| 0026 | Phase 1 has two games: Pop Party, and one 3D game for the TV and an Android tablet | Accepted; Peekaboo Garden (one hider phone, camera seekers); target late May 2027 |
| 0027 | The pad link: a small local hub in Orlis Play; the game host is its client (spec: `docs/specs/pad-protocol.md`) | Accepted |
| 0028 | Sessions and seats in code; kid profiles move to the Box | Accepted (join code replaced, see 0032; Pop Party phones dropped, see 0043; profiles stay on the server, see 0044) |
| 0029 | Drawing: flat games on the 2D painter, 3D games on three.js on the TV and pads (supersedes 0020 and 0023) | Accepted (the 2D painter part stands again: 0036 superseded by 0038) |
| 0030 | Phase 1 pads are the testers' own phones, with a minimum (replaces 0026's "Android tablet") | Accepted: minimum iPhone 15 or equivalent |
| 0031 | How Peekaboo Garden is built | Accepted |
| 0032 | Joining without typing: tap the three pictures shown on the TV | Accepted |
| 0033 | Phase 1's 3D game is a trial: consistent and smooth, gameplay may be unfinished | Accepted |
| 0034 | The HUD: fixed anchors and flexible docks on the 20 x 11 grid | Accepted |
| 0035 | The Orlis look: cozy, playful, handmade paper, for every kind of game | Accepted in part; material and edge set by 0038 |
| 0036 | The look is toon-shaded 3D, drawn flat for 2D games | Superseded by 0038 |
| 0037 | Pop Party stays painted for Phase 1; the toon look is tested fairly before it is final | Accepted |
| 0038 | Two looks, one family: painted 2D for 2D games, a painted-style 3D sibling for 3D games | Accepted in part; the 3D look is set by 0074 |
| 0039 | 2.5D: 3D games move like a paper stage (guided camera, flipping painted characters); true 3D later; the FPS is the owner's own store game | Accepted in part; Run games are real 3D (0074) |
| 0040 | The master palette: one named list of colours for 2D and 2.5D; games use names, never raw codes | Accepted |
| 0041 | Style rules: one base colour per object, shade and highlight by rule; gradients only in backgrounds; chunky shapes for 3D | Accepted |
| 0042 | One character, many kids: every avatar is the same cube character; colour, face, topper, outfit, one extra | Accepted |
| 0043 | Pop Party stays camera-only (replaces the Pop Party line of 0028) | Accepted |
| 0044 | Everyone's profiles stay on the owner's server (nickname and avatar only; replaces 0011 and the profiles line of 0028) | Accepted |
| 0045 | Clean menus: two squares logo, Outfit, one-page home; games keep their own lettering (replaces the kit's menu font, paper menus and Cubo-head mark) | Accepted (the intro's look and sound replaced by 0089) |
| 0046 | A calmer home and HUD: the picture on the right, no hero title, players as an icon, the clock top right without a pill, hint words go after the start (replaces parts of 0045 and 0034) | Accepted (the hero parts replaced by 0086; the clock's last ten seconds amended by 0087) |
| 0047 | Home without a Play button (pick the tile); players drawn as one or two figures; the description wraps on the left (replaces 0045's Play and 0046's players number) | Accepted (the description's place replaced by 0086) |
| 0048 | Home: up to four player figures in a row (front one left, white); no "Your games" label; a smaller logo (replaces 0047's two-figure look) | Accepted |
| 0049 | Home is remote, keyboard and mouse only; no hand mode, no camera on home (replaces 0045's hand-mode line and the 2026-11-23 hand dot) | Accepted; a game controller counts as a remote (0101); the camera is in standby on Home (0201) |
| 0050 | The intro sound is "soft bloom" (a warm chord, a soft landing note, two sparkles for the name); no wink ding; the name comes in at 1.6 s | Superseded by 0089 |
| 0051 | Weekly challenges: shown by themselves only once a new week; the star pill glows for news; progress and stars on the results screen; a bolder, animated screen with sounds | Superseded by 0106 |
| 0052 | Home: players as an icon and a number; a "how you play" row (Move, Tablet, Phones, Sit back); the tablet icon is a tablet in a controller grip; a tablet mark on tiles (replaces 0048's figures) | Accepted |
| 0053 | Two phases: a small PC beta with two families now (today's sign-in, a one-page guide, no new setup flow); Orlis as a box later (setup on the phone, an online service) | Accepted; its "sold as a box" line replaced by 0066 |
| 0054 | The controller is the "Orlis PlayPad" ("PlayPad" on screen); two-tone icon with a see-through screen; people icon A (replaces 0052's "Tablet" label and icon) | Accepted |
| 0055 | Top tabs Play and Create; Play opens with a Featured row (three featured games, then a Discover tile to the store page); Discover is its own page (replaces 0045's one page with no tabs) | Accepted; its Featured rule replaced by 0058 |
| 0056 | Create in Phase 1 is picture-built with no AI: six steps with a live preview, simple voice commands, 3 slots per family, a "Made by us" row; AI, publishing and Create Pro wait | Accepted |
| 0057 | Create screens for Phase 1: kids can create; live game on the left; Rules skippable; no Surprise me; "Your slots are full"; voice commands paused; no subscription yet | Accepted |
| 0058 | Featured opens with the last game played ("Play again"), then the owner's three numbered slots (any game; Play if owned, Get if not), then Discover; Home opens on Featured with "My library" peeking below (replaces 0055's "not yet on this PC" rule) | Accepted (amended by 0086) |
| 0059 | Create: start screen is the Make a game banner; steps Where, What, Your move, Rules, Name; up to five things, each with a job (collect, dodge, keep up, stack); real move cards; goofier 3-5 word names (replaces 0056/0057's How it plays step and one thing per game) | Accepted; its screens replaced by 0060, its Dodge rule by 0063 |
| 0060 | Create is "Cubo's Create": motion steps guided by Cubo (Where, the game: collect/dodge/keep up/stack, What on a turning wheel, wide Rules sliders, Name wheel, play); one kind per game; no move step; first player builds; remote as backup | Accepted |
| 0061 | Cubo's Create controls: reach-and-hold and arms-up only, targets in the chest-to-head comfort zone around the player, Where carousel with peeks, a row of game cards, a touch-any parade for things, "higher hand = more" for rules, countdown (replaces 0060's wheel, sliders and 2x2 cards) | Accepted |
| 0062 | Players' hands are glow orbs everywhere, smoothed, with a trail on fast moves, impact bursts, pull toward targets (drawing only), hover glow and a whoosh | Accepted |
| 0063 | Dodge games made in Create: no points; each player has a health bar that goes down on a hit, empties to a short dizzy spell (never out), things drift toward people (replaces 0059's Dodge rule) | Superseded by 0064 |
| 0064 | Dodge (made in Create): a hit takes a tenth of the health bar; an empty bar puts that player out for the round; the round ends on time or when everyone is out; no score (replaces 0063) | Accepted |
| 0065 | Weekly challenges: no "minutes moving together" challenge (three about games played); games made in Create never count | Superseded by 0106 |
| 0066 | No box to buy: Orlis runs on the family's Windows PC (HDMI or in-home streaming to the TV); one webcam always works (free); two identical webcams + coloured silicone bands recommended; every add-on optional and found automatically; Orlis sells its own bands, recommends the rest; a camera bar only later (supersedes 0003) | Accepted |
| 0067 | Keep the software stack (Tauri/WebView2, JavaScript games, MediaPipe in the app, Node + SQLite, sealed packages); drawing fixed in our code; a native tracking helper only if the home trial shows two webcams struggle | Accepted |
| 0068 | The beta installer is not code-signed; the welcome email shows testers past the Windows warning (update signing key unchanged) | Accepted |
| 0069 | Colours are bright and clean ("Nintendo"), as bright as Pop Party; no dusty, beige scenery; runners boldest, one obstacle accent far from player and catchable colours (Tiny Dash first) | Accepted |
| 0070 | Games are 3-minute rounds paced for 3-year-olds in layers: actions every 3-5 s, a surprise every 10-15 s, a zone every 25-35 s, a new move at most every 30-45 s (max 3 + the main one), two ~20 s rests, no dead air over 3 s, finale and celebration; every game planned as a Game Brief (docs/game-recipe.md) | Accepted |
| 0071 | Clarifications: the beta on 1 Feb 2027 is the gate (earlier dates gone); phone pads on any phone browser (0018's Android-only gone); avatars wear the cream paper edge, library pieces the ink edge; the testers are 0053's two families | Accepted |
| 0072 | Peekaboo Garden (phones) is not in the beta: hidden from Home and the featurable list; code kept | Accepted |
| 0073 | Phase 1 players are four band colours (blue, green, yellow, pink); no hair; the avatar maker waits for Phase 2 (four crew looks); runners from behind show no hands | Accepted in part; no accessories (0075) |
| 0074 | Two kits: the 2D kit and a soft, cute 3D kit (style D); each game uses one; palette, character, HUD and effects shared | Accepted; Phase 1 was 2D only (0076) until 0135 |
| 0075 | Phase 1 players wear no accessories (told apart by colour alone); the 3D face has no cheeks; customising waits for Phase 2 | Accepted in part (accessories: 0106) |
| 0076 | Phase 1 is 2D only (3D kit, Tiny Dash and the look-off paused); an asset library on the management page where the owner keeps the few assets new games reuse | Accepted; its "Phase 1 is 2D only" superseded by 0135 (the asset library stands) |
| 0077 | Colourable assets are one asset per shape, in the four band colours only (blue, green, yellow, pink); games' catchables decided per game | Accepted in part; colours for things set by 0078 |
| 0078 | Player colours are for players only; colourable things use three object colours far from them: purple, orange, teal | Accepted |
| 0079 | Short rounds of 60-120 s are allowed (no rests, 15 s warm-up, 15 s finale); Pop Party is 90 s | Accepted |
| 0080 | One song per game in one Orlis sound (kids pop-rock, solo female singer, simple repeatable lyrics); songs and singing only, no spoken cues or cheers; made with ElevenLabs Music | Accepted |
| 0081 | Downloaded games update themselves in the background when the app starts (old copy kept until the new one is checked; never mid-round; built-ins never replaced) | Accepted; amended by 0187 (the games feed's newer copy of a built-in game may play in its place) |
| 0082 | The computer's voice (text-to-speech) is never used anywhere in Orlis, store games included; only recorded audio may speak | Accepted |
| 0083 | Pop Party shows a numbered score (supersedes 0034's faces-only row); stepping off camera never stops a game, the face just goes grey | Accepted in part; the numbered score superseded by 0088 |
| 0084 | A game may have its own sound (amends 0080); Rocket Race's is an arcade breakbeat at 140 bpm with a high, cheerful male tenor | Accepted |
| 0085 | Cubo may speak short recorded cues over a song (amends 0080): Rocket Race's countdown from 10 and FREEZE! | Accepted |
| 0086 | Home with the game's art as the hero (big name, balanced blurb, Featured never thin, whole library, Cubo's idle faces) and the launch sequence (two cubes hop into the logo on the Orlis sting; replaces parts of 0046, 0047 and 0045's loading screen; amends 0058) | Accepted; its launch replaced by 0095 |
| 0087 | The last ten seconds (the clock grows, turns red, pops, a tick a second) and "Finished!" (song stops, balloons pop, 2.5 s hold, outro, results fade in): one shared ending for every timed game (amends 0046) | Accepted; amended by 0088 (clock 2.8 x, louder ticks and horn, no Pop Party bouquet) |
| 0088 | The results stage: no per-player numbers in play (faces only); after Finished! the game blurs and stands rise with live avatars, numbers count up as the stands grow, a spotlight and crown with "Winner!" ("It's a tie!", "We did it!", "Great job!"), then Play again and Home; no Pop Party bouquet (supersedes 0083's numbered score; amends 0087 and 0051) | Accepted; amended by 0195 (brighter, awards, Next, hands up) |
| 0089 | One Orlis signature: the power-on intro is the game-launch sequence (dark ground, cubes hop into the logo on the launch sting); a launch goes logo, then card, then camera; the clock caps its step so a stall never skips it; the sting is never cancelled; the card is the freeze screen, moved by CSS only (replaces 0045's intro and 0050; amends 0086's order) | Accepted; the launch part replaced by 0095 (the signature stays at power-on) |
| 0090 | Only built-in, Store-approved and home-made games; anything from outside (an emailed file, a copied folder, a dropped file, an upload that skipped Create) is refused and never listed; provenance by stamps and seals made with a secret the family's server holds | Accepted |
| 0091 | The standard start of every round: How to play (first round: the game's name, move card, hint and the children as avatars copying them, arms bigger), then Ready... Set... GO! (play again skips How to play); the game's clock, song and music start on GO and nobody can score before; Rocket Race's countdown is its GO; a child who walks in after GO waits for the next round (amends 0046 and 0086) | Accepted; its How to play layout replaced by 0095 (Cubo shows you) |
| 0092 | The live games are consistent: one colour for each child for a round; big moments (Finished!-style lettering, smaller, with a warning sound) apart from hints; one score pop-up (the points as one number, the player's colour); no "!" in game names; songs at -14 LUFS with a true peak of at most -1 dBTP, cues over a ducked song, effects in line (amends 0046, 0080, 0085, 0087, 0091) | Accepted |
| 0093 | Sky Painter: every picture is hidden under three see-through layers (opaque, about 2/3, about 2/5; the picture shows faintly through them); a mostly-worn layer melts away with a soft whoosh and sparkle burst (no words); the tough patches and falling clumps are gone, scrubbed bits are soft puffs and sparkles; difficulty tuned with the rig (about 2 pictures a round for a family of two or three) | Accepted |
| 0094 | The Orlis signature on a white ground (paper; ink lettering with "Play" in the gradient, soft violet ring, lighter glow); motion and sting unchanged (amends 0089) | Accepted; for power-on only (0095) |
| 0095 | The way into a game and back: the tile zooms to the screen (0.75 s, the sting as it lands), the full-screen cover is the loading screen and softens into How to play (no title glide), How to play is "Cubo shows you" (Cubo doing the first move, one plain line, the children small along the bottom), Home shrinks the screen back into the tile; the signature plays only at power-on; Orlis's own transitions ignore the OS motion setting, and Settings > Calmer motion makes them crossfades (supersedes 0089's and 0086's launch, amends 0091's How to play layout and 0094) | Accepted |
| 0096 | Ready… Set… GO! stand alone: How to play (Cubo, the hint, the avatars) fades away completely just before Ready… (amends 0095) | Accepted |
| 0097 | The calmer Home: no logo, tabs or accent bar; Cubo's face smaller; rows Play / New for you / Create (made games first, then open slots; grown-ups only); the focused row big, the others small and mostly off screen; Home scrolls (amends 0086, 0055, 0057, 0058) | Accepted (its "a child has no Create row" superseded by 0099) |
| 0098 | Fixed mood categories (Get moving, Play as a team, Head to head, Wind down), the same every time and for every family: Home rows Play / New for you / the four moods / Made by us (last; open slots for kids too unless "Can make games" is off); an All games page with mood buttons; moods on every game, set by makers and adjustable by the owner at approval (amends 0097, 0057) | Accepted |
| 0099 | One create mode, the picture maker, for everyone: children too (no typing, Orlis's own pieces, names from a wheel through the word filter, results stay in the family); a parent switch "Can make games" on each child's profile; Create Pro (with the Creator app mode) and Request a game hidden behind flags (supersedes 0097's no Create row for children; amends 0056, 0057) | Accepted |
| 0100 | Square tiles (about 290 px, six across) with the name in the art and no label; pop-outs for the six live games on the lit tile (a separate layer, 0.25 s, optional `popout` in a game's cover recipe; none under Calmer motion); a minimal top (the name small with the players icon and number next to it; no blurb, no "Full body"); no title on the Play row and no big titles behind the tiles; the focused game's art full screen, dimmed; All games on the same square covers (amends 0086, 0097, 0098) | Accepted |
| 0101 | Game controllers drive the menus like the remote (the standard Gamepad API, no setup): D-pad and left stick move with key repeat, A OK and B Back by the button's label (Nintendo-layout pads such as the 8BitDo Micro and Switch Pro told by id; unknown = standard), Start pauses a game, Select opens the profile, L and R jump a row on Home and a section on All games; in play only Start and B count; no swap setting (amends 0049) | Accepted |
| 0102 | All big lettering is white with an ink outline (Ready, Set, GO!, Finished!, Winner!, the big moments, and Orlis's own words such as Paused and Still there?; one shared canvas lettering and one CSS class `.orlis-word`; supersedes only the yellow of 0087, 0091, 0092); Discover is built on Home's rows and square tiles with a small Get badge and a Home pill, its first row "New"; the Create landing in the Home look; the pause card blurs the game and hides its HUD | Accepted |
| 0103 | A new game type, Course: a fixed side-on obstacle course in the 2D kit, raced against your own ghost (each profile's best run); no fail, mastery by time (speed capped, a stopped child keeps walking); the round ends at the finish line (no countdown, 0087 amended for the type) and the fastest wins (0088 amended); first game Ninja Course, the backyard (run, jump, duck, climb) | Superseded by 0265 |
| 0104 | Calm games end gently: no red clock or ticks, the music winds down (amends 0087 for the `calm` mood); Pterry Flight becomes cozy exploring: a together result, fewer and smaller overlays, about eight different dinosaurs that react, a living world, finds drawn from a pool of about 20 with rare ones, wings that follow the arms; no Dino Journal (amends 0088 for Pterry Flight) | Accepted |
| 0105 | The owner's things are for the owner playing (not a child on the owner's PC: Waiting for your OK, the tracking and testing rows); the smoothness line leaves the results screen for Settings > Last round; made games are in their mood rows; titles slide clear of pop-outs; a soft backing under the last-ten-seconds clock; the packaged Pop Party loads (amends 0055, 0087, 0098, 0100) | Accepted |
| 0106 | Weekly gifts replace weekly challenges: three wrapped accessories a week on Home (silhouettes, on featured games' covers), popped in a round of that game (shell-drawn; drifts to a hand if missed; the third opens from any game), unwrapped after the results; accessories only, never in a band colour; a shared family wardrobe; missed gifts come back; Customise Cubo returns (supersedes 0051, 0065; 0075 and 0073 in part) | Accepted |
| 0107 | Weekly gifts, the owner's details: up to four items at once (one for head, eyes, neck, back); shown everywhere the child's Cubo is drawn; glasses sit lower and see-through so the eyes show; never two presents in a round (a game's own present first, the any-game one only in a game with none of its own); how it was built (server week and family wardrobe, the shell's present, the unwrap, Customise Cubo; the challenges and their server table removed) (details 0106) | Accepted |
| 0108 | Each child picks Cubo's colour from five (blue, green, yellow, pink, purple; red failed delta E); in a round the profile chosen in Who's playing? keeps its colour and the others take the nearest free one; purple leaves the object colours (orange, teal and a new object-only colour) (amends 0073, 0078, 0092) | Accepted |
| 0109 | The weekly gifts are hidden behind `FLAGS.GIFTS` (off) until Phase 2: no row, no present, no unwrap, the wardrobe shows only colours (code kept); every game shows its first move card after GO even though How to play just showed it (amends 0106, 0107, 0091, 0095) | Accepted; amended by 0233 (the move card) |
| 0110 | Pop Party has no purple balloons (purple is a player colour, 0108); Ninja Course draws no hand dots (nothing is touched) (amends 0078, 0062) | Accepted |
| 0111 | Balloons and blocks get their variety from patterns; scarlet `#ff1a1a` joins the object colours (orange, teal, cocoa, scarlet); Pop Party balloons are the glossy balloon with white patterns in those four, the giant and rainbow too; Stack It High blocks follow (amends 0078, 0110) | Accepted |
| 0112 | The results stands show colour, not names: no name under any stand (two or more, alone, or the team stand); a child is told by their stand's colour (amends 0088) | Accepted |
| 0113 | One standard for every screen and menu transition: pages crossfade over the held old page in 0.3 s, overlays fade in and out in 0.2 s and never cut, one overlay at a time with Back returning, blur always eased, reduced motion and Calmer motion keep the fades; two durations in one place | Accepted |
| 0114 | Made games get a round shape (warm-up, an announced surprise at the half, a busier finale; no songs of their own), face pills and a hint line like the built-in games; Cubo's Create screens are TV-sized and alike, the arms chip names the next step, slots full said once with a Slots full tile on Home (amends 0060, 0057) | Accepted |
| 0115 | Every game is a 90-second round: built-in, LABS and made in Create, all on 0079's short-round layers; made games have no length to pick and get a surprise at 35 s and 55 s and a busier last 15 s (supersedes the round length of 0070 and 0079, amends 0114) | Accepted |
| 0116 | The rules for making a new game: original ideas only, no new song unless the owner asks, body tracking only (no finger or hand-shape detection); a game gets a record only when it settles something beyond itself; one guide, the `new-orlis-game` skill | Accepted |
| 0117 | One standard way into and out of every game: whatever is on screen fades (0.3 s) to the Orlis backdrop (a soft Orlis wash and the logo), How to play and Ready Set GO! happen on it, it fades into the game after GO; leaving fades to it and on to the next screen; no game is previewed, no zoom or shrink (replaces 0095's zoom, cover and shrink) | Accepted; amended by 0193 (not after the song picker); amended by 0228 (no logo screen: straight fades) |
| 0118 | On GO the Orlis backdrop fades into the game over 0.7 s on a gentle curve, instead of the 0.3 s page fade (amends 0117) | Accepted |
| 0119 | Four test games leave LABS: Peekaboo Garden's 3D test, Look-off and Colour It In are removed; Phone stick stays only as the pad tests' fixture, in no list; the 3D kit stays (amends 0074, 0076) | Accepted |
| 0120 | Keep It Up has no caption before the giant ball or the ball rain; every game's results count-up is soft rising pentatonic plinks instead of a noise drumroll (amends 0088, 0092) | Accepted |
| 0121 | A new game type, Scroll: a gentle vertical scroller in the 2D kit; each child's flyer follows where they stand (free, may cross) and fires stars by itself; stars pop balloons and cheer clouds up, soft drops only bounce; arms up fires a Super Star charged by your own landed stars (2-3 a round); the boss is cheered up by one shared bar that always fills; own scores; first game Twinkle Sky (LABS; replaced by Paint Plane, 0124) | Accepted |
| 0122 | Lost Alien Ship has no clock: its rooms open when solved, hints and help come by themselves so nothing gets stuck, and it ends after the lift-off (an exception to 0115 for this game only); shared wires, plain jumps, one team lean | Accepted |
| 0123 | Treasure Trail: one way finds the treasure, the other ways end somewhere silly and send the family back to the beach for a quick retry from the beginning; the treasure is shuffled each game, clues never grow; no clock, it ends when the treasure is found (amends 0070, 0115 for this game only) | Superseded by 0137 |
| 0124 | Paint Plane replaces Twinkle Sky as the Scroll type's game: paint brings back a grey town's real colours (a ring of the painter's colour shows whose); planes half size and low on the screen (`spec.pod`); four places in a round (town, park, farm, fairground); ground things stay painted and slide on; the Big Balloon is the boss | Accepted |
| 0125 | Snowman Rescue is a turn-based board game with no clock (jump to roll, lean to choose); the snowman may melt at noon and a fresh try starts, two sun faces fewer each time so every family finishes (amends 0070, 0115 for this game only) | Accepted |
| 0126 | Paint Plane paints the gloom, not the ground: everything flying is grey gloom to paint (it bursts into colour and floats off) or a gift; the ground brightens as the gloom is cleared; smaller paint drops; few words; the Big Balloon floats away after it wakes; a 3:00 level with no clock (amends 0124, and 0115 for this game only) | Accepted |
| 0127 | Ninja Course may teach five moves in one round (jump, duck, arms out on a beam, arms up for a vine, climb; 12 s apart: an exception to 0070's new-move rule, read by the pacing checker only with its decision and reason); a Course game is one picture every runner shares (replaces 0103's stacked lanes): zoomed out 2x, the camera on the pack, a breeze carries anyone far behind (never kept as a best); new detector arms-out | Superseded by 0265 |
| 0128 | Paint Plane steers by leaning (tracking/lean.js): a lean glides the plane, upright it stays, a step alone does not steer; the Scroll type gains `steer: 'lean'` (amends 0121 point 2 for this game) | Accepted |
| 0129 | Big Swing has no clock: three swings a turn, three turns each, the longest hit in metres wins; a ball not hit is a swing used; a raised camera that follows each hit to where it lands, Lobbo's wind-up, one caption ("Home run!") (an exception to 0115 for this game only) | Accepted |
| 0130 | The bright 3D look: full-strength colours (no pastel wash), soft palette names swapped for strong ones (`STRONG`/`strong()` in kit3d/look.js), more sun and less flat fill light; for every 3D game (amends 0074's pastels) | Accepted |
| 0131 | The 3D polish kit (kit3d/polish.js): neutral tone mapping and a gentle grade, a sky light made from the game's sky colours, bloom on the brightest things, 4x multisampling, the picture at the TV's own pixels, sky-coloured fog; POLISH_TIERS step it down on a slow PC; Tumble Town and Pterry Flight, and every new 3D game (amends 0074's no post-processing) | Accepted |
| 0132 | Paint Plane's gloom fires back: grey blobs aimed at the nearest plane from 0:15; a plane shot or flying into grey gloom pops into confetti and is back 2 s later with everything kept (an exception to the soft-bump rule for this game); the Scroll type gains `fireBack` and `knockOut` | Accepted |
| 0133 | Paint Plane becomes the desk set, level 1: coloured pencils over an adventure map in line art that never changes colour; all erasers (mini, eraser, chunky, golden); the Big Eraser halfway boss (`kinds[k].hold`); the Eraser King; crayon star and rainbow drop gifts (amends 0124, 0126) | Accepted |
| 0134 | Paint Plane: painted erasers pop and vanish; erasers weave (`kinds[k].move`: swoop, zig, loop, strafe, dive); one stacking power-up (`power`: faster, faster still, three shots; gold pips; kept all round) (amends 0133) | Accepted |
| 0135 | 3D games may go on Home once the owner promotes them; Phase 1 is no longer 2D only; one kit per game, the bright look and the polish kit, a no-WebGL fallback; the asset library stands (replaces 0076's 2D-only part) | Accepted |
| 0136 | Rapid Riders and Pterry Flight in 3D leave LABS for Home; the 3D Pterry Flight takes the painted one's id (`ptero-flight`) and name; the painted game stays only as its no-WebGL picture | Accepted |
| 0137 | Pip's Way Home replaces Treasure Trail in LABS: a story of about five minutes with four forks (lean or jump to pick), every way leads home, wrong igloos are friendly surprises, no clock; the narrator is on-screen text until recordings are chosen (supersedes 0123) | Accepted |
| 0138 | Paint Plane has three lives each (`spec.lives`): the third pop and that pencil is out for the round; when all are out the round ends with the shell's Finished! and results; gentler fire back and touching (an exception to "nobody is out"; amends 0132) | Accepted |
| 0139 | Changes land on main by pull request: tests gate every change and passing PRs merge themselves; big or risky ones (shared systems, Home games, removals) wait for the owner's OK; a `stable` tag marks the last build played on the TV (how-to: `docs/branching.md`) | Accepted |
| 0140 | Games live apart from the platform: one repo with a folder per game, one public kit that every game (ours and outside creators') is built against, and the app and server run games built for older kits back to `MIN_KIT` | Accepted |
| 0141 | The owner's OK is paused: every PR lands on green tests; Owner OK always passes and only lists big or risky changes for information; the `stable` tag stays for rollback (amends 0139) | Accepted |
| 0142 | Shorter waits between turns: Big Swing with three or four batting has turns of two balls (three turns), shorter pauses and practice swings on the bench; Tumble Town with two or more has quicker walks, a sooner hand-over and everybody jumps in the crash (amends 0129) | Accepted |
| 0143 | Peekaboo Garden is removed: its code, tablet program, tests, specs and pictures are deleted; the pad system stays (amends 0072) | Accepted |
| 0144 | A theme is a family of pieces for every view (side-on, top-down, 2.5D, 3D); a 2D game may change between side-on and top-down mid-game, never between 2D and 3D; the 3D kit may show painted pictures a game hands in, on cards (amends 0074) | Accepted |
| 0145 | Castle Defense and Cubion's Long Way Home are removed: their code, the Story Player, tests, covers and pictures are deleted; Cubo and shared systems stay | Accepted |
| 0146 | Themes are painted first: backgrounds are very simple, built from layers of shared painted pieces (not one picture per game); scenery is painted pieces wherever they can do the job, in 2D and 3D (pictures on simple shapes in 3D); code draws only what moves or carries the play, plus the fallback; each before/after lists what is still code-drawn | Accepted |
| 0147 | The theme starter: a new game names a theme and a camera view (`startTheme` in 2D, `startTheme3D` in 3D) and gets its background, palette and pieces; new games use existing pieces only, and new art is made only when the owner explicitly asks | Accepted |
| 0148 | Home dresses up for the season: the real season by default (or one held, or off) in Settings; the season's land, a header bar with a seasonal edge, the featured game in a framed window, Cubo big in a seasonal outfit, tiles and a drifting flair dressed for it; Discover stays plain | Superseded by 0149 |
| 0149 | Home sits on the season's land: today's Home unchanged, with the season's painted land as the backdrop (or the game's art when off); replaces 0148's busy dressing | Accepted |
| 0150 | A bento row on the seasonal Home: under Play, while a season is on, wide tiles for the season's games (they lead All games), All games, gifts to open and Make a game; off keeps the plain Home | Accepted |
| 0151 | A game's code in its own folder, its art shared through the kit: shared art lives once outside any game's folder and is never copied into one | Accepted |
| 0152 | Blender-made models for 3D scenery, a trial on Pterry Flight: scripted headless, shapes only coloured by palette names, loaded as model slots with the code model as the fallback | Superseded by 0153 |
| 0153 | Blender for 3D games and for things that move a lot (in 2D too); painted pictures with gentle motion, pose swaps or cut-out parts for everything else in 2D; backdrops and UI not redone | Accepted |
| 0154 | The beta starts on Sunday 1 March 2027 (replaces 0071's 1 February): Home, Spring and Summer finished, two 2D and two 3D games in each; a release branch before the release candidate | Accepted |
| 0155 | For the beta, one 3D sandbox level each for Spring and Summer (proofs that 3D belongs in the theme, in LABS) instead of two 3D games in each; amends 0154 | Accepted |
| 0156 | Home is a full-screen bento box while a season is on (Play again big, featured, Surprise me, more games, Make a game), with Cubo, and the rows by mood below it; amends 0149, replaces 0150 while a season is on | Accepted |
| 0157 | A base set every theme shares (sky, creatures, things to catch, buildings, water; by kind), and theme sets that add only what makes the place; a theme may swap, remove or tint a base piece | Accepted |
| 0158 | Every new asset is painted in 2D first (ComfyUI, the owner picks); its 3D model is then made in Blender to match the picked painting; amends 0153 for things that move a lot | Accepted |
| 0159 | The move card sits on the left side, in the middle (1,4,3,3), in every game and for any number of players; amends 0034 | Accepted |
| 0160 | Glow Beats plays on Outer World at night (painted hills dimmed in code); Neon Night is retired and its song is Outer World's; the glow pad moves into the 2D kit | Accepted |
| 0161 | One painted look: things kids touch pop (a soft glow and shadow, richer colours), scenery and busy scenes stay calm, painted pieces have no ink edge or face; amends 0041 | Accepted |
| 0162 | The goal bar stands up on the right side, in the middle (19,3,1,5), plain (no stars), a game's own kind where it makes sense (Rapid Riders' raft); hint words to the top row; amends 0034 | Accepted |
| 0163 | The Base and Spring look is signed off: the final look new games build on; the look sheets are the reference; Spring keeps the one tree | Accepted |
| 0170 | The Summer look is signed off: final, in the Base and Spring look; one ball everywhere (the painted toy ball); Summer has its own side-on pieces and a top-down set | Accepted |
| 0171 | A game can open games: `opensGames`, `inst.next`, results back to the board, "Back to the board" (Cubo's Board Game) | Accepted |
| 0172 | Every Cubo wears the accessories: a 3D model for each item, and Ninja Course's Cubo | Accepted |
| 0173 | Cubo's closet: Left from the bento box picks Cubo; the box turns into his closet (phase 1: colours) | Accepted |
| 0174 | Home's and All games' tiles show each cover close up on its hero | Accepted |
| 0175 | Hats in Cubo's closet: no hat and all fourteen hats, every family's (the server allows them without the gift; amends 0109) | Accepted |
| 0176 | Big Swing, Apple Catch and Toy Works go on Home | Accepted |
| 0177 | Every game shows all year round: the Spring and Summer theme focus is removed | Accepted |
| 0178 | Ninja Course's camera comes in so runners are big enough on a TV (amends 0127's zoom) | Accepted |
| 0179 | Tunings from the all-games playtest that change earlier owner calls (Paint Plane, Sky Painter, Big Swing, Snowman Rescue, Cubo's Board Game) | Accepted |
| 0180 | Play fixes from the all-games playtest: Sleepy Bear's star per frozen hand, Mirror Me's no star for standing still, Garden Grow keeps growing, Stack It High's height line | Accepted |
| 0181 | No pop-outs on game tiles (replaces 0100's pop-out) | Accepted |
| 0182 | Cubo's first outfit pack: eight whole looks in one pick, in the closet's Outfits group, with six new pieces (every family's) | Accepted |
| 0183 | Kids dress Cubo in a mix-and-match mirror (a card a spot, the outfits, a dice), opened from the closet's Outfits group | Accepted |
| 0184 | The power-on intro opens like a window onto Home's season (about 10 seconds) | Accepted |
| 0185 | The power-on intro always plays in full | Accepted |
| 0186 | The power-on intro is about 6 seconds | Accepted |
| 0187 | Games arrive on Home with no restart; app updates are only for the app (replaces 0081's built-in rule) | Accepted; amended by 0190 (3D games too) and 0280 (no "New" tags), and 0300 (games download when picked) |
| 0188 | Home appears all at once | Accepted |
| 0189 | Cubo's second outfit pack (eight more, from library pieces, every family's); the mirror's row shows a pack at a time | Accepted |
| 0190 | 3D games arrive with no restart too; the built-in copy is the fallback (no 3D in the sealed worker, or under 25 fps) | Superseded by 0300 |
| 0191 | A game may offer a song picker before its round (one big song at a time); Glow Beats has five songs, two of them new | Accepted |
| 0192 | After the song picker, How to play goes over the game's own world (no second Orlis backdrop) | Superseded by 0193 |
| 0193 | How to play comes before the song picker; after the pick, Ready, Set, GO! over the game's own world | Accepted |
| 0194 | How to play goes over the game's own world, blurred, with the game's name and how you win | Accepted; amended by 0230 (the window on the game) |
| 0195 | A brighter end screen: the unit under each number, an award for every child, a Next game tile, hands up to play again (never automatic) | Accepted; amended by 0202 (no Next) and 0229 (no awards) |
| 0196 | Cubo says the How to play line, once, as it appears (recorded once, shipped with the app; none on Play again) | Accepted |
| 0197 | How to play shows a game's rules one at a time (Cubo's move, the line, step dots; 2.6 s each): Snowman Rescue, Cubo's Board Game | Accepted |
| 0198 | Home's covers are small pictures drawn once by a tool (tools/cover-pictures.mjs); no cover or game code at the app's start | Accepted |
| 0199 | A game's code loads when the game starts; the app starts with the catalogue only (catalogue.gen.json, tools/build-catalogue.mjs) | Accepted |
| 0200 | One start screen: the game's name and how many play are on How to play; the backdrop is plain; no "Work together!" | Accepted; amended by 0230 (the window on the game) |
| 0201 | The camera stays on in standby on Home (320x180, 5 a second, no tracker); a game takes it back to full size without reopening it (replaces 0049's "no camera on home") | Accepted |
| 0202 | A calmer Play again screen: one big Play again at the bottom, Home small at the top left; no Next, Love it or line | Accepted |
| 0203 | Pop Party shows only hands; balloons are orange, teal and scarlet (no cocoa); the one tree is redrawn smooth and round (amends 0111) | Accepted |
| 0204 | Stack It High shows only hands, has rounder toy-like blocks in orange, teal and scarlet (no cocoa), and no gold height line; 3, 4 and 5 tall still cheer (amends 0111, 0180) | Accepted |
| 0205 | A second, low and wide tree in 2D and 3D, every other tree in a row (amends the one-tree rule of 2026-12-12) | Accepted |
| 0206 | Stack It High is a team game: one tower, as tall as you can; it can lean, be saved and topple; the view pans up with it (amends 0180, 0204) | Accepted |
| 0207 | Big Swing shows only the child who bats: no bench, no "Next" tag, no practice swings (amends 0142) | Accepted |
| 0208 | The 2D look is today's painted look with sunlight on it: lit hills, trees and clouds, richer colour, moonlit pieces at night (amends the muted background trees) | Accepted |
| 0209 | The 3D games stand in the same sunlight as the 2D ones (same sky, greens and sun); no felt or stitches in either (amends the last point of 0208) | Accepted |
| 0210 | No hint bubbles or big words during play in any game; the owner adds them back game by game (`says`) (pauses 0092's two levels of words and 0137's narrator lines) | Accepted |
| 0211 | Ninja Course's camera comes in a little more for one runner; a family round stays as it was (amends 0178's one-player number) | Superseded by 0213 |
| 0212 | Paint Plane's pencils are bigger, their hearts sit in a row under them, and erasers slide apart instead of piling up (amends 0179's pencil size and 0138's heart column) | Accepted |
| 0213 | Ninja Course keeps its camera; later the level gets fuller and the run faster instead (replaces 0211) | Accepted |
| 0214 | Paint Plane is up in the clouds, and the children are their own Cubos flying face down, arms out (amends 0133 and 0212) | Accepted |
| 0215 | One HUD for every game: six rules, six allowed extras each with one place; the faces never dim (amends 0034) | Accepted |
| 0216 | One board game look: a rectangle of round spaces on one road, always whole on the screen, in the season's colours; shared by Snowman Rescue and Cubo's Board Game | Accepted |
| 0217 | Sandcastle Guard is five minutes long and can be lost (an exception to 0115 and 0070 for this game) | Superseded by 0218 |
| 0218 | Sandcastle Guard goes on until the castle falls: no clock, a wave a minute, one job for each move (an exception to 0115 and 0070 for this game) | Accepted |
| 0219 | Sandcastle Guard's turrets have ten levels, and the main castle is always at the level of the lowest one (replaces rules 4 and 5 of 0218) | Accepted |
| 0220 | Another side of a piece comes from a 3D model of it that matches the painting, turned and made 2D again, in every game (adds to 0153 and 0158) | Accepted |
| 0221 | Ninja Course is fuller to run through (treehouses, bells, birds, leaves, a crowd) and a full run is about 40% faster; same zoom (builds 0213, amends 0127) | Accepted |
| 0222 | Sandcastle Guard leaves LABS for Home | Accepted |
| 0223 | Updates download only what changed: the app takes the changed files, the server the changed parts of its exe; the whole installer stays as the fallback | Accepted |
| 0224 | Stack It High: towers anywhere, three blocks at the start, no block ever disappears; an ending with no number has no counting sound or wait, in every game (amends 0206, 0088) | Accepted |
| 0225 | How to play no longer says how you win, in any game (amends 0194 and 0200) | Accepted |
| 0226 | Paint Plane is in space at night, the Glow Beats theme: jellyfish, aliens and a Robot King, from pictures we already had (amends 0133 and 0214) | Accepted |
| 0227 | Sky Painter has no move card in play and no "What is it?" bubble (amends 0109, 0215, 0093) | Accepted |
| 0228 | Straight fades: no logo screen; a game loads under its own name, Play again and Home fade straight into the next screen (amends 0117, 0200) | Accepted; amended by 0230 (the way into a game) |
| 0229 | No awards on the end screen (amends 0195 and 0202) | Accepted |
| 0230 | A window on the game: the picked tile grows into a big window on Home's land, the game plays itself in it with pretend players, and it grows into the game (amends 0117, 0194, 0197, 0200, 0228) | Accepted; amended by 0248 (Cubo's place, what the preview shows) |
| 0231 | How updates fit together, and never backwards: what travels which way, and the newest copy always wins (amends 0187) | Accepted |
| 0232 | A UI update reaches a TV that is already on: a quiet restart once Home has been idle for 10 minutes (amends 0231) | Accepted |
| 0233 | In play, move cards are only for moves the loading screen has not shown; new moves later in a round keep theirs (amends 0109) | Accepted |
| 0234 | Fresher Rapid Riders, Tumble Town and Tiny Dash: bigger things, and nobody waits to wind (amends 0142) | Accepted |
| 0235 | Tiny Dash's obstacles are bright toys in a mix of colours, never one colour (amends 0234) | Accepted |
| 0236 | One Cubo everywhere: the cube kid (Dance Like Cubo, Toy Works) is the same drawing as Home's Cubo, arms and legs too; Ninja Course's has the painted light | Accepted |
| 0237 | The intro's doors open only once Home's land is painted | Accepted |
| 0238 | Every made game goes to Discover once automatic checks pass and two moderators approve (at first the owner alone); only Orlis pieces everywhere (amends 0056, 0099; built in 0249) | Accepted |
| 0239 | Four limits for made games (no free arranging, no typed words, protected characters, physical safety); spooky games are allowed with a label (amends 0013; not built) | Accepted |
| 0240 | Create offers three titles to pick from, out of a word bank of about 920 words; no name wheel (amends 0060, 0061, 0099) | Accepted |
| 0241 | No Dodge in Create: three kinds of game (Collect, Keep up, Stack); Dodge games already made still play (amends 0059, 0060) | Accepted |
| 0242 | Create opens on a game already playing: Place, Things, Game and Speed cards change it live, one Play button, no arms up (amends 0060, 0061, 0102, 0114) | Accepted |
| 0243 | One family Cubo level opens more of Create, raised by real play time (never shown); a guided first game; bonus pieces; the week's Family challenge as a boost (amends 0056, 0099, 0106; built as 0245) | Accepted |
| 0244 | Sleepy Bear, Save the Harvest and Garden Grow: big cave, bear, tree, fruit, raven, flowers and rain; the bear wakes at the end and dances (follows 0234) | Accepted |
| 0245 | Cubo's levels as built: five steps in one table, Extras inside Game, the present after a round, the grown-up switch in Settings (follows 0243) | Accepted |
| 0246 | The week's Family challenge is back in Home's wide spot, in place of the week's stats and minutes (amends 0245, 0106) | Accepted |
| 0247 | Pop Party has twice the balloons and giant animals; Toy Works has a mint belt, giant toys and a toy dance at the end; Glow Beats has bigger pads, giant mushrooms and a bigger planet (follows 0234, 0244) | Accepted |
| 0248 | Cubo stays where he is from Home to the loading screen, and the preview shows how to play, each move as it is named (amends 0197, 0230) | Accepted |
| 0249 | Sharing made games with every family, as built: a grown-up's yes, automatic checks, the owner plays each one, one report takes it off (builds 0238, amends 0056, 0057, 0090) | Accepted |
| 0250 | The last five games freshened: white snow and a bigger snowman; bigger eggs and pond; a bigger alien and one giant window; a wider stage and bigger Pip; bigger Cubos, giant mushrooms and a side view of Cubo on the wing (follows 0234, 0244, 0247) | Accepted |
| 0251 | Nova, on the radio in Last Known Position, is a lilac Cubo with silver hair, a headset and a flight suit | Accepted |
| 0252 | A family can be deleted from the management page, with everything the server keeps about it (builds the promise in the beta note; follows 0044) | Accepted |
| 0253 | Level 6 of Create, at 1.5 hours of play: two kinds of game mixed in one, from a Mix two card inside Game (amends 0060, adds to 0245) | Accepted |
| 0254 | Last Known Position is one full story of about 8 minutes where nobody can lose; the robots stay asleep, the giant is Zubu, and Nova gets a recorded voice in this game only (amends 0082) | Accepted |
| 0257 | Level 7 of Create, at 2.5 hours of play: rule cards (a touch turns a thing into another, makes it big or splits it) (adds to 0245, 0253) | Accepted |
| 0258 | Level 8 of Create, at 3.5 hours of play: a game in two levels, then a giant boss that every catch makes smaller (adds to 0245, 0253, 0257; amends 0115 for these games) | Accepted |
| 0260 | A problem on a family's TV reaches the owner: which game, which build and the error, in Activity and as a heads-up (follows the crash catcher of 2026-12-13) | Accepted |
| 0261 | The beta note is a screen in the app before a new account, in true words; the invite email has the Windows warning, what you need, and "reply to this email" (amends the note of 0017, builds 0068) | Accepted; the words wait for the owner's yes |
| 0262 | Other families only get versions the owner has approved: the release app from the `stable` tag, no feed games, and a switch for the server's own updates (amends 0187, 0231; settles 0139's release step) | Accepted |
| 0263 | Pop Party: a quick hand slices balloons in two, pops splash and shove, a swipe of three or more earns extra, and new punchier sounds (follows 0062, 0092, 0247) | Accepted |
| 0264 | Pop Party's pop, slice, swipe and giant balloon are recorded sounds shipped with the app; the made ones stay as the fallback (follows 0263, 0092) | Accepted |
| 0265 | Ninja Course is an endless, hard run: jump, duck and reach for the vine, three hearts each, flags bring friends back in, the longest runner wins; the Course game type goes (supersedes 0103, 0127) | Accepted |
| 0266 | Ninja Course: chase a ninja Cubo who leaves see-through copies showing each move, a tighter window for every move, steeper hills, a slide after each flag, wall jumps (adds to 0265) | Accepted |
| 0267 | Ninja Course's jumps are big leaps over holes in the walkway, higher and further than a hop; the logs and hurdles go (adds to 0265, 0266) | Accepted |
| 0268 | Ninja Course: one mistake and you're out (no hearts; a flag still brings friends back in), and every duck is a big ninja star the ninja throws back (changes 0265, adds to 0266, 0267) | Accepted |
| 0269 | Ninja Course's trail is the same every time, to be learnt; a gold flag at the furthest place reached, for each number of players; a faster start (changes 0265) | Accepted |
| 0270 | Ninja Course starts on the grass with ropes over ponds (a miss is a splash) and climbs through worlds that last longer and longer (30 s to 5 minutes), forgiving at first: ponds, giant trees, autumn treetops, clouds, night sky, space, and a cube planet almost nobody reaches; trunks five times wider (changes 0265, 0266) | Accepted |
| 0271 | Pop Party is harder: fewer balloons at a time, a pop blows its neighbours away, big ones take three hits, and balloons float away if nobody gets them (changes 0247) | Accepted |
| 0272 | Pop Party's results show the best score to beat, kept for each number of players (amends 0202, for Pop Party only) | Accepted by Claude; the owner has not seen it yet |
| 0273 | Big Swing: the bear pitches harder to whoever hits well: faster balls, curves and slow ones, a level for each child that drops after a miss; every hit counts its full distance (adds to 0129) | Accepted |
| 0274 | Cosmic Cubo gets tougher for whoever is doing well (each child's own heat), brings a wave per player, gives a heart back in the calm stretches, and the Robot King gets away if he is not beaten (changes 0121, 0138; adds to 0132) | Accepted |
| 0275 | Sandcastle Guard gets harder the better you do: more, bigger and tougher crabs the further ahead the turrets are, easing off when the castle is knocked down | Accepted |
| 0276 | Basketball Shootout leaves LABS for Home | Accepted |
| 0277 | Basketball Shootout is in 3D and first person: see-through hands on a real ball, following the palms (adds to 0116) | Accepted |
| 0278 | One player may steer with a game controller during a round (Cubo in the Crowd's spotter), never needed: pointing always works too; Start and B stay the shell's | Superseded by 0282 |
| 0279 | A player the camera can't see waits 3 seconds in colour, then rests in grey with a crossed-out camera, in every game | Accepted |
| 0280 | No "New" tags on games; a new game still comes early in the first row (amends 0187) | Accepted |
| 0281 | More games show the best score to beat: Cosmic Cubo, Sandcastle Guard, Big Swing, Robot Rope and Telephone Dance (extends 0272) | Accepted by Claude; the owner has not seen it yet |
| 0282 | No game reads a controller during a round: Cubo in the Crowd's spotter points with one hand and tags with the other above the head (supersedes 0278) | Accepted |
| 0283 | On Ninja Course one long duck may go under two stars in a row (amends 0266) | Accepted by Claude; the owner has not seen it yet |
| 0284 | The Wednesday playtest's games leave LABS for Home | Accepted |
| 0285 | Hands up to play: a hand up on the loading screen takes a place, and the round starts by itself with however many joined (amends 0091, 0200, 0230) | Accepted |
| 0286 | The Wednesday playtest's games lead Home's featured row, after Continue playing | Accepted |
| 0287 | Turbo Cubo is called Cubo Kart, and has Home's large tile in every season | Accepted |
| 0288 | Home's row tiles are 1.5 times bigger (five across), the box on top a little shorter | Accepted |
| 0289 | Home is the big game and scrolling 2 x 2 blocks of trending games; the rows of all games are one press down (amends 0156, 0286, 0288; replaces 0246 point 1) | Accepted |
| 0290 | Home says "Trending" over the trending games and "All games" on the down arrow (amends 0289) | Accepted |
| 0291 | Two-Headed Cubo is the 3D one on Home, and one child can play it (amends 0284) | Accepted |
| 0292 | Cubo shows the real move, on the move cards and the loading screen | Accepted |
| 0293 | The pause card is only Keep playing and Home; Settings and Quit are at the bottom of Home's side menu | Accepted |
| 0294 | The lit game on Home plays a short silent clip of itself after a second, and no game is dimmed | Accepted |
| 0295 | Going down from Home, the All games button slides up and becomes the page's title (amends 0290) | Accepted |
| 0296 | Home's trending games are one row, and the highlighted one opens up; the one before it stays in view and nothing covers Cubo (amends 0156, 0287, 0289) | Accepted |
| 0297 | Each line of Home's side menu opens its thing at once: Profile, Settings, Quit | Accepted by Claude; the owner has not seen it yet |
| 0298 | Games teach by showing, one move at a time, and a small Cubo helps whoever is stuck (amends 0159, 0230, 0233) | Accepted |
| 0299 | The places to join say how many can play; no "1-4 players" label (amends 0200, 0285) | Accepted |
| 0300 | A game downloads when it is picked and stays on the TV; it carries its own kit and plays in the page, signed (replaces most of 0187's TV side and 0190; amends 0081, 0090) | Accepted |
| 0301 | Cubo is orange when he plays along with the children, a colour no player can have (amends 0042) | Accepted; the owner has not seen the orange yet |
| 0302 | After a pause every game counts 3, 2, 1 before it goes on (Keep playing, or Back on the remote); none for a pause before GO | Accepted |
| 0303 | Home shows 500 games as short rows, and See all opens a whole group (replaces the All games page of 0098, amends 0101, 0288, 0289) | Accepted |
| 0304 | Songs, pictures and models that games share come with Orlis Play; a game downloads only its own, and any shared one the app lacks, each kept once (amends 0300) | Accepted |
| 0305 | Each game has its own version and undo, and "stable" covers the games too (amends 0139) | Accepted |
| 0310 | Each game's folder holds what Home shows of it: its words, icon, cover and cover pictures (amends 0174, 0181, 0198) | Accepted |
| 0311 | The parts of Orlis Play and what may use what; one pull request changes one game, or none | Accepted |
| 0312 | A steady list of what games can ask the toolbox for: names never go, new ones are added on purpose | Accepted |
| 0313 | Doors between the UI's parts, each in its own folder, and one place (services) for the data they share | Accepted |
| 0314 | One shared assets folder; a game's folder holds only what is its own (builds on 0151) | Accepted |
| 0315 | A cheap box to sell; Orlis runs on a small ready-made system, Android and Linux tried side by side; tracking on the box's AI chip (replaces the no-box part of 0066) | Accepted |
| 0316 | Every game finds the picture quality this machine can keep up with, and remembers it: 2D games are drawn at fewer pixels when slow (builds on 0131) | Accepted |
| 0317 | Bowling Bash takes turns and has no clock: the same number of balls each, about 90 seconds (an exception to 0115) | Accepted |
| 0318 | Puffy Bump takes turns against penguins and has no clock: the longest go wins (an exception to 0115) | Accepted |
| 0319 | Puffy Bump gives everybody one chance, and only falling off the side ends it (changes part of 0318) | Accepted |
| 0320 | One heart a game, "Your family's favorites" on Home until there is a Trending, and four counts a game kept on the TV (amends 0202, 0289, 0290, 0303) | Accepted |
| 0321 | Room for 500 games' files: the app brings each game's tile, the rest of its pictures come when wanted, and published files spread out (amends 0304) | Accepted |
| 0322 | Failed downloads, frozen games and stutters are noted on the device only, never sent (beside 0260) | Accepted |

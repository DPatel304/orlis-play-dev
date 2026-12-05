# Pop Party balloons: look options (step 1, stills only)

Written 2026-12-05. Decisions behind it: 0078 (things never use a player colour), 0108 (five player colours), 0110 (no purple balloons).
Nothing in the game changed: the stills are the real Pop Party mid-round (38 s in, two players, the real scene, hand orbs and light), with only the balloon drawing swapped
on that one round by `app/tools/pop-party-balloons-lab.js`. Re-make them with `PORT=6433 node app/tools/pop-party-balloons-shots.mjs` (from `app/`), numbers with `node app/tools/pop-party-balloons-de.mjs`.
The balloons in the stills are laid out by hand around the hand orbs (so every option shows the same sky), then each option draws them its own way. The top-left score pills still show the
default avatar colours (the pills are not part of this test); the orbs carry the colours.

## What is in this folder

| Option | Main still (blue + pink hands) | Yellow + green hands | Close-up (orbs next to balloons, 2.5x) | Giant + rainbow |
|---|---|---|---|---|
| A. Three rich colours | `A-main.jpg` | `A-alt.jpg` | `A-closeup.jpg`, `A-closeup-alt.jpg` | `A-specials.jpg` |
| B. Object colours with patterns | `B-main.jpg` | `B-alt.jpg` | `B-closeup.jpg`, `B-closeup-alt.jpg` | `B-specials.jpg` |
| C. Party: cream and foil | `C-main.jpg` | `C-alt.jpg` | `C-closeup.jpg`, `C-closeup-alt.jpg` | `C-specials.jpg` |
| D. Five colours | `D-main.jpg` | `D-alt.jpg` | `D-closeup.jpg`, `D-closeup-alt.jpg` | `D-specials.jpg` |

Contact sheets (all four side by side): `contact-sheet-main.jpg`, `contact-sheet-alt.jpg`, `contact-sheet-specials.jpg`. Stills are 1920x1080, devicePixelRatio 1.

## Delta E (CIE76, the formula and bar of `test/thing-colours.test.mjs`: 40 or more from every player colour)

| colour | code | blue | green | yellow | pink | purple | nearest player | nearest sky | nearest other object |
|---|---|---|---|---|---|---|---|---|---|
| thing.orange | #ff8a3d | 117 | 102 | 47 | 59 | 130 | **46.5** (yellow) | 74 | 46 |
| thing.teal | #14b8a6 | 64 | 46 | 96 | 108 | 125 | **46.5** (green) | 41 | 83 |
| thing.cocoa | #803f1e | 94 | 95 | 74 | 55 | 109 | **55.2** (pink) | 72 | 46 |
| cream (candidate, not in the palette) | #fff3df | 69 | 74 | 72 | 73 | 109 | **69.0** (blue) | **9** | 53 |
| copper foil (candidate) | #b87333 | 100 | 85 | 51 | 59 | 121 | **51.1** (yellow) | 62 | **24** (cocoa) |
| scarlet (candidate) | #ff1a1a | 138 | 142 | 85 | 56 | 129 | **56.1** (pink) | 107 | **42** (orange) |
| lime (candidate) | #bfff00 | 150 | 56 | 50 | 143 | 196 | **49.9** (yellow) | 97 | 94 |
| white (earth.snow; patterns only) | #ffffff | 61 | 80 | 84 | 76 | 103 | 61.0 (blue) | **8** | 53 |
| for the record, today: touch.cherry | #ea5353 | 103 | 121 | 80 | 27 | 100 | **27.5** (pink) | 77 | |
| today: touch.sunflower | #eacb53 | 114 | 64 | 21 | 90 | 148 | **21.0** (yellow) | 60 | |
| today: touch.mint | #4dcb77 | 98 | 12 | 75 | 122 | 154 | **12.4** (green) | 61 | |
| today: touch.skyBlue | #5392ea | 11 | 114 | 135 | 81 | 59 | **11.4** (blue) | 35 | |
| today: touch.bubblegum | #ea53ab | 77 | 140 | 120 | 23 | 52 | **22.8** (pink) | 76 | |
| today: touch.lagoon | #29b2c7 | 40 | 70 | 109 | 97 | 103 | **39.9** (blue) | 22 | |
| today: touch.tangerine | #ea9953 | 103 | 86 | 43 | 60 | 124 | 42.8 (yellow) | 58 | |

"Nearest sky" is against `sky.high`, `sky.mid`, `sky.low` and `sky.horizon`: below about 30 a balloon starts to vanish into the sky. Four of today's seven balloon colours fail the player-colour bar (cherry, sunflower, mint, skyBlue; bubblegum too, and lagoon by a hair).

### Searching for a bright fourth colour (option D)

A sweep over the whole hue wheel (all hues, 55 to 100 % saturation, 25 to 70 % lightness) for colours at least 40 from all five players and at least 30 from every sky colour found only these families:
- **Scarlet red** (about #ff1a1a to #ff3300): 56 to 63 from pink. The old "red is 34 from pink" was for #ef4444 (a soft red); a true, saturated scarlet is a different colour, and it clears. It is 42 from orange, so the two are tight. Used in option D.
- **Chartreuse / lime** (about #bfff00): 50 from yellow, 56 from green. It clears on the numbers, but it is the closest to a player colour by eye (a yellow-green between two players). Used in option D, flagged.
- Dark colours (dark brown, olive, dark crimson #b91c1c at 43 from pink, navy #1e3a8a at 46 from blue): they clear but are dull and, for navy, read as "a blue".
- Fail: gold (#d4a017 is 21 from yellow), silver and white (clear the players, but 8 to 12 from the sky: they only work with an outline), cyan (#00d5e8 is 29 from the sky), every pastel, every pink or magenta, every purple, anything in the sky-blue family.

No colour was added to the palette. Cream, copper, scarlet and lime appear only as plain codes inside the lab, marked as candidates.

## The options

### A. Three rich colours (`A-*.jpg`)
Orange, teal and cocoa only, painted with a lit-from-top-left gradient, a double gloss highlight and a bounce of sky light on the shaded side. Colours: thing.orange (46.5 from yellow), thing.teal (46.5 from green), thing.cocoa (55 from pink).
Giant: orange. Rainbow: sweeps round the three object colours (never a player colour) with sparkles.
How it reads: clean and safe, and the gloss makes them rich, but a whole sky of three colours with brown as one third looks earthy and a little dull next to today's fruit-sweet sky; teal is the one that is closest to the green orb (46) and the sky (41).

### B. Object colours with patterns (`B-*.jpg`)
The same three colours, with variety from white stripes, dots, stars, hearts, a white band and two-tone (a second object colour on top). 18 different looks from three colours. Colours: as A, plus snow white as a pattern colour only.
Giant: teal with wide white stripes. Rainbow: diagonal bands of all three object colours.
How it reads: the most varied sky that keeps to the safe colours, and patterns give a toddler something to point at ("the spotty one"); the cost is busier balloons, small patterns on the small balloons get fussy, and a pattern could be confused with a collectable if the game later adds one.

### C. Party: cream and foil (`C-*.jpg`)
Cream balloons with object-colour dots, stripes, stars and a band, with a curled ribbon in an object colour at the knot, plus copper foil (a metallic gradient). Colours: cream (69 from blue), copper (51 from yellow), thing.orange, thing.teal, thing.cocoa. Cream is 9 from the sky, so these balloons carry a thin ink edge; without it they would disappear.
Giant: cream with big teal dots. Rainbow: cream with the sweeping three-colour bands and an orange ribbon.
How it reads: the most festive and different from every other game, and nothing here looks like a player; but cream is the weakest against the pale sky and drifts to a grey-lilac on its shaded side, the edge does a lot of the work, and the copper foil is only 24 from cocoa so the two look alike.

### D. Five colours (`D-*.jpg`)
The game's own cel-shaded balloon, unchanged, in five colours: orange, teal, cocoa and two new candidates, scarlet (56 from pink) and lime (50 from yellow). This is the closest to Pop Party's present look.
Giant: scarlet. Rainbow: a gradient across the five.
How it reads: by far the most joyful and the closest to how Pop Party feels today; scarlet sits well. Lime is the risk: it clears 40 on paper, but it is yellow-green and the yellow and green orbs both sit nearby, so the eye may still read it as "between players"; and scarlet is only 42 from orange. A palette change (new `thing` colours and the thing-colours test) would be needed.

## Recommendation: B, with scarlet from D added if the owner is willing

Pick **B** (object colours with patterns): it stays inside the three colours the decisions already allow (no palette change, no test change, delta E untouched), it keeps the game's own cel balloon shape and feel, and the patterns solve the real problem, the lack of bright hues, by moving variety from colour to pattern, which is also something a 3-year-old can name. It is a more festive, more varied sky than A, and safer against the sky and the orbs than C (cream) or D (lime). If the owner wants more brightness, add only **scarlet** (D) as a fourth object colour (it clears every player colour by 56 or more and is the one bright colour that does); leave lime out.
Cocoa is still the dull one: in B it is the colour that most benefits from white patterns, and the two-tone with orange lifts it too.

## What this step did not do
- No game code changed; no palette entry added; no test touched. The tool files are `app/tools/pop-party-balloons-lab.js`, `pop-party-balloons-shots.mjs` and `pop-party-balloons-de.mjs`.
- Pop effects (shards, confetti) in the colour of each look were not drawn: stills only.
- Not tested on a real TV; the pictures are Chromium software rendering. The balloon shapes for the close-ups are the game's own.

# Names on the results stands: four options as stills

Mockup stills only. Nothing in the shipped app changed: the stands, the name lettering (white with an ink outline, 0102) and the count-up are the real results stage (0088), a 3-player Pop Party round at the reveal (stands grown, crown on the winner, "Winner!"). Each child's stand colour is their band colour; the same three colours are used in every option so they compare. The winner differs a little between stills because the scripted players are not identical from one run to the next; ignore it.

| File | Option |
|---|---|
| `a-colour-only.jpg`, `@2x` | A. Colour only, no words |
| `b-names-where-known.jpg`, `@2x` | B. Names where known, nothing otherwise |
| `c-pick-everyone.jpg`, `@2x` | C. Pick everyone, matched by where they stand |
| `c-how-to-play.jpg`, `@2x` | C, second still: How to play with a name tag over each avatar |
| `d-colour-is-the-name.jpg`, `@2x` | D. Colour is the name (2 named, 1 guest unlabelled) |
| `contact-sheet.jpg` | A to D side by side, labelled |

(Plain names are 1920x1080 at dpr 1; `@2x` is the same page at devicePixelRatio 2, 3840x2160.)

## The options

- **A. Colour only.** No name line on any stand; kids know themselves by their colour.
  Pro: nothing to read, never wrong, nothing to match. Con: nobody is named, so a parent cannot say who won by name; the child must remember their colour.
- **B. Names where known.** Only the profile picked in "Who's playing?" is named ("Maya", under the stand of the seat the camera put her in); the others have no label, never "Player N".
  Pro: tiny change, always true, no new screens. Con: lopsided with 2 or more kids: one stand is named, the others look like they were forgotten.
- **C. Pick everyone.** "Who's playing?" takes several profiles and matches seats left to right by camera position; every stand is named. The How to play screen shows a small name tag over each avatar so the kids see who is who and can swap places before GO.
  Pro: the complete, friendliest result (every stand named). Con: the most to build (multi-pick, left-to-right matching) and a kid standing in the "wrong" place is named wrongly until they swap, so it relies on the tag check; the tags sit close to the hint line on How to play and would need a small layout nudge in a real build.
- **D. Colour is the name.** Each profile has its colour (0108) and kids wear that band colour; a stand is named when its colour matches a family profile ("Maya" blue, "Leo" green) and unlabelled otherwise (the yellow guest).
  Pro: names are right by construction (the band is the identity), guests are handled naturally. Con: needs each family profile to own a distinct colour that kids actually wear; two kids in the same band colour cannot both be named.

## How the stills were made

The real app was driven, not mocked up: `app/tools/results-names-shots.mjs` (new, tool only) runs the real Pop Party round on vite (port 6453) in headless Chromium with the page clock moved by hand, using the scripted bodies of `app/tools/playtest`, and screenshots the results stage at the reveal. From outside the app, in the page only, it overrides the shared crew object's `nameOf` and `colourNames`: a name is the profile's name, and a blank (one space) draws nothing under a stand. No app source was changed, so default behaviour is untouched. C's How to play still is the real How to play screen with DOM name tags laid over the avatars at the positions `round-start.js` draws them (a mockup overlay in the same lettering look: white with an ink outline). The contact sheet is made with ImageMagick from the dpr 1 stills.

Re-make: `cd app && npx vite --port 6453 --strictPort &` then `DRAW_URL=http://127.0.0.1:6453/ node tools/results-names-shots.mjs --only a,b,c,d --dpr 1` (and `--dpr 2`). Under load a run can fail with "round never started"; run it again alone.

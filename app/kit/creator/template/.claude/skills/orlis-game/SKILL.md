---
name: orlis-game
description: How to make an Orlis Play movement game - a short description (Orlis.play) made of ready-made pieces, movements, triggers and results - plus the asset library, the shared screen, orlis.json and what works for young children. Use it whenever writing or changing game.js or orlis.json.
---

# Making an Orlis Play game

A game is **a description, not a program**. `game.js` is one call, `Orlis.play({ ... })`, holding plain JSON that says what is on
screen, how it moves, and what happens when a hand touches it. There is no code to write: Orlis Play has the ready-made words
(below), the picture library, and the engine that runs it. Anything that isn't a word below isn't understood, so use only these.

```js
Orlis.play({
  "secs": 90, "scene": "meadow",
  "hint": "Catch the stars!", "hintIcon": "glowstar", "card": "reach", "cardFor": 8,
  "goal": { "score": 40 },
  "things": [
    { "piece": "star", "size": 0.085, "appears": { "every": 1.3, "from": "top", "max": 9 }, "moves": "fall",
      "rules": [ { "when": "touched", "then": ["sparkle", "score", { "sound": "pop" }, "vanish"] } ] }
  ]
});
```

Keep the inside as **strict JSON**: names in "double quotes", no comments, no trailing commas, no functions. (A short `/* comment */`
before `Orlis.play(` is fine.) Orlis Play checks every word when the game is tried or sent, and says what's wrong - and what you
probably meant. If you can't say what the grown-up wants with these words, say so plainly: it can be asked for as a new word.

## The game

{{VOCAB}}

## Three examples (they are all the words you need to start)

**Catch** - things fall, hands catch them (this is the starter):
```json
{{CATCH}}
```

**Pop** - balloons float up, hands pop them:
```json
{{POP}}
```

**Keep it up** - a ball bounces, hands knock it back up:
```json
{{KEEPUP}}
```

Ideas that fit the words: catch falling things, pop rising things, tap things that appear, keep a ball in the air, swat things
drifting across, shoo wandering animals, grow things by touching them ("grow"), turn things into other things ("become"), a
chain reaction ("spawn"). Mix the words; give things names and have one spawn another.

## The players

Everyone plays with their **hands**: a glowing mitt in their colour follows each hand (the engine draws it). Up to four play at
once; a game must work for one child alone. A thing is touched by any player's hand, and the points go to whoever did it
(`"team": true` makes it one shared score and hides the pills). Nobody is ever out: no lives, no game over.

## Sounds

Only these sounds, in `{ "sound": "name" }`: pop, gold, hooray, whoosh, tada, chime, boing, chirp, plop, splash, spring, rustle, twinkle, bloom, tick.
Not every frame: one when something happens.

## orlis.json

```json
{
  "id": "bird-hoops",                       // lowercase letters, numbers and dashes; stays the same forever
  "name": "Bird Hoops",                     // up to 40 letters
  "version": "0.1",                         // raise it for each new version sent: 0.2, 0.3...
  "blurb": "Flap your arms to fly through the hoops",
  "about": "A few friendly sentences for the game's page in the Store.",
  "players": [1, 4],
  "uses": "body",                           // "hands" or "body"
  "ages": 3,                                // the youngest it's easy for
  "tags": ["Flying", "High energy"],        // up to 6. These sort it in Discover: "High energy", "Calm", "Music", "Dance", "Together"
  "moods": ["move", "team"],               // which Home rows it is in: "move" (Get moving), "team" (Play as a team), "versus" (Head to head), "calm" (Wind down). Any of them, none twice. The owner can change them when approving.
  "howto": [ { "move": "wave", "title": "Flap", "line": "Flap your arms to fly up" } ],
  "icon": { "cols": ["#0ea5e9", "#6366f1"], "glyph": "<path d=\"...\" fill=\"#fff\"/>" },
  "cover": "<svg viewBox=\"0 0 160 100\" xmlns=\"http://www.w3.org/2000/svg\">...</svg>"
}
```

(no comments in the real file - it's JSON). `howto` moves: reach, jump, duck,
squat, wave, run, dance, together (up to 5). The icon's `glyph` is SVG on a
100 x 100 square: white shapes only (`path`, `circle`, `rect`, `ellipse`,
`polygon`) - no scripts, links or images.

### The cover

`cover` is the picture the game shows in Play and Discover: a little scene of
the game, as one SVG string. Orlis Play puts the game's name on it, so **no
words in the picture** (no `<text>`). Draw it on `viewBox="0 0 160 100"`
(wide), with the main thing - the creature, the balloons, the tower - in the
middle and right, because the name goes bottom left. Use bright, friendly
colours, 8 to 25 shapes, from `rect`, `circle`, `ellipse`, `path`, `polygon`
and `g`; gradients are fine (`<linearGradient>` inside `<defs>`, used as
`fill="url(#sky)"`). No `<text>`, `<style>`, `<use>`, `<image>`, links or
scripts. Keep it under 12,000 letters. Inside the JSON it's one line, so use
single quotes for the SVG's attributes (`fill='#fff'`) to avoid escaping.

Home and the All games page show a cover as a **square** tile, cut from the
middle of the wide picture with the name on it, so keep the main thing in the
**middle** of the picture (the middle 100 x 100 of the 160 x 100), not out at
the sides.

**Pop-out (optional, not in the Store file yet).** On Home the lit tile of
Orlis's own six games lets a piece of its picture step out over the row (the
balloons, the rocket, the beach ball). That is an optional `popout` in a game's
cover recipe in Orlis Play's code (pieces drawn with the game's own parts, each
with a tucked and a stepped-out place, and a vacant cover when the piece is also
in the picture; `docs/game-recipe.md` in the Orlis repository). A game in the
Store has no `popout` field yet, so its tile just grows with a ring: leave it
out of `orlis.json`.

## Good games for little ones

- One idea, obvious in the first five seconds.
- Big targets, generous hit areas, slow things at the start, a gentle build.
- Something nice happens for every player, often: sparkles, a chime.
- Nobody is ever stuck or out for long. No "game over" screens - the round
  just ends and everyone gets their score.


## Pictures: the asset library (the only pictures there are)

Orlis games don't draw their own art: every picture is a **piece** (or a **scene**) from the asset library, named in the
description, so every game looks like an Orlis game and only pieces that have been looked at can appear.

- `"scene": "meadow"` - the whole background.
- `"piece": "giraffe"` - what a thing looks like; a list (`["bunny", "frog"]`) picks one at random for each. `{ "become": "bunny" }` changes it.
- `"color": "touch.mint"` - for the pieces that take a colour (balloon, star, heart, block, cloud, ring, dot...); a name from the
  Orlis palette (see **Colours** below), or a list of names to pick from.
- `"size"` is the height as a share of the screen; the width follows from the piece (`aspect` below).

A name that isn't in the library is turned away with "did you mean...?". If a game truly needs a piece that isn't here (a boat, a
particular animal), tell the grown-up it isn't in the library yet - a picture can be requested and added for everyone. Don't try
to draw one yourself: games can't.

What's in the library:

{{ASSETS}}

## The shared screen (the engine fills it in)

Every Orlis game has the same edges, so players learn them once. You don't draw any of it: say what goes there. The screen is a
grid with a few **fixed places** (always the same) and **docks** (where a game chooses what goes). You never give a position:
name the dock and Orlis Play places, sizes and spaces the piece.

```
FIXED (same in every game)
clock          top centre           (automatic)                             numbers and a thin ring that empties
hint words     under the clock      "hint": "Pop the balloons!", "hintIcon": "balloon"   a painted icon and at most four words
move card      bottom left          "card": "reach", "cardFor": 8           which move Cubo shows (reach, jump, squat, flap...); it tucks away by itself. The first card is shown as Cubo, large, doing that move, and the hint as one plain line under him, on the "How to play" screen before the round (then Ready, Set, GO!) and not again over the opening of play
DOCKS (a game may use or leave empty)
goal           under the clock      "goal": { "score": 40 }                 fills as points come in; three stars light up
scores         top left (corner)    (automatic)                             a paper pill with each child's face, their colour as a ring; with two or more players no numbers show (they are for the end)
```

A hand-written game (`Orlis.run`) can ask for more docks from `hud()`; the pieces are always one of six kinds (score pill, chip,
bar, meter, badge, portrait with a notice), and the icon in each is a library icon, never an emoji:

```
hud(){ return { score: this.score,                          // the corner's first row: a pill per player (the shell draws it)
  goal: 0.4,                                                // the goal dock, 0 to 1
  words: { icon: 'balloon', text: 'Pop them!', t: this.t }, // the hint words
  moment: { text: 'Freeze!', t: this.sinceFreeze },          // a BIG moment (optional, below): the shell stamps it in big lettering
  corner: [ { icon: 'gem', value: 5 }, { icon: 'glowstar', fill: 0.6, color: 'gold' } ],   // chips (two to a row) and bars, under the scores
  top: { badges: [ { icon: 'crown', value: 2 } ] },         // up to three badges, or { portrait: 'cubo', notice: 'Over here!' }
  left: { icon: 'heartfull', fill: 0.75, color: 'rose' },   // one tall meter (right: the same)
  bottom: { icon: 'glowstar', fill: 0.35, color: 'gold' },  // one wide bar, or { faces: true }
  badge: { icon: 'firework', value: 3 } }; }                    // one badge, bottom right
```

With two or more players the pills are faces only, whatever you ask for: nobody finds out who is winning until the end, when Orlis Play shows the results stage
(a stand for each child that grows with their count, the crown and "Winner!", or "We did it!" for a team). A game gives `tally()` and `winner()` (or `teamTotal()` for one team number); it draws nothing of its own for the end.
Bar colours are `gold`, `rose` or `indigo` (never a player's colour). Pieces that sit still for 3 seconds fade a little and come back when
they change. Nothing a player has to touch goes under a dock that is in use (`Orlis.ui.zones(W, H, hud)` and `Orlis.ui.under(W, H, x, y, hud)`).

**Two levels of words (0092).** *Hints* (`words`) are the small bubble: what to do, never over the action. A *big moment* (`moment: { text, t }`, `t` is the seconds since it began; `warn: false` when your own sound plays with it) is for the few things that change what the children do or must not be missed ("Freeze!", "Here it comes!"): Orlis Play stamps it in the big "Finished!" lettering a little smaller, in the upper middle, for about two seconds, with a short warning sound just before. Use it sparingly, and do not also put the same words in `words`. A game made from `Orlis.play` has hints only.

**One score pop-up (0092).** Points popped up over the game are one number in the player's colour ("+9", never "+3 x3": many players can't read yet); the engine does this for `Orlis.play` games. A combo is told with size and sparkle, not words.

Hint words are **a painted icon and at most four words**; many players can't read yet. The first words arrive big in the middle,
shrink into place and are said aloud once. Colours mean one thing: a player's colour is always theirs, and orange arrows (the
move card's) always mean "move this way".

## Colours

Colours come from the Orlis master palette, **by name**, never as a code. In the description write the name, like
`"color": "touch.mint"` (it is what `Orlis.assets.color('touch.mint')` gives). **Never write `#ff9a55`, `rgb(...)` or `hsl(...)`**:
the checks turn a game with a colour code back. The palette is one list, so it can be tuned later and every game follows.

{{PALETTE}}

Pick the **touch** colours for things to catch and pop (they are the brightest things on screen); never for scenery. The plain
words red, orange, yellow, green, blue, purple, pink and gold still work, but the palette names are better.

### The five style rules

1. **Name one colour per object.** Its shade and highlight come by themselves: `Orlis.assets.color('touch.mint', 'shade')` and
   `Orlis.assets.color('touch.mint', 'light')` (in a description, `"touch.mint.shade"` and `"touch.mint.light"`). Never pick them by hand.
2. **One shade tone and one soft highlight** per object, flat fills; light from the upper left, shade on the lower right.
3. **Gradients only in the sky and the big background layers**, never inside an object.
4. **Chunky, simple shapes**: round bushes, faceted mountains, cube heads, simple props.
5. **The thin ink edge only on characters and things to catch**, never on scenery.

## The Orlis look and feel

The asset library is drawn in the Orlis house style - flat colour, one soft shadow tone, painted skies, calm worlds - so a game
made from it looks like part of the family. **You can't draw shapes, pictures or letters of your own**, and there's no code to do
it with. Pick a scene, pick pieces, and let them move.

- **Gentle: nothing to lose.** No lives, no game over, nothing that takes points away. Things to catch, pop, find and grow.
- **Generous.** Big pieces (size 0.08 or more), things that don't move too fast (speed 0.05 to 0.15), plenty to touch.
- **A little more as it goes.** `"everyEnd"` makes things appear faster over the round.
- **Something nice happens often.** Sparkle, pop, a sound, a cheer.
- **For one child alone, too.** Test it in your head as a toddler would: slow, wobbly, standing in one place.

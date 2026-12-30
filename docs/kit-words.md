<!-- Made by app/tools/kit-words.mjs from the creator kit - do not edit; run it again. -->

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

**The game** (the top of the description):

- `secs` - seconds in a round (20 to 600)
- `endless` - true: no clock, it runs until the goal
- `scene` - the background (a name from the library)
- `hint` - the hint words: up to four words
- `hintIcon` - a painted icon from the library shown beside the hint ("glowstar", "balloon"...)
- `hintFor` - seconds the hint stays (then it fades)
- `card` - the move card shown bottom left
- `cardFor` - seconds the move card stays
- `team` - true: everyone scores together (no score pills)
- `goal` - { "score": 30, "ends": true } fills the goal bar; ends: true finishes the round at the goal
- `health` - true: a Dodge game with no score - each player has a health bar, full at the start, shown where the score would be. A "hurt" takes a chunk off it. An empty bar puts that player out for the rest of the round (their hands grey and stop counting, and nothing heads for them). The round ends on time, or when everybody playing is out, and the results show each bar as it ended, or Out and how long they lasted
- `shape` - { "surprise": "rush" | "wave" | "extra", "say": "Golden rush!", "finale": "Last bit!", "gentle": true } gives the round a shape: slow and few things for the first quarter, the normal flow, a surprise halfway (rush: five seconds of more things, and things with a "rush" come that many times as often; wave: a short thick wave, then a breather; extra: one more ball for each player), and the busiest part for the last quarter (gentle: not hurried then). "say" and "finale" are big words shown as the surprise and the busy part begin (a few words)
- `boss` - a piece: the round is level 1, level 2 and then a giant one that throws the things down. Every catch, bounce or block makes it smaller; tiny, everybody has won, and out of time, it gets away
- `things` - the things in the game (a list)
- `title` - a name for the game (optional)

**A thing** (each one in `things`):

- `name` - a name other things can refer to (spawn)
- `piece` - a piece, or a list to pick from
- `color` - a colour name, #rrggbb, or a list to pick from
- `size` - height, as a share of the screen (0.02 to 0.4)
- `speed` - how fast it moves
- `sway` - side-to-side wobble as it moves (0 to 0.2)
- `spins` - true: it turns as it goes
- `count` - how many at the start (static things)
- `at` - { "x": 0.5, "y": 0.8 } where it starts
- `appears` - { "every": 1.2, "from": "top", "max": 8, "everyEnd": 0.6, "wait": 1 } more keep coming (wait: the least seconds before one takes the place of a thing that has gone)
- `each` - true, for a ball (moves "bounce"): one for every player, floating in their own part of the screen - only that player can bat it, and it goes up only as high as that player can reach ("appears.max" is how many each, up to 3; "wait" how long before a dropped one floats back)
- `spawned` - true: it only comes when a rule brings it ("spawn")
- `after` - seconds before it first comes (so a game can start with its main thing alone)
- `rush` - during a rush (see "shape") it comes this many times as often (1 to 6)
- `moves` - one of the movements
- `rules` - a list of { "when": trigger, "then": [results] }
- `flips` - true: faces the way it moves

**Movements** (`"moves"`):

- `fall` - drops down the screen
- `rise` - floats up the screen
- `drift` - glides across the screen, from the side it appeared on (or either way)
- `bob` - stays where it is, bobbing gently
- `wander` - ambles about slowly
- `bounce` - a ball: gravity pulls it down and it bounces off the floor and the sides
- `seek` - glides in from the edge of the screen and steers toward where the players are (not fast, and it stops steering when it is close: a player who moves out of its way is missed). For a thing to dodge
- `stay` - stays exactly where it is

**Triggers** (a rule's `"when"`):

- `touched` - a hand touches it
- `swiped` - a hand sweeps through it (fast)
- `leftScreen` - it goes off the edge of the screen
- `lands` - it reaches the floor
- `age` - it has been there a while ("after": seconds)

**Results** (a rule's `"then"` list - several, in order):

- `score` - a point for whoever did it ({ "score": 2 } for more)
- `sparkle` - a burst of sparkles
- `pop` - a ring pops out
- `vanish` - it disappears
- `grow` - it gets bigger ({ "grow": 1.3 } is 30% bigger)
- `become` - it turns into another piece ({ "become": "bunny" })
- `sound` - a sound ({ "sound": "pop" })
- `say` - new hint words ({ "say": "Well done!" }, or { "say": { "text": "Well done!", "icon": "glowstar" } } with a painted icon from the library - up to four words)
- `spawn` - another thing appears here ({ "spawn": "name of a thing" })
- `kickUp` - a ball is hit upward, a little the way the hand was going
- `celebrate` - confetti and a cheer
- `wobble` - the whole picture gives a quick wobble, like a bump
- `hurt` - for a thing to dodge: a chunk off the health bar of the player it touched, with a flash, a wobble and a short ouch ({ "hurt": 2 } for a bigger chunk). A player just hurt is not hurt again for a moment (the thing goes through them), and a player who is out is not hurt at all. In a game with no health bar it costs that player a point instead
- `stack` - it flies onto a tower at the bottom of the screen, one more block on it ({ "stack": 6 } is how many make a full tower, 3 to 10, 6 if not said); a full tower blasts off like a rocket for 5 bonus points and a new one starts

**Move cards** (`"card"`): `reach`, `flap`, `lift`, `armsout`, `armsup`, `wave`, `clap`, `hug`, `jump`, `squat`, `march`, `lean`, `steer`, `duck`, `run`, `dance`, `wiggle`, `freeze`, `scrub`, `sweep`, `paddle`, `side`, `hold`, `tag`, `roll`, `shoot`, `swing`, `broom`, `back`, `watch`, `wings`, `tip`.

**Sounds:** pop, gold, hooray, whoosh, tada, chime, boing, chirp, plop, splash, spring, rustle, twinkle, bloom, tick, ouch.

**Places things appear from** (`"from"`): top, bottom, left, right, anywhere.

**Colours:** by palette name (the groups are in the skill's "Colours" part), like `touch.mint`; the plain words red, orange, yellow, green, blue, purple, pink, gold also work. Never a `#rrggbb` code.

## Three examples (they are all the words you need to start)

**Catch** - things fall, hands catch them (this is the starter):
```json
{
  "secs": 90,
  "scene": "sunset",
  "hint": "Catch the stars!",
  "hintIcon": "glowstar",
  "hintFor": 8,
  "card": "reach",
  "cardFor": 8,
  "goal": {
    "score": 40
  },
  "things": [
    {
      "name": "star",
      "piece": "star",
      "color": [
        "touch.sunflower",
        "touch.sunflower",
        "touch.sunflower",
        "ui.gold"
      ],
      "size": 0.085,
      "spins": true,
      "sway": 0.01,
      "appears": {
        "every": 1.3,
        "everyEnd": 0.5,
        "from": "top",
        "max": 9
      },
      "moves": "fall",
      "speed": 0.1,
      "rules": [
        {
          "when": "touched",
          "then": [
            "sparkle",
            "score",
            {
              "sound": "pop"
            },
            "vanish"
          ]
        }
      ]
    }
  ]
}
```

**Pop** - balloons float up, hands pop them:
```json
{
  "secs": 90,
  "scene": "meadow",
  "hint": "Pop the balloons!",
  "hintIcon": "balloon",
  "hintFor": 8,
  "card": "reach",
  "cardFor": 8,
  "things": [
    {
      "piece": "balloon",
      "color": [
        "thing.orange",
        "thing.teal",
        "thing.cocoa",
        "thing.scarlet"
      ],
      "size": 0.12,
      "sway": 0.03,
      "appears": {
        "every": 0.9,
        "everyEnd": 0.4,
        "from": "bottom",
        "max": 10
      },
      "moves": "rise",
      "speed": 0.11,
      "rules": [
        {
          "when": "touched",
          "then": [
            "pop",
            "score",
            {
              "sound": "pop"
            },
            "vanish"
          ]
        }
      ]
    }
  ]
}
```

**Keep it up** - a ball bounces, hands knock it back up:
```json
{
  "secs": 90,
  "scene": "sunset",
  "hint": "Keep it up!",
  "hintIcon": "volleyball",
  "hintFor": 6,
  "card": "reach",
  "cardFor": 6,
  "things": [
    {
      "piece": "beachball",
      "size": 0.13,
      "at": {
        "x": 0.5,
        "y": 0.35
      },
      "moves": "bounce",
      "rules": [
        {
          "when": "touched",
          "then": [
            "kickUp",
            "score",
            {
              "sound": "pop"
            }
          ]
        }
      ]
    }
  ]
}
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

**Backgrounds (scene):** meadow, sunset, autumn, night, snow, beach

**Cubo (draw):** cubo (poses: reach, flap, lift, armsout, armsup, wave, clap, hug, jump, squat, march, lean, steer, duck, run, dance, wiggle, freeze, scrub, sweep, paddle, side, hold, tag, roll, shoot, swing, broom, back, watch, wings, tip; faces: smile, grin, wow, wink, tongue, joy, smirk)

**Animals:** raven, giraffe, bunny, bird, frog, elephant, penguin, dinosaur, lizard, owl, bee, fish, cat, dog, whale, bumblebee, monkey, bear, butterfly, turtle, duck, lion, panda, fox, pig, sheep, cow, horse, mouse, hedgehog, ladybug, snail, crab, octopus, dolphin, koala, kangaroo, flamingo, parrot, swan, seal

**Food:** apple, pear, strawberry, cupcake, lollipop, pumpkin, popcorn, jellybean, banana, orange, grapes, cherry, watermelon, carrot, cookie, icecream, pizza

**Nature:** tree, pine, bush, rock, puddle, fallenleaf, leaf, flower, palm, pinetree, roundtree, fern, volcano, egg, waterfall, snowflake, moon, wave, glowstar, snowball, sunflower, tulip, mapleleaf, mushroom, cactus, seedling, shell

**Things, props and places:** chest, basket, beachball, balloon, heart, star, block, cloud, sun, rainbow, hand, sunrise, raindrop, wind, cloudy, feather, dice, volleyball, gem, crown, gift, bell, musicnote, bomb, rocket, airplane, sailboat, kite, helicopter, ufo, robot, unicorn, superhero, pirate, ninja, astronaut, confetti, lightbulb, paintbrush, palette, gamepad, compass, clock, pencil, chain, key, wrench, tv, warning, sign, crane, tag, speech, pointer, acrobat, sleep, heartfull, house, player, snowman, car, train, castle, tent, drum, guitar, teddy, basketball, soccerball, umbrella, balloonemoji, people, tabletgrip

**Effects:** dot, ring, sparkle, hitburst, popring, sparkles, bubbles, firework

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

- `touch`: `touch.cherry`, `touch.tangerine`, `touch.sunflower`, `touch.mint`, `touch.lagoon`, `touch.skyBlue`, `touch.grape`, `touch.bubblegum`
- `fav`: `fav.sky`, `fav.orange`, `fav.green`, `fav.purple`, `fav.pink`, `fav.yellow`, `fav.teal`, `fav.red`, `fav.grey`
- `thing`: `thing.orange`, `thing.teal`, `thing.cocoa`, `thing.scarlet`
- `sky`: `sky.clear`, `sky.bright`, `sky.high`, `sky.mid`, `sky.low`, `sky.horizon`, `sky.mist`, `sky.sun`, `sky.sunGlow`, `sky.sunFace`
- `dusk`: `dusk.high`, `dusk.deep`, `dusk.rose`
- `autumn`: `autumn.straw`, `autumn.hay`, `autumn.amber`, `autumn.rust`
- `meadow`: `meadow.deep`, `meadow.leaf`, `meadow.fresh`, `meadow.grass`, `meadow.lawn`, `meadow.soft`, `meadow.far`, `meadow.haze`, `meadow.shade`, `meadow.sunny`, `meadow.sunlit`
- `earth`: `earth.bark`, `earth.path`, `earth.sand`, `earth.clay`, `earth.brick`, `earth.peach`, `earth.plumRoof`, `earth.snow`
- `fur`: `fur.charcoal`, `fur.brown`
- `shade`: `shade.light`, `shade.mid`, `shade.shadow`, `shade.ink`, `shade.inkSoft`, `shade.paper`, `shade.card`, `shade.line`
- `ui`: `ui.go`, `ui.gold`
- `night`: `night.sky`, `night.dusk`, `night.farHills`, `night.hills`, `night.grass`, `night.shade`, `night.moon`, `night.star`
- `space`: `space.deep`, `space.glow`, `space.nebula`, `space.rock`, `space.dust`, `space.shade`, `space.planet`, `space.star`
- `spring`: `spring.lawn`, `spring.hill`, `spring.hillFresh`, `spring.ridge`, `spring.far`, `spring.rock`, `spring.rockBrown`
- `summer`: `summer.seaFar`, `summer.sea`, `summer.seaNear`, `summer.foam`, `summer.sandWet`, `summer.sand`, `summer.dune`, `summer.grass`, `summer.castle`, `summer.door`, `summer.flag`, `summer.crab`, `summer.dolphin`, `summer.dolphinBelly`, `summer.gull`, `summer.gullWing`, `summer.gullMid`, `summer.rock`, `summer.wood`, `summer.hedge`, `summer.hedgeLight`, `summer.awning`, `summer.sky`, `summer.skyLow`
- `outer`: `outer.mint`, `outer.mintDeep`, `outer.rust`, `outer.coral`, `outer.coralRim`, `outer.teal`, `outer.tealRim`, `outer.stalk`, `outer.spot`
- `dino`: `dino.lilac`, `dino.lilacDeep`, `dino.lilacBelly`, `dino.gold`, `dino.goldBelly`, `dino.goldDeep`, `dino.plate`, `dino.spot`, `dino.horn`, `dino.iris`
- `sea`: `sea.sunlit`, `sea.deep`, `sea.far`, `sea.shade`, `sea.seaweed`, `sea.sand`, `sea.coral`, `sea.bubble`
- `beach`: `beach.sky`, `beach.skyLow`, `beach.sea`, `beach.sand`, `beach.sandDeep`, `beach.umbrella`, `beach.crab`, `beach.gull`, `beach.beak`
- `room`: `room.wall`, `room.wallLight`, `room.wallShade`, `room.woodLight`, `room.wood`, `room.woodDark`, `room.woodDeep`, `room.rug`, `room.rugDeep`, `room.rugCream`, `room.rugRust`, `room.rugGold`, `room.glow`, `room.haze`, `room.under`, `room.fairy`, `room.slat`, `room.slatDeep`, `room.dust`, `room.daylight`, `room.page`
- `toy`: `toy.red`, `toy.blue`, `toy.yellow`, `toy.green`, `toy.orange`, `toy.purple`, `toy.pink`, `toy.cream`, `toy.teddy`, `toy.teddyDeep`, `toy.steel`
- `zone`: `zone.rugWall`, `zone.rugWallLow`, `zone.rugSky`, `zone.rugBoard`, `zone.rugWoodFar`, `zone.rugWood`, `zone.rugRoof`, `zone.rugTeal`, `zone.rugBand`, `zone.rugTealLight`, `zone.cream`, `zone.rugLight`, `zone.rugGold`, `zone.rugSlate`, `zone.curtain`, `zone.accentRug`, `zone.citySky`, `zone.cityCream`, `zone.cityFar`, `zone.cityBlue`, `zone.cityLilac`, `zone.cityWood`, `zone.accentCity`, `zone.bedDark`, `zone.bedFrame`, `zone.bedSlat`, `zone.bedWall`, `zone.bedFloor`, `zone.bedFloorFar`, `zone.bedGlow`, `zone.bedSpill`, `zone.bedDust`, `zone.accentBed`, `zone.bookSage`, `zone.bookBlue`, `zone.bookSand`, `zone.bookRose`, `zone.accentShelf`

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

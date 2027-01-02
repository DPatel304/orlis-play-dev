# The Orlis game kit

The kit is the one thing a game imports from Orlis Play (decision [0140](decisions/0140-games-apart-from-the-platform.md)).
Every game is built against it: ours on Home and in LABS, and later outside creators' games. A game imports nothing else
from `app/src/`.

- `app/kit/index.js`: everything for a 2D game, and the parts every game shares (players, sound, a round).
- `app/kit/3d.js`: the soft 3D kit and the stage, for 3D games. It is its own entry so a 2D game never loads three.js.
  A 3D game imports from both.

```js
import { color, JumpWatch, sfx, scores } from '../../kit/index.js';
import { createStudio } from '../../kit/3d.js';      // 3D games only
```

## The promise

- Names are added, never removed or changed in a way that breaks a game. An old name is marked deprecated, keeps
  working, and points to its replacement.
- A real break is a new kit number (`KIT` in `app/src/kit.js`). The app keeps running games built for older kits, back
  to `MIN_KIT`.
- The names are a steady list (0312): `app/kit/names.json`, with the most used in [kit-list.md](kit-list.md). Adding one: `node tools/kit-list.mjs --write`.
- Each name is the very same object as in the module it comes from (`app/test/game-kit.test.mjs`), so moving a game onto
  the kit changes nothing it draws or does.
- In the Store's sandbox the camera and sound engines are stand-ins: a game gets the players' body points and asks for
  sounds. It never reaches the camera picture, the network or storage.
- A Store game does not carry the kit (kit 3, 2026-12-14): the app ships the whole kit once as the shared kit library
  (`app/kit/runtime/lib.js`) and puts it in front of the game in the sandbox, so the `.orlis` file holds only the game's own
  folder (Pop Party: 56 KB packed with its own copy of the kit, 9 KB without). `kit/build-orlis.mjs` does this for any game
  that imports only `kit/index.js` and its own folder; one that reaches anywhere else (`kit/3d.js`, say) is built the old way,
  with its own copy (kit 2). Because names are only ever added, an old game runs on a newer library.
- Adding to the kit is a shared-system change and needs the owner's OK.

## Our own games, downloaded

Every game on Home is packed on each merge (`app/kit/build-feed.mjs`) and downloaded when it is picked (decision
[0300](decisions/0300-games-download-when-picked.md), `app/src/services/own-games.js`). It plays in the page, not in the sandbox.

- The file holds the game and the kit parts it uses, as they were that day. A later kit change reaches it when it is packed
  again, which happens by itself on the merge that changes the kit.
- The **live parts** (`app/kit/live.mjs`) are not in the file: the game asks the app for them as it starts. They are the
  modules that hold what is happening now: the players, the sound, who is who, the open pictures, three.js. A module belongs
  there if two copies of it in one page would disagree. Never take a name away from one: games already out ask for it.
- **Songs, pictures and models** come with the app when two games or more use them, and with the game's download when only it does (decision
  [0304](decisions/0304-shared-songs-and-pictures-stored-once.md)). Packing finds the ones a game uses from its code, so write a
  picture's name whole (`'moon'`) or put the changing part last (`'spring-' + k`).
- **Cover pictures and the moving preview** of a game newer than the installed app come with the list, before Home shows the game.
- To play every Home game this way, as a TV does: `ORLIS_GAMES=download node tools/every-game.mjs --packed`.

## 1. Drawing in 2D

All of the 2D kit (`app/src/kit2d/index.js`, guide: [kit-2d.md](kit-2d.md)): the palette by name (`color`, `alpha`,
`tone`), the cube character and crew, juice (tweens, squash, particles, fly-ups), sprites, hand glow orbs, the HUD
pieces, Cubo's move cards, and the **art slots** (`aiOn`, `pic`, `drawPic`, `drawTinted`, `drawRecoloured` (a grey picture recoloured, its ink and leaf kept), `SLOTS`: pictures by name from
`app/src/assets/pictures/`, with the game's code art as the fallback; a Store game bundled without Vite always gets the code art; see kit-2d.md, "Art slots").

## 2. The players and their moves

- `pose`: each seat's body points (`pose.players()`). `BONES`, `MAX_PLAYERS`, `headOf`.
- `L`: landmark numbers. `PLAYER_COLORS`, `PLAYER_FAVS`: the four player colours.
- `tuned`: the owner's tuning values for moves.
- Move watchers, one per move, fed each frame: `JumpWatch` (with `HOP`), `LeanWatch`, `ArmsUpWatch` (and `armsUpOf`),
  `ArmsOutWatch`, `DuckWatch`, `WaveWatch` (and `handsFrom`), `RunWatch`, `StepWatch`, `ClimbWatch`, `ClapWatch`,
  `CrankWatch`, `HugWatch`, `MarchWatch`, `MoveWatch`.
- `Reach`, `reaches`, `measure`: how far each child can reach, from their own body.

## 3. Sound and music

- `sfx`, `music`: the shared sounds and the music's intensity.
- Beat timing: `SOFT`, `accentPulse`, `beatAt`, `pulseOf`, `secsPerBeat`, `BeatClock`, `AUDIO_OUT`.
- Songs: `songFor`, `songPlayer`, `songById` (a song by its own id, for a game that plays several), `pickedSong` (the song picked on the song picker for a game that lists `songs`). The countdown: `COUNTDOWN_CUE`, `COUNTDOWN_WORDS`. Recorded lines: `voice`, `lineTime`.
  The songs' notes and beats, for a game that moves to its song: `SONG_DATA`.

## 4. A round

- Scores and pops: `scores`, `fxState`, `POP_FONT`, `POP`, `popText`, `popLook`, `drawScorePop`, `Juice`, `clamp`, `lerp`, `spreadOut`, `skipTo`.
  A palette colour as `[r, g, b]`: `rgbOf`.
- The end-of-round burst's length: `BURST_SECS`.
- Moments in a round: `MOMENT`, `momentLife`, `cleanMoment`, `MomentRun`, `momentStamp`, `MomentSlot`.
- The results stage: `ResultsStage`, `DESIGN_W`, `DESIGN_H`, `FONT` (its lettering font), `lettering`, `standLandmarks`.
- HUD layout: `layoutDocks` (the HUD pieces come with the 2D kit). Grids: `gridOf`, `slot`. Pacing rules: `PACING`. Frame rate: `FRAME` (`FRAME.ms`, the time the app means to leave between frames: 60 a second unless the game says `fps: 30`), `FPS_DEFAULT`.
- The picture library: `assets`, `lock`, `unwrap`; the painted sun every outdoor game shares, `drawSun`
  (with `sunPainted`, whether the painted picture is in use, and `SUN_EYES`, where its face's eyes sit).

## 5. Avatars and the screen around a game

`shown`, `unseen`, `seatColour`, `awaySign` (a player the camera can't see, 0279: draw everyone `shown`; after 3 seconds `crew.lookOf` and `seatColour` turn grey and `body` puts the crossed-out camera over them, and a game that draws hands or a vehicle puts `awaySign` over it; rules still go by `present`), `Avatars`, `KID_SKINS`, `drawKid`, `hatHeight` (gifts worn on the head), `wornOf`, `drawBackLayer`, `drawTorsoFront`, `drawHeadFront`, `paintedLight`, `cuboLimb` (what a child wears, the light and the limbs, for a game that draws its own Cubo, as Ninja Course does: see docs/accessories.md), `handsMode`, `PAGE_S` (page transition time).

## 6. Game types

A game written as data plus its art; the type's engine runs the round.
- Scroll (Cosmic Cubo): `createScrollGame` (`app/src/games/types/scroll.js`).
- Run (Tiny Dash): `createRunGame`, and the route helpers `makeRoute`, `M`, `speedOf`, `steerRange`, `lanesFor`, `LANE`,
  `WAGON`, `WORLD`, `RUN_JUMP` (`app/src/games/types/run.js`, `run-route.js`).

## 7. Object looks

What a balloon, an apple or a toy wears: `lookFor`, `randomLook`, `lookOfColour`, `drawLook`, `paintRainbow`, `lookBit`,
`objectColours`, `OBJECT`, `PATTERN` (`app/src/games/balloon-look.js`).

## 8. The river set

Shared by Rapid Riders, Big Swing, Apple Catch, Pip's Way Home and Tumble Town.
- A game's testing keys (`app/src/tracking/keys.js`): `hearKeys` (`hearKeys(onKey)`), never a listener of its own.
- Reading a paddle stroke (`app/src/tracking/paddle.js`): `newPaddler`, `paddleStep`, `swingOf`, `readFlow`,
  `shoulders`, `handsMid`, `ramp`, `STROKE`, `GLIDE`, `FLOW_SHARE`, `SIDE`, `ANY`.
- A child's lean, -1..1 (`app/src/tracking/rider-lean.js`): `torsoLean`, `leanUnit`, and `riderLeanOf` (the lean with
  the shoulders' drift and the mouse; not the same as tracking's `leanOf`).
- The river and its things: `riverWorld`, `fishJump`, `dock`, `mist`, `splash`, `lilyPad`, `reeds` (`kit2d/rowing.js`);
  `raft`, `seatsFor`, `bladeNow`, `raftWake`, `noseWave`, `gem`, `coin`, `rubberDuck`, `buoy`, `gateLine`, `log`,
  `boulder`, `fallLip`, `plunge`, `ring`, `gateStar`, `rushLines`, `beachBall`, `swimRing`, `barrel`, `bumper`,
  `crocodile` (`kit2d/raft.js`); `bird` (`kit2d/rocket.js`).
- `penguin(c, x, base, s, { pose, dir, face, bob, shadow })`: The penguin of Pip's Way Home, for any snowy game: pose 'stand', 'flap' or 'hug', face 'smile' or 'happy'.

## 9. Body angles

A body's limbs as angles, compared with a shape (Toy Works, Dance Like Cubo, the tracking test): `limbAngles`, `angleDiff`,
`visOf`, `SEEN` (`app/src/tracking/body-angles.js`).

## 10. The cube kid

`CubeKid` (`app/src/toolbox/cube-kid.js`), one object so its short names don't clash with the kit's own: the shapes a child
can make (`STAND`, `POSES`, `POSE_IDS`, `posesFor`, `anglesOf`), matching a body to one (`MATCH`, `bodyAngles`,
`matchShape`), where the body is drawn (`BODY`, `kidBody`, `REACH`, `drawnAngles`), the cube kid drawn in a pose with its
stars (`drawKid`, `star`, `dizzy`; he is Home's own Cubo, 0236), and `seededRandom` for a planned round. Made for Toy Works; Dance Like Cubo uses it too.
Use it as `const { kidBody, drawKid } = CubeKid;`.

## 11. A canvas to paint on

`newCanvas` (`app/src/toolbox/draw-cache.js`), called as `newCanvas(w, h)`: a canvas for a game that bakes a picture of its own (a sprite, a texture, a still).
It is the page's canvas when the game is built in and an OffscreenCanvas in a downloaded game's sealed worker, so the game works
the same either way. Use it instead of `document.createElement('canvas')`, which a downloaded game does not have.

## 3D (`app/kit/3d.js`)

All of the 3D kit (`app/src/kit3d/index.js`, guide: [kit-3d.md](kit-3d.md)): renderer and materials, toys, characters,
camera mapping, the director, run art, the polish kit, the studio. The 3D Cubo wears what the child wears (`MODELS3D`, `wearParts`, `lookKey`: [accessories.md](accessories.md)). Plus the stage: `loadThree`, `Stage`, `WORLD_H`,
`FG_Z`, `toWorld`, `fromWorld`, and `strong` (a strong colour by palette name).

## Not yet in the kit

Every game now has its own folder (0140), and the per-game art that was in `app/src/kit2d/` and `app/src/kit3d/` (ballfield,
beach, leaf, glow party, river friends, Pterry's sky, Tumble Town's town...) moved with its game. Still shared, and in the
kit, because art is shared and never copied (a game's code lives in its folder, its pictures come from the kit): Pop
Party's scene and balloon animals (the 2D kit exports them), the river set (section 8: five games use it), and the
playroom toys and their flat toolkit (`app/src/toolbox/playroom.js`; the 2D kit exports the toys by name and the whole
toolkit as one object, `Playroom`, which Tiny Dash uses as `Playroom as A`).

Creator games made in Create use the smaller `Orlis` object (`app/kit/creator/runtime.js`), which will be built from
this kit.

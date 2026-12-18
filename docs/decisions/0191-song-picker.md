# 0191: A game may offer a song picker; Glow Beats has five songs
Status: Accepted
Date: 2026-12-17
## Context
The owner (2026-12-17): "For glow beats, I want multiple songs within the game. When I select glow beats, it should bring me to a menu where I can pick different songs."
He saw three mock-ups (a shelf of six, one big song at a time, touch-and-hold pads) and picked "one big song at a time". He then asked for two more songs in the
Glow Beats sound ("I really like the glow beats song you already made"), at the same speed as it, so his dance fits them.
## Decision
- A game may list `songs` in its metadata: `[{ id, name, colour }]`, each a registered song (`SONGS` in `app/src/audio/songs.js`). The shell then shows the
  song picker (`app/src/ui/song-picker.js`) on the way in: after the camera is up, before How to play. Play again keeps the song and skips the picker.
- The picker is one big card in the middle (the song's colour, a hexagon, its name, "Wave to play"), the songs before and after small at the sides, an
  arrow each side and a dot for each song. Point and wave, as every Orlis button: a wave at the big card plays it, a wave at an arrow or a side card flips.
  Left, Right and Enter on a keyboard or remote. Each song shown plays a few seconds of its hook. The world behind is the game's own (`backdrop(c, W, H, t)`).
- The pick is recorded with `pickSong(gameId, songId)`: `songFor(gameId)` then gives the picked song, so the song player opens and plays it, and the game is
  made with it (`create(n, { song })`, or `pickedSong(gameId)` from the kit).
- Glow Beats' songs: Glow Glow (its own), Sky High and Moon Bounce (new, 0080's way: original, ElevenLabs Music, the same 90 s, 120 bpm and eight
  sections as Glow Glow; Sky High euphoric piano house with a female lead, Moon Bounce bouncy electro house with a male lead), and Pop Party's and Keep It Up's
  songs as Bubble Pop and Bounce Along. A song with Glow Glow's shape gets the owner's dance beat for beat and its surprises on its own sections; another
  120 bpm song gets the same chart snapped to its own beats.
- Only songs at 120 bpm for now. The dance sits on the pacing rules' edges (moves 5 s apart, surprises 10 and 15 s apart), so a song whose beats fall
  elsewhere breaks them (Neon Night, Summer, Winter and Ninja Course were tried). A slower or faster song needs a dance of its own.
- The rehearsals and rigs (`?fx=0`, or a game opened with `?game=`) skip the picker (`?songpick=1` shows it); the Games and Home check picks the first song.
## Consequences
- Any game can offer songs the same way. New songs for Glow Beats are cheapest at 120 bpm with its eight sections.
- The asset review module grows by about 0.5 MB a song (its size limit is 12 MB now).
## Replaces
Nothing. It adds to 0080 (a game's song) and 0091 (the way in: the picker comes before How to play).

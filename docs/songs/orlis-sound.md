# The Orlis sound (decision 0080)

One sound for every game's song. The owner liked test 1 (Pop Party's hook, 20 s).

## Style (the music API's composition plan, used as-is in every song)
- Positive global styles: happy kids pop-rock; bright strummed electric and acoustic guitars; live drums; bouncy funky bass line; light horn stabs; tambourine; 118 bpm; major key; one solo female lead singer; warm, smiling, clear diction; simple melody within one octave, middle range; danceable.
- Negative global styles: choir; backing vocals; kids voices; harmonies; autotune; rap; dark; aggressive; distorted.
- Every section also has "solo lead vocal only" (positive) and "choir" (negative).

## Lyrics
- Very simple and repeatable: one hook that comes back at least three times, short commands ("reach up high", "tap the ball"), and short gaps for kids to shout back. No choir.

## Voices
- The singer is the music model's singer, kept the same by the description above. Converting the sung vocal to Jessica with the Voice Changer sounded bad (test 3), so it is not used.
- No spoken lines over the songs: no host cues and no Cubo cheers (0080).

## Service limits found
- A section is at least 3 s long.
- One generation at a time on the Starter plan; a second at once gets "system busy".
- Stem separation: `POST /v1/music/stem-separation` returns a zip of drums, guitar, vocals, bass, other and piano.

## Files (owner, 2026-12-01)
- **Shipped:** Opus at 96 kbps, stereo, in an .ogg or .webm file, as long as the round: about 1 MB for 90 s. It plays in every Chromium, so in the Windows app's WebView2 and in the test browser.
- **Master:** the music service's 192 kbps MP3 is kept in `docs/songs/audio/` and is never shipped.
- **Where each song lives:** with its game. Built-in games carry it in the app; a store game will carry its song inside its own package, so a family stores only the songs of the games they have.
- **Size check:** 100 games come to about 100 MB in all; a song adds about half a second to a game's download.

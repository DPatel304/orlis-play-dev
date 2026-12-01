# The Orlis sound (owner, 2026-12-01; still being tested)

One sound for every game's song. The owner liked test 1 (Pop Party's hook, 20 s).

## Style (the music API's composition plan, used as-is in every song)
- Positive global styles: happy kids pop-rock; bright strummed electric and acoustic guitars; live drums; bouncy funky bass line; light horn stabs; tambourine; 118 bpm; major key; one solo female lead singer; warm, smiling, clear diction; simple melody within one octave, middle range; danceable.
- Negative global styles: choir; backing vocals; kids voices; harmonies; autotune; rap; dark; aggressive; distorted.
- Every section also has "solo lead vocal only" (positive) and "choir" (negative).

## Lyrics
- Very simple and repeatable: one hook that comes back at least three times, short commands ("reach up high", "tap the ball"), and short gaps for kids to shout back. No choir.

## Voices
- The singer is the music model's singer, kept the same by the description above. Converting the sung vocal to Jessica with the Voice Changer sounded bad (test 3), so it is not used.
- Jessica is the spoken host and Cubo the cheerleader (`voices.md`).

## Service limits found
- A section is at least 3 s long.
- One generation at a time on the Starter plan; a second at once gets "system busy".
- Stem separation: `POST /v1/music/stem-separation` returns a zip of drums, guitar, vocals, bass, other and piano.

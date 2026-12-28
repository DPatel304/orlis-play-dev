"""Ninja Course's song, put together from four takes of one plan (docs/songs/ninja-course.plan.json), all at 150 bpm.
Each take kept coming back to its one tune, so each lends its tune once, and the key climbs C minor, C# minor, D minor, then drops to A minor.
Every join falls on a bar's first beat. The file begins in the middle of take 2's opening, whose first bars are its last ones: going round is the take simply playing on.
It runs on .1 s past its end, so the game can go round inside it, clear of the few milliseconds an encoder spoils at each edge (loop-audio.js).
  python3 ninja-course-assemble.py <folder with t0..t3.wav> <out.wav>"""
import subprocess, sys, wave
import numpy as np
R, BAR = 48000, 1.6
FIRST = {'t0': .03, 't1': .004, 't2': .005, 't3': .003}          # each take's first beat, seconds
PARTS = [('t2', 16, 32), ('t2', 64, 80), ('t0', 8, 24), ('t0', 80, 88), ('t1', 8, 32), ('t3', 104, 120), ('t2', 96, 104), ('t2', 8, 16)]     # take, from bar, to bar
PRE, TAIL = round(.006 * R), round(.45 * R)                      # a part comes in just before its beat; the one before rings on under it
where, out = sys.argv[1], sys.argv[2]
def load(t):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{where}/{t}.wav', '-ac', '2', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2)
takes = {t: load(t) for t in FIRST}
at = lambda t, bar: round((FIRST[t] + bar * BAR) * R)
N = round(sum(b - a for _, a, b in PARTS) * BAR * R)
song, pos = np.zeros((N, 2)), 0
for i, (t, a, b) in enumerate(PARTS):
    x, n = takes[t], round((b - a) * BAR * R)
    joined = lambda p, q: p[0] == q[0] and p[2] == q[1]           # the take just plays on: no join to make
    before, after = joined(PARTS[i - 1], PARTS[i]), joined(PARTS[i], PARTS[(i + 1) % len(PARTS)])
    pre, tail = 0 if before else PRE, 0 if after else TAIL
    s = x[at(t, a) - pre:at(t, a) + n + tail] * (.16 / np.sqrt((x[at(t, a):at(t, a) + n] ** 2).mean()))
    if pre: s[:pre] *= np.linspace(0, 1, pre)[:, None]
    if tail: s[-tail - PRE:] *= np.linspace(1, 0, tail + PRE)[:, None] ** 2
    np.add.at(song, np.arange(pos - pre, pos + n + tail) % N, s)
    pos += n
song = np.concatenate([song, song[:round(.1 * R)]]) * .89 / np.abs(song).max()
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((song * 32767).astype('<i2').tobytes())

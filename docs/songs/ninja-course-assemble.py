"""Ninja Course's song: three minutes that go round for ever, out of one 30 s take of docs/songs/ninja-course.plan.json at 160 bpm (a bar is 1.5 s).
The take has one tune, so what changes is what is playing (everything, the drums alone, the tune with the drums far off, the quiet marimba with its roll), which bars, and the key.
No two of the six turns are built alike, and the last one ends in the key the first begins in. Every join falls on a bar's first beat, and the end rings on under the beginning like any other join.
It runs on .1 s past its end, so the game can go round inside it, clear of the few milliseconds an encoder spoils at each edge (loop-audio.js).
  python3 ninja-course-assemble.py <take.mp3> <out.wav>"""
import subprocess, sys, wave
import numpy as np
R, BAR, FIRST = 48000, 72000, 720                               # samples a bar; just before the take's first beat
FADE, WIN, HOP = 480, 4096, 1024
A, B, C, D = [8, 9, 10, 11, 12, 13, 14, 15], [16, 17, 14, 15, 10, 13, 12, 11], [12, 13, 16, 17], [10, 11, 14, 15]     # the full bars, in four orders (the chords go two by two: an even bar, then an odd one)
QUIET, ROLL = [0, 1, 2, 3], [4, 5, 6, 7]
TURNS = [                                                       # the key (semitones up), then what plays: how, which bars
    (0, [('all', A), ('drums', C), ('all', B)]),
    (3, [('all', ROLL), ('all', B), ('far', D), ('all', C)]),
    (-2, [('drums', D), ('all', A), ('all', QUIET), ('all', ROLL)]),
    (5, [('all', A), ('all', C), ('drums', A[:4]), ('all', D)]),
    (2, [('far', A), ('all', ROLL), ('all', B)]),
    (0, [('all', QUIET), ('drums', D), ('all', C), ('all', D), ('all', ROLL)])]
LOUD = {'all': .16, 'drums': .13, 'far': .11}

def load(semis):
    shift = f'rubberband=pitch={2 ** (semis / 12)}:pitchq=quality,' if semis else ''
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-af', f'{shift}aresample={R}', '-ac', '2', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2)

def median(m, n, axis):
    pad = [(0, 0), (0, 0)]; pad[axis] = (n // 2, n // 2)
    return np.median(np.lib.stride_tricks.sliding_window_view(np.pad(m, pad, 'edge'), n, axis), -1)

def drums(x):                                                   # what is short and at every pitch (a hit) stays, what is long and at one pitch (a note) goes
    w, out = np.hanning(WIN + 1)[:-1], np.zeros_like(x, float)
    for ch in range(2):
        s = np.fft.rfft(np.lib.stride_tricks.sliding_window_view(np.pad(x[:, ch], WIN), WIN)[::HOP] * w)
        m = np.abs(s); hit, note = median(m, 31, 1) ** 2, median(m, 17, 0) ** 2
        y = np.zeros(len(x) + 3 * WIN)
        for k, f in enumerate(np.fft.irfft(s * hit / (hit + note + 1e-12)) * w / 1.5): y[k * HOP:k * HOP + WIN] += f
        out[:, ch] = y[WIN:WIN + len(x)]
    return out

def takes(semis):
    x = load(semis); d = drums(x)
    return {'all': x, 'drums': d, 'far': x - .8 * d}

played = {semis: takes(semis) for semis in {s for s, _ in TURNS}}
bars = [(semis, how, b, part) for semis, parts in TURNS for how, part in parts for b in part]
song, ramp = np.zeros((len(bars) * BAR, 2)), np.linspace(0, 1, FADE)[:, None]
for i, (semis, how, b, part) in enumerate(bars):                # (each bar fades over the .01 s before its beat, into the bar before it)
    x = played[semis][how]; spans = np.concatenate([x[FIRST + q * BAR:FIRST + (q + 1) * BAR] for q in part])
    lo = FIRST + b * BAR - FADE; s = np.pad(x[max(0, lo):lo + BAR + FADE], ((max(0, -lo), 0), (0, 0))) * LOUD[how] / np.sqrt((spans ** 2).mean())
    s[:FADE] *= ramp; s[-FADE:] *= ramp[::-1]
    np.add.at(song, np.arange(i * BAR - FADE, (i + 1) * BAR) % len(song), s)
song = np.concatenate([song, song[:round(.1 * R)]]); song = np.tanh(song * 1.4) * .89
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((song * 32767).astype('<i2').tobytes())
print(len(bars), 'bars')

"""Turbo Cubo's song out of one 30 s take at 160 bpm (a bar is 1.5 s): from docs/songs, python3 turbo-cubo-assemble.py
   Four bars for the countdown, then laps of tune, breather, tune, each lap a tone higher than the one before, 138 s in all: as long as a race can last."""
import subprocess
import numpy as np
SR, BAR, FADE = 44100, 66150, 441
TAKE, OUT = 'audio/turbo-cubo-parts/take-1.mp3', 'audio/turbo-cubo.mp3'
TUNE, REST, LINE = range(0, 8), range(8, 16), range(0, 4)          # which bars of the take

def load(semis):
    f = f'rubberband=pitch={2 ** (semis / 12)}:pitchq=quality,' if semis else ''
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', TAKE, '-af', f + f'aresample={SR}', '-ac', '2', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2)

def part(x, bars):                                  # bars in a row, with a little of what comes before and after to fade over
    a, b = bars[0] * BAR, (bars[-1] + 1) * BAR
    y = np.zeros((b - a + 2 * FADE, 2), np.float32); lo = max(0, a - FADE); piece = x[lo:b + FADE]; y[lo - a + FADE:lo - a + FADE + len(piece)] = piece
    ramp = np.sin(np.linspace(0, np.pi / 2, 2 * FADE))[:, None]; y[:2 * FADE] *= ramp; y[-2 * FADE:] *= ramp[::-1]
    return y

def lowpassed(y):                                   # a loud take has no quiet start: the countdown opens up from muffled to clear
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'lowpass=f=350', '-f', 'f32le', '-'], input=y.tobytes(), capture_output=True, check=True).stdout
    low = np.frombuffer(p, np.float32).reshape(-1, 2)[:len(y)]; mix = np.linspace(0, 1, len(y))[:, None] ** 3
    return low * (1 - mix) * 0.8 + y[:len(low)] * mix

takes = [load(s) for s in (0, 2, 4, 5, 7)]; line = part(takes[0], LINE)
song = [lowpassed(line)]
for lap in range(5): song += [part(takes[lap], TUNE), part(takes[lap], REST), part(takes[lap], TUNE)][:3 if lap < 4 else 1]
total = np.zeros((sum(len(p) - 2 * FADE for p in song) + 2 * FADE, 2), np.float32); at = 0
for p in song: total[at:at + len(p)] += p; at += len(p) - 2 * FADE
total = total[FADE:-FADE][:92 * BAR].copy(); total[-SR:] *= np.linspace(1, 0, SR)[:, None]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'alimiter=limit=0.9', '-c:a', 'libmp3lame', '-b:a', '192k', OUT], input=np.clip(total, -1.5, 1.5).astype(np.float32).tobytes(), check=True)
print(OUT, len(total) / SR)

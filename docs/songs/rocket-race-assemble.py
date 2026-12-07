"""Rocket Race's song, assembled (decisions 0084, 0085): Cubo's countdown, the song (voice turned up), and four FREEZE! stops.
   python3 docs/songs/rocket-race-assemble.py   ->   docs/songs/audio/rocket-race.mp3 (the master; build-song encodes the shipped .ogg)
   Parts in audio/rocket-race-parts/: song.mp3 (the music service's song, plan rocket-race.plan.json), its vocals.mp3 and music.mp3
   (stem separation), and Cubo's lines in cubo/ (text to speech, docs/songs/voices.md). Needs ffmpeg and numpy. Times: rocket-race.times.json.
   The round is 90 s (owner, 2026-12-07): the song is used from songStart to songEnd (the groove's long wordless intro and the silent tail are shortened),
   songCuts are in the time of that trimmed song, and each freeze is freezeSecs long."""
import subprocess, json, os, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); P = os.path.join(HERE, 'audio', 'rocket-race-parts')
R = 44100
CUBO = 'asetrate=44100*1.1,aresample=44100,atempo=0.9091,highpass=f=110,lowpass=f=9000'   # Cubo's small pitch lift (voices.md)
def load(f, fx='anull', ch=2):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(P, f), '-af', fx, '-ac', str(ch), '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, ch).copy()
def trim(x, thr=0.01):
    on = np.where(np.abs(x).max(1) > thr)[0]; return x[max(0, on[0] - 220):on[-1] + 2205]
def level(w, target):
    m = np.abs(w).max(1); r = np.sqrt((w[m > m.max() * 0.3] ** 2).mean()); return w * (target / r)
def fade(a, inn):
    r = np.linspace(0, 1, len(a))[:, None] if inn else np.linspace(1, 0, len(a))[:, None]; return a * r
T = json.load(open(os.path.join(HERE, 'rocket-race.times.json')))
rng = np.random.default_rng(7)
# the song: the voice twice as loud, the music a little under (owner, 2026-12-02)
v = load('vocals.mp3'); mus = load('music.mp3'); L = min(len(v), len(mus)); song = v[:L] * 2.0 + mus[:L] * 0.7
s0, s1 = int(T.get('songStart', 0) * R), int(T['songEnd'] * R) if 'songEnd' in T else L
song = song[s0:s1].copy(); song[:int(0.015 * R)] = fade(song[:int(0.015 * R)], True); song[-int(0.2 * R):] = fade(song[-int(0.2 * R):], False)   # (starts on a beat, ends in the silent tail)
# the countdown: one number a second, all at one level; BLAST OFF! louder, the song starting under it; an engine rumble swelling
PRE = T['blastOff']; pre = np.zeros((int((PRE + 3) * R), 2), np.float32); t = np.arange(len(pre)) / R
k = np.ones(400) / 400; rum = np.convolve(np.convolve(rng.standard_normal(len(pre)), k, 'same'), k, 'same')
rum = rum / np.abs(rum).max() * np.clip(t / PRE, 0, 1) ** 1.6 * 0.35 + np.sin(2 * np.pi * (40 + 30 * t / PRE) * t) * 0.12 * np.clip(t / PRE, 0, 1)
rum[int(PRE * R):] *= np.linspace(1, 0, len(rum) - int(PRE * R)); pre += np.stack([rum, rum], 1).astype(np.float32)
for i, n in enumerate(['Ten', 'Nine', 'Eight', 'Seven', 'Six', 'Five', 'Four', 'Three', 'Two', 'One']):
    w = level(trim(load(f'cubo/{n}.mp3', CUBO)), 0.12) * 1.6; at = int(i * R); pre[at:at + len(w)] += w
w = level(trim(load('cubo/blast-off.mp3', CUBO)), 0.2) * 1.6; at = int((PRE - 0.15) * R); pre[at:at + len(w)] += w[:len(pre) - at]
song[:int(3 * R)] += pre[int(PRE * R):int((PRE + 3) * R)]
# FREEZE!: the music cut dead on Cubo's first sound, an icy shhk, then quiet until the 4 s are up
fz = trim(load('cubo/freeze.mp3', CUBO), 0.02) * 1.8
n = int(0.35 * R); tt = np.arange(n) / R; shh = rng.standard_normal(n); shh = (shh - np.convolve(shh, np.ones(6) / 6, 'same')) * np.exp(-tt * 11) * 0.5
def freeze():
    b = np.zeros((int(T['freezeSecs'] * R), 2), np.float32); b[:n] += np.stack([shh, shh], 1); b[:len(fz)] += fz; return b
out = [pre[:int(PRE * R)]]; prev = 0
for c in T['songCuts']:
    i = int(c * R); seg = song[prev:i].copy(); seg[-220:] = fade(seg[-220:], False)
    if prev: seg[:220] = fade(seg[:220], True)
    out += [seg, freeze()]; prev = i
seg = song[prev:].copy(); seg[:220] = fade(seg[:220], True); out.append(seg)
y = np.concatenate(out); pk = np.abs(y).max(); y = y / pk * 0.97 if pk > 0.97 else y
dst = os.path.join(HERE, 'audio', 'rocket-race.mp3')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-b:a', '192k', dst], input=y.astype(np.float32).tobytes(), check=True)
print(dst, round(len(y) / R, 2), 's')

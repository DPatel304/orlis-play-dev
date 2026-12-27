"""The outer space behind Cubo's Board Game's cube planet: app/src/art/pilot/planet-sky.webp (Pillow and numpy; run from app/: python3 tools/planet-sky.py).
Deep blue to violet, glowing clouds of gas along a band of stars, a big ringed planet, a teal moon with craters and two small far worlds, all lit from the upper left."""
import numpy as np
from PIL import Image

W, H = 1920, 1620
rng = np.random.default_rng(5)
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
def ramp(t, stops):
    xs = [s[0] for s in stops]; cs = np.array([rgb(s[1]) for s in stops])
    return np.stack([np.interp(t, xs, cs[:, k]) for k in range(3)], -1).astype(np.float32)
def noise(cell, rough=0.55, octaves=5):
    """soft clouds, 0 to 1: random dots blown up, finer and fainter each time"""
    out = np.zeros((H, W), np.float32)
    for o in range(octaves):
        n = max(2, int(cell / 2 ** o)); g = rng.random((H // n + 3, W // n + 3), np.float32)
        out += np.asarray(Image.fromarray(g).resize((W, H), Image.BICUBIC)) * rough ** o
    return (out - out.min()) / (out.max() - out.min())
def lay(col, a): sky[:] += (col - sky) * a[..., None]

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
sky = ramp(yy / H, [(0, '#0d1140'), (0.3, '#241a66'), (0.5, '#4a2a8f'), (0.62, '#7a3a9e'), (0.8, '#4a2a8f'), (1, '#241a66')])
# the glowing gas: each colour in its own patches, thickest along a band that climbs to the right
band = np.exp(-((yy - (0.62 * H - 0.3 * (xx - W / 2))) / (0.2 * H)) ** 2)
for tint, cell, low, much in (('#ff5fb0', 520, 0.42, 0.75), ('#36c9d9', 460, 0.52, 0.7), ('#ffb46b', 380, 0.6, 0.6)):
    lay(rgb(tint), np.clip((noise(cell) - low) / 0.4, 0, 1) ** 1.3 * (0.25 + 0.75 * band) * much)
lay(rgb('#150f45'), np.clip((noise(300) - 0.55) / 0.3, 0, 1) * band * 0.45)   # (dark dust, for depth)
# the stars: many small, a few big ones with a cross of light
for i in range(1500):
    x, y = rng.random() * W, rng.random() * H
    if i > 500 and rng.random() > band[int(y), int(x)]: continue
    big = i < 26; r = rng.uniform(2.6, 4.4) if big else 0.7 + rng.random() ** 3 * 1.9; n = 40 if big else 5
    s = np.s_[max(0, int(y) - n):int(y) + n + 1, max(0, int(x) - n):int(x) + n + 1]; dx, dy = np.abs(xx[s] - x), np.abs(yy[s] - y); d = np.hypot(dx, dy)
    a = np.clip(r + 0.5 - d, 0, 1) * rng.uniform(0.6, 1)
    if big: a = np.maximum(a, np.maximum(np.exp(-d / 7) * 0.5, np.maximum(np.clip(1 - dx / 34, 0, 1) ** 2 * np.exp(-(dy / 1.3) ** 2), np.clip(1 - dy / 34, 0, 1) ** 2 * np.exp(-(dx / 1.3) ** 2))))
    sky[s] += (rgb(('#ffffff', '#fff1c9', '#cfe6ff', '#ffd6ec')[i % 4]) - sky[s]) * a[..., None]

def world(cx, cy, r, stops, tilt=0.0, stripes=0.0, craters=(), ring=None, glow='#ffffff'):
    """a ball: bands of colour across it, craters, lit from the upper left, a thin glow round it; ring: its colours, drawn behind the ball above and before it below"""
    dx, dy = (xx - cx) / r, (yy - cy) / r; d = np.hypot(dx, dy); u, v = dx * np.cos(tilt) + dy * np.sin(tilt), dy * np.cos(tilt) - dx * np.sin(tilt)
    lay(rgb(glow), np.exp(-np.maximum(0, d - 1) * 5) * 0.4 * (d > 0.98))
    def rings(front):
        if not ring: return
        q = np.hypot(u, v / 0.27); a = np.clip((q - 1.32) * r / 3, 0, 1) * np.clip((2.15 - q) * r / 3, 0, 1) * np.where(np.abs(q - 1.82) < 0.035, 0.25, 0.95)
        lay(ramp((q - 1.32) / 0.83, ring), a * np.clip((v if front else -v) * r + 0.5, 0, 1))
    rings(False)
    z = np.sqrt(np.maximum(0, 1 - d * d)); t = np.clip(0.5 + v * 0.5 + stripes * np.sin(v * 11 + 0.5 * np.sin(u * 3)), 0, 1); col = ramp(t, stops); light = np.clip(-0.55 * dx - 0.5 * dy + 0.62 * z, 0, 1)
    for a, b, c in craters:
        e = np.hypot(dx - a, dy - b) / c; col *= (1 - 0.2 * np.clip((1 - e) * r * c / 2, 0, 1))[..., None]; light = light + 0.16 * np.exp(-((e - 1) / 0.12) ** 2) * ((dx - a) + (dy - b) > 0)
    col = col * (0.36 + 0.78 * light)[..., None] + rgb('#3a2a8a') * (0.3 * (1 - np.clip(light * 2, 0, 1)))[..., None] + 60 * np.clip(light - 0.86, 0, 1)[..., None]
    lay(np.clip(col, 0, 255), np.clip((1 - d) * r + 0.5, 0, 1)); rings(True)

# (the game shows the top two thirds with the whole planet in sight, and slides down to the bottom two thirds close in, where only a strip along the top of the screen is sky:
#  the big ones hang where both see them)
world(0.835 * W, 0.415 * H, 118, [(0, '#ffd9a0'), (0.35, '#ff9d6e'), (0.6, '#ffc58a'), (1, '#e8607a')], -0.32, 0.16, ring=[(0, '#ffe7bd'), (0.5, '#f7a8c4'), (1, '#a78bff')], glow='#ffb08a')
world(0.225 * W, 0.395 * H, 66, [(0, '#8ff0e0'), (1, '#3fb3c9')], 0.3, 0.05, [(-0.25, -0.2, 0.24), (0.32, 0.12, 0.17), (-0.1, 0.45, 0.2), (0.25, -0.5, 0.12)], glow='#7fe9ff')
world(0.29 * W, 0.075 * H, 34, [(0, '#ffe08a'), (1, '#f58f5a')], 0.5, 0.12, glow='#ffd37a')
world(0.7 * W, 0.06 * H, 24, [(0, '#e3c6ff'), (1, '#9a6bf0')], 0, 0, [(-0.2, -0.1, 0.28), (0.35, 0.3, 0.2)], glow='#c9a4ff')
out = Image.fromarray(np.clip(sky + rng.uniform(-0.8, 0.8, sky.shape), 0, 255).astype(np.uint8)); out.save('src/art/pilot/planet-sky.webp', quality=86, method=6)

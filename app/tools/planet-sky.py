"""The outer space behind Cubo's Board Game's cube planet: app/src/assets/pictures/planet-sky.webp (Pillow and numpy; run from app/: python3 tools/planet-sky.py).
Deep blue to violet, a faint glow of gas along a band and a few stars: calm, so the planet in front stands out (the owner: "a little too busy")."""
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
sky = ramp(yy / H, [(0, '#0d1140'), (0.3, '#241a66'), (0.5, '#3d2780'), (0.62, '#5a3190'), (0.8, '#3d2780'), (1, '#241a66')])
# the glowing gas: each colour in its own patches, thickest along a band that climbs to the right
band = np.exp(-((yy - (0.62 * H - 0.3 * (xx - W / 2))) / (0.2 * H)) ** 2)
for tint, cell, low, much in (('#c65fc0', 700, 0.42, 0.48), ('#3f8fd0', 620, 0.5, 0.42)):
    lay(rgb(tint), np.clip((noise(cell) - low) / 0.4, 0, 1) ** 1.3 * (0.25 + 0.75 * band) * much)
# the stars: small ones, and a few big ones with a cross of light
for i in range(420):
    x, y = rng.random() * W, rng.random() * H
    if i > 200 and rng.random() > band[int(y), int(x)]: continue
    big = i < 7; r = rng.uniform(2.2, 3.2) if big else 0.7 + rng.random() ** 3 * 1.4; n = 40 if big else 5
    s = np.s_[max(0, int(y) - n):int(y) + n + 1, max(0, int(x) - n):int(x) + n + 1]; dx, dy = np.abs(xx[s] - x), np.abs(yy[s] - y); d = np.hypot(dx, dy)
    a = np.clip(r + 0.5 - d, 0, 1) * rng.uniform(0.35, 0.85)
    if big: a = np.maximum(a, np.maximum(np.exp(-d / 7) * 0.5, np.maximum(np.clip(1 - dx / 34, 0, 1) ** 2 * np.exp(-(dy / 1.3) ** 2), np.clip(1 - dy / 34, 0, 1) ** 2 * np.exp(-(dx / 1.3) ** 2))))
    sky[s] += (rgb(('#ffffff', '#fff1c9', '#cfe6ff', '#ffd6ec')[i % 4]) - sky[s]) * a[..., None]

out = Image.fromarray(np.clip(sky + rng.uniform(-0.8, 0.8, sky.shape), 0, 255).astype(np.uint8)); out.save('src/assets/pictures/planet-sky.webp', quality=86, method=6)

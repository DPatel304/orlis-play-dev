"""The painted sunset behind Cubo's Board Game's cube planet: app/src/art/pilot/planet-sky.webp (Pillow and numpy; run from app/: python3 tools/planet-sky.py).
A sky from dusk blue to gold with a few stars and a low sun, and puffy clouds: each is a pile of soft balls, lit from the sun's side, warm on top and lilac below."""
import numpy as np
from PIL import Image, ImageFilter

W, H, SUN = 1920, 1620, (0.83, 0.4)
rng = np.random.default_rng(8)
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
def ramp(t, stops):
    xs = [s[0] for s in stops]; cs = np.array([rgb(s[1]) for s in stops])
    return np.stack([np.interp(t, xs, cs[:, k]) for k in range(3)], -1).astype(np.float32)

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
sky = ramp(yy / H, [(0, '#4f63b0'), (0.19, '#8a7cc4'), (0.35, '#e59aae'), (0.5, '#ffbd86'), (0.67, '#ffdf9c')])
for _ in range(80):
    x, y, r = rng.random() * W, rng.random() ** 1.3 * H * 0.23, 0.8 + rng.random() * 1.6
    x0, y0 = int(x) - 4, int(y) - 4; s = np.s_[max(0, y0):y0 + 9, max(0, x0):x0 + 9]
    a = np.clip(r + 0.5 - np.hypot(xx[s] - x, yy[s] - y), 0, 1)[..., None] * (1 - y / (H * 0.24)); sky[s] += (255 - sky[s]) * a
far = np.hypot(xx - SUN[0] * W, yy - SUN[1] * H) / H
glow = np.interp(far, [0, 0.047, 0.052, 0.13, 0.33], [1, 0.97, 0.5, 0.26, 0])[..., None]
sky += (ramp(far, [(0, '#fffbe2'), (0.053, '#fff0b8'), (0.27, '#ffc99a')]) - sky) * glow

def cloud(cx, base, w, alpha):
    """a flat-bottomed heap: big balls in a row, smaller ones over them; the nearest ball at each point is lit by the way its surface faces"""
    big = [(cx + u * w * 0.36, base - w * 0.05, w * (0.135 - 0.06 * abs(u) ** 1.5) * rng.uniform(0.9, 1.1)) for u in np.linspace(-1, 1, 7)]
    big += [(cx + rng.uniform(-0.17, 0.17) * w, base - w * rng.uniform(0.09, 0.15), w * rng.uniform(0.08, 0.11)) for _ in range(5)]
    balls = [(x, y, 0, r) for x, y, r in big]
    for x, y, r in big:
        for a in rng.uniform(0.05, 0.95, 9) * np.pi: balls.append((x + np.cos(a) * r * 0.85, y - np.sin(a) * r * 0.85, r * rng.uniform(0, 0.5), r * rng.uniform(0.28, 0.5)))
        for _ in range(5): balls.append((x + rng.uniform(-1, 1) * r, y + rng.uniform(-0.4, 0.5) * r, r * rng.uniform(0.35, 0.7), r * rng.uniform(0.4, 0.65)))   # (and in front, so no seams show)
    x0, x1, y0, y1 = [int(v) for v in (max(0, cx - w * 0.6), min(W, cx + w * 0.6), max(0, base - w * 0.42), min(H, base + w * 0.12))]
    X, Y = xx[y0:y1, x0:x1], yy[y0:y1, x0:x1]; top = np.full(X.shape, -1e9, np.float32); light = np.zeros_like(top); cover = np.zeros_like(top)
    for x, y, z, r in balls:
        dx, dy = X - x, Y - y; d2 = dx * dx + dy * dy; inside = d2 < r * r; up = np.sqrt(np.maximum(0, r * r - d2)); hit = inside & (z + up > top)
        lit = (0.45 * dx * np.sign(SUN[0] * W - cx) - 0.75 * dy + 0.45 * up) / r
        top[hit] = (z + up)[hit]; light[hit] = lit[hit]; cover = np.maximum(cover, np.clip((r - np.sqrt(d2)) / 2, 0, 1))
    high = np.clip((base - Y) / (w * 0.24), 0, 1)
    soft = lambda a, r: np.asarray(Image.fromarray(np.clip(a * 127 + 64, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32) / 127 - 0.5
    tone = np.clip(0.18 + 0.34 * soft(light, w * 0.004) + 0.16 * soft(light, w * 0.03) + 0.36 * high, 0, 1)
    col = ramp(tone, [(0, '#a893cf'), (0.3, '#cfa5cb'), (0.52, '#f3b9b9'), (0.74, '#ffdcc2'), (1, '#fffaf0')])
    a = (cover * np.clip((base + w * 0.02 - Y) / (w * 0.09), 0, 1) * alpha)[..., None]; sky[y0:y1, x0:x1] += (col - sky[y0:y1, x0:x1]) * a

# (the game shows the top two thirds with the whole planet in sight, and slides down to the bottom two thirds close in, where the clouds are a sea)
heaps = [(0.08, 0.33, 400, 0.6), (0.78, 0.28, 340, 0.55), (0.36, 0.41, 300, 0.45), (0.04, 0.55, 760, 0.96), (0.95, 0.58, 760, 0.96), (0.47, 0.66, 900, 1), (0.13, 0.72, 980, 1), (0.82, 0.74, 1050, 1),
         (0.45, 0.82, 1100, 1), (0.02, 0.88, 1000, 1), (0.95, 0.9, 1100, 1), (0.5, 0.98, 1250, 1), (0.14, 1.04, 1200, 1), (0.85, 1.06, 1250, 1)]
for x, y, w, alpha in heaps: cloud(x * W, y * H, w, alpha)
out = Image.fromarray(np.clip(sky + rng.uniform(-0.8, 0.8, sky.shape), 0, 255).astype(np.uint8)); out.save('src/art/pilot/planet-sky.webp', quality=88, method=6)

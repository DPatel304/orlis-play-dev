import sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
def flatten(name, pick, dst):
    im = Image.open(f'{src}/{name}.png').convert('RGBA').resize((2560, 320), Image.LANCZOS)
    p = im.load(); w, h = im.size
    greens = []
    for y in range(0, h, 2):
        for x in range(0, w, 8):
            r, g, b, a = p[x, y]
            if a > 200 and g > r + 15 and g > b + 15: greens.append((r, g, b))
    lum = lambda c: 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]
    greens.sort(key=lum); n = len(greens)
    part = greens[: n * 2 // 5] if pick == 'dark' else greens[n * 3 // 5:]
    tgt = tuple(round(sum(c[i] for c in part) / len(part)) for i in range(3))
    for y in range(h):
        for x in range(w):
            r, g, b, a = p[x, y]
            if a and g > r + 10 and g > b + 10: p[x, y] = tgt + (a,)      # every green to the one tone; flowers (white, yellow) stay
    im.save(f'{out}/{dst}.webp', 'WEBP', quality=82, method=6); print(dst, tgt)
flatten('layer-mid~3', 'dark', 'layer-mid')
flatten('layer-near~3', 'light', 'layer-near')

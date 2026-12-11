import sys
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
def trim(im, keepw=False):
    a = im.getchannel('A').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
    im.putalpha(a); bb = a.getbbox()
    if keepw: bb = (0, bb[1], im.size[0], im.size[3] if False else im.size[1])
    return im.crop(bb)
def fit(im, long):
    w, h = im.size; k = long / max(w, h)
    return im.resize((max(1, round(w*k)), max(1, round(h*k))), Image.LANCZOS)
def save(im, name, q=88):
    im.save(f'{out}/{name}.webp', 'WEBP', quality=q, method=6); print(name, im.size)
cut = lambda n: Image.open(f'{src}/{n}.png').convert('RGBA')
# hills and the grass strip keep their full width (flat bottoms that run edge to edge; the grass strip tiles left to right)
def full(n):
    im = cut(n); a = im.getchannel('A'); bb = a.getbbox()
    # the hill's bottom row: make it solid so no light seam shows where it meets what is below
    im = im.crop((bb[0], bb[1], bb[2], im.size[1])); p = im.load(); w, h = im.size
    for y in range(h - 3, h):
        for x in range(w):
            r, g, b, al = p[x, y]
            if al > 40: p[x, y] = (r, g, b, 255)
    return im
save(fit(full('hill-wide~6'), 1536), 'hill-wide')
save(fit(full('hill-round~6'), 1280), 'hill-round')
save(fit(full('grass-strip~4'), 1792), 'grass-strip')
save(fit(trim(cut('bush~1')), 512), 'bush')
save(fit(trim(cut('rock~4')), 384), 'rock')
save(fit(trim(cut('tree-round-2~3')), 800), 'tree-round-2')
# hill-wide: its two ends were cut straight down by the picture's frame; round them off into shoulders so it stands alone as one hill
im = Image.open(f'{out}/hill-wide.webp').convert('RGBA'); p = im.load(); w, h = im.size
tops = []
for x in range(w):
    y = 0
    while y < h and p[x, y][3] < 128: y += 1
    tops.append(y)
S = 0.16
for x in range(w):
    u = min(x, w - 1 - x) / (w * S)
    if u >= 1: continue
    s = u * u * (3 - 2 * u); s = s ** 0.6                       # (a soft shoulder: steep at the very end, easing into the hill's own top)
    lim = tops[x] + (1 - s) * (h - tops[x])
    for y in range(h):
        if y < lim - 1.5: p[x, y] = p[x, y][:3] + (0,)
        elif y < lim + 1.5: r, g, b, a = p[x, y]; p[x, y] = (r, g, b, int(a * (y - lim + 1.5) / 3))
save(im, 'hill-wide')

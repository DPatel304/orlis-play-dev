import sys, colorsys
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
def hexrgb(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
def trim(im):
    a = im.getchannel('A')
    # pull the colour-key fringe in by one pixel and soften it
    a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
    im.putalpha(a)
    return im.crop(a.getbbox())
def fit(im, long):
    w, h = im.size; k = long / max(w, h)
    return im.resize((max(1, round(w*k)), max(1, round(h*k))), Image.LANCZOS)
def save(im, name, q=88):
    im.save(f'{out}/{name}.webp', 'WEBP', quality=q, method=6); print(name, im.size)
SPR = {'apple@red':256,'apple@golden':256,'apple@orange':256,'basket-back':1024,'basket-front':1024,
       'squirrel-run':384,'squirrel-sit':384,'bluebird-fly':256,'butterfly':256,'cloud-1':512,'cloud-2':512,
       'leaf':160,'leaf-pile':1024}
def noshadow(im):
    p = im.load(); w, h = im.size
    for y in range(int(h*0.6), h):
        for x in range(w):
            r,g,b,a = p[x,y]
            if a and b >= r and g >= r: p[x,y] = (r,g,b,0)
    return im
def norim(im):
    p = im.load(); w, h = im.size
    for y in range(h):
        for x in range(w):
            r,g,b,a = p[x,y]
            if a and min(r,g,b) > 225: p[x,y] = (r,g,b,0)
    return im
for n, sz in SPR.items():
    im = Image.open(f'{src}/{n}.png').convert('RGBA')
    if n.startswith('squirrel'): im = noshadow(im)
    if n == 'basket-front': im = norim(im)
    save(fit(trim(im), sz), n)
# full-screen layers at the game's 1920 x 1080
bd = Image.open(f'{src}/orchard-backdrop.png').convert('RGB').resize((1920,1080), Image.LANCZOS)
# paint out the stray red dots in the sky (above the hills)
px = bd.load()
for y in range(int(1080*0.5)):
    for x in range(1920):
        r,g,b = px[x,y]
        if r > 120 and r - g > 50:
            for dx in range(-40, 41):
                if 0 <= x+dx < 1920:
                    pass
            # take the sky colour from straight above the dot's area
            yy = max(0, y-40); px[x,y] = px[x,yy] if not (px[x,yy][0]-px[x,yy][1] > 50) else (px[x,yy][2],)*0 + px[x,max(0,yy-40)]
# a second pass softens the patch edges
from PIL import ImageFilter as F
sky = bd.crop((0,0,1920,540)); mask = Image.new('L', (1920,540), 0)
save(bd, 'orchard-backdrop', 84)
cn = Image.open(f'{src}/canopy-and-trunks.png').convert('RGBA').resize((1920,1080), Image.LANCZOS)
save(cn, 'canopy-and-trunks', 86)
# autumn: the backdrop's greens remapped, by lightness, onto palette autumn colours (rust, amber, straw); sky and trunks untouched
ramp = [hexrgb(c) for c in ('#c9503a', '#e0893b', '#c8c07c', '#e3f0cf')]
def lerp(a,b,t): return tuple(round(a[i]+(b[i]-a[i])*t) for i in range(3))
px = bd.load(); au = bd.copy(); pa = au.load()
for y in range(bd.size[1]):
    for x in range(bd.size[0]):
        r,g,b = px[x,y]; h,l,s = colorsys.rgb_to_hls(r/255,g/255,b/255)
        if 0.16 < h < 0.47 and s > 0.12 and l < 0.82:
            t = min(0.999, max(0, (l-0.2)/0.7)) * 3; i = int(t)
            c = lerp(ramp[i], ramp[i+1], t-i)
            k = min(1, (s-0.12)/0.15)   # blend in softly near the threshold
            pa[x,y] = lerp((r,g,b), c, k)
save(au, 'orchard-backdrop@autumn', 84)

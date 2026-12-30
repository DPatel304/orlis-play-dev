"""Boo Who's ghost in 3D: the painted marshmallow ghost (app/src/assets/pictures/ghost.webp; the owner, 2026-12-30, picked "B: Marshmallow"), with the painting's
measurements: a round head and body in one, two stubby arms, a hem of round scallops. Three models, one a face: calm (the painting), surprised, giggling.

    python3 app/tools/blender/ghost.py          (from the repo root; writes app/src/assets/models/base-ghost*.glb; then node tools/pack-models.mjs)

Axes are the game's: +y up, the hem on y = 0, the front faces +z. 2 units tall. Its helpers are play-pieces.py's.
"""
import sys, os, math, argparse, importlib.util
import bpy
_spec = importlib.util.spec_from_file_location('play_pieces', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'play-pieces.py'))
P = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(P)

TALL, R, SEG, RINGS, LOBES = 2.0, 0.6, 60, 13, 10
def smooth(u): u = max(0.0, min(1.0, u)); return u * u * (3 - 2 * u)
def radius(y):
    """half the body's width at height y: a dome, then almost straight, a little wider at the hem"""
    top = TALL - R * 1.05
    return R * math.sqrt(max(0.0, 1 - ((y - top) / (R * 1.05)) ** 2)) if y > top else R + 0.065 * smooth(1 - y / top)
def front(x, y): return math.sqrt(max(0.0, radius(y) ** 2 - x * x))

def cloth():
    pts, faces = [(0, 0, TALL)], []
    for j in range(1, RINGS + 1):
        a = min(1.0, j / 8) * math.pi / 2; v = max(0.0, (j - 8) / (RINGS - 8))
        for i in range(SEG):
            u = (i + 0.5) / SEG * math.tau; edge = 0.19 * math.cos(u * LOBES / 2) ** 2                 # (the hem: points down, round arches up)
            y = TALL - R * 1.05 * (1 - math.cos(a)) if j <= 8 else (TALL - R * 1.05) * (1 - v) + edge * v
            r = radius(y) + 0.03 * v ** 3 * -math.cos(u * LOBES)
            pts.append((math.sin(u) * r, -math.cos(u) * r, y))
    for i in range(SEG):
        k = (i + 1) % SEG; faces.append((0, 1 + i, 1 + k))
        for j in range(RINGS - 1): a, b = 1 + j * SEG, 1 + (j + 1) * SEG; faces.append((a + i, b + i, b + k, a + k))
    me = bpy.data.meshes.new('cloth'); me.from_pydata(pts, [], faces); me.update()
    o = P.link(bpy.data.objects.new('cloth', me)); me.materials.append(P.material('earth.snow'))
    for p in me.polygons: p.use_smooth = True

def crescent(colour, y, w, up, down, z=0.02, deep=0.03):
    """a mouth: from its corners, an upper edge that dips by `up` and a lower one by `down`"""
    n = 12; xs = [w * (k / n * 2 - 1) for k in range(n + 1)]; dip = lambda x, d: y - d * (1 - (x / w) ** 2)
    P.prism('mouth', colour, [(x, dip(x, up)) for x in xs] + [(x, dip(x, down)) for x in xs[-2:0:-1]], front(0, y) - 0.02, front(0, y) + z)

def eyes(k=1.0):
    for s in (-1, 1):
        x, y = s * 0.185, 1.445; P.ball('eye', 'shade.ink', (x, y, front(x, y)), 0.074 * k, (1, 1.49, 0.3), seg=16, rings=8)
        P.ball('shine', 'earth.snow', (x - 0.028, y + 0.055 * k, front(x, y) + 0.02), 0.02, (1, 1.3, 0.5), seg=8, rings=6)

def calm(): eyes(); crescent('shade.ink', 1.262, 0.1, 0.018, 0.075)
def wow(): eyes(1.14); P.ball('mouth', 'shade.ink', (0, 1.2, front(0, 1.2)), 0.062, (1, 1.25, 0.3), seg=14, rings=8)
def giggle():
    for s in (-1, 1):
        arc = [(s * 0.19 + math.cos(a) * 0.085, 1.41 + math.sin(a) * 0.085) for a in [k / 6 * math.pi for k in range(7)]]
        for (x0, y0), (x1, y1) in zip(arc, arc[1:]): P.rod('eye', 'shade.ink', (x0, y0, front(x0, y0) + 0.01), (x1, y1, front(x1, y1) + 0.01), 0.024, 6)
        for x, y in arc: P.ball('eye', 'shade.ink', (x, y, front(x, y) + 0.01), 0.024, seg=6, rings=4)
    crescent('shade.ink', 1.275, 0.125, 0.0, 0.17); crescent('toy.pink', 1.16, 0.06, 0.0, 0.05, 0.03)

def ghost(face):
    cloth(); face()
    for s in (-1, 1):
        P.rod('arm', 'earth.snow', (s * 0.5, 0.98, 0.1), (s * 0.77, 1.13, 0.16), 0.105, 12); P.ball('hand', 'earth.snow', (s * 0.77, 1.13, 0.16), 0.112, seg=12, rings=8)

MODELS = {'base-ghost': calm, 'base-ghost-wow': wow, 'base-ghost-giggle': giggle}
if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default=P.OUT_DEFAULT); a = ap.parse_args(sys.argv[1:]); os.makedirs(a.out, exist_ok=True)
    for name, face in MODELS.items(): P.clear(); ghost(face); P.join_all(); P.bake_things(); P.export(name, a.out)

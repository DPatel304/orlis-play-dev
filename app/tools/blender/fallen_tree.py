"""The Strange Planet mushroom tree (assets/pictures/mushroom-tree.webp) knocked over, for Last Known Position: the same cap, spots and cream stem as a model,
laid on its side and made flat again. It shares Zubu's paint and helpers (zubu.py).

    python3 app/tools/blender/fallen_tree.py --out /tmp/fallen          (writes tree-fallen.png and tree-stump.png; trimmed and saved as webp they are assets/pictures/tree-*.webp)
"""
import sys, os, math, argparse
import bpy
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import seagull as S
from seagull import ball, tube
from zubu import soft, one_skin, stuck, render, SHADES

S.HEX.update(cap='#ee9a68', capLit='#f3ab7c', capLow='#e27040', stem='#efdcae', stemLit='#f6eec6', stemLow='#d9bd85', gill='#e9cfa0', gillLow='#cfa878', gillLit='#f1dfb8', spot='#f8f1cc',
             leaf='#4f9b5c', leafLit='#6fb56c', leafLow='#3c7f4d', soil='#a5825f', soilLit='#bb9872', soilLow='#7f6149')
SHADES.update(cap=('capLow', 'cap', 'capLit'), stem=('stemLow', 'stem', 'stemLit'), gill=('gillLow', 'gill', 'gillLit'), spot=('stem', 'spot', 'spot'), leaf=('leafLow', 'leaf', 'leafLit'), soil=('soilLow', 'soil', 'soilLit'))

def painted(o, colour): o.data.materials.clear(); o.data.materials.append(soft(colour)); return o
def turned(at, radius, place, colour):
    """a round thing from its outline [(how far out, how far up)...], set where `place` puts it"""
    n = 64; vs = [place @ Vector((r * radius * math.cos(k * math.tau / n), r * radius * math.sin(k * math.tau / n), z * radius)) for r, z in at for k in range(n)]
    fs = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(at) - 1) for k in range(n)]
    me = bpy.data.meshes.new(colour); me.from_pydata(vs, [], fs); o = bpy.data.objects.new(colour, me); bpy.context.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    return painted(o, colour)
def grass(x, y, size, count):
    for k in range(count):
        a = k * 2.4; d = Vector((math.cos(a), math.sin(a) * 0.6, 0)); h = size * (0.6 + 0.4 * ((k * 37) % 10) / 10); at = Vector((x, y, 0)) + d * size * 0.35
        painted(tube([(*at, size * 0.09), (*(at + d * h * 0.5 + Vector((0, 0, h * 0.6))), size * 0.06), (*(at + d * h + Vector((0, 0, h * 0.8))), 0.004)], 'leaf'), 'leaf')
def splinters(place, r, count=9):
    """the snapped end: pale wood, in points"""
    turned([(0.02, 0.1), (0.94, 0.02)], r, place, 'spot')
    for k in range(count):
        a = k * math.tau / count; p = lambda f, z: place @ Vector((math.cos(a) * r * f, math.sin(a) * r * f, z)); tube([(*p(0.8, -0.05), r * 0.3), (*p(0.82, r * (0.5 + 0.5 * (k * 3 % 5) / 5)), 0.006)], 'stem')

def fallen():
    foot, head = Vector((-1.75, 0, 0.27)), Vector((0.75, 0, 0.62)); along = (head - foot).normalized()
    painted(tube([(*(foot + (head - foot) * u + Vector((0, 0, -0.05 * math.sin(u * math.pi)))), 0.24 - 0.05 * u) for u in (k / 12 for k in range(13))], 'stem'), 'stem')
    place = Matrix.Translation(head) @ along.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    dome = [(math.sin(a), 0.62 * math.cos(a) - 0.02) for a in (k / 24 * math.pi / 2 for k in range(24, 0, -1))] + [(0.001, 0.6)]
    cap = turned([(0.96, -0.09), (1.0, -0.05)] + dome, 0.82, place, 'cap'); turned([(0.05, 0.06), (0.6, 0.02), (0.96, -0.09)], 0.82, place, 'gill')
    for k in range(17):
        a, out = k * 2.4, 0.22 + 0.62 * math.sqrt(k / 17); way = place.to_3x3() @ Vector((0, 0, -1)); start = place @ Vector((math.cos(a) * out * 0.82, math.sin(a) * out * 0.82, 3)); s = 0.035 + 0.055 * ((k * 7) % 5) / 5
        stuck(cap, start, way, (s, s * 1.2), 'spot', flat=0.2)
    # torn up at the foot: a clod of earth, its roots and grass
    painted(one_skin([ball(foot + Vector((-0.06, 0, 0.05)), (0.2, 0.42, 0.42), 'soil')] + [ball(foot + Vector((-0.1, math.cos(a) * 0.34, 0.05 + math.sin(a) * 0.34)), (0.14, 0.15, 0.15), 'soil') for a in (k * math.tau / 7 for k in range(7))], 0.02, 5), 'soil')
    for k in range(9):
        a = k * math.tau / 9 + 0.3; w = Vector((-0.2, math.cos(a), math.sin(a))); p = foot + Vector((-0.1, 0, 0.05)); painted(tube([(*(p + w * 0.35), 0.05), (*(p + w * 0.52), 0.03), (*(p + w * 0.62 + Vector((-0.06, 0, 0.05 * (-1) ** k))), 0.008)], 'soil'), 'soil')
    for x, size, n in ((-1.35, 0.2, 9), (-0.6, 0.16, 7), (0.95, 0.24, 11)): grass(x, -0.9 if x > 0 else -0.4, size, n)

def stump():
    painted(tube([(0, 0, 0, 0.25), (0, 0, 0.3, 0.22), (0.01, 0, 0.62, 0.21)], 'stem'), 'stem'); splinters(Matrix.Translation((0.01, 0, 0.62)), 0.21); grass(0, -0.3, 0.42, 14); grass(0, 0, 0.42, 16)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default='/tmp/fallen'); ap.add_argument('--size', type=int, default=1200); ap.add_argument('--samples', type=int, default=24); a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    for name, make, turn, tilt in (('fallen', fallen, -26, 14), ('stump', stump, 0, 14)):
        bpy.ops.wm.read_factory_settings(use_empty=True); make(); render(os.path.join(a.out, f'tree-{name}.png'), turn, tilt, a.size, a.samples)

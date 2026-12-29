"""Basketball Shootout's things in 3D: the hoop (play-pieces.py's, which matches the painting, with a longer post), its net, the ball and a hand holding it.

    python3 app/tools/blender/basketball.py [--only hoops-hand] [--out dir]     (from the repo root; then node tools/pack-models.mjs in app/)

Axes are the game's: +y up, +z towards us. The hoop and net are in metres with the middle of the rim at 0; the ball and the hand are in ball radii with the
middle of the ball at 0. The hand is a RIGHT hand on the ball's right side, fingers up and away from us; the game mirrors it for the left, and colours and lights both.
"""
import sys, os, math, argparse, importlib.util
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('play_pieces', os.path.join(HERE, 'play-pieces.py')); P = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(P)
RIM, TUBE, BOARD, FLOOR = 0.27, 0.022, (0.97, 0.68), -2.6       # the rim's radius and its bar's, the board's width and height, the ground (game.js RIM, BOARD)
BACK, MID = -0.42, 0.24                                           # the board's face behind the rim's middle, its middle above it

def curve(name, colour, pts, r, closed=False):
    """a round bar along points (game axes)"""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 2; s = cu.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = closed
    for p, q in zip(s.points, pts): p.co = (*P.V(*q), 1)
    o = P.link(bpy.data.objects.new(name, cu)); cu.materials.append(P.material(colour)); return P.M.to_mesh(o)

def build_hoop():
    w, h = BOARD; z = BACK - 0.03
    P.box('post', 'shade.mid', (0, FLOOR / 2 + 0.1, z - 0.1), (0.1, -FLOOR, 0.1), bevel=0.02); P.box('foot', 'shade.mid', (0, FLOOR + 0.06, z - 0.1), (0.62, 0.12, 0.62), bevel=0.03)
    P.box('board', 'shade.light', (0, MID, z - 0.02), (w, h, 0.05), bevel=0.02); P.box('card', 'shade.card', (0, MID, z), (w * 0.91, h * 0.87, 0.05), bevel=0.015)
    for x, y, a, b in ((0, 0.235, 0.33, 0.03), (0, 0.02, 0.33, 0.03), (-0.15, 0.127, 0.03, 0.24), (0.15, 0.127, 0.03, 0.24)): P.box('square', 'thing.orange', (x, y + 0.04, BACK), (a, b, 0.012), bevel=0.004)
    P.torus('rim', 'thing.orange', (0, 0, 0), RIM, TUBE, seg=48, mseg=10); P.box('arm', 'thing.orange', (0, -0.01, (BACK - RIM) / 2), (0.12, 0.05, -BACK - RIM), bevel=0.01)

def build_net():
    N, ROWS = 12, 5
    def at(k, row): a = k / N * math.tau; u = row / ROWS; r = RIM * (1 - 0.42 * u ** 0.7); return (math.cos(a) * r, -0.02 - 0.36 * u, math.sin(a) * r)
    for row in range(ROWS):
        for k in range(N):
            for d in (-0.5, 0.5): P.rod('net', 'earth.snow', at(k + 0.5 * (row % 2), row), at(k + 0.5 * (row % 2) + d, row + 1), 0.0085, 5)

def build_ball():
    P.ball('ball', 'thing.orange', (0, 0, 0), 1, seg=48, rings=32)
    n, R, r = 64, 0.985, 0.032
    ring = [k / n * math.tau for k in range(n)]
    curve('seam', 'shade.ink', [(math.cos(a) * R, math.sin(a) * R, 0) for a in ring], r, True); curve('seam', 'shade.ink', [(0, math.sin(a) * R, math.cos(a) * R) for a in ring], r, True)
    for s in (-1, 1):       # the two bowed seams
        curve('seam', 'shade.ink', [tuple(Vector((s * (0.45 + 0.35 * abs(math.sin(a)) ** 1.5), math.sin(a), math.cos(a))).normalized() * R) for a in ring], r, True)

def build_hand():
    """lumps laid over the ball's surface and melted together: the palm on the ball's right, four fingers over it, the thumb on our side"""
    c = Vector((0.86, -0.28, 0.43)).normalized(); up = Vector((-0.12, 0.85, -0.5)); up = (up - c * up.dot(c)).normalized(); side = c.cross(up)       # (side: away from the thumb)
    def on(a, b, off):      # a along the fingers, b across, in radians over the ball; off its surface
        d = math.hypot(a, b) or 1e-6; t = (up * a + side * b) / d; return (c * math.cos(d) + t * math.sin(d)) * (1 + off)
    lumps = []
    def run(p, q, r0, r1, lift=0.0, n=30):
        for k in range(n):
            u = k / (n - 1); r = r0 + (r1 - r0) * u; lumps.append((*on(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, r * 0.9 + lift * math.sin(u * math.pi)), r))
    for b0, b1, a1, r in ((-0.33, -0.52, 0.98, 0.125), (-0.11, -0.16, 1.14, 0.13), (0.12, 0.2, 1.08, 0.125), (0.33, 0.55, 0.86, 0.11)): run((0.2, b0), (a1, b1), r * 1.1, r, 0.06)
    run((-0.3, -0.25), (0.26, -0.92), 0.17, 0.13, 0.05)                          # the thumb
    for a, wide in ((0.2, 0.3), (0.05, 0.28), (-0.1, 0.25), (-0.25, 0.2)):        # the palm
        for b in (-wide, -wide / 2, 0, wide / 2, wide): lumps.append((*on(a, b, 0.14), 0.19))
    w = on(-0.36, 0.0, 0.16); down = (up * -1 + c * 0.25 + Vector((0, 0, 0.75))).normalized()
    for k in range(180): lumps.append((*(w + down * k * 0.04), 0.2 + 0.0009 * k))   # the wrist and forearm, down and towards us
    thin = 0.575 / (1 - (0.6 / STIFF) ** (1 / 3)) ** 0.5                         # (blob's radii are right for lumps of stiffness 2)
    o = P.blob('hand', [(x, y, z, r * thin) for x, y, z, r in lumps], 'shade.card', res=0.03, stiff=STIFF)
    m = o.modifiers.new('soft', 'SMOOTH'); m.factor = 0.5; m.iterations = 14; P.M.to_mesh(o, 7000)

STIFF = 10.0          # how little the hand's lumps melt into each other (so the fingers stay apart)
MODELS = {'hoops-hoop': build_hoop, 'hoops-net': build_net, 'hoops-ball': build_ball, 'hoops-hand': build_hand}
if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default=P.OUT_DEFAULT); ap.add_argument('--only', default='')
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    for name, make in MODELS.items():
        if a.only and name not in a.only.split(','): continue
        P.clear(); make(); P.join_all()
        if name in ('hoops-hoop', 'hoops-net'): P.bake_things()
        P.export(name, a.out)

"""Ten Spring things in 3D, made in Blender for the Spring 3D sandbox (the owner, 2026-12-13: "a plain flat level which features Cubo in 3D
space ... and it features 10 assets in 3D from the theme"). Each one is the 3D twin of a painted 2D Spring piece (app/src/art/pilot/), so the two
read as the same thing (0153): the round green tree (tree-green), the hedge (hedge-clump), the blossom bush (bush-flower-top), the mossy rocks
(mossy-rock), the wooden fence (fence-panel), the cream cottage with its red-brown roof (house-front, house-roof), the blue butterfly (butterfly),
the bluebird (bluebird-up), the smiling strawberry (strawberry) and the lily pond with its reeds (lily-pad-flower, reeds).

The look is the Spring meadow's (spring-meadow.py, whose helpers this script uses): soft smooth shapes, the light baked into each vertex in
Blender, drawn unlit by the game (the flat painted look, and the cheapest way to draw). Colours are palette NAMES on the materials.

    python3 app/tools/blender/spring-things.py                         (from the repo root; writes app/src/art/models/spring-*.glb)
    python3 app/tools/blender/spring-things.py --only spring-tree --out /tmp/models

Axes are the game's: +y up, standing on y = 0, the front faces +z (the camera). 1 unit is Cubo's height. The butterfly's and the bird's wings
are separate models (spring-butterfly-wing, spring-bluebird-wing), hinged at the origin, so the game can flap them.
"""
import sys, os, math, random, argparse, importlib.util
import bpy, bmesh
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('spring_meadow', os.path.join(HERE, 'spring-meadow.py'))
M = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(M)
V, clear, material, link, to_mesh, blob, prim, bake_light, export, join_all = M.V, M.clear, M.material, M.link, M.to_mesh, M.blob, M.prim, M.bake_light, M.export, M.join_all
OUT_DEFAULT = M.OUT_DEFAULT
R = random.Random(11)
TAU = math.tau

# ---------- small helpers (game axes) ----------
def ball(name, colour, at, r, scale=(1, 1, 1), seg=16, rings=10):
    return prim(name, lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=r), colour, at, scale)
def box(name, colour, at, size, bevel=0.0):
    o = prim(name, lambda: bpy.ops.mesh.primitive_cube_add(size=1), colour, at, size)
    if bevel:
        d = o.modifiers.new('round', 'BEVEL'); d.width = bevel; d.segments = 3; d.limit_method = 'NONE'
        o = to_mesh(o)
    return o
def cyl(name, colour, at, r, h, n=12, r2=None):
    if r2 is None: return prim(name, lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=h), colour, at)
    return prim(name, lambda: bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r2, depth=h), colour, at)

def prism(name, colour, pts, z0, z1):
    """a flat outline (x, y points, counter-clockwise) pushed out from z0 to z1: a gable, a roof slab"""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    a = [bm.verts.new(V(x, y, z0)) for x, y in pts]; b = [bm.verts.new(V(x, y, z1)) for x, y in pts]
    bm.faces.new(a[::-1]); bm.faces.new(b)
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me)); o.data.materials.append(material(colour)); return o

def hit(o, start, direction):
    """where a ray from `start` (game axes) along `direction` meets object o, and the surface's normal there (game axes), or None"""
    ok, loc, nor, _ = o.ray_cast(Vector(V(*start)), Vector(V(*direction)).normalized())
    if not ok: return None
    return (loc.x, loc.z, -loc.y), (nor.x, nor.z, -nor.y)

def tangent(n):
    nx, ny, nz = n; up = (0, 1, 0) if abs(ny) < 0.9 else (1, 0, 0)
    t = (up[1] * nz - up[2] * ny, up[2] * nx - up[0] * nz, up[0] * ny - up[1] * nx); l = math.sqrt(sum(c * c for c in t)) or 1
    t = tuple(c / l for c in t); b = (ny * t[2] - nz * t[1], nz * t[0] - nx * t[2], nx * t[1] - ny * t[0])
    return t, b

def blossom(at, n, colour, s=1.0):
    """a little five-petal flower lying on a surface at `at` with normal n"""
    t, b = tangent(n)
    for k in range(5):
        a = k / 5 * TAU; d = 0.055 * s
        p = tuple(at[i] + (t[i] * math.cos(a) + b[i] * math.sin(a)) * d + n[i] * 0.02 for i in range(3))
        ball('petal', colour, p, 0.045 * s, seg=6, rings=4)
    ball('mid', 'toy.yellow', tuple(at[i] + n[i] * 0.04 for i in range(3)), 0.03 * s, seg=6, rings=4)

def dots(o, count, place, front=0.2, seed=3, lift=0.0):
    """dot the surface of o (rays from far outside toward its middle), keeping points whose normal faces the camera by at least `front`"""
    r = random.Random(seed); o.data.update(); c = [sum(v.co[i] for v in o.data.vertices) / len(o.data.vertices) for i in range(3)]
    mid = (c[0], c[2], -c[1]); done = 0; tries = 0
    while done < count and tries < count * 30:
        tries += 1
        th = r.random() * TAU; ph = math.acos(1 - 2 * r.random())
        d = (math.sin(ph) * math.cos(th), math.cos(ph), math.sin(ph) * math.sin(th))
        if d[2] < -0.2 or d[1] < -0.5: continue
        h = hit(o, tuple(mid[i] + d[i] * 5 for i in range(3)), tuple(-x for x in d))
        if not h or (front > 0 and h[1][2] < front): continue
        place(tuple(h[0][i] + h[1][i] * lift for i in range(3)), h[1]); done += 1

# ---------- the light, baked into each vertex: as the meadow's, but the sun comes from the upper left and a little in FRONT (as the 2D
# pieces are lit), so the faces the camera sees are the sunny ones, and the shade never goes below SHADE_FLOOR (soft, never dark) ----------
SUN_DIR = (0.35, -0.6, -0.72)          # the way the sunlight travels (game axes): right, down, away from the camera
SHADE_FLOOR = 0.42
def bake_things():
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 48
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 2.6; sun.angle = math.radians(14)
    so = link(bpy.data.objects.new('sun', sun)); so.rotation_euler = Vector(V(*SUN_DIR)).to_track_quat('-Z', 'Y').to_euler()
    w = bpy.data.worlds.get('sky') or bpy.data.worlds.new('sky'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    for o in meshes:
        ca = o.data.color_attributes.new('light', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = ca
    for o in meshes:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
    top = max((c.color[0] + c.color[1] + c.color[2]) / 3 for o in meshes for c in o.data.color_attributes['light'].data) or 1
    for o in meshes:
        for c in o.data.color_attributes['light'].data:
            l = min(1.0, (c.color[0] + c.color[1] + c.color[2]) / 3 / top) ** 0.6
            l = SHADE_FLOOR + (1 - SHADE_FLOOR) * l
            c.color = (l, l, l, 1)
    bpy.data.objects.remove(so, do_unlink=True)

# ---------- 1. the round tree (tree-green): a clumpy round canopy on a plain trunk ----------
def build_tree():
    s = 1.3
    cyl('trunk', 'earth.bark', (0, 0.95 * s, 0), 0.2 * s, 1.9 * s, 10, 0.13 * s)
    for a, l in ((-0.6, 0.5), (0.7, 0.45)):   # two little branches into the canopy
        prim('branch', lambda: bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=0.07 * s, radius2=0.04 * s, depth=l * s), 'earth.bark', (a * 0.35 * s, 1.75 * s, 0), rot=(0, 0, -a))
    # the canopy: one big round puff covered in smaller ones, so it reads clumpy like the painted tree (not one smooth ball)
    ball('canopy', 'meadow.leaf>meadow.fresh', (0, 2.65 * s, 0), 1.0 * s, seg=24, rings=16)
    r = random.Random(4); bumps = []
    for k in range(34):
        a = r.random() * TAU; ph = math.acos(1 - 1.7 * r.random())
        d = (math.sin(ph) * math.cos(a), math.cos(ph) * 1.05, math.sin(ph) * math.sin(a) * 0.95)
        bumps.append((d[0] * 1.0, 2.65 + d[1], d[2] * 1.0, 0.3 + r.random() * 0.1))
    for (x, y, z, rr) in bumps:
        ball('clump', 'meadow.leaf>meadow.fresh', (x * s, y * s, z * s), rr * s, seg=10, rings=7)

# ---------- 2. the hedge (hedge-clump): five round domes in a row on a darker foot ----------
def build_hedge():
    # each dome its own round puff (so the row of domes reads, as in the 2D piece), on one low body
    # the painted hedge-clump's deep green, the same names as the Summer hedge (same 2D piece; look sheet, 2026-12-13: it was a pale sage)
    blob('hedgebody', [(x, 0.3, 0, 0.4, 1.3, 0.85, 1.1) for x in (-1.1, -0.4, 0.4, 1.1)], 'summer.hedge', res=0.07, stiff=2.4, flat=0.0, tris=900)
    for i, (x, y, z, r) in enumerate([(-1.22, 0.62, 0.02, 0.46), (-0.62, 0.76, 0.06, 0.52), (0, 0.72, 0.0, 0.54), (0.64, 0.78, 0.05, 0.5), (1.24, 0.6, 0.02, 0.46)]):
        blob('dome', [(x, y, z, r, 1.0, 0.95, 0.95)], 'summer.hedge>summer.hedgeLight', res=0.05, stiff=2.0, tris=700)

# ---------- 3. the blossom bush (bush-flower-top): a round soft-green bush dotted with white and pink blossoms ----------
def build_blossom_bush():
    lobes = [(0, 0.55, 0, 0.55), (-0.45, 0.42, 0.1, 0.4), (0.45, 0.45, -0.05, 0.42), (0.1, 0.85, 0.05, 0.4), (-0.2, 0.5, 0.4, 0.36), (0.25, 0.5, 0.38, 0.35)]
    b = blob('bush', lobes, 'meadow.grass>meadow.soft', res=0.06, stiff=2.4, flat=0.0, tris=1500)
    k = [0]
    def place(p, n):
        blossom(p, n, 'shade.card' if k[0] % 3 else 'toy.pink', 1.15); k[0] += 1
    dots(b, 16, place, front=0, seed=5)

# ---------- 4. the mossy rocks (mossy-rock): a big grey stone and a small brown one, each with a cap of moss ----------
def build_rocks():
    # the painted mossy-rock: an olive-grey boulder and a brown one (look sheet, 2026-12-13: the big rock was sandy peach)
    blob('rock', [(0, 0.38, 0, 0.5, 1.25, 0.85, 1.0), (0.15, 0.5, 0.05, 0.3)], 'spring.rock', res=0.06, stiff=2.2, flat=0.0, tris=900)
    blob('moss', [(-0.05, 0.74, 0.02, 0.4, 1.2, 0.36, 1.0), (0.2, 0.72, 0.12, 0.24, 1.2, 0.36, 1.0)], 'meadow.fresh', res=0.05, stiff=2.2, tris=600)
    blob('rock2', [(0.78, 0.26, 0.28, 0.33, 1.1, 0.85, 1.0)], 'spring.rockBrown', res=0.05, stiff=2.2, flat=0.0, tris=500)
    blob('moss2', [(0.76, 0.46, 0.3, 0.24, 1.2, 0.36, 1.0)], 'meadow.fresh', res=0.05, stiff=2.2, tris=360)

# ---------- 5. the wooden fence (fence-panel): three pointed posts and two rails ----------
def build_fence():
    for x in (-1.5, 0, 1.5):
        box('post', 'room.wood', (x, 0.42, 0), (0.14, 0.84, 0.1), bevel=0.02)
        prim('tip', lambda: bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.1, radius2=0, depth=0.12), 'room.wood', (x, 0.9, 0), rot=(0, math.pi / 4, 0))
    for y in (0.34, 0.68):
        box('rail', 'room.woodLight', (0, y, 0.07), (3.2, 0.14, 0.05), bevel=0.02)

# ---------- 6. the cottage (house-front, house-roof): cream walls, a red-brown roof, blue windows with white frames, a rust door ----------
def window(x, y, z, w=0.5, h=0.55, flowers=True, face=1):
    box('frame', 'shade.card', (x, y, z), (w + 0.08, h + 0.08, 0.06))
    box('pane', 'sky.mid', (x, y, z + 0.035 * face), (w, h, 0.03))
    box('bar', 'shade.card', (x, y, z + 0.05 * face), (0.04, h, 0.02)); box('bar', 'shade.card', (x, y, z + 0.05 * face), (w, 0.04, 0.02))
    if flowers:
        box('flowerbox', 'room.woodDark', (x, y - h / 2 - 0.08, z + 0.08 * face), (w + 0.1, 0.12, 0.14), bevel=0.015)
        for k in range(5): ball('bloom', ['toy.red', 'toy.yellow', 'toy.pink', 'shade.card', 'toy.orange'][k], (x - w / 2 + 0.05 + k * (w - 0.1) / 4, y - h / 2 + 0.0, z + 0.1 * face), 0.05, seg=8, rings=5)

def build_cottage():
    W, H, D, ov = 3.6, 2.0, 2.6, 0.25
    box('walls', 'room.wallLight', (0, H / 2, 0), (W, H, D))
    box('plinth', 'room.wallShade', (0, 0.08, 0), (W + 0.06, 0.16, D + 0.06))
    peak = 1.25
    for z0, z1 in ((-D / 2, D / 2),):
        prism('gable', 'room.wallLight', [(-W / 2, H), (W / 2, H), (0, H + peak)], z0, z1)
    # the roof: two slabs from the eaves to the ridge, overhanging
    run = math.hypot(W / 2 + ov, peak + ov * peak / (W / 2)); t = 0.16
    for s in (-1, 1):
        x0, y0 = s * (W / 2 + ov), H - ov * peak / (W / 2)
        pts = [(x0, y0), (0, H + peak), (0, H + peak + t), (x0, y0 + t)]
        if s > 0: pts = pts[::-1]
        prism('roof', 'earth.brick', pts, -D / 2 - ov, D / 2 + ov)
    box('ridge', 'autumn.rust', (0, H + peak + t * 0.6, 0), (0.18, 0.12, D + 2 * ov + 0.02), bevel=0.03)
    box('chimney', 'earth.brick', (W * 0.25, H + peak * 0.9, -0.4), (0.36, 0.9, 0.36), bevel=0.02)
    box('chimneytop', 'autumn.rust', (W * 0.25, H + peak * 0.9 + 0.47, -0.4), (0.44, 0.08, 0.44))
    f = D / 2
    # the front: the door in the middle, a window each side (house-front)
    box('door', 'autumn.rust', (0, 0.62, f + 0.02), (0.6, 1.08, 0.06), bevel=0.02)
    cyl('doortop', 'autumn.rust', (0, 1.16, f + 0.02), 0.3, 0.06, 16)
    ball('knob', 'toy.yellow', (0.18, 0.62, f + 0.07), 0.04, seg=8, rings=6)
    box('step', 'room.wallShade', (0, 0.06, f + 0.18), (0.9, 0.12, 0.3))
    for x in (-1.15, 1.15): window(x, 1.2, f + 0.02)
    # a round window in each gable (house-gable), a window on each side (house-side)
    for zf, face in ((f + 0.02, 1),):
        cyl('roundframe', 'shade.card', (0, H + 0.48, zf), 0.24, 0.06, 20); cyl('roundpane', 'sky.mid', (0, H + 0.48, zf + 0.035), 0.18, 0.03, 20)
    for s in (-1, 1):
        o = box('sideframe', 'shade.card', (s * (W / 2 + 0.02), 1.2, 0), (0.06, 0.63, 0.58)); box('sidepane', 'sky.mid', (s * (W / 2 + 0.05), 1.2, 0), (0.03, 0.55, 0.5))
    # the cylinders above stand up (y); turn the door top and the round window to face the front
    for o in bpy.data.objects:
        if o.name.startswith(('doortop', 'roundframe', 'roundpane')):
            me = o.data; c = Vector((0, 0, 0))
            for v in me.vertices: c += v.co
            c /= len(me.vertices)
            import mathutils
            rot = mathutils.Matrix.Rotation(math.pi / 2, 4, 'X')
            me.transform(mathutils.Matrix.Translation(c) @ rot @ mathutils.Matrix.Translation(-c))
    # flowers along the front wall
    for k in range(9):
        x = -1.6 + k * 0.4
        if abs(x) < 0.5: continue
        ball('frontbush', 'meadow.leaf', (x, 0.14, f + 0.22), 0.18, (1, 0.8, 1), seg=10, rings=6)
        ball('frontbloom', ['toy.pink', 'shade.card', 'toy.yellow'][k % 3], (x + 0.05, 0.27, f + 0.33), 0.05, seg=8, rings=5)

# ---------- 7. the butterfly (butterfly): a dark body (this model) and its wings (spring-butterfly-wing) ----------
def build_butterfly():
    blob('body', [(0, 0, -0.1, 0.045), (0, 0, -0.03, 0.05), (0, 0, 0.05, 0.045), (0, 0.005, 0.12, 0.055)], 'shade.ink', res=0.012, stiff=2.4, tris=500)
    for s in (-1, 1):
        prim('feeler', lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=5, radius=0.007, depth=0.16), 'shade.ink', (s * 0.035, 0.06, 0.22), rot=(-0.9, 0, s * 0.35))
        ball('feelertip', 'shade.ink', (s * 0.065, 0.11, 0.28), 0.016, seg=8, rings=5)
        ball('eye', 'shade.card', (s * 0.03, 0.035, 0.155), 0.012, seg=8, rings=5)

def build_butterfly_wing():
    """the right pair (x > 0): a big blue fore wing with a dark-blue spot, a lilac hind wing with a purple spot; hinged on the body's line"""
    ball('fore', 'touch.skyBlue', (0.2, 0, 0.06), 0.19, (1.0, 0.08, 0.85), seg=20, rings=8)
    ball('forespot', 'sea.deep', (0.22, 0.017, 0.07), 0.09, (1.0, 0.06, 0.9), seg=16, rings=6)
    ball('hind', 'shade.light', (0.15, 0, -0.13), 0.14, (1.0, 0.08, 0.9), seg=18, rings=8)
    ball('hindspot', 'shade.mid', (0.16, 0.016, -0.14), 0.06, (1.0, 0.07, 0.9), seg=14, rings=6)

# ---------- 8. the bluebird (bluebird-up): a round blue bird with an orange breast and beak, facing +x (this model) and a wing (spring-bluebird-wing) ----------
def build_bird():
    blob('bird', [(0, 0.2, 0, 0.17, 1.15, 1.0, 1.0), (0.14, 0.33, 0, 0.12), (-0.18, 0.22, 0, 0.08, 1.6, 0.6, 0.8)], 'toy.blue', res=0.02, stiff=2.4, tris=1400)
    blob('breast', [(0.08, 0.14, 0, 0.11, 1.0, 0.9, 1.25)], 'toy.orange', res=0.02, stiff=2.2, tris=500)
    prim('beak', lambda: bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.04, radius2=0.0, depth=0.1), 'toy.orange', (0.29, 0.32, 0), rot=(0, 0, -math.pi / 2))
    for s in (-1, 1):
        ball('eye', 'shade.ink', (0.21, 0.37, s * 0.085), 0.025, seg=10, rings=6)
        ball('shine', 'shade.card', (0.225, 0.38, s * 0.1), 0.009, seg=8, rings=4)
    prim('tail', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=6, radius=0.12), 'touch.skyBlue', (-0.33, 0.28, 0), (1.0, 0.18, 0.55), rot=(0, 0, 0.5))
    for s in (-1, 1):
        cyl('leg', 'toy.orange', (0.0 + s * 0.0, 0.03, s * 0.05), 0.012, 0.08, 5)

def build_bird_wing():
    """the near wing (z > 0), hinged at the shoulder, lying along the body; the game mirrors it for the far one"""
    ball('wing', 'touch.skyBlue', (-0.06, 0, 0.0), 0.15, (1.0, 0.25, 0.55), seg=16, rings=8)
    ball('tip', 'toy.blue', (-0.18, -0.01, 0.0), 0.08, (1.2, 0.22, 0.5), seg=12, rings=6)

# ---------- 9. the strawberry (strawberry): a big smiling berry with yellow seeds and a green leaf crown (Cubo can bounce on it) ----------
def build_strawberry():
    berry = blob('berry', [(-0.2, 0.7, 0, 0.36), (0.2, 0.7, 0, 0.36), (0, 0.5, 0, 0.36), (0, 0.27, 0, 0.22), (0, 0.12, 0, 0.1)], 'toy.red', res=0.03, stiff=2.4, tris=2000)
    face = []
    for x in (-0.15, 0.15):
        h = hit(berry, (x, 0.62, 3), (0, 0, -1)); face.append(h)
        if h: ball('eye', 'shade.ink', h[0], 0.055, (0.8, 1.1, 0.6), seg=12, rings=8); ball('shine', 'shade.card', (h[0][0] + 0.02, h[0][1] + 0.025, h[0][2] + 0.03), 0.016, seg=8, rings=5)
    for k in range(7):
        a = math.pi * (0.2 + 0.6 * k / 6); x = -math.cos(a) * 0.16; y = 0.47 - math.sin(a) * 0.08
        h = hit(berry, (x, y, 3), (0, 0, -1))
        if h: ball('smile', 'shade.ink', h[0], 0.022, seg=8, rings=5)
    def seed(p, n):
        if p[2] > 0 and abs(p[0]) < 0.2 and 0.38 < p[1] < 0.72: return
        t, b = tangent(n); ball('seed', 'toy.yellow', p, 0.022, (1, 1.4, 1), seg=6, rings=4)
    dots(berry, 46, seed, front=0, seed=9)
    for k in range(6):
        a = k / 6 * TAU
        prim('leaf', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=0.16), 'meadow.fresh', (math.cos(a) * 0.2, 1.06, math.sin(a) * 0.16), (1.25, 0.2, 0.5), rot=(0, -a, -0.25))
    cyl('stalk', 'meadow.deep', (0, 1.16, 0), 0.035, 0.24, 6)

# ---------- 10. the lily pond (lily-pad-flower, reeds): still water in a ring of pebbles, lily pads with a pink water-lily, reeds at the back ----------
def build_pond():
    prim('water', lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=1.5, depth=0.06), 'touch.lagoon>sea.sunlit', (0, 0.02, 0), (1.0, 1.0, 0.7))
    for k in range(22):
        a = k / 22 * TAU + R.random() * 0.1
        ball('pebble', 'room.dust' if k % 3 else 'shade.light', (math.cos(a) * 1.55, 0.04, math.sin(a) * 1.05), 0.13 + R.random() * 0.05, (1.2, 0.55, 1.0), seg=10, rings=6)
    for x, z, r in ((-0.5, 0.2, 0.34), (0.55, 0.35, 0.28), (0.1, -0.35, 0.3), (-0.85, -0.2, 0.2)):
        prim('pad', lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=r, depth=0.03), 'meadow.fresh', (x, 0.065, z))
    cx, cz = -0.5, 0.2
    for ring, (n, rad, lift, col) in enumerate(((8, 0.11, 0.1, 'toy.pink'), (6, 0.06, 0.14, 'shade.card'))):
        for k in range(n):
            a = k / n * TAU + ring * 0.3
            prim('lilypetal', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=0.075), col, (cx + math.cos(a) * rad, lift, cz + math.sin(a) * rad), (1.0, 0.45, 0.5), rot=(0, -a, 0.5))
    ball('lilymid', 'toy.yellow', (cx, 0.16, cz), 0.045, seg=10, rings=6)
    for k in range(9):
        x = -1.0 + k * 0.25 + R.random() * 0.1; z = -0.95 - R.random() * 0.15; h = 0.7 + R.random() * 0.5
        cyl('reed', 'meadow.leaf', (x, h / 2, z), 0.022, h, 5)
        if k % 2 == 0:
            prim('cattail', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.05), 'room.woodDark', (x, h - 0.08, z), (1.0, 2.6, 1.0))

MODELS = {
    'spring-tree': build_tree,
    'spring-hedge': build_hedge,
    'spring-blossom-bush': build_blossom_bush,
    'spring-rocks': build_rocks,
    'spring-fence': build_fence,
    'spring-cottage': build_cottage,
    'spring-butterfly': build_butterfly,
    'spring-butterfly-wing': build_butterfly_wing,
    'spring-bluebird': build_bird,
    'spring-bluebird-wing': build_bird_wing,
    'spring-strawberry': build_strawberry,
    'spring-pond': build_pond,
}
if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default=OUT_DEFAULT); ap.add_argument('--only', default='')
    a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
    os.makedirs(a.out, exist_ok=True)
    for name, make in MODELS.items():
        if a.only and name not in a.only.split(','): continue
        clear(); make(); join_all(); bake_things(); export(name, a.out)

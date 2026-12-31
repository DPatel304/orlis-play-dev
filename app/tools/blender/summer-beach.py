"""The Summer beach in 3D, and ten Summer things to stand on it, made in Blender to match the painted 2D Summer pieces (decision 0155: a Summer
3D place for the Summer sandbox, "10 assets in 3D from the theme"; 0153: Blender for 3D).

The look is the Spring meadow's (spring-meadow.py): soft, simple shapes with the light BAKED in (Cycles works out the sun and the sky light once,
stored in each vertex as grey), drawn unlit in the game like a 2D picture. Colours are palette NAMES ('summer.*' in palette.js, picked from the
painted Summer pictures), so the palette stays the one place for colours.

The place (summer-beach): flat dry sand where the children play, sloping gently to a wavy shoreline with a foam edge, then a calm sea to the
horizon, pale far away and deeper teal near the shore (as the 2D layer-sea strip); low dunes with beach grass behind, a few rocks at the sides.
The sky, sun and clouds stay painted (cards, as in Spring 3D).

The things (summer-*): sandcastle, crab, seagull, dolphin, beach ball, umbrella, rock, bunting fence, hedge, and a beach stall under the painted awning (in place of the bucket and spade, which had no 2D piece: look sheet, 2026-12-13). Each stands on
y = 0, faces the camera (+z), and is baked on its own over a sand-coloured ground so its foot is shaded.

    python3 app/tools/blender/summer-beach.py                       (from the repo root; writes app/src/assets/models/summer-*.glb)
    python3 app/tools/blender/summer-beach.py --only summer-crab --out /tmp/models

Axes are the game's (+y up, the camera looks toward -z); 1 unit is about a child's height.
"""
import sys, os, math, random, argparse, importlib.util
import bpy, bmesh

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('meadow', os.path.join(HERE, 'spring-meadow.py'))
M = importlib.util.module_from_spec(spec); spec.loader.exec_module(M)
V, link, material, to_mesh, blob, prim, clear, export, join_all = M.V, M.link, M.material, M.to_mesh, M.blob, M.prim, M.clear, M.export, M.join_all
R = random.Random(11)
TAU = math.tau

def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

def sheet(name, xs, zs, h, colour, keep=None):
    """land or sea: a grid over the x and z lists (game axes) lifted by h(x, z); keep(x, z) False drops a cell"""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); vs = {}
    for j, z in enumerate(zs):
        for i, x in enumerate(xs): vs[i, j] = bm.verts.new(V(x, h(x, z), z))
    for j in range(len(zs) - 1):
        for i in range(len(xs) - 1):
            if keep and not keep((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2): continue
            bm.faces.new((vs[i, j], vs[i + 1, j], vs[i + 1, j + 1], vs[i, j + 1]))
    for v in [v for v in bm.verts if not v.link_faces]: bm.verts.remove(v)
    bm.normal_update(); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me)); o.data.materials.append(material(colour))
    for p in me.polygons: p.use_smooth = True
    if me.polygons and sum(p.normal.z for p in me.polygons) < 0:
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return o

def lin(a, b, n): return [a + (b - a) * i / n for i in range(n + 1)]

# ---------- the place ----------
SEA_Y = -0.14
def shore(x):
    """where the water meets the sand (z): a gentle wavy line"""
    return -7.0 + 0.55 * math.sin(x / 5.5 + 0.4) + 0.25 * math.sin(x / 2.3 + 1.7)

def sand_h(x, z):
    """flat (y = 0) where the children play, sloping gently down under the water past the shore; low dunes rising behind (z > 16)"""
    s = shore(x); h = min(0.0, SEA_Y + 0.055 * (z - s))
    dune = smooth(15, 27, z) * (1.6 + 0.5 * math.sin(x / 6.5 + 0.8) + 0.3 * math.sin(x / 2.9))
    side = smooth(26, 40, abs(x)) * smooth(-4, 4, z) * (0.9 + 0.3 * math.sin(z / 3 + x))
    return h + dune + side

def sea_h(x, z):
    """the sea rises a hair with distance, unseen, so the palette blend can run from the deep teal at the shore to the pale far sea"""
    d = max(0.0, shore(x) - z); return SEA_Y + 0.3 * (1 - math.exp(-d / 26))

def build_sand():
    xs = lin(-48, 48, 96); zs = lin(30, -13, 86)
    o = sheet('sand', xs, zs, sand_h, 'summer.sandWet>summer.dune')      # (to the light dune colour: with the sand colour it came out duller than the 2D sand. Look sheet, 2026-12-13)
    # the dunes behind: a lighter top (their own blend)
    sheet('dunes', lin(-60, 60, 60), lin(48, 29.5, 12), lambda x, z: sand_h(x, min(z, 30)) + smooth(30, 48, z) * 2.5, 'summer.sand>summer.dune')
    return o

def build_foam():
    """the foam edge: a ribbon lying on the wet sand along the shoreline, and a faint second line a little out to sea"""
    def ribbon(name, off0, off1, y, colour, x0=-48, x1=48, n=192):
        me = bpy.data.meshes.new(name); bm = bmesh.new(); a = []; b = []
        for i in range(n + 1):
            x = x0 + (x1 - x0) * i / n; s = shore(x) + 0.08 * math.sin(x * 1.3)
            a.append(bm.verts.new(V(x, y(x, s + off0), s + off0))); b.append(bm.verts.new(V(x, y(x, s + off1), s + off1)))
        for i in range(n): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
        bm.normal_update(); bm.to_mesh(me); bm.free()
        o = link(bpy.data.objects.new(name, me)); o.data.materials.append(material(colour))
        if sum(p.normal.z for p in me.polygons) < 0:
            bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        return o
    on_sand = lambda x, z: max(sand_h(x, z), sea_h(x, z)) + 0.012
    ribbon('foam', -1.1, 1.3, on_sand, 'summer.foam')          # broad enough to read from the game's camera, as the 2D strip's white foam line (look sheet, 2026-12-13)
    ribbon('foam2', -1.7, -1.45, lambda x, z: sea_h(x, z) + 0.01, 'summer.foam')

def build_sea():
    zs = sorted(set([-4.5] + [-4.5 - 0.6 * k for k in range(1, 30)] + [-22 - 6 * k for k in range(1, 14)] + [-110 - 30 * k for k in range(1, 11)]), reverse=True)
    xs = lin(-60, 60, 60) + [-90, -130, -180, -240, -300, 90, 130, 180, 240, 300]; xs = sorted(set(xs))
    sheet('sea', xs, zs, sea_h, 'summer.seaNear>summer.seaFar')
    # a few soft white glints on the water (the 2D sea's little white flecks)
    for k in range(18):
        x = (R.random() - 0.5) * 70; z = shore(x) - 4 - R.random() * 40
        prim('glint', lambda: bpy.ops.mesh.primitive_circle_add(vertices=12, radius=1, fill_type='TRIFAN'), 'summer.foam',
             (x, sea_h(x, z) + 0.02, z), (0.5 + R.random() * 0.9, 1, 0.07))

def build_grass():
    """tufts of beach grass along the dunes: a few thin leaning blades each"""
    n = 0
    while n < 70:
        x = (R.random() - 0.5) * 90; z = 18 + R.random() * 12
        y = sand_h(x, z) - 0.05; s = 0.7 + R.random() * 0.6
        for b in range(5):
            a = b / 5 * TAU + R.random()
            prim('blade', lambda: bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=0.05 * s, radius2=0.0, depth=0.7 * s), 'summer.grass',
                 (x + math.cos(a) * 0.08, y + 0.33 * s, z + math.sin(a) * 0.08), rot=(math.cos(a) * 0.35, 0, -math.sin(a) * 0.35))
        n += 1

def build_side_rocks():
    for x, z, s in [(-17, -3.5, 1.1), (-19.5, -1.8, 0.7), (18, -4.2, 1.3), (20.5, -2.5, 0.8), (-26, 8, 1.4), (27, 6, 1.2)]:
        rock_cluster(x, sand_h(x, z), z, s)

def build_place():
    build_sand(); build_sea(); build_foam(); build_grass(); build_side_rocks()

# ---------- small helpers for the things ----------
def rbox(name, size, at, colour, bevel=0.06, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.active_object; o.name = name
    o.scale = (size[0], size[2], size[1]); o.location = V(*at); o.rotation_euler = (rot[0], -rot[2], rot[1])
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    m = o.modifiers.new('bev', 'BEVEL'); m.width = bevel; m.segments = 3
    o.data.materials.append(material(colour)); return to_mesh(o)

def tube(name, pts, r, colour, res=4):
    """a thin tube through points (game axes): a line, a string, a smile"""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*V(*q), 1)
    o = link(bpy.data.objects.new(name, cu)); o.data.materials.append(material(colour)); return to_mesh(o)

def loft(name, pts, colour, squash=1.0):
    """a smooth body along points (x, y, z, radius), round in section (squash < 1 narrows it sideways)"""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1.0; cu.bevel_resolution = 6; cu.use_fill_caps = True
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.use_endpoint_u = True; sp.order_u = 4; cu.resolution_u = 6
    for p, (x, y, z, r) in zip(sp.points, pts): p.co = (*V(x, y, z), 1); p.radius = r
    o = link(bpy.data.objects.new(name, cu)); o.data.materials.append(material(colour)); o = to_mesh(o)
    if squash != 1.0:
        for v in o.data.vertices: v.co.y *= squash
    return o

def wing(front, back, colour, thick=0.035, soft=True):
    """a flat, softly thick panel between a front edge and a back edge (lists of points, game axes): a wing, a fin, a fluke"""
    me = bpy.data.meshes.new('wing'); bm = bmesh.new()
    a = [bm.verts.new(V(*p)) for p in front]; b = [bm.verts.new(V(*p)) for p in back]
    for i in range(len(a) - 1): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new('wing', me)); o.data.materials.append(material(colour))
    so = o.modifiers.new('thick', 'SOLIDIFY'); so.thickness = thick; so.offset = 0
    if soft: sub = o.modifiers.new('soft', 'SUBSURF'); sub.levels = 2
    return to_mesh(o)

def ball(name, at, r, colour, scale=(1, 1, 1), seg=16):
    return prim(name, lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=max(6, seg // 2), radius=r), colour, at, scale)

def cyl(name, at, r, h, colour, rot=(0, 0, 0), v=12, r2=None):
    """a cylinder (or a cone, r2) with rings up its side, so the light baked into its vertices can change along it (no dark walls between dark rims)"""
    def make():
        if r2 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=h)
        else: bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, radius2=r2, depth=h)
        me = bpy.context.active_object.data; bm = bmesh.new(); bm.from_mesh(me)
        side = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > h * 0.5]
        bmesh.ops.subdivide_edges(bm, edges=side, cuts=max(1, int(h / 0.08)), use_grid_fill=False); bm.to_mesh(me); bm.free()
    return prim(name, make, colour, at, rot=rot)

def paint_faces(o, pick):
    """give each face one of several materials: pick(centre in game axes) -> palette name"""
    bpy.context.view_layer.update()
    picks = [pick(*(lambda c: (c.x, c.z, -c.y))(o.matrix_world @ p.center)) for p in o.data.polygons]
    out = []
    for n in dict.fromkeys(picks):
        me = o.data.copy(); bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[f for f, k in zip(bm.faces, picks) if k != n], context='FACES'); bm.to_mesh(me); bm.free()
        me.materials.clear(); me.materials.append(material(n))
        part = link(bpy.data.objects.new(o.name, me)); part.matrix_world = o.matrix_world.copy(); out.append(part)
        for p in me.polygons: p.use_smooth = True
    bpy.data.objects.remove(o, do_unlink=True)
    return out

# ---------- the ten things ----------
def sandcastle():
    """the painted sandcastle: a tall middle tower with a round cap and a flag, a shorter tower each side, an arched door, little windows"""
    S = 'summer.castle'
    rbox('base', (1.5, 0.5, 0.8), (0, 0.25, 0), S, 0.08)
    for x in (-0.6, 0.6):
        cyl('tower', (x, 0.55, 0.05), 0.27, 1.1, S, v=20)
        cyl('rim', (x, 1.1, 0.05), 0.31, 0.1, S, v=20)
        ball('cap', (x, 1.15, 0.05), 0.31, S, (1, 0.62, 1), 20)
        rbox('win', (0.08, 0.15, 0.04), (x, 0.82, 0.32), 'summer.door', 0.03)
    cyl('keep', (0, 0.8, -0.1), 0.36, 1.6, S, v=22)
    cyl('rim', (0, 1.6, -0.1), 0.41, 0.12, S, v=22)
    ball('cap', (0, 1.66, -0.1), 0.41, S, (1, 0.65, 1), 22)
    rbox('win', (0.1, 0.18, 0.04), (0, 1.25, 0.26), 'summer.door', 0.03)
    cyl('door', (0, 0.34, 0.39), 0.16, 0.06, 'summer.door', rot=(math.pi / 2, 0, 0), v=18)
    rbox('door', (0.32, 0.18, 0.06), (0, 0.18, 0.39), 'summer.door', 0.01)
    cyl('pole', (0, 2.18, -0.1), 0.018, 0.6, 'earth.bark', v=6)
    me = bpy.data.meshes.new('flag'); bm = bmesh.new()
    a, b, c = (bm.verts.new(V(*p)) for p in [(0.01, 2.46, -0.1), (0.01, 2.24, -0.1), (0.34, 2.37, -0.06)])
    f = bm.faces.new((a, b, c)); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new('flag', me)); o.data.materials.append(material('summer.flag'))
    so = o.modifiers.new('thick', 'SOLIDIFY'); so.thickness = 0.02; to_mesh(o)

def crab():
    """the painted crab: a round orange body, two big claws held up, eyes on stalks, three legs a side, a smile"""
    C = 'summer.crab'
    ball('body', (0, 0.24, 0), 0.32, C, (1, 0.55, 0.78), 24)
    for s in (-1, 1):
        for k in range(3):
            a = 0.25 + k * 0.28
            tube('leg', [(s * 0.22, 0.2, 0.1 - k * 0.12), (s * (0.42 + k * 0.03), 0.18, 0.15 - k * 0.16), (s * (0.55 + k * 0.02), 0.02, 0.17 - k * 0.2)], 0.03, C)
        tube('arm', [(s * 0.26, 0.28, 0.08), (s * 0.4, 0.42, 0.12), (s * 0.44, 0.58, 0.12)], 0.045, C)
        ball('claw', (s * 0.45, 0.68, 0.12), 0.13, C, (1, 1.1, 0.7), 16)
        ball('pincer', (s * 0.53, 0.84, 0.12), 0.075, C, (0.8, 1.4, 0.7), 12)
        ball('pincer', (s * 0.37, 0.83, 0.12), 0.06, C, (0.8, 1.3, 0.7), 12)
        # the painted crab's eyes: small and black with a white shine, on tall thin stalks (look sheet, 2026-12-13: they were big white googly eyes)
        tube('stalk', [(s * 0.1, 0.36, 0.08), (s * 0.13, 0.55, 0.1), (s * 0.15, 0.7, 0.1)], 0.018, C)
        ball('eye', (s * 0.15, 0.73, 0.1), 0.05, 'shade.ink', seg=14)
        ball('shine', (s * 0.13, 0.755, 0.142), 0.014, 'earth.snow', seg=8)
    tube('smile', [(0.12 * math.cos(a), 0.25 - 0.06 * math.sin(a), 0.245 + 0.0 * a) for a in [math.pi * (0.15 + 0.7 * i / 10) for i in range(11)]], 0.012, 'shade.ink', 2)

def seagull():
    """the painted gull in flight: a white body, wings out with grey tips, an orange beak; faces +x like the 2D one"""
    Y = 0.9
    loft('body', [(-0.62, Y - 0.04, 0, 0.03), (-0.4, Y, 0, 0.12), (-0.1, Y + 0.02, 0, 0.19), (0.2, Y + 0.06, 0, 0.17), (0.38, Y + 0.14, 0, 0.13), (0.5, Y + 0.16, 0, 0.06)], 'summer.gull')
    prim('beak', lambda: bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.045, radius2=0.0, depth=0.2), 'beach.beak', (0.6, Y + 0.15, 0), rot=(0, 0, -math.pi / 2))
    for s in (-1, 1):
        ball('eye', (0.43, Y + 0.21, s * 0.09), 0.03, 'shade.ink', seg=10)
        # the wing: pale grey near the body, the darker tip outside, lifted in a soft V and swept back
        us = [k / 14 for k in range(15)]
        span = lambda u: (Y + 0.06 + 0.24 * u ** 1.6, s * (0.06 + 1.2 * u))
        front = [(0.2 - 0.22 * u - 0.2 * u * u, *span(u)) for u in us]; back = [(-0.26 - 0.22 * u + 0.26 * u ** 3, span(u)[0] - 0.02, span(u)[1]) for u in us]
        o = wing(front, back, 'summer.gullMid', thick=0.03, soft=False)
        paint_faces(o, lambda x, y, z: 'summer.gullWing' if abs(z) > 0.8 else 'summer.gullMid')
    wing([(-0.5, Y, -0.07), (-0.5, Y, 0.07)], [(-0.86, Y - 0.06, -0.17), (-0.86, Y - 0.06, 0.17)], 'summer.gullWing', thick=0.025, soft=False)

def dolphin():
    """the painted dolphin, mid-leap: a blue back, a pale belly, a fin, flippers and a tail; faces +x"""
    D = 'summer.dolphin'
    pts = [(-0.95, 0.42, 0, 0.03), (-0.78, 0.62, 0, 0.07), (-0.52, 0.84, 0, 0.14), (-0.18, 0.98, 0, 0.21), (0.18, 1.0, 0, 0.22), (0.5, 0.9, 0, 0.18), (0.72, 0.8, 0, 0.12), (0.88, 0.74, 0, 0.06), (1.02, 0.7, 0, 0.035)]
    loft('body', pts, D, squash=0.82)
    # the pale belly is a broad band, from the chin to the tail, as in the painted dolphin (look sheet, 2026-12-13: it was a thin line)
    loft('belly', [(x + 0.03, y - 0.06, z, r * 0.93) for x, y, z, r in pts[1:9]], 'summer.dolphinBelly', squash=0.86)
    wing([(-0.2, 1.14, 0), (-0.42, 1.44, 0)], [(0.22, 1.16, 0), (-0.26, 1.2, 0)], 'summer.dolphin', thick=0.06)
    for s in (-1, 1):
        wing([(0.38, 0.86, s * 0.12), (0.26, 0.68, s * 0.34)], [(0.2, 0.88, s * 0.12), (0.16, 0.72, s * 0.3)], 'summer.dolphin', thick=0.03)
        wing([(-0.9, 0.47, 0), (-1.2, 0.42, s * 0.42)], [(-0.96, 0.38, 0), (-1.02, 0.2, s * 0.38)], 'summer.dolphin', thick=0.04)
        ball('eye', (0.66, 0.87, s * 0.1), 0.04, 'shade.ink', seg=12)
        ball('shine', (0.675, 0.885, s * 0.135), 0.012, 'earth.snow', seg=8)
        # the painted dolphin's smile: a thin dark line along the beak, curving up at the corner
        tube('smile', [(0.98, 0.69, s * 0.03), (0.88, 0.7, s * 0.07), (0.78, 0.73, s * 0.1), (0.73, 0.77, s * 0.105)], 0.009, 'shade.ink', 2)


def beach_ball():
    """Keep It Up's beach ball: six panels, white, orange, white, teal, white, orange, with a white cap"""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=18, radius=0.35); o = bpy.context.active_object; o.location = V(0, 0.35, 0)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
    panels = ['earth.snow', 'thing.orange', 'earth.snow', 'thing.teal', 'earth.snow', 'thing.orange']
    def pick(x, y, z):
        if abs(y - 0.35) > 0.33: return 'earth.snow'
        a = (math.atan2(z, x) + 0.3) % TAU; return panels[int(a / TAU * 6) % 6]
    import mathutils
    for part in paint_faces(o, pick):
        part.data.transform(mathutils.Matrix.Translation((0, 0, 0.35)) @ mathutils.Matrix.Rotation(0.35, 4, 'Z') @ mathutils.Matrix.Rotation(0.3, 4, 'X') @ mathutils.Matrix.Translation((0, 0, -0.35)))

def umbrella():
    """Keep It Up's beach umbrella: a thin pole, a canopy of eight panels in coral and white, a little tip; tilted a touch"""
    cyl('pole', (0, 1.15, 0), 0.05, 2.3, 'beach.sandDeep', v=10)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1.0); o = bpy.context.active_object
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.01], context='VERTS')
    for v in bm.verts:   # a low dome whose rim scallops a little between the ribs
        a = math.atan2(v.co.y, v.co.x); v.co.x *= 1.5; v.co.y *= 1.5; v.co.z = v.co.z * 0.42 - 0.05 * (1 - v.co.z) * abs(math.sin(a * 4))
    bm.to_mesh(o.data); bm.free()
    m = o.modifiers.new('thick', 'SOLIDIFY'); m.thickness = 0.03; o.location = V(0, 2.12, 0)
    o = to_mesh(o)
    paint_faces(o, lambda x, y, z: 'beach.umbrella' if int(((math.atan2(z, x) + TAU / 16) % TAU) / TAU * 8) % 2 else 'earth.snow')
    ball('tip', (0, 2.56, 0), 0.05, 'beach.umbrella', seg=10)
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        o.data.transform(__import__('mathutils').Matrix.Rotation(-0.12, 4, 'Y'))

def rock_cluster(x=0, y=0, z=0, s=1.0, colour='summer.rock'):
    blob('rock', [(x, y + 0.25 * s, z, 0.45 * s, 1.3, 0.7, 1.0), (x + 0.5 * s, y + 0.15 * s, z + 0.25 * s, 0.28 * s, 1.2, 0.7, 1.0)], colour, res=0.06 * s, flat=y, tris=500)

def rock():
    rock_cluster(0, 0, 0, 1.0)

def bunting_fence():
    """Big Swing's fence with bunting: two posts, two rails, a string of little flags in bright colours"""
    Wd = 'summer.wood'
    for x in (-1.45, 0, 1.45): rbox('post', (0.16, 1.4, 0.16), (x, 0.7, 0), Wd, 0.03)
    for y in (0.45, 0.95): rbox('rail', (3.0, 0.14, 0.08), (0, y, 0.09), Wd, 0.025)
    sag = lambda t: 1.36 - 0.18 * math.sin(math.pi * t)
    tube('string', [(-1.45 + 2.9 * t / 20, sag(t / 20), 0.1) for t in range(21)], 0.01, 'shade.ink', 2)
    cols = ['touch.lagoon', 'summer.flag', 'touch.sunflower', 'toy.orange']   # the painted bunting's teal, coral, yellow and orange (look sheet, 2026-12-13: no blue, mint or pink)
    for k in range(9):
        t0, t1 = (k + 0.15) / 9, (k + 0.85) / 9; tm = (t0 + t1) / 2
        a = (-1.45 + 2.9 * t0, sag(t0), 0.1); b = (-1.45 + 2.9 * t1, sag(t1), 0.1); c = (-1.45 + 2.9 * tm, sag(tm) - 0.24, 0.12)
        me = bpy.data.meshes.new('flag'); bm = bmesh.new(); bm.faces.new([bm.verts.new(V(*p)) for p in (a, c, b)]); bm.to_mesh(me); bm.free()
        o = link(bpy.data.objects.new('flag', me)); o.data.materials.append(material(cols[k % len(cols)]))
        so = o.modifiers.new('thick', 'SOLIDIFY'); so.thickness = 0.015; to_mesh(o)

def hedge():
    """Big Swing's hedge: a row of round, clumpy bushes on a flat foot, deep green below, fresher on top"""
    # four big clumps (the owner, 2026-12-15: "rounded, but less rounds"; it was seven)
    balls = [(-0.8, 0.48, 0.12, 0.55), (0.05, 0.62, 0.05, 0.66), (0.85, 0.48, 0.1, 0.55), (-0.2, 0.8, -0.3, 0.5)]
    M.one_round([ball('clump', (x, y, z), r, 'summer.hedge>summer.hedgeLight', (1, 0.92, 1), 18) for x, y, z, r in balls],
                (-0.5, 0.45, 0), (0.5, 0.45, 0))   # lit as one mass, no dark seams where the clumps meet
    ball('foot', (0, 0.12, 0), 1.0, 'summer.hedge', (1.45, 0.16, 0.62), 24)

def stall():
    """a little beach stall under the painted awning (awning-piece: red and white stripes, a scalloped edge): a wooden booth with a counter,
    a striped awning sloping out over the front and a striped roof"""
    Wd, R, Wh = 'summer.wood', 'summer.awning', 'shade.card'
    rbox('back', (1.6, 1.9, 0.12), (0, 0.95, -0.5), Wd, 0.03)
    for x in (-0.76, 0.76): rbox('side', (0.1, 1.9, 1.0), (x, 0.95, 0), Wd, 0.03)
    rbox('counter', (1.6, 0.85, 0.16), (0, 0.425, 0.46), Wd, 0.04)
    rbox('top', (1.72, 0.06, 0.26), (0, 0.88, 0.5), Wh, 0.02)
    for x in (-0.76, 0.76): cyl('post', (x, 1.0, 0.5), 0.045, 2.0, Wd, v=8)
    # the awning: eight stripes from the roof's front edge sloping out and down, each ending in a round scallop
    n = 8
    for k in range(n):
        x0, x1 = -0.85 + 1.7 * k / n, -0.85 + 1.7 * (k + 1) / n; c = R if k % 2 == 0 else Wh
        me = bpy.data.meshes.new('stripe'); bm = bmesh.new()
        v = [bm.verts.new(V(*p)) for p in [(x0, 1.98, 0.38), (x1, 1.98, 0.38), (x1, 1.7, 0.92), (x0, 1.7, 0.92)]]
        bm.faces.new(v); bm.to_mesh(me); bm.free()
        o = link(bpy.data.objects.new('stripe', me)); o.data.materials.append(material(c))
        so = o.modifiers.new('thick', 'SOLIDIFY'); so.thickness = 0.03; to_mesh(o)
        prim('scallop', lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=(x1 - x0) / 2, depth=0.03), c, ((x0 + x1) / 2, 1.7, 0.925), rot=(math.pi / 2 - 1.03, 0, 0), scale=(1, 1, 1))
    # the roof: a low striped slope from the back
    for k in range(n):
        x0, x1 = -0.85 + 1.7 * k / n, -0.85 + 1.7 * (k + 1) / n
        rbox('roof', (x1 - x0, 0.05, 1.08), ((x0 + x1) / 2, 2.0, -0.04), R if k % 2 == 0 else Wh, 0.01, rot=(0.12, 0, 0))

# ---------- the Summer pieces painted 2026-12-14 (palm-tree, shell, starfish), each matched to its painting (0158) ----------
def palm_tree():
    """a friendly palm: a curved ringed trunk, a full crown of drooping fronds, three coconuts"""
    pts = [(0.0, 0.0, 0, 0.13), (0.06, 0.8, 0, 0.11), (0.2, 1.6, 0, 0.09), (0.42, 2.3, 0, 0.08)]
    loft('trunk', pts, 'room.woodDark')
    for k in range(9):   # the rings: darker bands up the trunk
        t = (k + 0.5) / 9; y = 2.3 * t; x = 0.42 * t ** 1.8
        prim('ring', lambda: bpy.ops.mesh.primitive_torus_add(major_radius=0.105 - 0.03 * t, minor_radius=0.026, major_segments=16, minor_segments=5), 'room.woodDeep', (x, y, 0))
    top = (0.42, 2.32, 0)
    for k in range(10):
        a = k / 10 * TAU + 0.2; dx, dz = math.cos(a), math.sin(a) * 0.75; L = 1.15 + 0.15 * (k % 2)
        tip = (top[0] + dx * L, top[1] - 0.45, top[2] + dz * L); mid = (top[0] + dx * L * 0.5, top[1] + 0.2, top[2] + dz * L * 0.5)
        sx, sz = -dz * 0.32, dx * 0.32
        front = [(top[0] - sx * 0.2, top[1], top[2] - sz * 0.2), (mid[0] - sx, mid[1] - 0.02, mid[2] - sz), tip]
        back = [(top[0] + sx * 0.2, top[1], top[2] + sz * 0.2), (mid[0] + sx, mid[1] - 0.02, mid[2] + sz), tip]
        wing(front, back, 'summer.hedgeLight' if k % 2 else 'meadow.fresh', thick=0.03)
    for dx, dz in ((-0.1, 0.1), (0.1, 0.12), (0.0, -0.06)):
        ball('coconut', (top[0] + dx, top[1] - 0.12, top[2] + dz), 0.1, 'room.woodDeep')

def shell():
    """a scallop shell standing up facing us: a peach fan with coral ribs, on a small hinge"""
    o = prim('fan', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=0.45), 'earth.peach', (0, 0.18, 0), (1.0, 0.9, 0.22))
    bm = bmesh.new(); bm.from_mesh(o.data)
    for v in bm.verts:
        if v.co.z < 0.18: v.co.z = 0.18
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.005); bm.to_mesh(o.data); bm.free()
    for k in range(9):
        a = math.radians(-72 + k * 18)
        prim('rib', lambda: bpy.ops.mesh.primitive_cube_add(size=1), 'summer.flag',
             (math.sin(a) * 0.22, 0.18 + math.cos(a) * 0.2, 0.075), (0.035, 0.4, 0.04), rot=(0, 0, -a))
    prim('hinge', lambda: bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.16, radius2=0.08, depth=0.16), 'earth.peach', (0, 0.08, 0.0), (1.0, 1.0, 0.4), rot=(0, 0.785, 0))

def starfish():
    """a soft coral starfish standing up facing us, as painted, pale dots along its arms, no face"""
    c = (0, 0.48, 0)
    ball('middle', c, 0.14, 'outer.coral', (1, 1, 0.33))
    for k in range(5):
        a = math.pi / 2 + k * TAU / 5; d = (math.cos(a), math.sin(a))
        prim('arm', lambda: bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.13, radius2=0.03, depth=0.4), 'outer.coral',
             (c[0] + d[0] * 0.22, c[1] + d[1] * 0.22, 0), (1, 1, 0.45), rot=(0, 0, a - math.pi / 2))
        for r in (0.14, 0.26, 0.36):
            ball('dot', (c[0] + d[0] * r, c[1] + d[1] * r, 0.05 - r * 0.06), 0.02, 'earth.peach')

THINGS = {
    'summer-sandcastle': sandcastle, 'summer-crab': crab, 'summer-seagull': seagull, 'summer-dolphin': dolphin,  # 'summer-ball' retired 2026-12-14: one ball everywhere, the base toy ball (play-pieces.py base-ball)
    'summer-umbrella': umbrella, 'summer-rock': rock, 'summer-fence': bunting_fence, 'summer-hedge': hedge, 'summer-stall': stall,
    'summer-palm': palm_tree, 'summer-shell': shell, 'summer-starfish': starfish,
}

# ---------- the light, baked into each vertex (as the Spring meadow; a thing is baked over a sand ground that is then taken away) ----------
def bake_light(ground=False, sky=1.1, place=False):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 48
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 2.6; sun.angle = math.radians(12)
    import mathutils
    so = link(bpy.data.objects.new('sun', sun)); so.rotation_euler = mathutils.Vector(V(-18, 26, 14)).to_track_quat('Z', 'Y').to_euler()
    w = bpy.data.worlds.get('sky') or bpy.data.worlds.new('sky'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[1].default_value = sky
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    floor = None
    if ground:
        bpy.ops.mesh.primitive_plane_add(size=30); floor = bpy.context.active_object; floor.location = (0, 0, -0.002)
        floor.data.materials.append(material('summer.sand'))
    for o in meshes:
        ca = o.data.color_attributes.new('light', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = ca
    for o in meshes:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
    # to a 0..1 light: a thing's brightest sunlit vertex is 1; on the place, the flat sand in the sun is 1 (the 80th percentile: most of it is flat sand
    # and sea), so the play area is the 2D sand's own colour and only the creases and the dunes' far sides are shaded
    ls = sorted((c.color[0] + c.color[1] + c.color[2]) / 3 for o in meshes for c in o.data.color_attributes['light'].data)
    top = (ls[int(len(ls) * 0.8)] if place else ls[-1]) or 1
    for o in meshes:
        for c in o.data.color_attributes['light'].data:
            l = min(1.0, (c.color[0] + c.color[1] + c.color[2]) / 3 / top) ** 0.7
            c.color = (l, l, l, 1)
    M.round_light(so)
    bpy.data.objects.remove(so, do_unlink=True)
    if floor: bpy.data.objects.remove(floor, do_unlink=True)

MODELS = {'summer-beach': build_place, **THINGS}
if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default=M.OUT_DEFAULT); ap.add_argument('--only', default='')
    a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
    os.makedirs(a.out, exist_ok=True)
    for name, make in MODELS.items():
        if a.only and name not in a.only.split(','): continue
        clear(); make(); join_all(); bake_light(ground=name != 'summer-beach', sky=1.1 if name == 'summer-beach' else 2.2, place=name == 'summer-beach'); M.painterly(name); export(name, a.out)

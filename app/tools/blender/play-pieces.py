"""The base play pieces in 3D (decision 0157; the owner, 2026-12-14: "Yes" to the play pieces pack). Twenty-four things that any game, in any theme,
can use for its play: six to catch, four to hit, six to dodge or jump over, four goals to aim at and four rides. They are base pieces, so they
belong to no season: a theme tints them where it wants to (toolbox/theme-starter.js, THEME_KIT[name].tint).

Made like the Spring things (spring-things.py, whose helpers this uses): soft rounded shapes, the light baked into each vertex, drawn unlit by
the game; colours are palette NAMES on the materials. Things to catch and hit wear the bright touch colours (kit rule 4); things to dodge stay in
the calm earth and room colours; goals and rides wear the object colours (thing.*), so a game can recolour a ride to its player's colour.

    python3 app/tools/blender/play-pieces.py                         (from the repo root; writes app/src/assets/models/base-*.glb)
    python3 app/tools/blender/play-pieces.py --only base-star --out /tmp/models

Axes are the game's: +y up, standing on y = 0, the front faces +z (the camera). 1 unit is Cubo's height.
"""
import sys, os, math, argparse, importlib.util
import bpy, bmesh

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('spring_things', os.path.join(HERE, 'spring-things.py'))
S = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(S)
M = S.M
V, clear, prim, blob, export, join_all, link, material = M.V, M.clear, M.prim, M.blob, M.export, M.join_all, M.link, M.material
ball, box, cyl, prism, bake_things = S.ball, S.box, S.cyl, S.prism, S.bake_things
OUT_DEFAULT = M.OUT_DEFAULT
TAU = math.tau

def torus(name, colour, at, R, r, rot=(0, 0, 0), seg=32, mseg=10, scale=(1, 1, 1)):
    return prim(name, lambda: bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg, minor_segments=mseg), colour, at, scale, rot)

def rounded(o, width, seg=3):
    d = o.modifiers.new('round', 'BEVEL'); d.width = width; d.segments = seg; d.limit_method = 'NONE'
    return M.to_mesh(o)

def star_shape(name, colour, at, r_out, r_in, depth, points=5, bevel=0.06):
    pts = []
    for k in range(points * 2):
        a = math.pi / 2 + k * math.pi / points; r = r_out if k % 2 == 0 else r_in
        pts.append((math.cos(a) * r, math.sin(a) * r))
    o = prism(name, colour, [(at[0] + x, at[1] + y) for x, y in pts], at[2] - depth / 2, at[2] + depth / 2)
    return rounded(o, bevel, 4)

def rod(name, colour, a, b, r, n=10):
    """a round bar from point a to point b (game axes)"""
    from mathutils import Vector
    d = Vector(V(*[b[i] - a[i] for i in range(3)])); mid = V(*[(a[i] + b[i]) / 2 for i in range(3)])
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=d.length); o = bpy.context.active_object; o.name = name
    o.location = mid; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.normalized().to_track_quat('Z', 'Y')
    o.data.materials.append(material(colour)); bpy.context.view_layer.update()
    return M.to_mesh(o)

def faceted(o):
    """hard edges (a cut gem): every face its own vertices, so the baked light changes face by face"""
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.split_edges(bm, edges=bm.edges); bm.to_mesh(o.data); bm.free()
    for p in o.data.polygons: p.use_smooth = False
    return o

def pointed(o, half):
    """pinch a long round shape to points at both ends along x (a boat's bow and stern); half = its half-length"""
    for v in o.data.vertices:
        k = min(1.0, abs(v.co.x) / half); v.co.y *= 1 - 0.55 * k * k
    return o

def flat_top(o, y):
    """cut off flat above height y (game axes): a boat's open top"""
    bm = bmesh.new(); bm.from_mesh(o.data)
    for v in bm.verts:
        if v.co.z > y: v.co.z = y
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.01); bm.to_mesh(o.data); bm.free()
    return o

# ================= to catch (bright touch colours) =================
def build_star():
    # the painted star: a golden face on a deeper amber back, so its edge shows as a warm rim
    star_shape('star', 'dino.gold', (0, 0.55, 0.03), 0.47, 0.235, 0.16, bevel=0.07)
    star_shape('back', 'dino.goldDeep', (0, 0.55, -0.05), 0.52, 0.26, 0.14, bevel=0.06)

def build_gem():
    # a cut gem: an eight-sided crown over a point
    me = bpy.data.meshes.new('gem'); bm = bmesh.new(); n = 8
    top = [bm.verts.new(V(math.cos(k / n * TAU) * 0.26, 0.82, math.sin(k / n * TAU) * 0.26)) for k in range(n)]
    gird = [bm.verts.new(V(math.cos((k + 0.5) / n * TAU) * 0.42, 0.62, math.sin((k + 0.5) / n * TAU) * 0.42)) for k in range(n)]
    tip = bm.verts.new(V(0, 0.08, 0)); bm.faces.new(top[::-1])
    for k in range(n):
        j = (k + 1) % n
        bm.faces.new((top[k], gird[k], top[j])); bm.faces.new((gird[k], gird[j], top[j]))
        bm.faces.new((gird[k], tip, gird[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new('gem', me)); o.data.materials.append(material('touch.lagoon')); faceted(o)
    ball('shine', 'shade.card', (-0.1, 0.74, 0.2), 0.05, (1.6, 0.5, 1), seg=8, rings=5)

def build_egg():
    # the painted egg: a pale ice-blue shell with big and small blue spots
    egg = blob('egg', [(0, 0.34, 0, 0.3), (0, 0.55, 0, 0.22), (0, 0.18, 0, 0.22)], 'beach.sea>shade.card', res=0.03, stiff=2.4, tris=1600)
    k = [0]
    def spot(p, n):
        k[0] += 1; ball('spot', 'sea.far', p, 0.065 if k[0] % 3 == 0 else 0.042, (1, 1, 0.45), seg=10, rings=6)
    S.dots(egg, 11, spot, front=0.1, seed=4)

def build_present():
    box('box', 'touch.cherry', (0, 0.3, 0), (0.62, 0.56, 0.62), bevel=0.04)
    box('lid', 'touch.cherry', (0, 0.62, 0), (0.7, 0.12, 0.7), bevel=0.04)
    for sx, sz in ((0.13, 0.72), (0.72, 0.13)):
        box('ribbon', 'touch.sunflower', (0, 0.36, 0), (sx, 0.66, sz), bevel=0.02)
    for s in (-1, 1):
        ball('bow', 'touch.sunflower', (s * 0.14, 0.78, 0), 0.12, (1.3, 0.8, 0.6), seg=12, rings=8)
    ball('knot', 'touch.sunflower', (0, 0.76, 0), 0.07, seg=10, rings=6)

def build_orange():
    ball('orange', 'autumn.amber', (0, 0.4, 0), 0.38, (1, 0.94, 1), seg=24, rings=16)
    ball('shine', 'earth.peach', (-0.17, 0.55, 0.27), 0.07, (1, 1.4, 0.4), seg=10, rings=6)
    cyl('stalk', 'room.woodDeep', (0, 0.8, 0), 0.03, 0.1, 6)
    ball('leaf', 'meadow.deep', (0.16, 0.83, 0), 0.15, (1.3, 0.25, 0.6), seg=10, rings=6)

def build_cherries():
    for x in (-0.2, 0.2):
        ball('cherry', 'touch.cherry', (x, 0.22, 0), 0.2, seg=20, rings=12)
        rod('stem', 'summer.hedge', (x * 0.8, 0.38, 0), (0.02, 0.86, 0), 0.022, 6)
        ball('shine', 'earth.peach', (x - 0.07, 0.3, 0.16), 0.04, (1, 1.3, 0.4), seg=8, rings=5)
    ball('leaf', 'summer.hedge', (0.17, 0.88, 0), 0.14, (1.4, 0.25, 0.6), seg=10, rings=6)

# ================= to hit (bright) =================
def build_kickball():
    ball('ball', 'touch.cherry', (0, 0.42, 0), 0.42, seg=28, rings=18)
    torus('band', 'shade.card', (0, 0.42, 0), 0.415, 0.05, rot=(0, 0, math.pi / 2))
    torus('band2', 'shade.card', (0, 0.42, 0), 0.415, 0.05)

def build_bubble():
    # the painted bubble: pale aqua all over with white shines
    ball('bubble', 'sea.sunlit', (0, 0.45, 0), 0.42, seg=28, rings=18)
    ball('shine', 'shade.card', (-0.17, 0.62, 0.32), 0.09, (1, 0.6, 0.4), seg=10, rings=6)
    ball('shine2', 'shade.card', (0.1, 0.25, 0.36), 0.04, (1, 0.6, 0.4), seg=8, rings=5)

def build_bell():
    # the painted bell: a full golden dome, a brown lip, a red hanging loop
    prim('bell', lambda: bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.38, radius2=0.24, depth=0.5), 'ui.gold', (0, 0.42, 0))
    ball('top', 'ui.gold', (0, 0.67, 0), 0.245, (1, 0.75, 1), seg=18, rings=12)
    torus('lip', 'room.woodDark', (0, 0.17, 0), 0.38, 0.05)
    ball('clapper', 'shade.ink', (0, 0.1, 0), 0.07, seg=10, rings=6)
    ball('shine', 'dino.goldBelly', (-0.15, 0.62, 0.2), 0.06, (1, 1.4, 0.4), seg=8, rings=5)
    torus('loop', 'touch.cherry', (0, 0.88, 0), 0.08, 0.025, rot=(math.pi / 2, 0, 0), seg=16, mseg=6)

def build_drum():
    # the painted toy drum: red body, cream skin, golden rims and a golden zig-zag cord
    cyl('body', 'touch.cherry', (0, 0.3, 0), 0.4, 0.5, 28)
    cyl('skin', 'sky.sun', (0, 0.56, 0), 0.38, 0.03, 28)
    for y in (0.06, 0.55):
        torus('rim', 'ui.gold', (0, y, 0), 0.41, 0.045)
    n = 12
    for k in range(n):
        a, b = k / n * TAU, (k + 1) / n * TAU
        y0, y1 = (0.09, 0.52) if k % 2 == 0 else (0.52, 0.09)
        rod('zig', 'ui.gold', (math.cos(a) * 0.405, y0, math.sin(a) * 0.405), (math.cos(b) * 0.405, y1, math.sin(b) * 0.405), 0.016, 6)

# ================= to dodge and jump over (calm earth and room colours) =================
def build_log():
    # the painted log: warm red-brown bark, pale wood ends with a ring
    rod('log', 'room.woodDark', (-0.8, 0.22, 0), (0.8, 0.22, 0), 0.22, 16)
    for x in (-0.8, 0.8):
        s = 1 if x > 0 else -1
        rod('end', 'room.woodLight', (x - 0.01 * s, 0.22, 0), (x + 0.01 * s, 0.22, 0), 0.19, 16)
        rod('ring', 'room.wood', (x + 0.012 * s, 0.22, 0), (x + 0.016 * s, 0.22, 0), 0.1, 16)

def build_hurdle():
    for x in (-0.6, 0.6):
        box('post', 'autumn.amber', (x, 0.3, 0), (0.09, 0.6, 0.09), bevel=0.02)
        box('foot', 'autumn.amber', (x, 0.03, 0), (0.12, 0.06, 0.5), bevel=0.02)
    for k in range(4):
        box('bar', 'shade.card' if k % 2 == 0 else 'thing.orange', (-0.45 + k * 0.3, 0.52, 0), (0.3, 0.1, 0.06), bevel=0.01)

def build_puddle():
    prim('puddle', lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=0.7, depth=0.03), 'sea.far>sea.sunlit', (0, 0.015, 0), (1.0, 1.0, 0.6))
    for x, z, r in ((-0.25, -0.05, 0.12), (0.22, 0.1, 0.07)):
        prim('shine', lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=r, depth=0.01), 'shade.card', (x, 0.035, z), (1.6, 1, 0.5))

def build_lowbar():
    for x in (-0.7, 0.7):
        box('post', 'room.wood', (x, 0.5, 0), (0.09, 1.0, 0.09), bevel=0.02)
        box('foot', 'room.wood', (x, 0.03, 0), (0.12, 0.06, 0.5), bevel=0.02)
    rod('bar', 'thing.orange', (-0.7, 0.9, 0), (0.7, 0.9, 0), 0.05, 12)

def build_cone():
    prim('cone', lambda: bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.24, radius2=0.04, depth=0.62), 'thing.orange', (0, 0.36, 0))
    box('base', 'thing.orange', (0, 0.03, 0), (0.56, 0.06, 0.56), bevel=0.025)
    prim('band', lambda: bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.17, radius2=0.125, depth=0.12), 'shade.card', (0, 0.4, 0), (1.06, 1, 1.06))
    ball('tip', 'thing.orange', (0, 0.67, 0), 0.045, seg=10, rings=6)

def build_stump():
    # the painted stump: warm brown bark flaring into roots, a pale top with rings
    cyl('stump', 'room.woodDeep>room.woodDark', (0, 0.22, 0), 0.34, 0.44, 20, 0.29)
    cyl('top', 'room.woodLight', (0, 0.445, 0), 0.28, 0.012, 20)
    for r in (0.19, 0.1):
        torus('ring', 'room.wood', (0, 0.452, 0), r, 0.01, seg=20, mseg=4)
    for k in range(6):
        a = k / 6 * TAU + 0.3
        ball('root', 'room.woodDark', (math.cos(a) * 0.34, 0.06, math.sin(a) * 0.34), 0.11, (1.5, 0.6, 1), seg=10, rings=6)

# ================= goals to aim at (object colours) =================
def build_hoop():
    box('post', 'shade.mid', (0, 0.75, -0.25), (0.08, 1.5, 0.08), bevel=0.02)
    box('board', 'shade.light', (0, 1.35, -0.21), (0.84, 0.59, 0.04), bevel=0.02)
    box('board', 'shade.card', (0, 1.35, -0.19), (0.76, 0.51, 0.04), bevel=0.02)
    for (x, y, w, h) in ((0, 1.38, 0.28, 0.025), (0, 1.2, 0.28, 0.025), (-0.13, 1.29, 0.025, 0.2), (0.13, 1.29, 0.025, 0.2)):
        box('square', 'thing.orange', (x, y, -0.165), (w, h, 0.01), bevel=0.004)
    torus('rim', 'thing.orange', (0, 1.15, 0.05), 0.24, 0.025, seg=24, mseg=6)
    for k in range(10):
        a = k / 10 * TAU
        rod('net', 'shade.card', (math.cos(a) * 0.24, 1.15, 0.05 + math.sin(a) * 0.24), (math.cos(a) * 0.14, 0.88, 0.05 + math.sin(a) * 0.14), 0.008, 4)
    box('foot', 'shade.mid', (0, 0.04, -0.25), (0.5, 0.08, 0.5), bevel=0.03)

def build_goal():
    W, H, D = 1.6, 0.9, 0.6
    for x in (-W / 2, W / 2):
        rod('post', 'sea.far', (x, 0, 0), (x, H, 0), 0.04)
        rod('back', 'sea.far', (x, H, 0), (x, 0, -D), 0.03)
    rod('bar', 'sea.far', (-W / 2, H, 0), (W / 2, H, 0), 0.04)
    rod('foot', 'sea.far', (-W / 2, 0.02, -D), (W / 2, 0.02, -D), 0.025)
    for k in range(1, 8):
        x = -W / 2 + W * k / 8
        rod('net', 'space.dust', (x, H, 0), (x, 0.02, -D), 0.007, 4)
    for k in range(1, 5):
        t = k / 5
        rod('net', 'space.dust', (-W / 2, H * (1 - t), -D * t), (W / 2, H * (1 - t), -D * t), 0.007, 4)

def build_bucket():
    # the painted pail: soft aqua with a deep-sea inside and foot band, a purple handle
    cyl('bucket', 'touch.lagoon', (0, 0.25, 0), 0.32, 0.5, 24, 0.25)
    cyl('inside', 'sea.deep', (0, 0.49, 0), 0.29, 0.01, 24)
    torus('lip', 'touch.lagoon', (0, 0.5, 0), 0.32, 0.025, seg=24, mseg=6)
    cyl('foot', 'sea.deep', (0, 0.04, 0), 0.265, 0.08, 24)
    torus('handle', 'shade.mid', (0, 0.5, 0), 0.31, 0.015, rot=(math.pi / 2, 0, 0), seg=24, mseg=4)

def build_target():
    for k, (r, col) in enumerate(((0.5, 'touch.cherry'), (0.38, 'shade.card'), (0.26, 'touch.cherry'), (0.13, 'shade.card'))):
        prim('ring', lambda r=r: bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=r, depth=0.04), col, (0, 0.85, 0.02 + k * 0.012), rot=(math.pi / 2, 0, 0))
    for x in (-0.25, 0.25):
        rod('leg', 'room.wood', (x * 0.5, 0.75, -0.04), (x * 1.6, 0, -0.1), 0.03)
    rod('leg', 'room.wood', (0, 0.75, -0.04), (0, 0, -0.45), 0.03)

# ================= rides (object colours; a game may tint a ride to its player's colour) =================
def build_boat():
    # the painted rowboat: a wooden hull pointed at both ends, a pale-blue band under a white rim, dark wood inside, seats and oars
    hull = ball('hull', 'autumn.amber>room.wood', (0, 0.4, 0), 0.5, (1.7, 0.75, 0.8), seg=40, rings=18); flat_top(hull, 0.4); pointed(hull, 0.85)
    band = ball('band', 'sea.sunlit', (0, 0.4, 0), 0.505, (1.7, 0.22, 0.8), seg=40, rings=8); flat_top(band, 0.4); pointed(band, 0.86)
    inside = ball('inside', 'room.woodDeep', (0, 0.405, 0), 0.47, (1.62, 0.02, 0.74), seg=40, rings=8); pointed(inside, 0.8)
    g = torus('gunwale', 'shade.card', (0, 0.4, 0), 0.5, 0.035, seg=64, mseg=8, scale=(1.7, 1, 0.8)); pointed(g, 0.88)
    for x in (-0.3, 0.25):
        box('seat', 'room.woodLight', (x, 0.4, 0), (0.14, 0.04, 0.62 - abs(x) * 0.4), bevel=0.01)
    for s in (-1, 1):
        rod('oar', 'room.woodLight', (-0.05, 0.47, s * 0.3), (0.35, 0.15, s * 0.75), 0.02, 6)
        ball('blade', 'room.woodLight', (0.4, 0.12, s * 0.8), 0.09, (1.6, 0.3, 0.8), seg=10, rings=6)

def build_kart():
    box('body', 'touch.lagoon', (0, 0.25, 0), (1.1, 0.22, 0.6), bevel=0.08)
    box('nose', 'touch.lagoon', (0.55, 0.22, 0), (0.3, 0.14, 0.5), bevel=0.06)
    for z in (-0.17, 0.17):
        ball('lamp', 'shade.card', (0.7, 0.26, z), 0.045, (0.5, 1, 1), seg=8, rings=5)
    box('seat', 'shade.ink', (-0.18, 0.44, 0), (0.28, 0.3, 0.42), bevel=0.06)
    for x in (-0.38, 0.42):
        for z in (-0.34, 0.34):
            prim('wheel', lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.15, depth=0.12), 'shade.ink', (x, 0.15, z), rot=(math.pi / 2, 0, 0))
            prim('hub', lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.06, depth=0.13), 'shade.card', (x, 0.15, z), rot=(math.pi / 2, 0, 0))
    rod('wheelpost', 'shade.mid', (0.18, 0.36, 0), (0.08, 0.62, 0), 0.025)
    torus('steer', 'shade.ink', (0.07, 0.64, 0), 0.11, 0.022, rot=(0, 0, math.pi / 2 - 0.4), seg=20, mseg=6)

def build_sled():
    box('deck', 'room.wood', (0, 0.28, 0), (1.0, 0.06, 0.48), bevel=0.02)
    for k in range(3):
        box('slat', 'summer.wood', (-0.3 + k * 0.3, 0.32, 0), (0.28, 0.02, 0.48), bevel=0.01)
    for z in (-0.2, 0.2):
        for x in (-0.3, 0.3):
            rod('leg', 'autumn.rust', (x, 0.25, z), (x, 0.06, z), 0.025, 8)
        rod('runner', 'autumn.rust', (-0.55, 0.04, z), (0.45, 0.04, z), 0.03, 8)
        torus('curl', 'autumn.rust', (0.47, 0.17, z), 0.13, 0.03, rot=(math.pi / 2, 0, 0), seg=16, mseg=6)

def build_plane():
    blob('body', [(-0.5, 0.45, 0, 0.12), (-0.15, 0.48, 0, 0.2), (0.25, 0.5, 0, 0.24), (0.55, 0.5, 0, 0.2)], 'thing.orange', res=0.04, stiff=2.4, tris=2400)
    box('wing', 'thing.orange', (0.15, 0.42, 0), (0.34, 0.05, 1.5), bevel=0.02)
    box('tail', 'thing.orange', (-0.58, 0.5, 0), (0.18, 0.04, 0.5), bevel=0.015)
    box('fin', 'thing.orange', (-0.6, 0.66, 0), (0.18, 0.26, 0.04), bevel=0.015)
    ball('cockpit', 'sea.sunlit', (0.12, 0.7, 0), 0.13, (1.2, 0.7, 1), seg=16, rings=10)
    ball('nosecap', 'shade.card', (0.8, 0.5, 0), 0.08, seg=12, rings=8)
    box('prop', 'shade.ink', (0.86, 0.5, 0), (0.03, 0.5, 0.06), bevel=0.01)
    for z in (-0.25, 0.25):
        prim('wheel', lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.08, depth=0.06), 'shade.ink', (0.25, 0.1, z), rot=(math.pi / 2, 0, 0))
        rod('strut', 'shade.mid', (0.25, 0.12, z), (0.22, 0.38, z * 0.4), 0.018, 6)

# ================= the base creatures and things (2026-12-14, the Base and Spring sign-off): each the 3D twin of its painting =================
def build_ball():
    """the toy ball (toy-ball): a beach ball, six panels in red, yellow and blue, a white cap on top"""
    cols = ['touch.cherry', 'touch.sunflower', 'touch.skyBlue']
    for k in range(6):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=20, radius=0.42); o = bpy.context.active_object; o.name = 'panel'
        bm = bmesh.new(); bm.from_mesh(o.data)
        gone = [f for f in bm.faces if int((math.atan2(f.calc_center_median().y, f.calc_center_median().x) % TAU) / (TAU / 6)) != k]
        bmesh.ops.delete(bm, geom=gone, context='FACES'); bm.to_mesh(o.data); bm.free()
        o.location = V(0, 0.42, 0); o.rotation_euler = (0, 0, 0.3); o.data.materials.append(material(cols[k % 3])); M.to_mesh(o)
    prim('cap', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=0.085), 'shade.card', (0, 0.83, 0), (1, 0.35, 1))
    ball('shine', 'shade.card', (-0.18, 0.6, 0.3), 0.05, (1, 1.4, 0.4), seg=10, rings=6)

def build_basket():
    """the basket (basket-front, basket-back): a wide round woven bowl with a round rim, open on top"""
    o = ball('bowl', 'room.woodLight', (0, 0.48, 0), 0.62, (1, 0.78, 1), seg=36, rings=20)
    flat_top(o, 0.46)
    for y, r in ((0.12, 0.36), (0.24, 0.5), (0.35, 0.58)):
        torus('weave', 'room.woodDark', (0, y, 0), r, 0.028, seg=32, mseg=6)
    prim('inside', lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.6, depth=0.02), 'room.woodDark', (0, 0.455, 0))
    torus('rim', 'room.wood', (0, 0.47, 0), 0.62, 0.045, seg=36, mseg=8)

def build_squirrel():
    """the squirrel (squirrel-run): a russet runner, stretched out mid-leap, its big curled tail up behind"""
    blob('body', [(0, 0.42, 0, 0.2, 1.6, 0.85, 0.9), (0.3, 0.5, 0, 0.15), (-0.22, 0.4, 0, 0.14)], 'earth.clay', res=0.025, stiff=2.2, tris=1400)
    blob('belly', [(0.02, 0.34, 0.05, 0.13, 1.8, 0.6, 0.9)], 'room.rugCream', res=0.025, stiff=2.2, tris=400)
    blob('tail', [(-0.38, 0.6, -0.05, 0.15), (-0.45, 0.82, -0.05, 0.17), (-0.3, 0.98, -0.05, 0.15), (-0.15, 0.92, -0.05, 0.1)], 'earth.clay', res=0.03, stiff=2.0, tris=1000)
    for zs in (-1, 1):
        prim('ear', lambda: bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.05, radius2=0.0, depth=0.12), 'earth.clay', (0.3, 0.68, zs * 0.06))
    ball('eye', 'shade.ink', (0.39, 0.55, 0.09), 0.03, seg=10, rings=6); ball('eye', 'shade.ink', (0.39, 0.55, -0.09), 0.03, seg=10, rings=6)
    ball('shine', 'shade.card', (0.405, 0.56, 0.11), 0.01, seg=6, rings=4)
    ball('nose', 'shade.ink', (0.46, 0.5, 0), 0.022, seg=8, rings=5)
    for x, y, a in ((0.28, 0.27, 0.9), (0.16, 0.27, 0.6), (-0.2, 0.28, -0.9), (-0.32, 0.28, -1.1)):
        prim('leg', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.06), 'earth.clay', (x, y, 0.08 if x > 0 else -0.08), (2.0, 0.6, 0.7), rot=(0, 0, a))

def build_raven():
    """the raven (raven): a round dark bird, a blue-violet belly, an orange beak, one wing up"""
    blob('body', [(0, 0.38, 0, 0.26, 1.1, 0.95, 1.0), (0.22, 0.55, 0, 0.17)], 'fur.charcoal', res=0.025, stiff=2.3, tris=1400)
    blob('belly', [(0.04, 0.3, 0.06, 0.22, 1.2, 0.8, 1.0)], 'dusk.deep', res=0.025, stiff=2.2, tris=600)
    prim('beak', lambda: bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.06, radius2=0.0, depth=0.22), 'toy.orange', (0.48, 0.53, 0), rot=(0, 0, -math.pi / 2 - 0.15))
    for zs in (-1, 1):
        ball('eyewhite', 'shade.card', (0.32, 0.62, zs * 0.11), 0.055, (1, 1, 0.5), seg=12, rings=8)
        ball('eye', 'shade.ink', (0.345, 0.62, zs * 0.135), 0.03, seg=10, rings=6)
    prim('wing', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.22), 'fur.charcoal', (-0.02, 0.72, -0.05), (0.7, 1.4, 0.18), rot=(0, 0, 0.5))
    prim('wingtip', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=0.14), 'dusk.deep', (-0.12, 0.95, -0.06), (0.6, 1.3, 0.15), rot=(0, 0, 0.6))
    prim('tail', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=0.18), 'fur.charcoal', (-0.36, 0.45, 0), (1.3, 0.25, 0.6), rot=(0, 0, 0.35))

def build_bear():
    """the bear (bear-awake): a sitting brown bear, round ears, a cream belly and muzzle, a little smile"""
    blob('body', [(0, 0.38, 0, 0.32, 1.0, 1.05, 0.85), (-0.2, 0.1, 0.12, 0.12), (0.2, 0.1, 0.12, 0.12), (-0.3, 0.42, 0.05, 0.1), (0.3, 0.42, 0.05, 0.1)], 'room.woodDark', res=0.03, stiff=2.2, tris=1600)
    blob('head', [(0, 0.88, 0, 0.26, 1.05, 0.95, 0.9)], 'room.woodDark', res=0.025, stiff=2.2, tris=1000)
    ball('belly', 'room.woodLight', (0, 0.32, 0.17), 0.2, (1, 1.15, 0.5), seg=16, rings=10)
    ball('muzzle', 'room.woodLight', (0, 0.8, 0.2), 0.11, (1.2, 0.85, 0.6), seg=14, rings=8)
    ball('nose', 'shade.ink', (0, 0.84, 0.27), 0.04, (1.3, 0.9, 0.8), seg=10, rings=6)
    for zs in (-1, 1):
        ball('ear', 'room.woodDark', (zs * 0.2, 1.09, -0.02), 0.09, (1, 1, 0.6), seg=12, rings=8)
        ball('earin', 'room.woodLight', (zs * 0.2, 1.09, 0.02), 0.05, (1, 1, 0.4), seg=10, rings=6)
        ball('eye', 'shade.ink', (zs * 0.09, 0.95, 0.22), 0.03, seg=10, rings=6)
        ball('foot', 'room.woodLight', (zs * 0.2, 0.08, 0.24), 0.06, (1, 1, 0.4), seg=10, rings=6)

def build_pear():
    """the pear (pear): soft green, wide at the foot, a brown stalk and one leaf, no face"""
    blob('pear', [(0, 0.28, 0, 0.3), (0, 0.55, 0, 0.2), (0, 0.72, 0, 0.14)], 'spring.lawn>summer.grass', res=0.025, stiff=2.2, tris=1600)
    ball('shine', 'meadow.haze', (-0.15, 0.38, 0.26), 0.035, (1, 1.6, 0.4), seg=10, rings=6)
    cyl('stalk', 'earth.bark', (0.02, 0.92, 0), 0.025, 0.18, 6)
    ball('leaf', 'meadow.fresh', (0.14, 0.96, 0), 0.13, (1.4, 0.25, 0.6), seg=10, rings=6)

def build_apple():
    """the apple (apple-grey): pale grey so a game can colour it (red, green, gold), a stalk and one leaf, no face"""
    blob('apple', [(-0.14, 0.4, 0, 0.3), (0.14, 0.4, 0, 0.3), (0, 0.26, 0, 0.3)], 'summer.gull', res=0.025, stiff=2.2, tris=1600)
    ball('shine', 'shade.card', (-0.2, 0.52, 0.26), 0.07, (1, 1.4, 0.4), seg=10, rings=6)
    cyl('stalk', 'earth.bark', (0, 0.76, 0), 0.025, 0.16, 6)
    ball('leaf', 'meadow.fresh', (0.13, 0.8, 0), 0.12, (1.4, 0.25, 0.6), seg=10, rings=6)

def build_waterfall():
    """the waterfall (waterfall): a grey cliff with a grassy top, a blue fall of water, white foam and a round pool, ferns either side"""
    box('cliff', 'summer.rock', (0, 0.65, -0.25), (1.6, 1.3, 0.5), bevel=0.08)
    box('grass', 'meadow.grass', (0, 1.32, -0.25), (1.7, 0.08, 0.6), bevel=0.03)
    box('fall', 'sea.sunlit>touch.lagoon', (0, 0.66, 0.02), (0.55, 1.3, 0.06), bevel=0.02)
    for x in (-0.18, 0, 0.18):
        box('streak', 'shade.card', (x, 0.7, 0.06), (0.03, 1.15, 0.02))
    prim('pool', lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.75, depth=0.05), 'touch.lagoon>sea.sunlit', (0, 0.025, 0.35), (1.0, 1.0, 0.5))
    for k in range(7):
        ball('foam', 'shade.card', (-0.24 + k * 0.08, 0.06, 0.1 + (k % 2) * 0.05), 0.07, (1, 0.6, 1), seg=8, rings=5)
    for xs in (-1, 1):
        for k in range(5):
            a = (k - 2) * 0.35
            prim('fern', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=5, radius=0.16), 'meadow.deep', (xs * 0.6 + math.sin(a) * 0.12, 0.12, 0.25), (0.35, 1.0, 0.15), rot=(0, 0, a))

GROUPS = {
    'catch': ['base-star', 'base-gem', 'base-egg', 'base-present', 'base-orange', 'base-cherries'],
    'hit': ['base-kickball', 'base-bubble', 'base-bell', 'base-drum'],
    'dodge': ['base-log', 'base-hurdle', 'base-puddle', 'base-lowbar', 'base-cone', 'base-stump'],
    'goal': ['base-hoop', 'base-goal', 'base-bucket', 'base-target'],
    'ride': ['base-boat', 'base-kart', 'base-sled', 'base-plane'],
    'more': ['base-ball', 'base-basket', 'base-squirrel', 'base-raven', 'base-bear', 'base-pear', 'base-apple', 'base-waterfall'],
}
MODELS = {n: globals()['build_' + n[5:]] for g in GROUPS.values() for n in g}

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default=OUT_DEFAULT); ap.add_argument('--only', default='')
    a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
    os.makedirs(a.out, exist_ok=True)
    for name, make in MODELS.items():
        if a.only and name not in a.only.split(','): continue
        clear(); make(); join_all(); bake_things(); export(name, a.out)

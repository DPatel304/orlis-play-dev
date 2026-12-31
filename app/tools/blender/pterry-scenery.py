"""Pterry Flight's 3D scenery, modelled in Blender from this script (the owner, 2026-12-13: "try it on pterry flight").

Runs headless, with no screen and no Blender window: Blender as a Python module (pip install bpy), or the Blender app.
    python3 app/tools/blender/pterry-scenery.py            (from the repo root; writes app/src/assets/models/*.glb)
    python3 app/tools/blender/pterry-scenery.py --only longneck --out /tmp/models

Each model is a few soft shapes melted into ONE smooth surface (Blender's metaballs), so a tree's canopy is a single round puff
and a dinosaur is one smooth body, with no seams, scales, ruffles or textures (the calm, smooth look the owner likes).
Colours are palette NAMES, never codes: every part's material is named for its palette colour ('meadow.deep', 'toy.orange'),
or 'a>b' for a soft top-to-bottom blend from a (at the foot) to b (at the top). The game colours the model from app's palette
when it loads it (app/src/toolbox/model-slots.js), so tuning a colour in palette.js still changes the model. No outlines (undecided).

Sizes and axes are the game's: +y up, the model stands on y = 0, a dinosaur faces +x. The numbers below are those of the code
models in app/src/games/ptero-flight/sky-3d.js (roundTreeGeo, longneckGeo, trikeGeo, cloudGeo), which stay as the fallback.
"""
import sys, os, math, argparse
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DEFAULT = os.path.normpath(os.path.join(HERE, '..', '..', 'src', 'assets', 'models'))
GROW = 1.62          # a metaball's radius over the radius of the ball it makes on its own (stiffness 2)

# ---------- helpers: everything is given in the game's axes (x right, y up, z toward the camera) ----------
def V(x, y, z): return (x, -z, y)

def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.metaballs, bpy.data.materials, bpy.data.curves):
        for d in list(coll): coll.remove(d)

def material(name):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    return m

def link(o):
    bpy.context.scene.collection.objects.link(o); return o

def bake(o, tris=None):
    """the object's evaluated shape as a plain mesh object (metaballs and modifiers applied), cut down to about `tris` triangles"""
    if tris:
        dg = bpy.context.evaluated_depsgraph_get()
        me0 = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me0.transform(o.matrix_world)
        have = sum(len(p.vertices) - 2 for p in me0.polygons)
        tmp = link(bpy.data.objects.new(o.name + '_tmp', me0))
        tmp.data.materials.clear(); [tmp.data.materials.append(m) for m in o.data.materials]
        if have > tris:
            d = tmp.modifiers.new('cut', 'DECIMATE'); d.ratio = tris / have; d.use_collapse_triangulate = True
        bpy.data.objects.remove(o, do_unlink=True); o = tmp
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world)
    mats = list(o.data.materials) if hasattr(o.data, 'materials') else []
    name = o.name
    bpy.data.objects.remove(o, do_unlink=True)
    me.materials.clear(); [me.materials.append(m) for m in mats]
    for p in me.polygons: p.use_smooth = True
    return link(bpy.data.objects.new(name, me))

def blob(name, balls, colour, res=0.3, tris=None):
    """one smooth surface from balls: (x, y, z, r) or (x, y, z, r, sx, sy, sz), r being the ball's own size"""
    mb = bpy.data.metaballs.new(name); mb.resolution = res; mb.render_resolution = res; mb.threshold = 0.6
    for b in balls:
        x, y, z, r = b[:4]; e = mb.elements.new()
        e.co = V(x, y, z); e.radius = r * GROW
        if len(b) > 4:
            sx, sy, sz = b[4:7]; e.type = 'ELLIPSOID'; e.size_x, e.size_y, e.size_z = sx, sz, sy
    o = link(bpy.data.objects.new(name, mb)); o.data.materials.append(material(colour))
    return bake(o, tris)

def chain(a, b, ra, rb, n):
    """balls from a to b, their size going from ra to rb (a neck, a tail, a leg)"""
    return [(a[0] + (b[0] - a[0]) * k / (n - 1), a[1] + (b[1] - a[1]) * k / (n - 1), a[2] + (b[2] - a[2]) * k / (n - 1), ra + (rb - ra) * k / (n - 1)) for k in range(n)]

def solid(name, mesh_fn, colour, at=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), smooth=True, sub=0):
    """a plain shape (bpy.ops primitives), placed in the game's axes; `sub` levels of smoothing"""
    mesh_fn()
    o = bpy.context.active_object; o.name = name
    o.location = V(*at); o.rotation_euler = (rot[0], -rot[2], rot[1]); o.scale = (scale[0], scale[2], scale[1])
    if sub: m = o.modifiers.new('soft', 'SUBSURF'); m.levels = sub; m.render_levels = sub
    o.data.materials.append(material(colour))
    o = bake(o)
    if not smooth:
        for p in o.data.polygons: p.use_smooth = False
    return o

def sphere(name, r, colour, at, scale=(1, 1, 1), seg=10):
    return solid(name, lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=max(4, seg // 2 + 1), radius=r), colour, at, scale=scale)

def trunk(name, r0, r1, h, colour='earth.bark', at=(0, 0, 0)):
    return solid(name, lambda: bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=r0, radius2=r1, depth=h), colour, (at[0], at[1] + h / 2, at[2]))

def disc(r, colour, at):
    o = solid('disc', lambda: bpy.ops.mesh.primitive_circle_add(vertices=12, radius=r, fill_type='TRIFAN'), colour, at)
    for p in o.data.polygons: p.use_smooth = False
    return o

def cone(name, r, h, colour, at, rot=(0, 0, 0)):
    return solid(name, lambda: bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=r, radius2=0.04, depth=h), colour, at, rot)

# ---------- the models ----------
def tree_round():
    disc(3.4, 'meadow.deep/shade', (1.4, 0.35, -0.9))
    trunk('trunk', 0.65, 0.45, 5)
    blob('canopy', [(0, 6.4, 0, 3.2), (-1.9, 7.4, 0.9, 2.2), (1.8, 7.1, -0.7, 2.1), (0.3, 8.9, 0.4, 1.9), (0.6, 5.6, 2, 1.7)],
         'meadow.deep>meadow.grass', res=0.35, tris=560)

def tree_tall():
    disc(2.8, 'meadow.deep/shade', (1.2, 0.35, -0.8))
    trunk('trunk', 0.55, 0.35, 8)
    blob('canopy', [(0, 6.0, 0, 2.6), (0, 8.2, 0, 2.1), (0, 10.1, 0, 1.5), (0, 11.5, 0, 0.9)], 'meadow.deep>meadow.leaf', res=0.35, tris=460)

def bush():
    blob('bush', [(0, 1.1, 0, 1.6, 1, 0.85, 1), (1.3, 1.0, 0.5, 1.2, 1, 0.85, 1), (-1.1, 1.2, -0.4, 1.1, 1, 0.85, 1)], 'meadow.deep>meadow.grass', res=0.25, tris=300)

def eyes(x, y, z, r=0.24):
    for s in (-1, 1): sphere('eye', r, 'shade.ink', (x, y, s * z), seg=8)

def longneck():
    legs = [b for (x, z) in [(-2.4, -1.2), (-2.4, 1.2), (2.2, -1.2), (2.2, 1.2)] for b in chain((x, 0.35, z), (x, 3.6, z), 0.78, 0.9, 4)]
    neck = chain((3.0, 6.2, 0), (7.6, 11.6, 0), 1.35, 0.85, 7)
    tail = chain((-3.6, 4.6, 0), (-10.0, 2.6, 0), 1.6, 0.35, 8)
    blob('longneck', [(0, 4.4, 0, 3.0, 1.45, 0.85, 1.0)] + legs + neck + tail + [(8.3, 12.3, 0, 1.15, 1.4, 1, 1)], 'dusk.deep', res=0.3, tris=2200)
    eyes(8.9, 12.75, 0.72)

def trike():
    legs = [b for (x, z) in [(-1.5, -1.0), (-1.5, 1.0), (1.5, -1.0), (1.5, 1.0)] for b in chain((x, 0.3, z), (x, 2.0, z), 0.6, 0.65, 3)]
    tail = chain((-2.6, 2.6, 0), (-4.9, 2.0, 0), 1.0, 0.25, 6)
    blob('trike', [(0, 2.6, 0, 2.2, 1.4, 0.85, 1.0), (3.4, 3.0, 0, 1.3, 1.3, 1, 1)] + legs + tail, 'toy.orange', res=0.22, tris=1500)
    # the frill: a smooth round shield behind the head
    solid('frill', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=10, radius=2.0), 'autumn.amber', (2.5, 3.9, 0), rot=(0, 0, 0.35), scale=(0.22, 1, 1))
    for s in (-1, 1): cone('horn', 0.28, 1.5, 'earth.snow', (4.2, 4.4, s * 0.6), rot=(0, 0, -0.9))
    cone('nose', 0.22, 0.8, 'earth.snow', (4.95, 3.35, 0), rot=(0, 0, -1.2))
    eyes(4.25, 3.35, 0.55, 0.2)

def cloud():
    balls = []
    import random
    rnd = random.Random(4)
    n = 9
    for i in range(n):
        a = (i / (n - 1) - 0.5) * 2
        r = 4 + 3.5 * rnd.random() * (1 - abs(a) * 0.5)
        balls.append((a * 12, r * 0.3 + rnd.random() * 1.5, (rnd.random() - 0.5) * 6, r, 1, 0.72, 1))
    blob('cloud', balls, 'sky.mist>shade.card', res=0.6, tris=900)

def mushroom(coral):
    """Outer World's mushroom tree (the painted mushroom-tree in 3D; the owner OK'd the mock-up, 2026-12-13): a cream stalk, a soft dome cap
    with a pale rim under it and pale spots on top. Coral is the tall one, teal the smaller; sizes as mushroomGeo in sky-3d.js."""
    h, r = (11.0, 4.2) if coral else (8.0, 3.2)
    disc(r * 0.9, 'meadow.deep/shade', (1.2, 0.35, -0.8))
    trunk('stalk', 0.6, 0.42, h, 'outer.stalk')
    sphere('rim', r * 0.96, 'outer.coralRim' if coral else 'outer.tealRim', (0, h - 0.2, 0), scale=(1, 0.1, 1), seg=14)
    sphere('cap', r, 'outer.coral' if coral else 'outer.teal', (0, h, 0), scale=(1, 0.32, 1), seg=18)
    for k in range(7):
        a = k / 7 * math.tau + 0.3; rr = r * (0.55 if k % 2 else 0.78)
        sphere('spot', r * 0.13, 'outer.spot', (math.cos(a) * rr, h + r * 0.32 * math.sqrt(1 - (rr / r) ** 2) - 0.05, math.sin(a) * rr), scale=(1, 0.4, 1), seg=6)
    sphere('spot', r * 0.15, 'outer.spot', (0, h + r * 0.32, 0), scale=(1, 0.4, 1), seg=6)

# the game's trees and bush now come from kaykit-scenery.py and its two dinosaurs from pterry-dinos.py (2026-12-13); longneck() and trike() above are the trial's
MODELS = {'mushroom-coral': lambda: mushroom(True), 'mushroom-teal': lambda: mushroom(False), 'tree-round': tree_round, 'tree-tall': tree_tall, 'bush': bush, 'cloud': cloud}

def export(name, out):
    path = os.path.join(out, 'pterry-' + name + '.glb')
    tris = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_texcoords=False, export_normals=True,
                              export_materials='EXPORT', export_image_format='NONE', export_animations=False, export_cameras=False,
                              export_lights=False, export_yup=True, export_extras=False)
    xs = [(o.matrix_world @ v.co) for o in bpy.data.objects if o.type == 'MESH' for v in o.data.vertices]
    box = [round(f(c[i] for c in xs), 1) for i in (0, 2, 1) for f in (min, max)]; box[4], box[5] = -box[5], -box[4]
    print(f'{name}: x y z {box}')
    print(f'{name}: {tris} triangles -> {path} ({os.path.getsize(path) // 1024} KB)')

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default=OUT_DEFAULT); ap.add_argument('--only', default='')
    a = ap.parse_args([x for x in sys.argv[1:] if x != '--'] if '--' not in sys.argv else sys.argv[sys.argv.index('--') + 1:])
    os.makedirs(a.out, exist_ok=True)
    for name, make in MODELS.items():
        if a.only and name not in a.only.split(','): continue
        clear(); make(); export(name, a.out)

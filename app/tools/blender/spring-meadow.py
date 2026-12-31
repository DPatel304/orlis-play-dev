"""The Spring meadow in 3D, made in Blender to look like Pop Party's 2D meadow (the owner, 2026-12-13: "make pop party 3d using blender ...
look as close to pop party as we can, but in 3d"; "come up with your own look").

The look: a painted storybook diorama. Soft, simple shapes (flat-bottomed puffy clouds, round clumpy trees, gentle hill bands that fade
into the haze like the 2D layers), and the light BAKED into the models in Blender: the sun and the sky light are worked out once here
(Cycles), with soft shadows in the creases, under the trees and between the puffs, and stored in each vertex. The game then draws them
with no lighting at all (unlit, like a 2D picture), which is both the flat painted look and the cheapest way to draw.

    python3 app/tools/blender/spring-meadow.py               (writes app/src/assets/models/spring-*.glb)

Colours are palette NAMES on the materials (see pterry-scenery.py); the baked light goes in the colour attribute as grey (1 = full sun,
0 = deepest shade), and app/src/toolbox/model-slots.js colours each vertex: the palette colour, darkened toward a soft lavender shade where
the light is low. Axes are the game's (+y up, the camera looks toward -z); 1 unit is about a child's height.
"""
import sys, os, math, random, argparse
import bpy, bmesh

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DEFAULT = os.path.normpath(os.path.join(HERE, '..', '..', 'src', 'assets', 'models'))
GROW = 1.62
R = random.Random(7)

def V(x, y, z): return (x, -z, y)
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.metaballs, bpy.data.materials, bpy.data.lights):
        for d in list(coll): coll.remove(d)
def material(name):
    m = bpy.data.materials.get(name)
    if not m:
        m = bpy.data.materials.new(name); m.use_nodes = True
        b = m.node_tree.nodes.get('Principled BSDF')
        if b: b.inputs['Base Color'].default_value = (0.8, 0.8, 0.8, 1); b.inputs['Roughness'].default_value = 1.0
    return m
def link(o): bpy.context.scene.collection.objects.link(o); return o

def to_mesh(o, tris=None):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world)
    mats = list(o.data.materials); name = o.name
    bpy.data.objects.remove(o, do_unlink=True)
    me.materials.clear(); [me.materials.append(m) for m in mats]
    n = link(bpy.data.objects.new(name, me))
    if tris:
        have = sum(len(p.vertices) - 2 for p in me.polygons)
        if have > tris:
            d = n.modifiers.new('cut', 'DECIMATE'); d.ratio = tris / have; d.use_collapse_triangulate = True
            return to_mesh(n)
    for p in n.data.polygons: p.use_smooth = True
    return n

def blob(name, balls, colour, res=0.3, tris=None, stiff=2.0, flat=None):
    """one smooth surface from balls (x, y, z, r[, sx, sy, sz]); flat: cut off flat below this height (a cloud's flat bottom)"""
    mb = bpy.data.metaballs.new(name); mb.resolution = res; mb.render_resolution = res; mb.threshold = 0.6
    for b in balls:
        x, y, z, r = b[:4]; e = mb.elements.new(); e.co = V(x, y, z); e.radius = r * GROW; e.stiffness = stiff
        if len(b) > 4: e.type = 'ELLIPSOID'; e.size_x, e.size_y, e.size_z = b[4], b[6], b[5]
    o = link(bpy.data.objects.new(name, mb)); o.data.materials.append(material(colour))
    o = to_mesh(o)
    if flat is not None:
        bm = bmesh.new(); bm.from_mesh(o.data)
        for v in bm.verts:
            if v.co.z < flat: v.co.z = flat
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.02)
        bm.to_mesh(o.data); bm.free()
    if tris: o = to_mesh(o, tris)
    return o

# ---------- ONE ROUND LIGHT (the owner, 2026-12-15: "it's the lines that connect the smaller bubbles to the bigger ones that look odd"): a tree's or
# hedge's lumps are separate rounds, and baked one by one each lump shades its own edge, so a dark line runs where two meet. one_round() marks
# the lumps of one mass with the way out from its middle (a point, or the line a..b for a long hedge); after the bake, round_light() lights
# them as that one smooth mass, inside the range the bake gave them, so the shape stays lumpy but the light runs across the seams.
def one_round(objs, a, b=None):
    from mathutils import Vector as _V3
    A = _V3(V(*a)); B = _V3(V(*(b or a))); AB = B - A; L2 = AB.length_squared or 1.0
    for o in objs:
        at = o.data.attributes.new('round', 'FLOAT_VECTOR', 'POINT'); lt = o.data.attributes.new('lump', 'FLOAT_VECTOR', 'POINT')
        mid = sum((v.co for v in o.data.vertices), _V3()) / max(1, len(o.data.vertices))
        for i, v in enumerate(o.data.vertices):
            t = max(0.0, min(1.0, (v.co - A).dot(AB) / L2)) if b else 0.0
            at.data[i].vector = (v.co - (A + AB * t)).normalized(); lt.data[i].vector = (v.co - mid).normalized()
    return objs

def round_light(sun_obj, wrap=0.45, lump=0.35):
    # mostly the whole mass's light, plus a little of each lump's own (lump), so each round still reads, with no dark crease between
    to_sun = sun_obj.rotation_euler.to_matrix().col[2].normalized()
    lit = lambda n: max(0.0, (n.dot(to_sun) + wrap) / (1 + wrap))
    for o in [o for o in bpy.data.objects if o.type == 'MESH' and 'round' in o.data.attributes]:
        at = o.data.attributes['round']; lt = o.data.attributes['lump']; ca = o.data.color_attributes['light']
        idx = [i for i, d in enumerate(at.data) if d.vector.length > 0.5]
        if idx:
            ls = sorted(ca.data[i].color[0] for i in idx)
            lo, hi = ls[len(ls) // 20], ls[-1]
            for i in idx:
                d = ((1 - lump) * lit(at.data[i].vector) + lump * lit(lt.data[i].vector)) ** 0.75
                l = lo + (hi - lo) * d; ca.data[i].color = (l, l, l, 1)
        for n in ('round', 'lump'): o.data.attributes.remove(o.data.attributes[n])

def grid(name, x0, x1, z0, z1, nx, nz, h, colour):
    """land: a grid over x0..x1, z0..z1 (game axes) lifted by h(x, z)"""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); vs = []
    for j in range(nz + 1):
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx; z = z0 + (z1 - z0) * j / nz
            vs.append(bm.verts.new(V(x, h(x, z), z)))
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i; bm.faces.new((vs[a], vs[a + 1], vs[a + nx + 2], vs[a + nx + 1]))
    bm.normal_update(); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me)); o.data.materials.append(material(colour))
    for p in me.polygons: p.use_smooth = True
    # faces must point up (+Blender z)
    if me.polygons[0].normal.z < 0:
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return o

def prim(name, fn, colour, at=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0)):
    fn(); o = bpy.context.active_object; o.name = name
    o.location = V(*at); o.scale = (scale[0], scale[2], scale[1]); o.rotation_euler = (rot[0], -rot[2], rot[1])
    o.data.materials.append(material(colour)); return to_mesh(o)

# ---------- the land: the lawn in front, the middle hills with the trees, the far ridges (the 2D strips, as land that goes back) ----------
def wave(x, *k): return sum(a * math.sin(x / l + p) for a, l, p in k)
def land_h(x, z):
    """the lawn is flat where the children stand, then rolls gently up into the middle hills (z < -6)"""
    rise = max(0.0, min(1.0, (-z - 6) / 16))
    rise = rise * rise * (3 - 2 * rise)
    return rise * (1.4 + wave(x, (0.7, 9, 0.3), (0.4, 4.3, 2.0))) + 0.05 * math.sin(x * 0.7) * math.cos(z * 0.6)

def ridge(depth, height, *k):
    """a far ridge: rises from its foot at depth[0] to its top line at depth[1]; its top line waves"""
    def h(x, z):
        u = max(0.0, min(1.0, (-z - depth[0]) / (depth[1] - depth[0])))
        return -2 + (u ** 0.6) * (height + wave(x, *k))
    return h

def build_land():
    grid('lawn', -40, 40, 14, -6, 160, 48, land_h, 'meadow.lawn')   # (finer since 2026-12-15, so the painterly patches have room)        # (look sheet, 2026-12-13: the 2D meadow's soft sage, not spring.lawn's yellow-green, which bakes to a hard deep green)
    grid('hills', -60, 60, -4, -48, 70, 30, land_h, 'meadow.lawn>meadow.far')
    grid('ridge1', -120, 120, -50, -90, 80, 12, ridge((50, 90), 9, (2.2, 11, 1.0), (1.0, 5.3, 0.2)), 'spring.ridge')
    grid('ridge2', -200, 200, -88, -150, 70, 12, ridge((88, 150), 20, (4, 17, 2.2), (2, 7, 0.7)), 'spring.far')

# ---------- the trees along the middle hills (the 2D tree: a round, clumpy canopy on a plain trunk) ----------
def tree(x, z, s):
    y = land_h(x, z) - 0.1
    prim('trunk', lambda: bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.22 * s, radius2=0.14 * s, depth=1.9 * s), 'earth.bark', (x, y + 0.95 * s, z))
    # four big soft lumps, each its own round (the owner, 2026-12-15: "rounded, but less rounds"; seven melted lobes read as one bubbly blob)
    lobes = [(0, 2.5, 0, 1.0), (-0.68, 2.3, 0.1, 0.7), (0.72, 2.3, -0.1, 0.7), (0.05, 3.15, 0.1, 0.68)]
    # muted toward the horizon, as the 2D theme mutes its background trees (themes.js MUTE)
    one_round([blob('canopy', [(x + a * s, y + b * s, z + c * s, r * s)], 'meadow.grass>meadow.far', res=0.1 * s, stiff=2.0, tris=140) for a, b, c, r in lobes],
              (x, y + 2.6 * s, z))

def build_trees():
    for k in range(16):
        x = -42 + k * 5.6 + (R.random() - 0.5) * 3; z = -24 - R.random() * 14
        tree(x, z, 1.0 + R.random() * 0.35)

# ---------- flowers and a few bushes on the lawn (the 2D near strip's bright little flowers) ----------
FLOWERS = ['earth.snow', 'earth.snow', 'shade.card', 'touch.sunflower', 'toy.pink']   # the 2D near strip's small white and yellow dots, a few pink (look sheet, 2026-12-13)
def flower(x, z, c, s=1.0):
    y = land_h(x, z)
    prim('stem', lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=4, radius=0.018 * s, depth=0.28 * s), 'meadow.deep', (x, y + 0.14 * s, z))
    for k in range(5):
        a = k / 5 * math.tau
        prim('petal', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=6, ring_count=4, radius=0.06 * s), c, (x + math.cos(a) * 0.065 * s, y + 0.3 * s, z + math.sin(a) * 0.065 * s), (1, 0.45, 1))
    prim('mid', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=6, ring_count=4, radius=0.04 * s), 'toy.yellow', (x, y + 0.32 * s, z))

def build_flowers():
    n = 0
    while n < 140:
        x = (R.random() - 0.5) * 34; z = 2 + R.random() * 10
        flower(x, z, FLOWERS[R.randrange(len(FLOWERS))], 0.9); n += 1

# ---------- clouds: round puffs on a flat bottom (the 2D cloud) ----------
def cloud(name, puffs, apart=False):
    if apart:   # each puff its own round ball, overlapping (the painted cloud-puffy), so they never melt into one dome
        return [blob(name, [(x, y, 0, r, 1, 1, 0.55)], 'sky.mist>shade.card', res=0.12, flat=0.0, tris=220) for x, y, r in puffs]
    return blob(name, [(x, y, 0, r, 1, 1, 0.55) for x, y, r in puffs], 'sky.mist>shade.card', res=0.18, stiff=2.4, flat=0.0, tris=900)

def build_cloud(kind):
    # a: the painted cloud-puffy, three or four round puffs on a flat bottom (look sheet, 2026-12-13: the puffs had merged into one smooth dome;
    # now four round puffs, each its own ball)
    # three big puffs each (the owner, 2026-12-15: "rounded, but less rounds"; they were five and six)
    if kind == 'a': cloud('cloud', [(-1.9, 0.9, 1.45), (0.0, 1.45, 1.9), (2.0, 0.95, 1.5)], apart=True)
    else: cloud('cloud', [(-2.3, 0.4, 0.95), (-0.4, 0.65, 1.25), (1.6, 0.5, 1.05)], apart=True)

# ---------- the light, baked into each vertex ----------
def bake_light():
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 48
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 2.6; sun.angle = math.radians(12)
    so = link(bpy.data.objects.new('sun', sun)); so.rotation_euler = (math.radians(50), math.radians(-25), math.radians(20))
    w = bpy.data.worlds.get('sky') or bpy.data.worlds.new('sky'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.9
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    for o in meshes:
        ca = o.data.color_attributes.new('light', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = ca
    for o in meshes:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
    # to a 0..1 light: the brightest sunlit vertex is 1; a gentle curve so shade stays soft (never black: the painted look)
    top = max((c.color[0] + c.color[1] + c.color[2]) / 3 for o in meshes for c in o.data.color_attributes['light'].data) or 1
    for o in meshes:
        for c in o.data.color_attributes['light'].data:
            l = min(1.0, (c.color[0] + c.color[1] + c.color[2]) / 3 / top) ** 0.7
            c.color = (l, l, l, 1)
    round_light(so)
    bpy.data.objects.remove(so, do_unlink=True)

# ---------- PAINTERLY COLOUR (the owner's pick, 2026-12-15: "can we use blender to improve things more?"): after the bake, each vertex also
# carries two painted markings (model-slots.js reads a material 'a~b~c': green = how much of b, blue = how much of c):
#   b = sky.sunGlow, a warm glow where the sun hits hardest;   c = the part's own colour in shade, in soft noisy patches,
# and the light itself a step more contrasted. Same shapes, no runtime cost: it is all in the colours. PAINT: per model
# (warm: strength, from: the light where the glow starts; patch: strength; freq: patch size, higher is smaller; off: leave the model as it was).
from mathutils import noise as _noise, Vector as _Vec
PAINT = {
    'default': dict(warm=0.38, warm_from=0.86, patch=0.5, freq=2.3),
    'spring-meadow': dict(warm=0.3, warm_from=0.86, patch=0.55, freq=0.32),
    'summer-beach': dict(warm=0.12, warm_from=0.9, patch=0.4, freq=0.45),
    'spring-hedge': dict(warm=0.1),                                   # (its sunny side went olive)
    'spring-cloud-a': dict(off=True), 'spring-cloud-b': dict(off=True),
}
def painterly(name):
    P = {**PAINT['default'], **PAINT.get(name, {})}
    if P.get('off'): return
    for m in bpy.data.materials:
        if '~' not in m.name: m.name = m.name + '~sky.sunGlow~' + m.name.split('>')[0] + '/shade'
    meshes = [o for o in bpy.data.objects if o.type == 'MESH' and 'light' in o.data.color_attributes]
    lo = min((c.color[0] for o in meshes for c in o.data.color_attributes['light'].data), default=0.0)
    f = P['freq']
    for o in meshes:
        me = o.data; ca = me.color_attributes['light']
        for i, c in enumerate(ca.data):
            l = c.color[0]; q = o.matrix_world @ me.vertices[i].co
            n = _noise.noise(_Vec((q.x * f, q.y * f, q.z * f))); n2 = _noise.noise(_Vec((q.x * f * 3 + 7, q.y * f * 3, q.z * f * 3)))
            warm = max(0.0, min(1.0, (l - P['warm_from']) / (1 - P['warm_from']))) ** 1.5 * P['warm']
            patch = max(0.0, min(1.0, 0.5 + 0.6 * n + 0.25 * n2)) * P['patch'] * (1.15 - l * 0.4)
            l2 = max(0.0, min(1.0, (l - lo) / max(1e-3, 1 - lo))); l2 = 0.32 + 0.68 * (l2 ** 0.85)
            c.color = (l2, warm, min(1.0, patch), 1)

def export(name, out):
    path = os.path.join(out, name + '.glb')
    tris = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_texcoords=False, export_normals=False,
                              export_materials='EXPORT', export_image_format='NONE', export_animations=False, export_cameras=False,
                              export_lights=False, export_yup=True, export_vertex_color='ACTIVE')
    print(f'{name}: {tris} triangles -> {path} ({os.path.getsize(path) // 1024} KB)')

def join_all():
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]; bpy.ops.object.join()

MODELS = {
    'spring-meadow': lambda: (build_land(), build_trees(), build_flowers()),
    'spring-cloud-a': lambda: build_cloud('a'),
    'spring-cloud-b': lambda: build_cloud('b'),
}
if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default=OUT_DEFAULT); ap.add_argument('--only', default='')
    a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
    os.makedirs(a.out, exist_ok=True)
    for name, make in MODELS.items():
        if a.only and name not in a.only.split(','): continue
        clear(); make(); join_all(); bake_light(); painterly(name); export(name, a.out)

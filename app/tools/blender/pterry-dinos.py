"""Pterry Flight's two 3D dinosaurs, made in Blender to be the painted Dino Valley dinosaurs in 3D (the owner, 2026-12-13: remake the dinos so
they sit with the new KayKit trees; 0153: Blender for 3D, recognisably the same creature as the 2D painted one).

    python3 app/tools/blender/pterry-dinos.py                 (from the repo root; writes app/src/assets/models/pterry-longneck.glb and pterry-trike.glb)
    python3 app/tools/blender/pterry-dinos.py --only longneck --out /tmp/models

The two:
  longneck  the lilac long-neck of assets/pictures/dino-long: a round barrel body on four thick legs with toenails, the neck rising almost straight up from
            the front of the body to a small head looking forward, a long tail sweeping down behind, rounded bumps all along the spine, deeper
            lilac spots over the back, a pale belly and throat, a big friendly eye.
  trike     the golden round horned dinosaur of assets/pictures/dino-round (the slot keeps its old name): a chunky body standing a little tall at the front, a
            big round head with green horns, blue plates down the back, teal spots, a pale tummy, stubby legs with claws, a short spiky tail.

The calm, smooth shapes of the KayKit trees (one soft surface each, from Blender's metaballs) with the painted picture's TEXTURE put back in the
colour, not in the shape: every vertex carries a soft grey (the colour attribute, as the baked light of the Spring meadow; 1 = as painted, lower =
toward the palette's lavender shade): a gentle ambient-occlusion shade in the creases (under the body, between the legs, under the jaw), and a
slow mottle like brush strokes. The game still lights the model (it stands with the lit trees), so the light stays soft and the same as theirs.
Colours are palette NAMES only (palette.js `dino.*`), sizes are those of the models they replace (sky-3d.js longneckGeo, trikeGeo).
"""
import sys, os, math, argparse, importlib.util, random
import bpy
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('pterry', os.path.join(HERE, 'pterry-scenery.py'))
PT = importlib.util.module_from_spec(spec); spec.loader.exec_module(PT)
blob, chain, V = PT.blob, PT.chain, PT.V

def bezier(p0, p1, p2, n):
    out = []
    for k in range(n):
        t = k / (n - 1); a, b, c = (1 - t) ** 2, 2 * (1 - t) * t, t * t
        out.append(tuple(a * p0[i] + b * p1[i] + c * p2[i] for i in range(3)))
    return out

def G(v): return (v.x, v.z, -v.y)            # Blender -> game axes

def hit(body, p, d):
    """where a ray from p going along d (game axes) meets the body: (point, normal) in game axes, or None"""
    ok, loc, nrm, _ = body.ray_cast(Vector(V(*p)), Vector(V(*d)).normalized())
    return (G(loc), G(nrm)) if ok else None

def part(name, make, colour, at, scale=(1, 1, 1), normal=None, spin=0.0, sub=0):
    """a small shape (spot, bump, eye, horn) at `at` (game axes); with `normal` its local z points along that normal, so it lies on the skin"""
    make(); o = bpy.context.active_object; o.name = name
    o.location = V(*at); o.scale = scale
    if normal is not None:
        o.rotation_mode = 'QUATERNION'
        q = Vector(V(*normal)).normalized().to_track_quat('Z', 'Y')
        from mathutils import Quaternion
        o.rotation_quaternion = q @ Quaternion((0, 0, 1), spin)
    if sub: m = o.modifiers.new('soft', 'SUBSURF'); m.levels = sub
    o.data.materials.append(PT.material(colour))
    return PT.bake(o)

def ball(r, seg=10, ring=7): return lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=r)
def cone(r, h, seg=8): return lambda: bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=0, depth=h)

def sstep(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

MARKS = {}      # body object name -> (belly(p, n) -> 0..1, spots [(centre, radius)])
def spots_on(body, rnd, count, where, radius, tries=4000):
    """up to `count` spots spread over the skin (never touching): random points on the body's faces (by area), kept where `where(p, n)` says,
    each with its radius; returns [((point, normal), radius)] in game axes"""
    me = body.data; faces = [(G(body.matrix_world @ p.center), G(p.normal), p.area) for p in me.polygons]
    total = sum(f[2] for f in faces); acc, run = [], 0.0
    for f in faces: run += f[2]; acc.append(run)
    import bisect
    out = []
    for _ in range(tries):
        if len(out) >= count: break
        f = faces[min(len(faces) - 1, bisect.bisect(acc, rnd.random() * total))]
        p, n = f[0], f[1]
        if not where(p, n): continue
        r = radius(rnd, p)
        if any((Vector(p) - Vector(q[0])).length < (r + rq) * 1.5 for q, rq in out): continue
        out.append(((p, n), r))
    return out

def eye(body, aim, side, r, look=(1, 0.1, 0)):
    """the painted eye, set into the skin where a ray from the side at `aim` (x, y) meets it: a white, a light blue iris, a dark pupil, a shine"""
    h = hit(body, (aim[0], aim[1], side * 10), (0, 0, -side))
    if not h: return
    p, nrm = Vector(h[0]), Vector(h[1])
    n = (nrm + Vector(look) * 0.6).normalized(); c = p - nrm * r * 0.15
    at = lambda k, up=0.0: tuple(c + n * k + Vector((0, up, 0)))
    nn = tuple(n)
    part('eye', ball(r, 14, 8), 'earth.snow', tuple(c), (1, 1.12, 0.62), nn)
    part('iris', ball(r * 0.72, 10, 6), 'dino.iris', at(r * 0.42, r * 0.04), (1, 1.08, 0.5), nn)
    part('pupil', ball(r * 0.4, 8, 5), 'shade.ink', at(r * 0.7, r * 0.06), (1, 1.1, 0.45), nn)
    part('shine', ball(r * 0.13, 6, 4), 'earth.snow', at(r * 0.86, r * 0.3), (1, 1, 0.5), nn)

def smile(pts, r=0.05):
    cu = bpy.data.curves.new('smile', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 1
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for i, q in enumerate(pts): sp.points[i].co = (*V(*q), 1)
    co = PT.link(bpy.data.objects.new('smile', cu)); co.data.materials.append(PT.material('shade.ink')); PT.bake(co)

def on_skin(body, p, d, lift=0.0):
    h = hit(body, p, d)
    return None if not h else (tuple(Vector(h[0]) + Vector(h[1]) * lift), h[1])

def decal(body, centre, r, colour, seed, stretch=1.3):
    """a painted spot: a small irregular round patch laid ON the skin (shrink-wrapped to it, a hair above) and shaded with the skin's own normals,
    so it reads as paint on the body, crisp edged and round, with no bulge or rim of its own"""
    import bmesh
    me = bpy.data.meshes.new('spot'); bm = bmesh.new(); rnd = random.Random(seed)
    k = 12; ph = rnd.random() * 6; wob = [1 + 0.12 * math.sin(i * 2 * math.pi / k * 2 + ph) + 0.05 * rnd.uniform(-1, 1) for i in range(k)]
    c0 = bm.verts.new((0, 0, 0))
    inner = [bm.verts.new((0.55 * r * wob[i] * stretch * math.cos(i * 2 * math.pi / k), 0.55 * r * wob[i] * math.sin(i * 2 * math.pi / k), 0)) for i in range(k)]
    outer = [bm.verts.new((r * wob[i] * stretch * math.cos(i * 2 * math.pi / k), r * wob[i] * math.sin(i * 2 * math.pi / k), 0)) for i in range(k)]
    for i in range(k):
        j = (i + 1) % k
        bm.faces.new((c0, inner[i], inner[j])); bm.faces.new((inner[i], outer[i], outer[j], inner[j]))
    bm.to_mesh(me); bm.free()
    o = PT.link(bpy.data.objects.new('spot', me))
    p, nrm = centre
    o.location = V(*(Vector(p) + Vector(nrm).normalized() * 0.6)); o.rotation_mode = 'QUATERNION'      # above the skin, then dropped onto it
    from mathutils import Quaternion
    o.rotation_quaternion = Vector(V(*nrm)).normalized().to_track_quat('Z', 'Y') @ Quaternion((0, 0, 1), rnd.uniform(0, 3.1))
    o.data.materials.append(PT.material(colour))
    w = o.modifiers.new('wrap', 'SHRINKWRAP'); w.target = body; w.wrap_method = 'PROJECT'; w.use_project_z = True; w.use_negative_direction = True; w.use_positive_direction = False; w.offset = 0.03
    t = o.modifiers.new('normals', 'DATA_TRANSFER'); t.object = body; t.use_loop_data = True; t.data_types_loops = {'CUSTOM_NORMAL'}; t.loop_mapping = 'POLYINTERP_NEAREST'
    return PT.bake(o)

def face(B, eye_at, r_eye, nose, mouth, look=(1, 0.1, 0)):
    for s in (-1, 1):
        eye(B, eye_at, s, r_eye, look)
        h = on_skin(B, (nose[0], nose[1], s * 5), (0, 0, -s))
        if h: part('nostril', ball(0.08, 6, 4), 'shade.ink', h[0], (1, 1, 0.6), h[1])
        pts = []
        for (x, y, _) in bezier(*mouth, 8):
            h = on_skin(B, (x, y, s * 10), (0, 0, -s), 0.02)
            if h: pts.append(h[0])
        if len(pts) > 2: smile(pts)

# ---------------------------------------------------------------- the lilac long-neck
def longneck():
    body = [(0, 4.6, 0, 2.9, 1.45, 0.95, 1.0), (1.6, 5.0, 0, 2.2), (-1.8, 4.9, 0, 2.1)]
    legs = []
    for (x, z) in [(-2.3, -1.35), (-2.0, 1.35), (1.9, -1.35), (2.2, 1.35)]:
        legs += chain((x, 0.55, z), (x, 2.6, z), 0.95, 0.9, 4) + chain((x - 0.15, 2.6, z), (x - 0.3, 4.3, z * 0.8), 0.95, 1.25, 3)
        legs += [(x + 0.2, 0.45, z, 0.85, 1.25, 0.55, 1.05)]
    neck_pts = bezier((2.7, 6.0, 0), (4.6, 9.5, 0), (4.8, 13.0, 0), 10)
    neck = [(x, y, z, 1.5 - 0.68 * k / 9) for k, (x, y, z) in enumerate(neck_pts)]
    tail_pts = bezier((-3.4, 5.1, 0), (-7.0, 4.3, 0), (-10.2, 1.5, 0), 15)
    tail = [(x, y, z, 1.55 - 1.15 * k / 14) for k, (x, y, z) in enumerate(tail_pts)]
    head = [(5.3, 13.9, 0, 1.22, 1.3, 0.95, 1.0), (6.55, 13.7, 0, 0.85, 1.2, 0.85, 0.95)]
    B = blob('longneck', body + legs + neck + tail + head, 'dino.lilac~dino.lilacBelly', res=0.13, tris=3000)
    def belly(p, n):
        x, y, z = p
        tummy = sstep(-0.05, -0.55, n[1]) * sstep(2.0, 3.0, y) * sstep(5.6, 4.8, y) * sstep(-4.2, -3.0, x) * sstep(4.4, 3.4, x)
        throat = sstep(0.15, 0.6, n[0]) * sstep(4.6, 5.8, y) * sstep(14.2, 13.2, y) * sstep(2.4, 3.2, x)
        return max(tummy, throat)
    rnd = random.Random(3)
    def where(p, n):       # the back, the hips and the top of the tail, as painted; not the belly, the legs or the neck
        x, y, z = p
        return n[1] > -0.05 and belly(p, n) < 0.05 and -8.5 < x < 2.6 and (y > 4.6 if x > -3.2 else y > 2.0) and y < 7.8
    spots = spots_on(B, rnd, 34, where, lambda r, p: r.uniform(0.3, 0.52) * (0.6 if p[0] < -5 else 1))
    MARKS[B.name] = (belly, [])
    for k, (h, r) in enumerate(spots): decal(B, h, r, 'dino.lilacDeep', k)
    # rounded bumps all down the spine, from the tail tip to the back of the head, biggest over the back
    path = [(x, None) for x in [-8.6 + k * 1.0 for k in range(12)]] + [(None, y) for y in [6.6 + k * 0.95 for k in range(8)]]
    for k, (x, y) in enumerate(path):
        h = hit(B, (x, 30, 0), (0, -1, 0)) if x is not None else hit(B, (-12, y, 0), (1, 0, 0))
        if not h: continue
        r = 0.2 + 0.24 * math.sin(math.pi * (k + 1) / (len(path) + 1))
        part('bump', ball(r, 7, 4), 'dino.lilacDeep', h[0], (1, 1, 0.75), h[1])
    face(B, (5.45, 14.35), 0.5, (7.2, 14.05), ((6.0, 13.25, 0), (6.9, 12.95, 0), (7.45, 13.35, 0)))
    for (x, z) in [(-2.3, -1.35), (-2.0, 1.35), (1.9, -1.35), (2.2, 1.35)]:
        for k in (-1, 0, 1):
            h = hit(B, (x + 3, 0.32, z + k * 0.42), (-1, 0, 0))
            if h: part('nail', ball(0.2, 6, 4), 'dino.lilacBelly', h[0], (1, 0.8, 0.55), h[1])

# ---------------------------------------------------------------- the golden round horned dinosaur
def trike():
    body = [(0, 3.0, 0, 2.4, 1.0, 1.0, 1.12), (1.2, 3.9, 0, 2.0, 1.0, 1.0, 1.1)]
    legs = []
    for (x, z, top, r) in [(-1.1, -1.45, 2.6, 1.15), (-0.8, 1.45, 2.6, 1.15), (1.6, -1.15, 3.2, 0.82), (1.9, 1.15, 3.2, 0.82)]:
        legs += chain((x, 0.55, z), (x - 0.1, top, z * 0.9), r * 0.78, r, 3) + [(x + 0.25, 0.4, z, r * 0.7, 1.3, 0.6, 1.05)]
    tail_pts = bezier((-1.9, 2.8, 0), (-3.6, 2.0, 0), (-4.6, 1.1, 0), 9)
    tail = [(x, y, z, 1.05 - 0.8 * k / 8) for k, (x, y, z) in enumerate(tail_pts)]
    head = [(2.6, 6.1, 0, 1.95, 1.0, 1.0, 1.05), (3.95, 5.55, 0, 1.15, 1.1, 0.85, 0.95)]
    B = blob('trike', body + legs + tail + head, 'dino.goldDeep>dino.gold~dino.goldBelly', res=0.11, tris=2500)
    def belly(p, n):
        x, y, z = p
        tummy = sstep(0.1, -0.45, n[1]) * sstep(1.2, 2.0, y) * sstep(4.6, 3.8, y) * sstep(-2.2, -1.2, x) * sstep(3.2, 2.4, x)
        chest = sstep(0.25, 0.65, n[0]) * sstep(1.6, 2.4, y) * sstep(4.8, 4.2, y) * sstep(1.5, 2.2, x)
        jaw = sstep(0.0, -0.5, n[1]) * sstep(2.6, 3.4, x) * sstep(3.6, 4.4, y) * sstep(5.6, 5.0, y)
        return max(tummy, chest, jaw)
    rnd = random.Random(5)
    eye_at = (3.3, 6.45)
    def where(p, n):       # the back, the top of the head and the tail; clear of the eye, the face and the tummy
        x, y, z = p
        if n[1] < -0.05 or belly(p, n) > 0.05 or x > 4.0: return False
        if math.hypot(x - eye_at[0], y - eye_at[1]) < 1.0 or (x > 3.0 and y < 6.0): return False
        return y > (2.9 if x > -1.6 else 1.4)
    spots = spots_on(B, rnd, 48, where, lambda r, p: r.uniform(0.17, 0.3) * (0.7 if p[0] < -2.6 else 1))
    MARKS[B.name] = (belly, [])
    for k, (h, r) in enumerate(spots): decal(B, h, r, 'dino.spot', k, stretch=1.15)
    # blue plates down the back, tallest over the shoulders, small down the tail
    path = [-3.9 + k * 0.82 for k in range(7)]
    for k, x in enumerate(path):
        h = hit(B, (x, 30, 0), (0, -1, 0))
        if not h: continue
        t = k / (len(path) - 1); hgt = 0.42 + 0.72 * math.sin(math.pi * (0.1 + 0.8 * t))
        p = (h[0][0], h[0][1] + hgt * 0.3, h[0][2])
        part('plate', cone(hgt * 1.3, hgt, 8), 'dino.plate', p, (1, 0.24, 1), (h[1][0] - 0.25, h[1][1], 0))
    # green horns: a crown of three on the top of the head and one on each cheek
    for (x, z, r, hgt, tilt) in [(1.9, 0, 0.4, 1.2, -0.6), (2.7, 0.7, 0.34, 1.0, -0.2), (2.7, -0.7, 0.34, 1.0, -0.2)]:
        hh = hit(B, (x, 30, z), (0, -1, 0))
        if not hh: continue
        d = Vector((hh[1][0] + tilt, hh[1][1], hh[1][2] * 1.4)).normalized()
        part('horn', cone(r, hgt, 10), 'dino.horn', tuple(Vector(hh[0]) + d * hgt * 0.38), (1, 1, 1), tuple(d))
    for s in (-1, 1):
        hh = hit(B, (1.9, 5.5, s * 10), (0, 0, -s))
        if hh:
            d = (Vector(hh[1]) + Vector((-0.6, 0.15, 0))).normalized()
            part('horn', cone(0.22, 0.6, 8), 'dino.horn', tuple(Vector(hh[0]) + d * 0.22), (1, 1, 1), tuple(d))
    face(B, eye_at, 0.55, (5.0, 5.8), ((3.8, 5.0, 0), (4.55, 4.75, 0), (5.0, 5.1, 0)), look=(1, 0.05, 0))
    for (x, z) in [(-1.1, -1.45), (-0.8, 1.45), (1.6, -1.15), (1.9, 1.15)]:
        for k in (-1, 0, 1):
            h = hit(B, (x + 3, 0.3, z + k * 0.28), (-1, 0, 0))
            if h: part('claw', ball(0.14, 6, 4), 'dino.goldBelly', h[0], (1, 0.8, 0.6), h[1])

# ---------------------------------------------------------------- the painted texture: soft creases and a slow mottle, in the colour attribute
NO_MOTTLE = ('eye', 'iris', 'pupil', 'shine', 'smile', 'nostril')
def shade_vertices(rays=40, reach=3.2, seed=1):
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    verts, polys, base = [], [], 0
    for o in meshes:
        verts += [o.matrix_world @ v.co for v in o.data.vertices]
        polys += [[base + i for i in p.vertices] for p in o.data.polygons]; base += len(o.data.vertices)
    tree = BVHTree.FromPolygons(verts, polys)
    rnd = random.Random(seed)
    dirs = []
    for i in range(rays):                                          # cosine-weighted directions round +z
        u, v = (i + 0.5) / rays, rnd.random(); r = math.sqrt(u); a = 2 * math.pi * v
        dirs.append(Vector((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u))))
    for o in meshes:
        me = o.data
        ca = me.color_attributes.new('light', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = ca
        flat = o.name.split('.')[0] in NO_MOTTLE
        for v in me.vertices:
            p = o.matrix_world @ v.co; n = (o.matrix_world.to_3x3() @ v.normal).normalized()
            q = n.to_track_quat('Z', 'Y')
            blocked = sum(1 for d in dirs if tree.ray_cast(p + n * 0.04, q @ d, reach)[0] is not None)
            ao = 1 - blocked / rays
            l = 0.55 + 0.45 * ao ** 0.8                                   # creases: down to about half way to the shade
            if not flat:
                g = Vector(G(p))
                m1 = noise.noise(g * 0.55 + Vector((seed, 0, 0)))            # slow, big blotches
                m2 = noise.noise(Vector((g.x * 1.8, g.y * 0.7, g.z * 1.8)))   # brush-like streaks
                l *= 1 - 0.1 * (0.5 + 0.5 * m1) - 0.05 * (0.5 + 0.5 * m2)
            mb, ms = 0.0, 0.0
            if o.name in MARKS:                                            # the painted markings: green = the pale belly, blue = the spots
                belly, spots = MARKS[o.name]; g = Vector(G(p))
                mb = belly(tuple(g), G(n))
                for c, r in spots:
                    d = (g - c).length
                    if d < r * 1.3: ms = max(ms, sstep(r * 1.15, r * 0.8, d))
                ms *= 1 - mb
            ca.data[v.index].color = (l, mb, ms, 1)

def export(name, out):
    path = os.path.join(out, 'pterry-' + name + '.glb')
    tris = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_texcoords=False, export_normals=True,
                              export_materials='EXPORT', export_image_format='NONE', export_animations=False, export_cameras=False,
                              export_lights=False, export_yup=True, export_extras=False, export_vertex_color='ACTIVE')
    print(f'{name}: {tris} triangles -> {path} ({os.path.getsize(path) // 1024} KB)')

MODELS = {'longneck': longneck, 'trike': trike}

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default=PT.OUT_DEFAULT); ap.add_argument('--only', default='')
    a = ap.parse_args([x for x in sys.argv[1:] if x != '--'] if '--' not in sys.argv else sys.argv[sys.argv.index('--') + 1:])
    os.makedirs(a.out, exist_ok=True)
    for name, make in MODELS.items():
        if a.only and name not in a.only.split(','): continue
        PT.clear(); make(); shade_vertices(); export(name, a.out)

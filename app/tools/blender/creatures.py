"""Detailed creatures made in Blender: one model is the source of both the 2D picture (sprites.py renders it) and the 3D model
(the owner, 2026-12-13: "Yes" to a detailed dino, to judge whether Blender models can carry the charm of the painted ones).

The longneck follows the painted dino-long picture's shape: a big round body on four thick legs, a tall neck that curves forward
at the top, a small head with a big eye and a smile, a lighter belly, rounded bumps along the back and neck, soft spots, toenails.
The body is one smooth surface (metaballs); the details sit on it as separate soft pieces. Palette names on every material.
Game axes (+y up, the head toward +x, the camera on +z sees its left side). Uses pterry-scenery.py's helpers.
"""
import os, math, importlib.util
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('pterry', os.path.join(HERE, 'pterry-scenery.py')); PT = importlib.util.module_from_spec(spec); spec.loader.exec_module(PT)
blob, chain, sphere, solid, cone, V = PT.blob, PT.chain, PT.sphere, PT.solid, PT.cone, PT.V

BODY, BELLY, MARK, EYE, INK, CHEEK, NAIL = 'shade.mid', 'shade.light', 'dusk.deep', 'earth.snow', 'shade.ink', 'toy.pink', 'shade.card'

def bezier(p0, p1, p2, n):
    """n points along a soft curve from p0 to p2, pulled toward p1"""
    out = []
    for k in range(n):
        t = k / (n - 1); a, b, c = (1 - t) ** 2, 2 * (1 - t) * t, t * t
        out.append(tuple(a * p0[i] + b * p1[i] + c * p2[i] for i in range(3)))
    return out

def hit(body, x, y, z, d):
    """where a ray from (x, y, z) going in direction d (game axes) meets the body's skin, or None"""
    from mathutils import Vector
    ok, loc, nrm, _ = body.ray_cast(Vector(V(x, y, z)), Vector(V(*d)).normalized())
    return (loc.x, loc.z, -loc.y) if ok else None

def longneck_detailed():
    # the body: round barrel, thick legs, the neck rising and bending forward, the tail sweeping down to the left
    body = [(0, 5.0, 0, 3.3, 1.35, 1.0, 1.0), (1.4, 5.6, 0, 2.4)]
    legs = [b for (x, z) in [(-2.5, -1.3), (-1.6, 1.3), (1.7, -1.3), (2.6, 1.3)] for b in chain((x, 0.75, z), (x, 4.0, z), 1.25, 1.3, 4)]
    neck_pts = bezier((2.6, 7.2, 0), (4.6, 12.5, 0), (4.4, 15.2, 0), 9)
    neck = [(x, y, z, 1.45 - 0.55 * k / 8) for k, (x, y, z) in enumerate(neck_pts)]
    tail_pts = bezier((-3.6, 5.2, 0), (-7.5, 4.0, 0), (-10.5, 1.6, 0), 10)
    tail = [(x, y, z, 1.7 - 1.25 * k / 9) for k, (x, y, z) in enumerate(tail_pts)]
    head = [(5.3, 15.7, 0, 1.15, 1.45, 0.95, 1.0), (6.4, 15.5, 0, 0.75, 1.1, 0.85, 1.0)]
    B = blob('body', body + legs + neck + tail + head, BELLY + '>' + BODY, res=0.16, tris=6000)
    # the lighter belly and throat: soft oval patches shrink-wrapped onto the skin (they follow its curve exactly, with smooth edges), both sides
    def patch(x, y, s, r, sx, sy, rz=0):
        o = solid('belly', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=14, radius=r), BELLY, (x, y, s * 6), rot=(0, 0, rz), scale=(sx, sy, 0.25))
        w = o.modifiers.new('wrap', 'SHRINKWRAP'); w.target = B; w.wrap_method = 'NEAREST_SURFACEPOINT'; w.offset = 0.06
        PT.bake(o)
    # (tried: oval patches shrink-wrapped on; they read as stickers. The body's own soft blend from a light belly to a deeper back is calmer.)
    # rounded bumps along the spine, from the tail tip to the back of the head: each dropped onto the skin from above (or from behind on the neck)
    path = [(-9.0 + k * 1.15, None) for k in range(9)] + [(None, 8.6 + k * 1.15) for k in range(6)]
    for k, (x, y) in enumerate(path):
        h = hit(B, x, 30, 0, (0, -1, 0)) if x is not None else hit(B, -10, y, 0, (1, 0, 0))
        if not h: continue
        r = 0.28 + 0.2 * math.sin(math.pi * k / (len(path) - 1))
        sphere('bump', r, MARK, h, scale=(0.85, 1.0, 0.7), seg=10)
    # soft spots on the back and tail, both sides, laid on the skin
    for x, y, r in [(-1.2, 7.4, 0.45), (0.7, 7.7, 0.38), (-2.7, 6.9, 0.36), (-4.5, 5.9, 0.32), (-6.3, 4.6, 0.27), (1.8, 7.2, 0.3), (-0.3, 6.4, 0.3)]:
        for s in (-1, 1):
            h = hit(B, x, y, s * 10, (0, 0, -s))
            if h: sphere('spot', r, MARK, (h[0], h[1], h[2] - s * 0.06), scale=(1.2, 0.85, 0.25), seg=10)
    # the face: a big eye (white, dark pupil, a shine) each side, a smile, rosy cheeks, two nostrils
    for s in (-1, 1):
        sphere('eye', 0.48, EYE, (5.5, 16.15, s * 0.82), scale=(0.9, 1.1, 0.6), seg=14)
        sphere('pupil', 0.27, INK, (5.72, 16.2, s * 1.05), scale=(0.9, 1.1, 0.5), seg=12)
        sphere('shine', 0.09, EYE, (5.82, 16.36, s * 1.17), seg=8)
        sphere('cheek', 0.36, CHEEK, (6.0, 15.45, s * 0.86), scale=(1.1, 0.75, 0.3), seg=12)
        sphere('nostril', 0.07, INK, (7.25, 15.75, s * 0.28), seg=6)
        # the smile: a thin smooth tube along the muzzle
        cu = bpy.data.curves.new('smile', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.055; cu.bevel_resolution = 2
        sp = cu.splines.new('POLY'); pts = bezier((6.05, 15.05, s * 0.78), (6.9, 14.7, s * 0.74), (7.4, 15.1, s * 0.4), 10); sp.points.add(len(pts) - 1)
        for i, q in enumerate(pts): sp.points[i].co = (*V(*q), 1)
        co = PT.link(bpy.data.objects.new('smile', cu)); co.data.materials.append(PT.material(INK)); PT.bake(co)
    # toenails: three on each foot, at the front
    for (x, z) in [(-2.5, -1.3), (-1.6, 1.3), (1.7, -1.3), (2.6, 1.3)]:
        sgn = 1 if z > 0 else -1
        for k in (-1, 0, 1):
            h = hit(B, x + k * 0.55, 0.35, sgn * 10, (0, 0, -sgn))
            if h: sphere('nail', 0.24, NAIL, (h[0], 0.3, h[2]), scale=(1, 0.8, 0.7), seg=8)

if __name__ == '__main__':
    PT.clear(); longneck_detailed()
    tris = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons)
    print('longneck-detailed', tris, 'triangles')

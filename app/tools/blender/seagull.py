"""The painted seagull (assets/pictures/seagull.webp) on foot, seen from the front (the owner, 2026-12-23: make it 3D, face it forward, then make it 2D
again, so the assets stay consistent). One model, in the painting's own colours and flat style, drawn from any side.

    python3 app/tools/blender/seagull.py --out /tmp/gull            (writes gull-<pose>.png: stand, step, up, down; transparent, all to one scale;
                                                                     trimmed at the sides they are assets/pictures/seagull-front*.webp, 384 high)
    python3 app/tools/blender/seagull.py --out /tmp/gull --turn 90  (from its side, to compare with the painting)

Blender's axes: the bird looks toward -y, +z is up, and it is 1 high with its feet at 0.
"""
import sys, os, re, math, argparse
import bpy
from mathutils import Vector, Euler

HERE = os.path.dirname(os.path.abspath(__file__))
SUMMER = re.search(r'\bsummer: \{([^}]*)\}', open(os.path.join(HERE, '..', '..', 'src', 'games', 'assets', 'palette.js')).read()).group(1)
HEX = {**dict(re.findall(r"(\w+): '(#[0-9a-f]{6})'", SUMMER)), 'white': '#fdfefe', 'gullBeak': '#f08c05', 'gullMouth': '#b9540f', 'gullEye': '#363234'}      # (the last ones read off the painting)
TILT = 10                                               # degrees the camera looks down: the game is seen a little from above

def lin(name): return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in (int(HEX[name][i:i + 2], 16) / 255 for i in (1, 3, 5))] + [1]
def material(name):
    """flat colour, as painted; the white turns pale grey where it faces down"""
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    em, out = N('ShaderNodeEmission'), N('ShaderNodeOutputMaterial'); em.inputs[0].default_value = lin(name); L(em.outputs[0], out.inputs[0])
    if name == 'white':
        geo, up, ramp = N('ShaderNodeNewGeometry'), N('ShaderNodeVectorMath'), N('ShaderNodeValToRGB'); up.operation = 'DOT_PRODUCT'; up.inputs[1].default_value = (0, 0, 1)
        L(geo.outputs['Normal'], up.inputs[0]); mid = N('ShaderNodeMapRange'); mid.inputs['From Min'].default_value = -1; L(up.outputs['Value'], mid.inputs[0]); L(mid.outputs[0], ramp.inputs[0]); L(ramp.outputs[0], em.inputs[0]); grey, white = ramp.color_ramp.elements
        grey.position, grey.color, white.position, white.color = 0.17, lin('gullMid'), 0.18, lin('white')
    return m
def add(o, colour):
    o.data.materials.clear(); o.data.materials.append(material(colour))
    for p in o.data.polygons: p.use_smooth = True
    return o
def ball(at, size, colour, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, location=at, rotation=rot); o = bpy.context.active_object; o.scale = size
    return add(o, colour)
def tube(pts, colour):
    """a round tube through (x, y, z, r) points"""
    cu = bpy.data.curves.new('tube', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = 8; cu.use_fill_caps = True; sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1)
    for p, (x, y, z, r) in zip(sp.points, pts): p.co = (x, y, z, 1); p.radius = r
    sp.use_endpoint_u = True; sp.order_u = 3; o = bpy.data.objects.new('tube', cu); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH')
    return add(bpy.context.active_object, colour)
def plate(outline, colour, thick=0.012):
    """a flat piece with this (x, y, z) outline"""
    me = bpy.data.meshes.new('plate'); me.from_pydata(outline, [], [list(range(len(outline)))]); o = bpy.data.objects.new('plate', me); bpy.context.collection.objects.link(o)
    m = o.modifiers.new('thick', 'SOLIDIFY'); m.thickness, m.offset = thick, 0; o.data.materials.append(material(colour)); return o
def bezier(*p, n=14):
    """points along quadratic curves: start, then (bend, end) again and again"""
    out = []
    for i in range(0, len(p) - 2, 2):
        a, b, c = map(Vector, p[i:i + 3]); out += [a * (1 - t) ** 2 + b * 2 * t * (1 - t) + c * t * t for t in (k / n for k in range(n))]
    return out + [Vector(p[-1])]

def body():
    """breast, back, neck and head in one smooth skin"""
    parts = [ball((0, 0.04, 0.4), (0.25, 0.27, 0.25), 'white', (-0.6, 0, 0)), ball((0, 0.23, 0.29), (0.15, 0.25, 0.12), 'white', (-0.7, 0, 0)),
             ball((0, -0.09, 0.6), (0.165, 0.15, 0.19), 'white', (0.2, 0, 0)), ball((0, -0.145, 0.815), (0.162, 0.17, 0.155), 'white')]
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = bpy.context.active_object; bpy.ops.object.transform_apply()
    r = o.modifiers.new('one', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = 0.011; r.use_smooth_shade = True; s = o.modifiers.new('soft', 'SMOOTH'); s.factor = 0.5; s.iterations = 40

def face():
    for s in (-1, 1):
        at = Vector((s * 0.095, -0.275, 0.845)); ball(at, (0.05, 0.035, 0.05), 'gullEye'); ball(at + Vector((-0.015, -0.032, 0.02)), (0.0145, 0.0145, 0.0145), 'white')
    tube([(0, -0.27, 0.80, 0.05), (0, -0.34, 0.80, 0.042), (0, -0.42, 0.785, 0.03), (0, -0.475, 0.755, 0.014), (0, -0.485, 0.73, 0.004)], 'gullBeak')
    tube([(0, -0.27, 0.768, 0.043), (0, -0.35, 0.763, 0.034), (0, -0.425, 0.752, 0.02), (0, -0.45, 0.747, 0.005)], 'gullMouth')
    tube([(0, -0.26, 0.748, 0.042), (0, -0.34, 0.743, 0.032), (0, -0.4, 0.738, 0.016), (0, -0.425, 0.737, 0.004)], 'gullBeak')

def tail():
    for x in (-0.07, 0, 0.07): ball((x, 0.4, 0.13), (0.05, 0.17, 0.014), 'gullWing', (-0.7, 0, -x * 2))

def folded(s):
    """a wing at its side: white, pale grey feathers showing under its edge, and the long blue-grey tips behind"""
    lean = (-0.95, 0, s * -0.12)
    ball((s * 0.2, 0.08, 0.41), (0.065, 0.27, 0.15), 'white', lean)
    ball((s * 0.186, 0.035, 0.375), (0.07, 0.26, 0.15), 'gullMid', lean)
    for k in range(4): ball((s * 0.215, 0.03 + 0.055 * k, 0.3 - 0.035 * k), (0.045, 0.12, 0.035), 'gullMid', (-1.15, 0, 0))
    for k in range(3): ball((s * (0.215 - 0.03 * k), 0.17 + 0.045 * k, 0.2 - 0.005 * k), (0.032, 0.2, 0.05), 'gullWing', (-1.05, 0, s * -0.1))

def spread(s, lift):
    """a wing out and beating: the painting's long curved blue-grey blade, white at the shoulder"""
    root = Vector((s * 0.14, 0.02, 0.52)); turn = Euler((0, -s * lift, 0))
    at = lambda x, z, y=0.0: tuple(root + turn.to_matrix() @ Vector((s * x, y + 0.12 * x * x, z)))
    blade = lambda pts, colour, y: plate([at(p.x, p.y, y) for p in bezier(*pts)], colour)
    blade([(-0.04, 0.09), (0.28, 0.13), (0.6, 0.27), (0.57, 0.02), (0.36, -0.1), (0.16, -0.17), (-0.04, -0.12)], 'gullWing', 0.0)
    blade([(-0.04, 0.09), (0.2, 0.115), (0.42, 0.15), (0.4, 0.08), (0.34, 0.03), (0.33, 0.0), (0.27, 0.0), (0.25, -0.05), (0.19, -0.03), (0.16, -0.08), (0.1, -0.05), (0.04, -0.09), (-0.04, -0.07)], 'gullMid', -0.02)
    blade([(-0.04, 0.09), (0.18, 0.112), (0.36, 0.138), (0.22, 0.02), (-0.04, -0.02)], 'white', -0.035)

def leg(s, lift, reach):
    z, y = lift, 0.02 - reach
    tube([(s * 0.095, 0.05, 0.25, 0.02), (s * 0.1, 0.05 - reach / 2, 0.13 + z * 0.7, 0.019), (s * 0.1, y, 0.02 + z, 0.018)], 'gullBeak')
    web = bezier((s * 0.1, y + 0.03, 0.015 + z), (s * 0.04, y - 0.06, 0.014 + z), (s * 0.03, y - 0.14, 0.012 + z), (s * 0.07, y - 0.12, 0.013 + z), (s * 0.1, y - 0.16, 0.013 + z), (s * 0.14, y - 0.12, 0.013 + z), (s * 0.18, y - 0.13, 0.012 + z), (s * 0.16, y - 0.06, 0.014 + z), (s * 0.1, y + 0.03, 0.015 + z))[:-1]
    plate(web, 'gullBeak', 0.02)

POSES = {'stand': (0, 0, None), 'step': (1, 0, None), 'up': (0.5, 0.5, 0.45), 'down': (0.5, 0.5, -0.55)}   # each foot lifted (0..1), and the wings' lift when they beat
def bird(pose):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    left, right, wings = POSES[pose]; body(); face(); tail()
    for s, up in ((-1, left), (1, right)):
        leg(s, 0.1 * up, 0.05 * up); folded(s) if wings is None else spread(s, wings)

def render(path, turn, size):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x, sc.render.resolution_y = size * 3 // 2, size; sc.render.filepath = path
    aim, away = Vector((0, 0.05 if turn else 0, 0.5)), Euler((math.radians(90 - TILT * (turn == 0)), 0, math.radians(turn)))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 1.65; cam.rotation_euler = away; cam.location = aim + away.to_matrix() @ Vector((0, 0, 10))
    sc.collection.objects.link(cam); sc.camera = cam; bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default='/tmp/gull'); ap.add_argument('--turn', type=float, default=0); ap.add_argument('--size', type=int, default=384); ap.add_argument('--only', default=','.join(POSES))
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    for pose in a.only.split(','): bird(pose); render(os.path.join(a.out, f'gull-{pose}.png'), a.turn, a.size)

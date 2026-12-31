"""Zubu, the giant of Last Known Position (games/last-known-position/zubu.js draws her asleep and from behind), seen from new sides: one model in her
own colours, turned and made flat again, so she stays the same giant (0220). It shares the seagull's helpers (seagull.py).

    python3 app/tools/blender/zubu.py --out /tmp/zubu          (writes zubu-<pose>.png, trimmed; saved as webp they are assets/pictures/zubu-*.webp)

Blender's axes: she looks toward -y, +z is up, her feet (her belly) are at 0, and her body is about 2 long.
"""
import sys, os, math, argparse
import bpy
from mathutils import Vector, Euler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import seagull as S
from seagull import ball, tube, lin

S.HEX.update(body='#deb7a4', bodyLit='#e9cbb9', fin='#d6a597', finLit='#e0b6a7', deep='#c69387', belly='#f9f1e6', bellyLow='#ead9cc', line='#614747', moss='#93b587', mossLit='#abc89c', mossLow='#799c73',
             bloom='#e5bac6', bloomLit='#f3d2db', trunk='#7a6352', eye='#473535', shine='#fefdfb', blush='#e79a95', petal='#f7efdd', gold='#e0ca84')
SHADES = {'body': ('deep', 'body', 'bodyLit'), 'fin': ('deep', 'fin', 'finLit'), 'belly': ('bellyLow', 'belly', 'belly'), 'moss': ('mossLow', 'moss', 'mossLit'), 'bloom': ('bloom', 'bloom', 'bloomLit')}

def nodes(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    return m, nt.nodes.new, nt.links.new

def soft(name):
    """painted: darker where it faces down, lit where it faces up; her body and fins are cream underneath"""
    m = bpy.data.materials.get('soft-' + name)
    if m: return m
    m, N, L = nodes('soft-' + name); em, out, geo = N('ShaderNodeEmission'), N('ShaderNodeOutputMaterial'), N('ShaderNodeNewGeometry'); L(em.outputs[0], out.inputs[0])
    def ramp(shades):
        up, mid, r = N('ShaderNodeVectorMath'), N('ShaderNodeMapRange'), N('ShaderNodeValToRGB'); up.operation = 'DOT_PRODUCT'; up.inputs[1].default_value = (-0.35, -0.2, 0.92)
        L(geo.outputs['Normal'], up.inputs[0]); mid.inputs['From Min'].default_value = -1; L(up.outputs['Value'], mid.inputs[0]); L(mid.outputs[0], r.inputs[0])
        els = r.color_ramp.elements; els.new(0.55); els[0].position = 0.2
        for e, h in zip(els, shades): e.color = lin(h)
        return r.outputs[0]
    col = ramp(SHADES[name])
    if name in ('body', 'fin'):
        under, sep, less = N('ShaderNodeMix'), N('ShaderNodeSeparateXYZ'), N('ShaderNodeMath'); under.data_type = 'RGBA'; less.operation = 'LESS_THAN'
        if name == 'body': L(geo.outputs['Position'], sep.inputs[0]); less.inputs[1].default_value = 0.36
        else: L(geo.outputs['Normal'], sep.inputs[0]); less.inputs[1].default_value = -0.1
        L(sep.outputs[2], less.inputs[0]); L(less.outputs[0], under.inputs[0]); L(col, under.inputs[6]); L(ramp(SHADES['belly']), under.inputs[7]); col = under.outputs[2]
    L(col, em.inputs[0]); return m

def inked(o, colour=None, w=0.014):
    """its paint, and the ink line round it: a skin a little bigger, seen only from inside"""
    if colour: o.data.materials.clear(); o.data.materials.append(soft(colour))
    ink = bpy.data.materials.get('ink')
    if not ink:
        ink, N, L = nodes('ink'); em, clear, mix, out, geo = N('ShaderNodeEmission'), N('ShaderNodeBsdfTransparent'), N('ShaderNodeMixShader'), N('ShaderNodeOutputMaterial'), N('ShaderNodeNewGeometry')
        em.inputs[0].default_value = lin('line'); L(geo.outputs['Backfacing'], mix.inputs[0]); L(em.outputs[0], mix.inputs[1]); L(clear.outputs[0], mix.inputs[2]); L(mix.outputs[0], out.inputs[0])
    o.data.materials.append(ink)
    m = o.modifiers.new('ink', 'SOLIDIFY'); m.thickness, m.offset, m.use_flip_normals, m.material_offset = w, 1, True, 1; m.use_rim = False
    return o

def one_skin(parts, voxel=0.02, soften=30):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = bpy.context.active_object; bpy.ops.object.transform_apply()
    r = o.modifiers.new('one', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.use_smooth_shade = True
    s = o.modifiers.new('soft', 'SMOOTH'); s.factor, s.iterations = 0.5, soften
    for m in ('one', 'soft'): bpy.ops.object.modifier_apply(modifier=m)
    return o

def on(o, start, way):
    """where a line from start, going way, first meets o (and which way it faces there)"""
    hit, at, n, _ = o.ray_cast(Vector(start), Vector(way).normalized()); assert hit, start
    return at, -n if n.dot(Vector(way)) > 0 else n      # (the ink skin's faces look in)
def stuck(o, start, way, size, colour, out=0.0, flat=0.35):
    """a flat round thing lying on o's skin"""
    at, n = on(o, start, way)
    return ball(at + n * out, (size[0], size[1], size[0] * flat), colour, n.to_track_quat('Z', 'Y').to_euler())

def wing(s, lift, droop=0.0):
    """a wide fin, from her side out to its tip: lift is how high the tip goes, droop how it curls over at the end"""
    U, V = 26, 12; vs, fs = [], []
    for i in range(U + 1):
        u = i / U; x = 0.35 + 1.75 * u; front = -0.5 + 0.62 * u ** 1.7; back = 0.55 - 0.1 * u + 0.16 * math.sin(u * math.pi)
        z = 0.52 + lift * u ** 1.35 - droop * u ** 4
        near = math.sqrt(max(0, 1 - max(0, (u - 0.72) / 0.28) ** 2)); mid = (front + back) / 2; front, back = mid + (front - mid) * max(near, 0.04), mid + (back - mid) * max(near, 0.04)   # (a round tip)
        for j in range(V + 1): v = j / V; vs.append((s * x, front + (back - front) * v, z + 0.05 * math.sin(v * math.pi) * (1 - u)))
    for i in range(U):
        for j in range(V): a = i * (V + 1) + j; q = (a, a + 1, a + V + 2, a + V + 1); fs.append(q if s < 0 else q[::-1])
    me = bpy.data.meshes.new('wing'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('wing', me); bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    m = o.modifiers.new('thick', 'SOLIDIFY'); m.thickness, m.offset = 0.07, 0
    b = o.modifiers.new('round', 'BEVEL'); b.width, b.segments = 0.03, 3
    for n in ('thick', 'round'): bpy.ops.object.modifier_apply(modifier=n)
    for p in o.data.polygons: p.use_smooth = True
    for u, y in ((0.35, -0.05), (0.52, 0.15), (0.68, 0.05), (0.45, 0.3)): stuck(o, (s * (0.35 + 1.75 * u), y, 3), (0, 0, -1), (0.022, 0.022), 'shine')
    return inked(o, 'fin')

def zubu(left, right, droops=(0, 0)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    body = one_skin([ball((0, 0.1, 0.5), (0.6, 0.95, 0.46), 'body'), ball((0, -0.45, 0.52), (0.62, 0.55, 0.49), 'body'), ball((0, 0.85, 0.48), (0.3, 0.5, 0.22), 'body')]); inked(body, 'body')
    inked(tube([(0, 1.2, 0.5, 0.13), (0.05, 1.6, 0.52, 0.075), (-0.06, 2.0, 0.62, 0.05), (0.08, 2.4, 0.6, 0.035), (0.05, 2.7, 0.72, 0.02)], 'deep'))
    for s, lift, droop in ((-1, left, droops[0]), (1, right, droops[1])): wing(s, lift, droop)
    front = lambda x, z, *a, **k: stuck(body, (x, -3, z), (0, 1, 0), *a, **k)
    for s in (-1, 1):
        front(s * 0.29, 0.6, (0.135, 0.14), 'line', 0.0, 0.1); front(s * 0.29, 0.6, (0.122, 0.127), 'shine', 0.012, 0.1); front(s * 0.285, 0.592, (0.098, 0.102), 'eye', 0.024, 0.1)
        front(s * 0.29 - 0.035, 0.635, (0.034, 0.028), 'shine', 0.036, 0.2); front(s * 0.29 + 0.03, 0.56, (0.014, 0.014), 'shine', 0.036, 0.2)
        front(s * 0.47, 0.75, (0.045, 0.047), 'line', 0.0); front(s * 0.468, 0.748, (0.035, 0.037), 'eye', 0.008); front(s * 0.468 - 0.012, 0.762, (0.012, 0.01), 'shine', 0.02)
        front(s * 0.42, 0.45, (0.075, 0.045), 'blush', -0.012, flat=0.3)
        for x, y in ((0.2, 0.05), (0.33, 0.25), (0.16, 0.42), (0.42, -0.02), (0.3, 0.55)): stuck(body, (s * x, y, 3), (0, 0, -1), (0.022, 0.022), 'shine')
    smile = [on(body, (x, -3, 0.45 + 1.1 * x * x), (0, 1, 0))[0] for x in (-0.15, -0.09, 0, 0.09, 0.15)]; tube([(*(p + Vector((0, -0.004, 0))), 0.012) for p in smile], 'line')
    # her garden: moss, tufts, flowers and the blossom tree
    top = lambda x, y: on(body, (x, y, 3), (0, 0, -1))[0]
    moss = one_skin([ball(top(0, -0.33) + Vector((0, 0.03, -0.03)), (0.43, 0.36, 0.1), 'moss')] + [ball(top(math.cos(a) * 0.36, -0.3 + math.sin(a) * 0.29) + Vector((0, 0, 0.01)), (0.11, 0.11, 0.06), 'moss') for a in (k * math.tau / 11 for k in range(11))], 0.014, 6); inked(moss, 'moss', 0.01)
    for k in range(26):
        a, d = k * 2.4, 0.12 + 0.3 * ((k * 37) % 10) / 10; x, y = math.cos(a) * d, -0.3 + math.sin(a) * d * 0.8; at = on(moss, (x, y, 3), (0, 0, -1))[0]
        if k % 3 == 0: tube([(*at, 0.01), (at.x + 0.01, at.y, at.z + 0.05, 0.007), (at.x + 0.025, at.y, at.z + 0.09, 0.002)], 'mossLit')
        else: ball(at + Vector((0, 0, 0.015)), (0.024, 0.024, 0.018), ('bloomLit', 'petal', 'gold')[k % 3 if k % 2 else 1])
    at = on(moss, (0.2, -0.22, 3), (0, 0, -1))[0]; tube([(at.x, at.y, at.z - 0.02, 0.026), (at.x - 0.01, at.y, at.z + 0.14, 0.018), (at.x + 0.005, at.y, at.z + 0.24, 0.014)], 'trunk')
    inked(one_skin([ball(at + Vector(p), (r, r, r), 'bloom') for p, r in (((-0.09, 0, 0.27), 0.1), ((0.1, 0.01, 0.26), 0.105), ((0, -0.02, 0.37), 0.12), ((0.01, 0.06, 0.28), 0.1))], 0.014, 6), 'bloom', 0.01)

# each pose: her wings' lift (left, right) and curl, the turn (0: facing us, 90: facing right), how far the camera looks down
POSES = {'front': ((-0.42, -0.42), (0, 0), 0, 6), 'rest': ((-0.5, -0.5), (0.0, 0.0), 32, 14), 'rest-wave': ((-0.5, 0.85), (0.0, -0.1), 32, 14),
         'fly-up': ((0.8, 0.8), (0.1, 0.1), 60, 6), 'fly-mid': ((0.15, 0.15), (0.05, 0.05), 60, 6), 'fly-down': ((-0.55, -0.55), (-0.1, -0.1), 60, 6)}

def render(path, turn, tilt, size, samples):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.use_denoising = False; sc.cycles.transparent_max_bounces = 16; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x, sc.render.resolution_y, sc.render.filepath = size, size * 3 // 4, path
    aim, away = Vector((0, 0.3, 0.6)), Euler((math.radians(90 - tilt), 0, math.radians(-turn)))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 4.6; cam.rotation_euler = away; cam.location = aim + away.to_matrix() @ Vector((0, 0, 12))
    sc.collection.objects.link(cam); sc.camera = cam; bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default='/tmp/zubu'); ap.add_argument('--size', type=int, default=1200); ap.add_argument('--samples', type=int, default=24); ap.add_argument('--only', default=','.join(POSES))
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    for pose in a.only.split(','):
        (left, right), droops, turn, tilt = POSES[pose]; zubu(left, right, droops); render(os.path.join(a.out, f'zubu-{pose}.png'), turn, tilt, a.size, a.samples)

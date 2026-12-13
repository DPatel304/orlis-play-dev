"""2D pictures rendered from the same Blender models as the 3D ones (the owner, 2026-12-13: keep 2D and 3D in step; one model is the source).

    python3 app/tools/blender/sprites.py --out /tmp/sprites       (writes <name>.png, transparent, side-on, for the 2D games)

Each piece is built by the very function the 3D scenes use (spring-meadow.py), coloured from palette.js by the names on its materials,
lit by the same sun and sky, and rendered head-on with an orthographic camera (no perspective, like a painted sprite).
"""
import sys, os, re, math, argparse, importlib.util
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('meadow', os.path.join(HERE, 'spring-meadow.py')); M = importlib.util.module_from_spec(spec); spec.loader.exec_module(M)

spec3 = importlib.util.spec_from_file_location('creatures', os.path.join(HERE, 'creatures.py')); CR = importlib.util.module_from_spec(spec3); spec3.loader.exec_module(CR)
spec2 = importlib.util.spec_from_file_location('pterry', os.path.join(HERE, 'pterry-scenery.py')); PT = importlib.util.module_from_spec(spec2); spec2.loader.exec_module(PT)

PAL = {}
for g, body in re.findall(r"^\s+(\w+): \{(.*)\},?\s*$", open(os.path.join(HERE, '..', '..', 'src', 'games', 'assets', 'palette.js')).read(), re.M):
    for k, v in re.findall(r"(\w+): '(#[0-9a-f]{6})'", body): PAL[g + '.' + k] = v
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1]

def paint():
    """palette colours onto the materials (a blend 'a>b' gets a soft colour ramp from foot to top, by height)"""
    for m in bpy.data.materials:
        names = [n.split('/')[0] for n in m.name.split('>')]
        nt = m.node_tree; b = nt.nodes.get('Principled BSDF'); b.inputs['Roughness'].default_value = 0.9
        if len(names) == 1: b.inputs['Base Color'].default_value = lin(PAL[names[0]]); continue
        tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); ramp = nt.nodes.new('ShaderNodeValToRGB')
        nt.links.new(tc.outputs['Generated'], sep.inputs[0]); nt.links.new(sep.outputs['Z'], mr.inputs[0]); mr.inputs['From Min'].default_value = 0.0; mr.inputs['From Max'].default_value = 1.0
        nt.links.new(mr.outputs[0], ramp.inputs[0]); ramp.color_ramp.elements[0].color = lin(PAL[names[0]]); ramp.color_ramp.elements[1].color = lin(PAL[names[1]])
        nt.links.new(ramp.outputs[0], b.inputs['Base Color'])

def tone(h, k):
    """a palette colour toward its shade (k < 0) or its light (k > 0), as palette.js's tones do"""
    c = lin(h)[:3]; t = 0 if k < 0 else 1
    return [x + (t - x) * abs(k) for x in c] + [1]

def painted():
    """the PAINTED style (Eevee): each material lit in three soft bands (shade, colour, light) instead of smooth shading, the shade a little lavender,
    and a gentle outline in the darker tone of the object's own colour (an inverted shell, the classic toon trick)"""
    for m in list(bpy.data.materials):
        if m.name.startswith('outline:'): continue
        names = [n.split('/')[0] for n in m.name.split('>')]
        nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
        out = N('ShaderNodeOutputMaterial'); dif = N('ShaderNodeBsdfDiffuse'); s2r = N('ShaderNodeShaderToRGB'); bw = N('ShaderNodeRGBToBW'); ramp = N('ShaderNodeValToRGB')
        L(dif.outputs[0], s2r.inputs[0]); L(s2r.outputs[0], bw.inputs[0]); L(bw.outputs[0], ramp.inputs[0])
        cr = ramp.color_ramp; cr.interpolation = 'EASE'
        sh = lin(PAL['shade.light']); dark = [0.62 * sh[i] / max(sh) for i in range(3)] + [1]
        stops = [(0.0, dark), (0.16, dark), (0.22, [1, 1, 1, 1]), (0.55, [1, 1, 1, 1]), (0.62, [1.12, 1.12, 1.1, 1])]
        while len(cr.elements) < len(stops): cr.elements.new(0.5)
        for e, (pos, c) in zip(cr.elements, stops): e.position = pos; e.color = c
        if len(names) == 1:
            base = N('ShaderNodeRGB'); base.outputs[0].default_value = lin(PAL[names[0]]); bo = base.outputs[0]
        else:
            tc = N('ShaderNodeTexCoord'); sep = N('ShaderNodeSeparateXYZ'); g = N('ShaderNodeValToRGB'); L(tc.outputs['Generated'], sep.inputs[0]); L(sep.outputs['Z'], g.inputs[0])
            g.color_ramp.elements[0].color = lin(PAL[names[0]]); g.color_ramp.elements[1].color = lin(PAL[names[1]]); g.color_ramp.elements[0].position = 0.12; g.color_ramp.elements[1].position = 0.42; bo = g.outputs[0]
        mul = N('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1
        L(bo, mul.inputs[6]); L(ramp.outputs[0], mul.inputs[7])
        em = N('ShaderNodeEmission'); L(mul.outputs[2], em.inputs[0]); L(em.outputs[0], out.inputs[0])
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']; big = max(max(o.dimensions) for o in meshes)
    for o in [o for o in meshes if not os.environ.get('NO_OUTLINE') and max(o.dimensions) > 0.3 * big]:   # outlines on the main shapes only, never on the little details laid on them
        first = o.data.materials[0].name.split('>')[0].split('/')[0] if o.data.materials else 'shade.ink'
        if first not in PAL: continue
        om = bpy.data.materials.get('outline:' + first)
        if not om:
            om = bpy.data.materials.new('outline:' + first); om.use_nodes = True; om.use_backface_culling = True
            for k, v in (('surface_render_method', 'BLENDED'), ('blend_method', 'BLEND'), ('use_backface_culling_shadow', True)):
                try: setattr(om, k, v)
                except Exception: pass
            nt = om.node_tree; nt.nodes.clear()
            e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = tone(PAL[first], -0.45); o2 = nt.nodes.new('ShaderNodeOutputMaterial')
            nt.links.new(e.outputs[0], o2.inputs[0])   # the shell's faces point inward, so culling its back faces leaves only a thin rim round the shape
        o.data.materials.append(om)
        size = max(o.dimensions) or 1
        sol = o.modifiers.new('outline', 'SOLIDIFY'); sol.thickness = min(0.06, 0.012 * size) + 0.015; sol.offset = 1.0; sol.use_flip_normals = True; sol.material_offset = len(o.data.materials) - 1; sol.use_rim = False

def render(name, out, size=512, eevee=False):
    sc = bpy.context.scene
    if eevee: sc.render.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = 16
    else: sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 64
    sc.render.film_transparent = True; sc.view_settings.exposure = 0.4; sc.render.resolution_x = sc.render.resolution_y = size; sc.view_settings.view_transform = 'Standard'
    objs = [o for o in bpy.data.objects if o.type == 'MESH']
    pts = [o.matrix_world @ v.co for o in objs for v in o.data.vertices]
    lo = [min(p[i] for p in pts) for i in range(3)]; hi = [max(p[i] for p in pts) for i in range(3)]
    cx, cz = (lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2
    cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = max(hi[0] - lo[0], hi[2] - lo[2]) * 1.08
    co = M.link(bpy.data.objects.new('cam', cam)); co.location = (cx, lo[1] - 30, cz); co.rotation_euler = (math.pi / 2, 0, 0); sc.camera = co
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 2.2; sun.angle = math.radians(20)
    so = M.link(bpy.data.objects.new('sun', sun)); so.rotation_euler = (math.radians(50), math.radians(-25), math.radians(20))
    w = bpy.data.worlds.get('sky') or bpy.data.worlds.new('sky'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 1.8   # a bright sky light: soft, never-black shade (the painted look)
    sc.render.filepath = os.path.join(out, name + '.png'); bpy.ops.render.render(write_still=True)
    print('wrote', sc.render.filepath)

PIECES = {
    'tree': lambda: M.tree(0, 0, 1.0),
    'longneck': lambda: PT.longneck(),
    'longneck-detailed': lambda: CR.longneck_detailed(),
    'cloud': lambda: M.build_cloud('a'),
    'flower': lambda: M.flower(0, 0, 'toy.red', 1.0),
}
if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default='/tmp/sprites'); ap.add_argument('--style', default='soft'); ap.add_argument('--only', default=''); ap.add_argument('--turn', type=float, default=0, help='turn the piece (degrees) to see it from the front three-quarters')
    a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
    os.makedirs(a.out, exist_ok=True)
    M.land_h = lambda x, z: 0.0           # a piece on its own stands on flat ground
    for name, make in PIECES.items():
        if a.only and name not in a.only.split(','): continue
        M.clear(); make()
        if a.turn:
            for o in [o for o in bpy.data.objects if o.type == 'MESH']:
                o.rotation_euler[2] = math.radians(a.turn); o.location.rotate(__import__('mathutils').Euler((0, 0, math.radians(a.turn))))
            bpy.context.view_layer.update()
        if a.style == 'painted': painted(); render(name, a.out, eevee=True)
        else: paint(); render(name, a.out)

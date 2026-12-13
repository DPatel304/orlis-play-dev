"""2D pictures rendered from the same Blender models as the 3D ones (the owner, 2026-12-13: keep 2D and 3D in step; one model is the source).

    python3 app/tools/blender/sprites.py --out /tmp/sprites       (writes <name>.png, transparent, side-on, for the 2D games)

Each piece is built by the very function the 3D scenes use (spring-meadow.py), coloured from palette.js by the names on its materials,
lit by the same sun and sky, and rendered head-on with an orthographic camera (no perspective, like a painted sprite).
"""
import sys, os, re, math, argparse, importlib.util
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('meadow', os.path.join(HERE, 'spring-meadow.py')); M = importlib.util.module_from_spec(spec); spec.loader.exec_module(M)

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

def render(name, out, size=512):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 64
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
    'cloud': lambda: M.build_cloud('a'),
    'flower': lambda: M.flower(0, 0, 'toy.red', 1.0),
}
if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default='/tmp/sprites')
    a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
    os.makedirs(a.out, exist_ok=True)
    M.land_h = lambda x, z: 0.0           # a piece on its own stands on flat ground
    for name, make in PIECES.items():
        M.clear(); make(); paint(); render(name, a.out)

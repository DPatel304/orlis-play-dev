"""Quick pictures of Blender models from a model script, for a contact sheet to look at before the models go into a game.

Each model is built and baked exactly as its script does, then drawn the way the game draws it (unlit: the palette colour, darkened toward the
soft lavender shade where the baked light is low; toolbox/model-slots.js paintPart and SHADE), from a little above and to the side, on a clear background.

    python3 app/tools/blender/preview.py play-pieces.py --out /tmp/previews [--only base-star,base-gem] [--size 512]

Colours come from the palette file (app/src/games/assets/palette.js), read as text.
"""
import sys, os, re, math, argparse, importlib.util
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
PAL = open(os.path.join(HERE, '..', '..', 'src', 'games', 'assets', 'palette.js')).read()
SHADE = ('shade.light', 0.42)

def hexof(name):
    g, k = name.split('.')
    m = re.search(r'\b' + re.escape(g) + r':\s*\{([^}]*)\}', PAL)
    h = re.search(r'\b' + re.escape(k) + r":\s*'(#[0-9a-fA-F]{6})'", m.group(1)).group(1)
    return [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]

def lin(c): return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]

def paint(o):
    """vertex colours as the game paints them: palette colour (or a blend a>b from foot to top), darkened toward the shade by the baked light"""
    me = o.data; light = me.color_attributes['light']; out = me.color_attributes.new('paint', 'FLOAT_COLOR', 'POINT')
    tint = hexof(SHADE[0]); ys = [v.co.z for v in me.vertices]
    for p in me.polygons:
        name = me.materials[p.material_index].name.split('~')[0]
        a, *b = [hexof(n.split('/')[0]) for n in name.split('>')]
        for vi in p.vertices:
            c = a
            if b:
                lo, hi = min(ys), max(ys); k = (me.vertices[vi].co.z - lo) / ((hi - lo) or 1); k = k * k * (3 - 2 * k)
                c = [a[i] + (b[0][i] - a[i]) * k for i in range(3)]
            l = light.data[vi].color[0]; d = max(0.0, min(1.0, (1 - l) / (1 - 0.42))) * SHADE[1]
            out.data[vi].color = (*lin([c[i] * (1 - d) + c[i] * tint[i] * d for i in range(3)]), 1)
    mat = bpy.data.materials.new('unlit'); mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear()
    attr = nt.nodes.new('ShaderNodeVertexColor'); attr.layer_name = 'paint'
    em = nt.nodes.new('ShaderNodeEmission'); outn = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(attr.outputs['Color'], em.inputs['Color']); nt.links.new(em.outputs['Emission'], outn.inputs['Surface'])
    me.materials.clear(); me.materials.append(mat)

def shoot(path, size):
    sc = bpy.context.scene; o = [x for x in bpy.data.objects if x.type == 'MESH'][0]
    paint(o)
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
    lo = Vector([min(v[i] for v in bb) for i in range(3)]); hi = Vector([max(v[i] for v in bb) for i in range(3)])
    mid = (lo + hi) / 2; r = (hi - lo).length / 2
    cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = r * 2.15
    co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
    d = Vector(M.V(0.45, 0.42, 1)).normalized(); co.location = mid + d * r * 6
    co.rotation_euler = (mid - co.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 16; sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x = sc.render.resolution_y = size; sc.render.filepath = path
    bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    ap = argparse.ArgumentParser(); ap.add_argument('script'); ap.add_argument('--out', required=True); ap.add_argument('--only', default=''); ap.add_argument('--size', type=int, default=512)
    a = ap.parse_args(args)
    spec = importlib.util.spec_from_file_location('models', os.path.join(HERE, a.script)); X = importlib.util.module_from_spec(spec); spec.loader.exec_module(X)
    M = X.M; os.makedirs(a.out, exist_ok=True)
    for name, make in X.MODELS.items():
        if a.only and name not in a.only.split(','): continue
        X.clear(); make(); X.join_all(); X.bake_things()
        tris = sum(len(p.vertices) - 2 for p in bpy.data.objects[0].data.polygons)
        shoot(os.path.join(a.out, name + '.png'), a.size); print(name, tris, 'triangles')

"""Pterry Flight's trees and bush from the free KayKit Forest Nature pack, recoloured to the Orlis palette (the owner, 2026-12-13:
"Yes to kaykit", after the free-packs contact sheet).

The source models are in packs/kaykit-forest/ (CC0, by Kay Lousberg, www.kaylousberg.com; see its License.txt). KayKit colours a
model from one small picture (forest_texture.png); here each face reads its colour from that picture once, brown faces become
the trunk ('earth.bark') and the rest the leaves ('meadow.deep>meadow.grass', a soft blend from foot to top). The picture is then
dropped: the exported model has palette NAMES only, no textures, as model-slots.js expects. Sizes match the models it replaces.

    python3 app/tools/blender/kaykit-scenery.py            (from the repo root; writes app/src/assets/models/pterry-*.glb)
    python3 app/tools/blender/kaykit-scenery.py --only bush --out /tmp/models
"""
import sys, os, argparse, importlib.util
import bpy
from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
PACK = os.path.join(HERE, 'packs', 'kaykit-forest')
spec = importlib.util.spec_from_file_location('pterry', os.path.join(HERE, 'pterry-scenery.py'))
PT = importlib.util.module_from_spec(spec); spec.loader.exec_module(PT)

# slot: (KayKit model, height in the game, canopy colour, shadow disc radius or 0)
MODELS = {
    'tree-round': ('Tree_1_A_Color1', 10.7, 'meadow.deep>meadow.grass', 3.4),
    'tree-tall': ('Tree_4_A_Color1', 12.3, 'meadow.deep>meadow.leaf', 2.8),
    'bush': ('Bush_1_A_Color1', 2.4, 'meadow.deep>meadow.grass', 0),
}

def bring_in(src, height, canopy):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(PACK, src + '.gltf'))
    o = next(x for x in bpy.data.objects if x.type == 'MESH' and x not in before)
    me = o.data; me.transform(o.matrix_world); o.matrix_world.identity()
    img = next(n.image for m in me.materials for n in m.node_tree.nodes if n.type == 'TEX_IMAGE')
    px = list(img.pixels); W, H = img.size; uv = me.uv_layers.active.data
    leaf, bark = PT.material(canopy), PT.material('earth.bark')
    me.materials.clear(); me.materials.append(leaf); me.materials.append(bark)
    for p in me.polygons:   # each face's colour from KayKit's picture: brown is trunk
        u = sum(uv[i].uv.x for i in p.loop_indices) / p.loop_total; v = sum(uv[i].uv.y for i in p.loop_indices) / p.loop_total
        k = (int((v % 1) * (H - 1)) * W + int((u % 1) * (W - 1))) * 4; r, g, b = px[k:k + 3]
        p.material_index = 1 if (r > g and r > b) else 0
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    top = max(v.co.z for v in me.vertices); s = height / top
    me.transform(Matrix.Scale(s, 4))
    for m in list(bpy.data.materials):
        if m.users == 0: bpy.data.materials.remove(m)
    for im in list(bpy.data.images): bpy.data.images.remove(im)
    o.name = 'tree'
    return o

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default=PT.OUT_DEFAULT); ap.add_argument('--only', default='')
    a = ap.parse_args([x for x in sys.argv[1:] if x != '--'] if '--' not in sys.argv else sys.argv[sys.argv.index('--') + 1:])
    os.makedirs(a.out, exist_ok=True)
    for name, (src, height, canopy, shadow) in MODELS.items():
        if a.only and name not in a.only.split(','): continue
        PT.clear()
        if shadow: PT.disc(shadow, 'meadow.deep/shade', (shadow * 0.4, 0.35, -shadow * 0.27))
        bring_in(src, height, canopy)
        PT.export(name, a.out)

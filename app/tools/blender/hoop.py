"""The basketball hoop from the front, as 2D pictures (0220: another side of a painted piece comes from its 3D model). The painted hoop is seen from the side;
Basketball Shootout looks straight at it. The board, post and foot are play-pieces.py's own model; the net is woven like the painting's.

    python3 app/tools/blender/hoop.py --out /tmp/hoop

Three pictures in one frame: hoop-front (everything behind the ball: the board, post and foot, the rim's far half), hoop-front-net (the near half, drawn over a ball
going in) and compare (the painted side, to check it by). Save the first two as webp in app/src/assets/pictures/, then run node tools/asset-media.mjs in app/.
"""
import sys, os, math, argparse, importlib.util
import bpy, bmesh
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
def load(name):
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), os.path.join(HERE, name + '.py')); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
P, PUMP = load('play-pieces'), load('pump')
RIM, Y, Z, R, TILT, TOP = 0.24, 1.15, 0.1, 0.022, 12, 1.84       # the rim, how far the camera looks down (degrees), the frame's height
PUMP.PAL.update({'thing.orange': '#e8590f', 'shade.mid': '#6961a8', 'shade.light': '#b3b1d6'})       # as the painting has them

def stand():
    P.build_hoop()
    for o in list(bpy.data.objects):
        if o.name.split('.')[0] in ('rim', 'net', 'square'): bpy.data.objects.remove(o)
    P.prism('square', 'thing.orange', [(-0.143, 1.188), (0.143, 1.188), (0.143, 1.392), (-0.143, 1.392)], -0.17, -0.162); P.prism('card', 'shade.card', [(-0.117, 1.212), (0.117, 1.212), (0.117, 1.368), (-0.117, 1.368)], -0.17, -0.158)
    P.box('arm', 'thing.orange', (0, Y, -0.15), (0.1, 0.05, 0.05), bevel=0.01)

def net(near):
    """half the rim and its net: near, the side towards us, or far"""
    side = 1 if near else -1
    def at(a, k): r = RIM * (1 - 0.42 * k ** 0.7); return (math.cos(a) * r, Y - 0.02 - 0.3 * k, Z + side * math.sin(a) * r)
    N, ROWS, STEP = 6, 5, math.pi / 6
    rim = P.torus('rim', 'thing.orange', (0, Y, Z), RIM, R, seg=96, mseg=24); bm = bmesh.new(); bm.from_mesh(rim.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if (rim.matrix_world @ v.co).y * side > Z * -side + 0.001], context='VERTS'); bm.to_mesh(rim.data); bm.free()      # (Blender's y is the game's -z)
    for f in rim.data.polygons: f.use_smooth = True
    for row in range(ROWS):
        for k in range(N + 1):
            a = (k + 0.5 * (row % 2)) * STEP
            for to in (a - STEP / 2, a + STEP / 2):
                if a <= math.pi + 0.01 and -0.01 <= to <= math.pi + 0.01: P.rod('net', 'earth.snow', at(a, row / ROWS), at(to, (row + 1) / ROWS), 0.0075, 8)

def render(path, size, turn=0):
    for o in bpy.data.objects:
        for m in o.data.materials if o.type == 'MESH' else []:
            m.use_nodes = True; b = m.node_tree.nodes.get('Principled BSDF'); name = m.name.split('.0')[0]
            if b and name in PUMP.PAL: b.inputs['Base Color'].default_value = PUMP.lin(PUMP.PAL[name]); b.inputs['Roughness'].default_value = 0.6
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = False; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x, sc.render.resolution_y = size * 5 // 8, size; sc.render.filepath = path
    w = bpy.data.worlds.new('sky'); w.use_nodes = True; b = w.node_tree.nodes['Background'].inputs; b[0].default_value = (1, 1, 1, 1); b[1].default_value = 0.5; sc.world = w
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 2.2; sun.data.angle = 0.3; sun.rotation_euler = (math.radians(48), 0, math.radians(-38)); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = TOP; cam.rotation_euler = (math.radians(90 - TILT), 0, math.radians(turn))
    cam.location = Vector((0, 0.1, TOP / 2 - 0.08)) + cam.rotation_euler.to_matrix() @ Vector((0, 0, 10)); sc.collection.objects.link(cam); sc.camera = cam
    bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default='/tmp/hoop'); ap.add_argument('--size', type=int, default=960)
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    for name, build, turn in (('hoop-front', lambda: (stand(), net(False)), 0), ('hoop-front-net', lambda: net(True), 0), ('compare', lambda: (stand(), net(False), net(True)), -35)):
        bpy.ops.wm.read_factory_settings(use_empty=True); build(); render(os.path.join(a.out, name + '.png'), a.size, turn)

"""The balloon pump of Puff Up, as 2D pictures (the owner's PC paints most pieces; this one is a simple toy, so it is built and rendered like the seagull's front).

    python3 app/tools/blender/pump.py --out /tmp/pump

Two pictures, to one scale and one frame: pump.png (its coloured part grey, for drawRecoloured) and pump-handle.png, the part a squat pushes down
(behind the body). Blender's axes: seen from -y, +z is up; the frame is 2.4 high with the floor at 0.
"""
import sys, os, re, math, argparse
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
PAL = {g + '.' + k: v for g, b in re.findall(r"^\s+(\w+): \{(.*)\},?\s*$", open(os.path.join(HERE, '..', '..', 'src', 'games', 'assets', 'palette.js')).read(), re.M) for k, v in re.findall(r"(\w+): '(#[0-9a-f]{6})'", b)}
PAL['grey'], PAL['sole'] = '#b4b4b4', '#120e1c'          # the part that takes the child's colour, and one too dark to take it
TOP = 2.4

def lin(h): return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))] + [1]
def material(name, shine=0.35):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(PAL[name]); b.inputs['Roughness'].default_value = shine
    return m
def done(name, bevel=0.0, shine=0.35):
    o = bpy.context.active_object; o.data.materials.append(material(name, shine))
    if bevel: m = o.modifiers.new('round', 'BEVEL'); m.width = bevel; m.segments = 6
    for p in o.data.polygons: p.use_smooth = True
    return o
def drum(z0, z1, r, name, bevel=0.05):
    bpy.ops.mesh.primitive_cone_add(vertices=96, radius1=r, radius2=r, depth=z1 - z0, location=(0, 0, (z0 + z1) / 2)); return done(name, bevel)
def box(at, size, name, bevel=0.06):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at); o = bpy.context.active_object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return done(name, bevel)
def ring(z, r, thick, name):
    bpy.ops.mesh.primitive_torus_add(major_segments=96, minor_segments=24, major_radius=r, minor_radius=thick, location=(0, 0, z)); return done(name)
def bar(z, half, r, name):
    """a rounded grip lying across"""
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=r, depth=half * 2, location=(0, 0, z), rotation=(0, math.pi / 2, 0)); return done(name, r * 0.8)

def body(): box((0, 0, 0.07), (0.95, 0.5, 0.14), 'sole'); drum(0.12, 1.2, 0.27, 'grey', 0.06); ring(0.34, 0.27, 0.035, 'earth.snow'); drum(1.16, 1.32, 0.2, 'sole', 0.05)
def handle(): drum(1.0, 2.15, 0.06, 'earth.snow', 0.01); bar(2.16, 0.5, 0.1, 'shade.ink')          # at the top of its stroke

def render(path, size):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = False; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x, sc.render.resolution_y = size * 2 // 3, size; sc.render.filepath = path
    w = bpy.data.worlds.new('sky'); w.use_nodes = True; b = w.node_tree.nodes['Background'].inputs; b[0].default_value = (1, 1, 1, 1); b[1].default_value = 0.62; sc.world = w
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.0; sun.data.angle = 0.3; sun.rotation_euler = (math.radians(48), 0, math.radians(-38)); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = TOP; cam.rotation_euler = (math.radians(82), 0, 0)
    cam.location = Vector((0, 0, TOP / 2 - 0.08)) + cam.rotation_euler.to_matrix() @ Vector((0, 0, 10)); sc.collection.objects.link(cam); sc.camera = cam
    bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default='/tmp/pump'); ap.add_argument('--size', type=int, default=384)
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    for name, build in (('pump', body), ('pump-handle', handle)):
        bpy.ops.wm.read_factory_settings(use_empty=True); build(); render(os.path.join(a.out, name + '.png'), a.size)

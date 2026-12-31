"""The crew's ship in Last Known Position, mended and flying: the painted wreck (assets/pictures/crash-wreck.webp) seen from the same side but whole, off the
grass, with its windows open. One model in the painting's own colours (0220). Shares the seagull's helpers (seagull.py).

    python3 app/tools/blender/crash_ship.py --out /tmp/ship     (writes crash-ship.png, trimmed, nose to the left; saved as webp it's assets/pictures/crash-ship.webp)

Along x: her nose at -3.2, her engine at 3.1; +z up; we look along +y. One unit is 100 px of the painting.
"""
import sys, os, math, argparse
import bpy
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from seagull import HEX, lin

HEX.update(hull='#fdfdfd', hullLow='#ebebeb', band='#a3a7b0', bandLow='#8a8f9b', orange='#f0852f', orangeLow='#e07128', engine='#6f7685', glass='#4fb7cb', glassLit='#7fd6e2')
WINDOWS = (-1.35, -0.35, 0.65, 1.65)

def flat(colour, low=None, below=-0.25):
    """a flat colour, and a darker one where the paint turns under"""
    m = bpy.data.materials.new(colour); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N, L = nt.nodes.new, nt.links.new
    em, out = N('ShaderNodeEmission'), N('ShaderNodeOutputMaterial'); L(em.outputs[0], out.inputs[0]); em.inputs[0].default_value = lin(colour)
    if low:
        geo, sep, less, mix = N('ShaderNodeNewGeometry'), N('ShaderNodeSeparateXYZ'), N('ShaderNodeMath'), N('ShaderNodeMix'); mix.data_type = 'RGBA'; less.operation = 'LESS_THAN'; less.inputs[1].default_value = below
        L(geo.outputs['Normal'], sep.inputs[0]); L(sep.outputs[2], less.inputs[0]); L(less.outputs[0], mix.inputs[0]); mix.inputs[6].default_value = lin(colour); mix.inputs[7].default_value = lin(low); L(mix.outputs[2], em.inputs[0])
    return m

def mesh(vs, fs, mat):
    me = bpy.data.meshes.new('m'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('m', me); bpy.context.collection.objects.link(o); me.materials.append(mat); return o

def turned(line, mat, n=96):
    """a round thing along x: line is (x, radius) from end to end"""
    vs = [(x, r * math.cos(k / n * math.tau), r * math.sin(k / n * math.tau)) for x, r in line for k in range(n)]
    o = mesh(vs, [(a * n + k, a * n + (k + 1) % n, (a + 1) * n + (k + 1) % n, (a + 1) * n + k) for a in range(len(line) - 1) for k in range(n)], mat)
    for p in o.data.polygons: p.use_smooth = True
    return o

def slab(outline, y, thick, mat):
    """a flat thing with this (x, z) outline, seen side on"""
    n = len(outline); vs = [(x, y + d, z) for d in (0, thick) for x, z in outline]
    return mesh(vs, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)], mat)

def disc(x, z, r, y, mat, n=64): return slab([(x + r * math.cos(k / n * math.tau), z + r * math.sin(k / n * math.tau)) for k in range(n)], y, 0.02, mat)

def ship():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    hull, band, orange, dark = flat('hull', 'hullLow'), flat('band', 'bandLow'), flat('orange', 'orangeLow'), flat('engine')
    nose = [(-3.2 + 1.2 * u, 0.66 * math.sin(u * math.pi / 2) ** 0.85) for u in (k / 16 for k in range(17))]
    turned(nose, hull); turned([(-3.45, 0.0), (-3.12, 0.05)], dark); turned([(-2.06, 0.665), (-2.05, 0.7), (-1.93, 0.735), (-1.92, 0.72)], band)
    turned([(-1.94 + 0.9 * u, 0.83 - 0.11 * (1 - u) ** 2) for u in (k / 12 for k in range(13))] + [(1.7 + 1.02 * u, 0.83 - 0.23 * u ** 2.6) for u in (k / 16 for k in range(17))], hull)
    turned([(2.7, 0.6), (2.72, 0.63), (2.92, 0.56), (2.94, 0.4), (3.12, 0.46), (3.12, 0.0)], band); turned([(3.121, 0.36), (3.122, 0.0)], dark)
    # the tall fin on its foot, and the tail's: far ones first
    slab([(0.35, 0.8), (0.62, 1.95), (0.76, 2.12), (0.98, 2.12), (1.06, 1.94), (1.06, 0.8)], 0.0, 0.1, orange); slab([(0.86, 0.95), (0.98, 0.95), (1.06, 1.94), (0.98, 1.94)], -0.02, 0.02, flat('orangeLow'))
    slab([(0.2, 0.72), (0.34, 0.9), (1.1, 0.9), (1.26, 0.72)], -0.12, 0.24, hull)
    slab([(1.95, 0.6), (2.75, 1.22), (3.12, 1.22), (2.8, 0.5)], 0.02, 0.06, orange); slab([(2.0, -0.62), (2.75, -1.22), (3.12, -1.22), (2.8, -0.5)], 0.02, 0.06, orange)
    # the stripe, and the windows: a grey rim, blue glass, its shine
    slab([(-1.85, -0.36), (-1.62, -0.2), (2.55, -0.2), (2.68, -0.36)], -1.0, 0.02, flat('orange'))
    for x in WINDOWS:
        disc(x, 0.28, 0.4, -1.02, flat('bandLow')); disc(x, 0.28, 0.34, -1.05, flat('glass'))
        slab([(x - 0.3, 0.42), (x - 0.12, 0.59), (x + 0.02, 0.61), (x - 0.33, 0.28)], -1.08, 0.02, flat('glassLit'))

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default='/tmp/ship'); ap.add_argument('--size', type=int, default=1100); a = ap.parse_args(); os.makedirs(a.out, exist_ok=True); ship()
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 16; sc.cycles.use_denoising = False; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x, sc.render.resolution_y, sc.render.filepath = a.size, a.size // 2, os.path.join(a.out, 'crash-ship.png')
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 7; cam.rotation_euler = (math.pi / 2, 0, 0); cam.location = (-0.1, -12, 0.45); sc.collection.objects.link(cam); sc.camera = cam
    bpy.ops.render.render(write_still=True)

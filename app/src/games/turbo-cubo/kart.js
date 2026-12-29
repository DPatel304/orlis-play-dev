/* Turbo Cubo's kart: a little racing car made of simple shapes, in the driver's colour. Metres, its nose towards -Z. */
import { col, Parts, shapes, strong } from '../../../kit/3d.js';

export function racer(paint){
  const p = new Parts(), ink = strong('shade.ink'), white = col('earth.snow'), gold = strong('ui.gold'), side = Math.PI / 2;
  const slab = (w, h, d, r, c, at) => p.add(shapes.rbox(w, h, d, r, 3), c, at), both = (f) => [-1, 1].forEach(f);
  const wheel = (x, z, r, w) => p.add(shapes.cyl(r, r, w, 20), ink, { x, y: r, z, rz: side }).add(shapes.torus(r - 0.06, 0.09, 8, 20), ink, { x: x + Math.sign(x) * w * 0.4, y: r, z, ry: side })
    .add(shapes.cyl(r * 0.52, r * 0.52, w + 0.09, 14), white, { x, y: r, z, rz: side });
  /* the body, its nose with a stripe, the front bumper, the seat */
  slab(0.95, 0.3, 2.3, 0.14, paint, { y: 0.42 }); slab(0.62, 0.3, 0.9, 0.14, paint, { y: 0.52, z: -1, rx: -0.12 }); slab(0.2, 0.03, 1, 0.01, white, { y: 0.675, z: -0.98, rx: -0.12 });
  slab(1.7, 0.1, 0.36, 0.05, white, { y: 0.26, z: -1.5 }); slab(0.62, 0.5, 0.34, 0.14, ink, { y: 0.72, z: 0.62 });
  /* the wing at the back */
  slab(1.8, 0.1, 0.5, 0.05, paint, { y: 1.16, z: 1.2, rx: 0.15 });
  p.add(shapes.torus(0.2, 0.045, 8, 18), ink, { y: 0.9, z: -0.42, rx: -0.5 }).add(shapes.cyl(0.03, 0.03, 0.5, 8), white, { y: 0.7, z: -0.54, rx: -0.5 });
  both(s => {
    slab(0.42, 0.36, 1, 0.16, paint, { x: s * 0.62, y: 0.44, z: 0.05 }); slab(0.07, 0.34, 0.42, 0.03, paint, { x: s * 0.86, y: 0.36, z: -1.5 });
    slab(0.07, 0.55, 0.12, 0.03, ink, { x: s * 0.45, y: 0.86, z: 1.15 }); slab(0.08, 0.42, 0.62, 0.04, white, { x: s * 0.92, y: 1.16, z: 1.2 });
    p.add(shapes.cyl(0.12, 0.1, 0.5, 14), gold, { x: s * 0.22, y: 0.55, z: 1.2, rx: side + 0.25 }).add(shapes.sphere(0.09, 12, 8), strong('touch.cherry'), { x: s * 0.42, y: 0.45, z: 1.16, sz: 0.5 });
    wheel(s * 0.84, -0.95, 0.33, 0.27); wheel(s * 0.86, 0.82, 0.46, 0.4);
  });
  return p.build();
}

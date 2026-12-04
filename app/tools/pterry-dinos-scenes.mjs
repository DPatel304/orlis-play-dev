/* The scenes of pterry-dinos.mjs: where each dinosaur stands in the real game's world. rx: across (0 = straight ahead), rz: how far ahead
   (the game's units: a tree is about 1.5 tall, things show from 0.7 to 34 ahead); air: flying height (Pterry flies at `alt`); pose 0..1; t seconds;
   k: a size factor; ox, oz: where in the (endless, by-position) world the camera is (picked with `--scan`). */
export default {
  'd3-in-world': {
    f: 0.3, alt: 2.5, head: 0, ox: 146, oz: 85,
    put: [
      { id: 'longneck', rx: -3.6, rz: 10, pose: 1, t: 1.2 },
      { id: 'trikes', rx: 1.2, rz: 13, pose: 0, t: 0.6 },
      { id: 'napper', rx: 6.4, rz: 19, pose: 0, t: 2.2 }
    ]
  },
  'd4-in-world': {
    f: 0.92, alt: 2.6, head: 0.5, warm: 1, ox: 146, oz: 85,
    put: [
      { id: 'duckbill', rx: 3.4, rz: 12, pose: 1, t: 0.52 },
      { id: 'pteros', rx: -1.2, rz: 7.5, air: 3.2, pose: 1, t: 0.55, k: 0.75 }
    ]
  },
  'd5-in-world': {
    f: 0.4, alt: 2.4, head: 0, ox: 146, oz: 85,
    put: [
      { id: 'runner', rx: 3.7, rz: 7, pose: 1, t: 0.5 },
      { id: 'roarer', rx: -4.4, rz: 9, pose: 1, t: 0.9 },
      { id: 'roller', rx: 0.6, rz: 15, pose: 1, t: 0.7 }
    ]
  }
};

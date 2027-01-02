/* What one frame of a 3D game is made of, heaviest first: how often each thing is drawn and its triangles, in the picture and again for the sun's shadows, and how much is
   handed to the graphics chip in the first seconds of play (docs/kit-3d.md, "The light check"). Counts, not times: the same on any machine.
     node tools/what-3d-draws.mjs <id>[,<id>] [--after 3000] [--top 14]      --after: how many ms into the round to look */
import { startCuboRig } from '../test/harness/cubo-rig.mjs';

const arg = (name, or) => { const i = process.argv.indexOf('--' + name); return i < 0 ? or : +process.argv[i + 1]; }, k = (n) => (n / 1000).toFixed(1) + 'k';
const rig = await startCuboRig({});
for (const id of process.argv[2].split(',')){
  const s = await rig.open({ stayHome: true, clock: true, w: 640, h: 360 }), ev = (f, a) => s.page.evaluate(f, a);
  const until = async (f) => { for (let t = 0; t < 90000; t += 100){ if (await ev(f).catch(() => 0)) return; await s.run(100); } throw new Error(`${id} did not start`); };
  try {
    await until(() => window.__mode?.() === 'menu');
    await ev(async (id) => {
      const gl = '/src/kit3d/gl.js', three = (await (await fetch(gl)).text()).match(/from\s+["']([^"']*three[^"']*)["']/)[1], T = await import(three), D = window.__D = { on: false, rows: {}, frames: 0 };
      (await import(gl)).Governor.prototype.frame = () => false;                    /* (a slow machine must not step the picture down) */
      const add = (o, g, part, pass) => {
        if (!D.on) return;
        const m = [].concat(o.material)[0] || {}, r = g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere), n = o.isInstancedMesh ? o.count : 1;
        const key = `${o.name || g.type}, ${m.type}${m.transparent ? ' see-through' : ''}, ${r.radius.toFixed(1)} round${o.isInstancedMesh ? `, ${n} of them` : ''}`, row = D.rows[key] ||= { main: [0, 0], shadow: [0, 0] };
        row[pass][0]++; row[pass][1] += (part?.count ?? Math.min(g.drawRange.count, (g.index || g.attributes.position).count)) / 3 * n;
      };
      T.Object3D.prototype.onBeforeRender = function(r, scene, cam, g, m, part){ if (this.isScene){ D.r = r; if (D.on && this.children.length > 1) D.frames++; } else if (g?.attributes) add(this, g, part, 'main'); };
      T.Object3D.prototype.onBeforeShadow = function(r, o, cam, light, g, m, part){ add(this, g, part, 'shadow'); };
      window.__go.toGame((await import('/src/games/index.js')).byId(id));
    }, id);
    await until(() => {
      if (window.__mode() === 'songs') window.__scene()?.pick?.();
      if (window.__mode() === 'join') document.querySelector('.joinstart')?.click();
      const st = window.__start(); if (st && st.t >= (st.waitAt ?? Infinity)) window.__join()?.start();
      return window.__mode() === 'play' && !!window.__round() && !window.__start();
    });
    const shapes = () => ev(() => window.__D.r.info.memory.geometries), before = await shapes();
    await s.run(arg('after', 3000)); await ev(() => { window.__D.on = true; }); await s.run(300);
    const { rows, frames } = await ev(() => { window.__D.on = false; return window.__D; }).then(({ rows, frames }) => ({ rows: Object.entries(rows), frames: frames || 1 })), all = (pass, i) => rows.reduce((a, [, r]) => a + r[pass][i], 0) / frames;
    console.log(`${id}: ${all('main', 0).toFixed(0)} drawing calls and ${k(all('main', 1))} triangles a frame, and ${all('shadow', 0).toFixed(0)} and ${k(all('shadow', 1))} for shadows; ${Math.max(0, await shapes() - before)} shapes handed over during play`);
    for (const [name, { main, shadow }] of rows.sort(([, a], [, b]) => b.main[1] + b.shadow[1] - a.main[1] - a.shadow[1]).slice(0, arg('top', 14))) console.log(`   ${k(main[1] / frames).padStart(7)} in ${(main[0] / frames).toFixed(0).padStart(2)}   shadow ${k(shadow[1] / frames).padStart(6)}   ${name}`);
  } catch (e){ console.log(`${id}: ${e.message.slice(0, 300)}`); process.exitCode = 1; }
  await s.ctx.close();
}
await rig.close(); process.exit();

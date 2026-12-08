/* ---------- particles: sugar puffs, sprinkles, confetti, lava ---------- */
const sprinkGeo = new THREE.CapsuleGeometry(0.08, 0.35, 2, 6), sprinkMats = ['thing.scarlet', 'thing.teal', 'ui.gold', 'earth.snow', 'thing.orange', 'dusk.rose'].map(n => new THREE.MeshStandardMaterial({ color: col(n), roughness: 0.6 }));
const parts = [];
const puffMat = new THREE.MeshStandardMaterial({ color: col('earth.snow'), transparent: true, opacity: 0.85, roughness: 1 });
const puffGeo = new THREE.SphereGeometry(1, 12, 8);
function burst(x, y, z, n, s = 1){ n = Math.min(n, 1800 - parts.length); for (let k = 0; k < n; k++){ const m = new THREE.Mesh(sprinkGeo, sprinkMats[k % 6]); m.position.set(x, y, z); scene.add(m); const a = rnd() * TAU, u = rnd(); parts.push({ m, v: new THREE.Vector3(Math.cos(a) * (4 + u * 8) * s, (6 + rnd() * 10) * s, Math.sin(a) * (4 + u * 8) * s), w: rnd() * 10, life: 2.5 + rnd() }); } }
function puff(x, y, z, r, life = 1.4, mat = puffMat){ if (parts.length > 1900) return; const m = new THREE.Mesh(puffGeo, mat.clone()); m.position.set(x, y, z); m.scale.setScalar(r * 0.3); scene.add(m); parts.push({ m, puff: r, life, life0: life, age: 0 }); }
const lavaMat = new THREE.MeshStandardMaterial({ color: col('thing.orange'), emissive: col('thing.scarlet'), emissiveIntensity: 0.6, roughness: 0.4 });
const fizzMat = new THREE.MeshStandardMaterial({ color: col('earth.snow'), transparent: true, opacity: 0.9, roughness: 1 });
const lavaBalls = [];
function lava(from, to, tf, r = 0.9){
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), lavaMat); m.castShadow = true; scene.add(m);
  const b = new CANNON.Body({ mass: 4, shape: new CANNON.Sphere(r), position: new CANNON.Vec3(from.x, from.y, from.z) });
  b.velocity.set((to.x - from.x) / tf, (to.y - from.y + 9 * tf * tf) / tf, (to.z - from.z) / tf); world.addBody(b);
  const o = { m, b, bld: null, moved: true, lava: true }; bodies.push(o); lavaBalls.push(o);
}

/* ---------- the timeline (real seconds; the crash runs on a slow-motion clock s) ---------- */
const T = { walk1: [0, 1.6], crank: [1.6, 5.0], walk2: [5.0, 6.8], run: [6.8, 10.2], walk3: [10.2, 11.8], arms: [11.8, 13.0], fling: [13.0, 13.5], fly: [13.5, 23.5], end: 59 };
const FLY = T.fly[1] - T.fly[0], PEAK = 95;
const START = new THREE.Vector3(), LAND = new THREE.Vector3(-7.5, BALL_R * 1.4, SET.LAND[1]);
/* the lean (the player's steering in the flight): -1..1; here a scripted child leans one way, then a little back */
const leanAt = (t) => (t > 15.6 && t < 19.4 ? 1 : t > 20.4 && t < 21.2 ? -0.5 : 0);
let steerX = 0, steerV = 0, leanS = 0;
let t = 0, s = 0, armA = 0, winchA = 0, wheelA = 0, landed = false, goldGone = false;
const cam = new THREE.PerspectiveCamera(52, W / H, 0.1, 2000), inset = new THREE.PerspectiveCamera(40, 4 / 3, 0.1, 200);
const camPos = new THREE.Vector3(0, 10, -26), camAt = new THREE.Vector3(0, 4, 4);
const ease = (u) => u * u * (3 - 2 * u), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function slingPos(out){ const v = new THREE.Vector3(0, 0, 7.6).applyAxisAngle(new THREE.Vector3(1, 0, 0), armA); out.copy(v).add(armPivot.position); return out; }
/* the landing marker: a ring on the ground where the ball will come down; it slides as the player leans */
const ring = new THREE.Mesh(new THREE.TorusGeometry(4, 0.45, 8, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: col('ui.gold'), transparent: true, opacity: 0.9 })); scene.add(ring); ring.visible = false;
const trail = [];
/* Cubo's walk between the three stations */
const SPOT = { start: [0.5, 0, -11], winch: [-7.4, 0, -4.6], wheelFoot: [5.9, 0, -6.6], wheel: [5.9, 0.99, -2.5], rope: [-3.4, 0, -5.4] };
function walk(a, b, u){ const e = ease(u); return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e]; }
/* the crash director: big moments (landing, eruptions, the rocket, the golden cupcake) take the camera with a little slow motion; between them it follows the front of the chain */
const events = [], hitsLog = [];
let shake = 0, punch = 0, lastMinor = -9, front = new THREE.Vector3(SET.LAND[0], 2, SET.LAND[1]);
const big = (x, y, z, dur = 2.0, slow = true) => { events.push({ p: new THREE.Vector3(x, y, z), s0: s, dur, slow }); shake = Math.max(shake, 1.4); punch = 1; };
function impulseAround(x, y, z, R, k){
  for (const o of bodies){ const b = o.b; if (b.mass === 0) continue; const d = b.position.vsub(new CANNON.Vec3(x, y, z)), r = d.length(); if (r > R || r < 0.1) continue; d.normalize(); const f = k * b.mass * (1 - r / R); b.wakeUp(); b.applyImpulse(new CANNON.Vec3(d.x * f, Math.abs(d.y) * f * 0.4 + f * 0.6, d.z * f)); }
}
function erupt(V, nLava, extra = []){
  V.gone = true; V.at = s; const top = new THREE.Vector3(V.x, 8.4 * V.s + 1, V.z);
  big(V.x, 6 * V.s, V.z, 2.4);
  for (let k = 0; k < 4; k++) puff(V.x + (rnd() - 0.5) * 4, top.y + k * 2.5, V.z + (rnd() - 0.5) * 4, 6 + k * 2, 2.2);
  burst(top.x, top.y, top.z, 160, 1.3);
  impulseAround(V.x, 1, V.z, 13 * V.s, 9);
  if (V === V1){ startLine('B', 0, 2); cStart = s + 4.5; }
  const near = buildings.filter(b => { const d = Math.hypot(b.x - V.x, b.z - V.z); return !b.hit && !b.big && d > 9 * V.s && d < 46 * V.s; }).sort(() => rnd() - 0.5).slice(0, nLava);
  for (const b of [...near, ...extra]){ const d = Math.hypot(b.x - V.x, b.z - V.z); lava(top, new THREE.Vector3(b.x, (b.h || 6) * 0.55, b.z), 1.1 + d / 32); }
}
function burstGold(){ if (!V2.gone || s < V2.at + 1.6) return;
  goldGone = true; const g = gold.position;
  big(g.x, 4, g.z, 3.2); burst(g.x, g.y + 2, g.z, 320, 1.8); for (let k = 0; k < 5; k++) puff(g.x + (rnd() - 0.5) * 8, 2 + k * 2, g.z + (rnd() - 0.5) * 8, 8, 2);
  impulseAround(g.x, 0.5, g.z, 18, 14);
  bodies.find(o => o.b === gold).m.visible = false; world.removeBody(gold);
}

/* the dominoes: each tips on its front edge like a real domino (driven, not simulated: physics engines stall long domino runs), pushes whatever is in the way, and tips the next when it reaches it */
const _q = new THREE.Quaternion(), _y = new THREE.Quaternion(), _ax = new THREE.Vector3(), _c = new THREE.Vector3();
const lineOf = (k) => DOM.filter(d => d.line === k);
const startLine = (k, from = 0, w = 1.4) => { const d = lineOf(k)[from]; if (d && d.state === 0){ d.state = 1; d.w = w; } };
function dominoes(dt){
  for (let i = 0; i < DOM.length; i++){
    const d = DOM[i], nx = DOM[i + 1] && DOM[i + 1].line === d.line ? DOM[i + 1] : null;
    if (d.state === 1){
      d.w += 1.5 * 18 / d.h * Math.sin(Math.max(0.05, d.th)) * dt; d.th += d.w * dt;
      const hit = Math.asin(Math.min(1, (d.gap - 0.5) / d.h));
      if (nx && nx.state === 0 && d.th >= hit){ nx.state = 1; nx.w = Math.max(1.5, d.w * 0.85); d.w *= 0.35; }
      const lim = nx ? (nx.state === 0 ? hit : Math.min(Math.PI / 2 - 0.2, nx.th + hit)) : Math.PI / 2 - 0.02;
      if (d.th >= lim){ d.th = lim; if (!nx || nx.state === 2 || lim >= Math.PI / 2 - 0.21){ d.state = nx ? d.state : 2; } d.w = 0; if (!nx && !d.done){ d.done = true; lineDone(d.line); } }
      if (nx && nx.state === 2 && d.th >= Math.PI / 2 - 0.21) d.state = 2;
    }
    if (d.state === 0) continue;
    _ax.set(Math.cos(d.ry), 0, -Math.sin(d.ry)); _q.setFromAxisAngle(_ax, d.th); _y.setFromAxisAngle(new THREE.Vector3(0, 1, 0), d.ry); _q.multiply(_y);
    _c.set(0, d.h / 2, -0.25).applyQuaternion(_q).add(d.P);
    const b = d.o.b; if (dt > 0) b.velocity.set((_c.x - b.position.x) / dt, (_c.y - b.position.y) / dt, (_c.z - b.position.z) / dt);
    b.angularVelocity.set(_ax.x * d.w, 0, _ax.z * d.w); b.position.set(_c.x, _c.y, _c.z); b.quaternion.set(_q.x, _q.y, _q.z, _q.w);
    if (d.state === 2 && !d.rest){ d.rest = true; b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); }
  }
}
function lineDone(k){
  if (k === 'A' && !V1.gone) erupt(V1, 16);
  if (k === 'B' && rocket.on < 0){ rocket.on = s; world.removeBody(rocket.b); big(SET.ROCKET[0], 4, SET.ROCKET[1], 1.6); puff(SET.ROCKET[0], 1, SET.ROCKET[1], 6); }
  if (k === 'C') setTimeout0 = s + 0.8;
}
let setTimeout0 = 0, cStart = 0;
function step(dt){
  t += dt;
  /* the arm: resting back while winding (each stage pulls it a little lower); it swings up and over in the fling */
  const wind = clamp((t - T.crank[0]) / (T.arms[1] - T.crank[0]), 0, 1);
  if (t < T.fling[0]) armA = Math.PI * 0.84 + wind * 0.14;
  else if (t < T.fling[1]){ const u = (t - T.fling[0]) / (T.fling[1] - T.fling[0]); armA = Math.PI * 0.98 + u * u * Math.PI * 0.67; }
  else armA = Math.PI * 1.65 + Math.PI * 0.08 * (1 - Math.exp(-(t - T.fling[1]) * 4)) + Math.sin((t - T.fling[1]) * 6) * 0.04 * Math.exp(-(t - T.fling[1]));
  armPivot.rotation.x = armA;
  if (t >= T.crank[0] && t < T.crank[1]) winchA += dt * 9;
  if (t >= T.run[0] && t < T.run[1]) wheelA += dt * 7;
  winch.rotation.x = winchA; wheel.rotation.x = -wheelA;
  /* Cubo: walks to the winch and cranks, walks to the wheel and runs in it, hops out and walks to the release rope, arms up; in the flight leans to curve the ball */
  let pose = 'stand', pos = SPOT.rope, turn = Math.PI, ph = t, lean = 0;
  const towards = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);
  if (t < T.walk1[1]){ const u = t / (T.walk1[1] - T.walk1[0]); pos = walk(SPOT.start, SPOT.winch, u); pose = 'stomp'; turn = towards(SPOT.start, SPOT.winch); ph = t * 1.6; }
  else if (t < T.crank[1]){ pos = SPOT.winch; turn = Math.PI / 2; }
  else if (t < T.walk2[1]){ const u = (t - T.walk2[0]) / (T.walk2[1] - T.walk2[0]); pose = 'stomp'; ph = t * 1.6;
    if (u < 0.7){ pos = walk(SPOT.winch, SPOT.wheelFoot, u / 0.7); turn = towards(SPOT.winch, SPOT.wheelFoot); }
    else { const v = (u - 0.7) / 0.3; pos = [SPOT.wheelFoot[0], SPOT.wheel[1] * v + Math.sin(Math.PI * v) * 1.2, SPOT.wheelFoot[2] + (SPOT.wheel[2] - SPOT.wheelFoot[2]) * v]; turn = 0; pose = 'hop'; ph = v * 0.8; } }
  else if (t < T.run[1]){ pos = SPOT.wheel; pose = 'stomp'; turn = Math.PI; ph = t * 1.4; }
  else if (t < T.walk3[1]){ const u = (t - T.walk3[0]) / (T.walk3[1] - T.walk3[0]); pose = 'stomp'; ph = t * 1.6;
    if (u < 0.3){ const v = u / 0.3; pos = [SPOT.wheel[0], SPOT.wheel[1] * (1 - v) + Math.sin(Math.PI * v) * 1.2, SPOT.wheel[2] + (SPOT.wheelFoot[2] - SPOT.wheel[2]) * v]; pose = 'hop'; ph = v * 0.8; turn = Math.PI; }
    else { pos = walk(SPOT.wheelFoot, SPOT.rope, (u - 0.3) / 0.7); turn = towards(SPOT.wheelFoot, SPOT.rope); } }
  else if (t < T.fling[1] + 0.3){ pos = SPOT.rope; pose = 'cheer'; turn = Math.PI; }
  else if (t < T.fly[1]){ pos = SPOT.rope; pose = 'side'; turn = Math.PI; lean = leanS * 3; }
  else { pos = SPOT.rope; pose = 'cheer'; turn = Math.PI; }
  poseCharacter(cubo, LOOK, { X: pos[0], Z: -pos[2], air: pos[1], t: ph, pose, turn, scale: 3.0 }, dt, lean);
  cubo.m.armL.rotation.x = 0; cubo.m.armR.rotation.x = 0; cubo.m.armL.scale.y = cubo.m.armR.scale.y = 1;
  if (t >= T.crank[0] && t < T.crank[1]){ const a = winchA; cubo.m.armL.rotation.set(-1.4 + Math.sin(a) * 0.5, 0, Math.cos(a) * 0.3); cubo.m.armR.rotation.set(-1.4 - Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.3); }
  if (pose === 'cheer' && t < T.fling[1] + 0.3 && t >= T.arms[0]){ const u = clamp((t - T.arms[0]) / 0.5, 0, 1); cubo.m.armL.rotation.z = -2.45 * u; cubo.m.armR.rotation.z = 2.45 * u; cubo.m.armL.scale.y = cubo.m.armR.scale.y = 1 + 0.5 * u; }
  if (pose === 'side'){ cubo.m.armL.rotation.z = -1.3; cubo.m.armR.rotation.z = 1.3; }
  /* the release rope from Cubo's raised hands to the trigger */
  { const a = new THREE.Vector3(-3.4, 2.7, -5.4), b = new THREE.Vector3(-1.2, 2.4, -3.4); if (t < T.arms[0]) a.set(-3.0, 1.4, -5.2); const mid = a.clone().add(b).multiplyScalar(0.5); rope.position.copy(mid); rope.scale.y = a.distanceTo(b); rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); rope.visible = t >= T.walk3[0] && t < T.fling[0] + 0.1; }
  /* the jawbreaker: in the sling, then a 10-second flight the lean curves, then physics */
  const sp = slingPos(new THREE.Vector3());
  sling.position.set(0, 0, 7.6); sling.rotation.x = -armA;
  if (t < T.fling[1]){ ball.position.copy(sp).add(new THREE.Vector3(0, -1.1, 0)); START.copy(ball.position); }
  else if (t < T.fly[1]){
    const u = clamp((t - T.fly[0]) / FLY, 0, 1);
    const L = leanAt(t); leanS += (L - leanS) * (1 - Math.exp(-dt * 6));
    steerV += (leanS * 2.2 - steerV) * (1 - Math.exp(-dt * 1.5)); steerX += steerV * dt;
    ball.position.set(START.x + (LAND.x - START.x) * u + steerX, START.y + (LAND.y - START.y) * u + 4 * PEAK * u * (1 - u), START.z + (LAND.z - START.z) * u);
    ball.rotation.x += dt * 5; ball.rotation.z += steerV * dt * 1.5;
    ring.visible = true; const predX = LAND.x + steerX + steerV / 1.5; ring.position.set(predX, 0.3, LAND.z); ring.scale.setScalar(1 + 0.12 * Math.sin(t * 8)); ring.material.opacity = 0.5 + 0.4 * clamp(u * 2, 0, 1);
    if (Math.floor(t * 30) % 2 === 0) puff(ball.position.x, ball.position.y, ball.position.z - 1.5, 1.6, 0.9, fizzMat);
    for (const c of clouds) if (!c.hit && c.position.distanceTo(ball.position) < 14){ c.hit = true; for (let k = 0; k < 5; k++) puff(c.position.x + (rnd() - 0.5) * 16, c.position.y, c.position.z, 5, 1.8); }
  } else if (!landed){
    landed = true; ring.visible = false;
    const vz = (LAND.z - START.z) / FLY;
    ballBody.position.set(ball.position.x, LAND.y, ball.position.z); ballBody.velocity.set(steerV, -5, Math.min(vz, 20)); ballBody.angularVelocity.set(10, 0, 0); world.addBody(ballBody);
    bodies.push({ m: ball, b: ballBody, bld: null, moved: true, isBall: true });
    burst(ball.position.x, 1, ball.position.z, 70, 1); puff(ball.position.x, 1.5, ball.position.z, 7);
    big(ball.position.x, 2, ball.position.z + 6, 1.6);
  }
  /* the crash on its own clock: slow motion for half a second at each big moment */
  let ts = 1; for (const e of events){ const a = s - e.s0; if (e.slow && a < 1.0) ts = Math.min(ts, a < 0.45 ? 0.32 : 0.32 + (a - 0.45) / 0.55 * 0.68); }
  const sdt = dt * ts;
  if (landed){
    s += sdt;
    if (cStart && s > cStart){ cStart = 0; startLine('C', 0, 2); }
    dominoes(sdt); world.step(1 / 120, sdt, 6);
    if (!goldGone && V2.gone && s > V2.at + 2.6) burstGold();
    for (const o of bodies){
      const b = o.b; if (b.sleepState === CANNON.Body.SLEEPING && !o.lava) continue;
      o.m.position.copy(b.position); o.m.quaternion.copy(b.quaternion);
      if (!o.moved && (b.velocity.length() > 1.6 || b.angularVelocity.length() > 1.6)){
        o.moved = true; hitsLog.push({ p: new THREE.Vector3(b.position.x, b.position.y, b.position.z), s });
        if (o.popper && !o.popped){ o.popped = s + 0.12; }
        if (o.bld && !o.bld.hit){ o.bld.hit = true; puff(o.bld.x, 1.5, o.bld.z, 4); burst(o.bld.x, o.bld.h * 0.6, o.bld.z, 14, 0.7); shake = Math.max(shake, 0.35);
          if (s - lastMinor > 1.1){ lastMinor = s; events.push({ p: new THREE.Vector3(o.bld.x, o.bld.h * 0.35, o.bld.z), s0: s, dur: 1.0, slow: false, minor: true }); punch = Math.max(punch, 0.4); } }
      }
      if (o.lava && !o.gum && !o.splat && b.position.y < 1.2){ o.splat = true; puff(b.position.x, 1, b.position.z, 2.5, 1, lavaMat); }
      /* the set pieces go off when something moving reaches them */
      if (o.moved && b.mass > 0 && (b.velocity.length() > 1.0 || b.angularVelocity.length() > 1.0)){
        const px = b.position.x, pz = b.position.z;
        if (!V1.gone && Math.hypot(px - V1.x, pz - V1.z) < 7.6) erupt(V1, 16);
        if (b.type !== CANNON.Body.KINEMATIC) for (const d of DOM) if (d.state === 0 && Math.abs(px - d.o.b.position.x) < 2.6 && Math.abs(pz - d.o.b.position.z) < 2.6 && b.position.y < d.h + 1){ d.state = 1; d.w = 1.6; }
        if (rocket.on < 0 && Math.hypot(px - SET.ROCKET[0], pz - SET.ROCKET[1]) < 3.6){ rocket.on = s; world.removeBody(rocket.b); big(SET.ROCKET[0], 4, SET.ROCKET[1], 1.6); puff(SET.ROCKET[0], 1, SET.ROCKET[1], 6); }
        if (!goldGone && b !== gold && Math.hypot(px - gold.position.x, pz - gold.position.z) < 4.2)burstGold();
      }
    }
    if (!goldGone && gold.velocity.length() > 1.5)burstGold();
    for (const o of poppers) if (o.popped && !o.gone && s > o.popped){ o.gone = true; const p = o.b.position; o.m.visible = false; world.removeBody(o.b);
      burst(p.x, p.y + 1, p.z, 50, 1); puff(p.x, 1.5, p.z, 5); impulseAround(p.x, 0.5, p.z, 12, 8); shake = Math.max(shake, 0.8); punch = Math.max(punch, 0.5);
      for (let k = 0; k < 8; k++){ const a = k / 8 * TAU; lava(new THREE.Vector3(p.x, 2.5, p.z), new THREE.Vector3(p.x + Math.cos(a) * 9, 1, p.z + Math.sin(a) * 9), 0.9, 0.55); const lb = lavaBalls.at(-1); lb.m.material = sprinkMats[k % 6]; lb.gum = true; }
      if (s - lastMinor > 0.8){ lastMinor = s; events.push({ p: new THREE.Vector3(p.x, 2, p.z), s0: s, dur: 1.1, slow: false, minor: true }); } }
    /* the soda rocket: fizzes up and over the town and lands at the big volcano's foot */
    if (rocket.on >= 0 && !rocket.done){
      const u = clamp((s - rocket.on - 0.5) / 2.6, 0, 1), A = new THREE.Vector3(SET.ROCKET[0], 0, SET.ROCKET[1]), B = new THREE.Vector3(SET.V2[0] - 7, 0, SET.V2[1] - 9);
      const p = A.clone().lerp(B, u); p.y = 4 * 48 * u * (1 - u) + (u < 0.05 ? 0 : 0);
      if (s - rocket.on < 0.5){ rocket.m.position.y = Math.sin(s * 80) * 0.15; puff(A.x + (rnd() - 0.5) * 2, 0.6, A.z + (rnd() - 0.5) * 2, 2, 0.8, fizzMat); }
      else { const q = A.clone().lerp(B, Math.min(1, u + 0.02)); q.y = 4 * 48 * (u + 0.02) * (1 - u - 0.02); rocket.m.position.copy(p); rocket.m.lookAt(q); rocket.m.rotateX(Math.PI / 2); puff(p.x, p.y, p.z, 2.2, 1.2, fizzMat); }
      if (s - rocket.on > 0.6 && s - rocket.on < 3.0 && !events.some(e => e.follow)) events.push({ p: rocket.m.position, s0: s, dur: 2.4, slow: false, follow: true });
      if (u >= 1){ rocket.done = true; rocket.m.visible = false; burst(B.x, 2, B.z, 120, 1.2); puff(B.x, 2, B.z, 8, 1.8, fizzMat); impulseAround(B.x, 0.5, B.z, 12, 10); big(B.x, 3, B.z, 1.2); rocket.v2At = s + 0.5; }
    }
    if (rocket.v2At && !V2.gone && s > rocket.v2At) erupt(V2, 34, [buildings[0], buildings[0]]);
  } else for (const o of bodies){ o.m.position.copy(o.b.position); o.m.quaternion.copy(o.b.quaternion); }
  /* particles */
  for (const q of parts){ q.life -= dt; if (q.puff){ q.age += dt; const u = q.age / q.life0; q.m.scale.setScalar(q.puff * (0.3 + u * 0.9)); q.m.material.opacity = 0.85 * (1 - u); q.m.position.y += dt * 1.5; } else { q.v.y -= 20 * dt * ts; q.m.position.addScaledVector(q.v, dt * ts); if (q.m.position.y < 0.1){ q.m.position.y = 0.1; q.v.multiplyScalar(0.3); q.v.y = Math.abs(q.v.y); } q.m.rotation.x += q.w * dt; q.m.rotation.z += q.w * 0.7 * dt; } if (q.life <= 0){ scene.remove(q.m); if (q.puff) q.m.material.dispose(); } }
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
  for (const B of bears){ const sp = landed ? 9 : 4, a = 0.6 + Math.sin(t * sp + B.k) * 0.5; B.armL.rotation.x = -(a + 1.2); B.armR.rotation.x = -(a + 1.2); if (landed) B.m.position.y = Math.abs(Math.sin(t * 8 + B.k)) * 0.8; }
  /* the camera */
  let wantPos, wantAt, k = 1 - Math.pow(0.02, dt);
  if (t < T.walk1[1]){ wantPos = new THREE.Vector3(0, 10, -26); wantAt = new THREE.Vector3(-1, 3.5, 2); }
  else if (t < T.crank[1]){ wantPos = new THREE.Vector3(-9, 6.5, -17); wantAt = new THREE.Vector3(-5, 3.2, -2); }
  else if (t < T.walk2[1]){ wantPos = new THREE.Vector3(0, 10, -26); wantAt = new THREE.Vector3(1, 3.5, 2); }
  else if (t < T.run[1]){ wantPos = new THREE.Vector3(9, 6.5, -16); wantAt = new THREE.Vector3(5, 3.6, -1); }
  else if (t < T.walk3[1]){ wantPos = new THREE.Vector3(0, 10, -26); wantAt = new THREE.Vector3(0, 3.5, 2); }
  else if (t < T.arms[1]){ wantPos = new THREE.Vector3(-5, 6, -18); wantAt = new THREE.Vector3(-2, 4, 0); }
  else if (t < T.fling[1]){ wantPos = new THREE.Vector3(0, 9, -23); wantAt = new THREE.Vector3(0, 7, 8); }
  else if (t < T.fly[1]){
    const b = ball.position, u = (t - T.fly[0]) / FLY;
    /* close behind, swinging out to the side at the top so the height shows, then high behind looking down at the town as it comes in */
    const side = Math.sin(Math.PI * clamp((u - 0.25) / 0.45, 0, 1)), down = clamp((u - 0.72) / 0.2, 0, 1);
    wantPos = new THREE.Vector3(b.x + 3 + side * 14, b.y + 4 + side * 1 + down * 10, b.z - 13 + side * 4 - down * 8);
    wantAt = new THREE.Vector3(b.x, b.y - 2 - down * 14, b.z + 14 + down * 18); k = 1 - Math.pow(0.0004, dt);
  } else {
    const cur = [...events].reverse().find(e => s - e.s0 < e.dur);
    const lead = ['A', 'B', 'C'].filter(k => k !== 'B' || rocket.on < 0).map(k => lineOf(k).filter(d => d.state === 1).at(-1)).find(Boolean);
    if (!cur && lead){ front.lerp(new THREE.Vector3(lead.o.b.position.x, 1.5, lead.o.b.position.z), 0.15); }
    else if (!cur){ const recent = hitsLog.filter(h => s - h.s < 0.8); if (recent.length){ const m = new THREE.Vector3(); let wsum = 0; for (const h of recent){ const w = 1 + (h.s - s + 0.8) * 3; m.addScaledVector(h.p, w); wsum += w; } m.multiplyScalar(1 / wsum); front.lerp(m, 0.5); } }
    const F = cur ? cur.p : front, close = cur && !cur.minor ? 1 : cur ? 0.6 : 0;
    const a = -0.45 + 0.025 * s, dist = 30 - close * 7, hgt = 25 - close * 7;
    const end = goldGone && s - events.at(-1).s0 > 3.2;
    if (end){ const u = clamp((s - events.at(-1).s0 - 3.2) / 3, 0, 1); wantPos = new THREE.Vector3(Math.sin(a) * (60 + 40 * u), 40 + 30 * u, 400 - Math.cos(a) * (60 + 40 * u)); wantAt = new THREE.Vector3(0, 0, 395); k = 1 - Math.pow(0.15, dt); }
    else { wantPos = new THREE.Vector3(F.x + Math.sin(a) * dist, F.y + hgt, F.z - Math.cos(a) * dist); wantAt = new THREE.Vector3(F.x, F.y + 1.5, F.z); k = 1 - Math.pow(cur && s - cur.s0 < 0.5 && !cur.minor ? 0.004 : 0.05, dt); }
  }
  camPos.lerp(wantPos, k); camAt.lerp(wantAt, k);
  shake *= Math.exp(-dt * 5); punch *= Math.exp(-dt * 3);
  cam.position.copy(camPos).add(new THREE.Vector3((rnd() - 0.5) * shake, (rnd() - 0.5) * shake, 0)); cam.lookAt(camAt);
  cam.fov = 52 - 9 * punch; cam.updateProjectionMatrix();
  sun.position.set(camAt.x - 40, 80, camAt.z - 30); sun.target.position.copy(camAt);
}
function render(){
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); renderer.render(scene, cam);
  /* the picture-in-picture in the flight: Cubo leaning to curve the ball (stands in for the child) */
  if (t > T.fly[0] + 0.6 && t < T.fly[1]){
    const w = 230, h = 172, x = W - w - 18, y = 18;
    renderer.setScissorTest(true); renderer.setScissor(x - 4, y - 4, w + 8, h + 8); renderer.setViewport(x - 4, y - 4, w + 8, h + 8); renderer.setClearColor(col('earth.snow'), 1); renderer.clear();
    renderer.setScissor(x, y, w, h); renderer.setViewport(x, y, w, h); inset.position.set(-3.4, 4.6, -12.5); inset.lookAt(-3.4, 3.6, -5.4); const sh = sun.position.clone(), st = sun.target.position.clone(); renderer.render(scene, inset); renderer.setScissorTest(false);
  }
}
window.tt = { B: bodies, W: world, knock: (k) => { startLine(k); landed = true; t = T.fly[1] + 0.01; }, cubo, step, render, get t(){ return t; }, get s(){ return s; }, T, bodies: () => bodies.length, info: () => ({ fall: ['A','B','C'].map(k => { const l = lineOf(k); return l.filter(d => d.state > 0).length + '/' + l.length; }).join(' '), V1: V1.gone, rocket: rocket.on, V2: V2.gone, gold: goldGone, hit: buildings.filter(b => b.hit).length, pop: poppers.filter(o => o.gone).length + '/' + poppers.length, nb: buildings.length, moved: bodies.filter(o => o.moved).length, steerX, ball: ball.position.toArray().map(v => +v.toFixed(1)) }) };
step(0); render();

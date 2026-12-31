/* Play Orlis Play on an Android device (or the virtual one in the checks), through adb: node android/check.mjs <apk> <folder for pictures> [a photo of one person]
   Installs it, starts it the way a box does (as the home screen), and looks at the real page inside it: Home's page opens, the camera and the
   tracker start, the phones' page is served, a 2D and a 3D game reach GO, and the remote's Back pauses. The app must be a debug build. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const [apk, out, picked] = process.argv.slice(2), photo = picked && readFileSync(picked, 'base64'), APP = 'com.orlisplay.tv', PORT = 9333;
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 64 << 20 });
const shell = (...a) => adb('shell', ...a).toString().trim();
const wait = (ms) => new Promise(r => setTimeout(r, ms));
async function until(what, fn, seconds){
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await wait(1000)){ const v = await Promise.resolve().then(fn).catch(() => null); if (v){ console.log(`ok  ${what}`); return v; } }
  throw new Error(`${what}: not within ${seconds} s`);
}
mkdirSync(out, { recursive: true });
const picture = (name) => writeFileSync(`${out}/${name}.png`, adb('exec-out', 'screencap', '-p'));

adb('install', '-r', '-g', apk);
shell('cmd', 'package', 'set-home-activity', `${APP}/.MainActivity`);
shell('input', 'keyevent', 'KEYCODE_HOME');

/* the page's own debugger */
const page = await until('the page opens', async () => {
  adb('forward', `tcp:${PORT}`, `localabstract:webview_devtools_remote_${shell('pidof', APP)}`);
  return (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(p => p.type === 'page' && p.url.includes('tauri.localhost'));
}, 90);
const ws = new WebSocket(page.webSocketDebuggerUrl), asked = new Map(), errors = [];
let n = 0;
await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id) asked.get(m.id)?.(m);
  else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error'){ const said = m.params.args.map(a => a.value ?? a.description).join(' '); if (!said.startsWith('INFO:')) errors.push(said); }
};
const send = (method, params = {}) => new Promise(ok => { asked.set(++n, ok); ws.send(JSON.stringify({ id: n, method, params })); });
const run = async (expression) => { const { result: r } = await Promise.race([wait(60000).then(() => { throw new Error('no answer'); }), send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })]); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
await send('Runtime.enable'); await send('Page.enable');

const about = {};
try {
  await until('the first screen', () => run('!["", "boot"].includes(window.__mode?.() ?? "")'), 120);
  await wait(3000); picture('1-first-screen');
  Object.assign(about, await run(`(async () => {
    const gl = document.createElement('canvas').getContext('webgl2'), info = gl?.getExtension('WEBGL_debug_renderer_info');
    return { mode: __mode(), secure: isSecureContext, box: ORLIS_BOX, size: innerWidth + 'x' + innerHeight + ' @' + devicePixelRatio, browser: navigator.userAgent.match(/Chrome\\/[\\d.]+/)?.[0],
      gpu: info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL), disk: await __TAURI__.core.invoke('disk'), hub: await __TAURI__.core.invoke('pad_hub_info') }; })()`));
  assert.ok(about.secure && about.gpu && about.disk?.[0] > about.disk?.[1] && about.hub?.port, JSON.stringify(about));
  adb('forward', 'tcp:9334', `tcp:${about.hub.port}`);
  assert.match(await (await fetch('http://127.0.0.1:9334/')).text(), /<script/, "the phones' page");

  /* the remote: what the page hears of each button */
  await run('window.__keys = []; addEventListener("keydown", (e) => __keys.push(e.key), true)');
  for (const key of ['DPAD_LEFT', 'DPAD_UP', 'DPAD_CENTER', 'BACK']) shell('input', 'keyevent', 'KEYCODE_' + key);
  await wait(3000); about.remote = await run('__keys');
  assert.deepEqual(about.remote, ['ArrowLeft', 'ArrowUp', 'Enter', 'Escape']);

  /* the virtual camera has nobody in it, so the tracker the games use is shown a photo of one person (nose: where Chrome on a PC finds it) */
  if (photo){
    about.photo = await run(`(async () => {
      const i = new Image(), s = document.createElement('script'), found = {}; i.src = 'data:image/jpeg;base64,${photo}'; await i.decode();
      s.src = '/wasm/vision_bundle.js'; document.head.append(s); await new Promise(ok => s.onload = ok);
      const files = await Vision.FilesetResolver.forVisionTasks('/wasm');
      for (const delegate of ['GPU', 'CPU']){
        const t = await Vision.PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: '/models/pose_landmarker_lite.task', delegate }, runningMode: 'IMAGE', numPoses: 4 });
        const at = performance.now(), r = t.detect(i); found[delegate] = { noses: r.landmarks.map(p => [p[0].x, p[0].y]), ms: Math.round(performance.now() - at) }; t.close();
      }
      return found; })()`);
    console.log(JSON.stringify(about.photo));
    const right = ({ noses: [n] }) => !!n && Math.hypot(n[0] - 0.464, n[1] - 0.423) < 0.02;
    assert.ok(right(about.photo.CPU), 'the person in the photo is found, in the right place');
    /* (the virtual device's made-up graphics chip finds nobody and says nothing, 2026-12-31: only a real box can tell whether its own does) */
    if (!right(about.photo.GPU)) console.log('NOTE: on this device the tracker finds nobody when it runs on the graphics chip, only on the processor');
  }

  for (const [i, id] of ['pop-party', 'tumble-town'].entries()){
    await send('Page.navigate', { url: `${page.url.split('?')[0]}?game=${id}` });
    await until(`${id}: the camera and the tracker`, () => run('window.__pose?.ready && __pose.usingCamera'), 120);
    await until(`${id}: GO`, () => run(`(() => { const st = __start(); if (st && st.t >= (st.waitAt ?? Infinity)) __join()?.start(); return __mode() === 'play' && !!__round() && !st; })()`), 600);   /* (a virtual device draws 3D without a graphics chip: over 4 minutes to GO) */
    await wait(5000); picture(`${i + 2}-${id}`);
    about[id] = await run('({ people: __pose.seenCount, looks: __pose.fps, ms: __pose.inferMs, video: __pose.video.videoWidth + "x" + __pose.video.videoHeight })');
  }
  shell('input', 'keyevent', 'KEYCODE_BACK');
  await until('Back pauses', () => run('/Keep playing/.test(document.body.innerText)'), 20);
  await wait(15000); picture('4-back-pauses');   /* (its card takes a virtual device seconds to draw) */
  assert.match(adb('shell', 'dumpsys', 'window').toString(), /InsetsSource id=\S+ type=statusBars \S+ visible=false/, "Android's status bar is hidden");
  assert.equal(shell('dumpsys', 'activity', 'activities').includes(`topResumedActivity=ActivityRecord`) && shell('dumpsys', 'activity', 'activities').match(/topResumedActivity=.*/)[0].includes(APP), true, 'Back never leaves the app');
  assert.deepEqual(errors, []);
  console.log('played cleanly');
} catch (e) { about.stopped = e.message; try { picture('stopped-here'); } catch { about.device = 'gone'; } about.mode = await run('window.__mode?.()').catch(() => null); about.reason = await run('window.__pose && (__pose.reason + " " + __pose.detail)').catch(() => null); process.exitCode = 1; }
console.log(JSON.stringify({ ...about, errors }, null, 1));
writeFileSync(`${out}/about.json`, JSON.stringify({ ...about, errors }, null, 1));
if (!about.device) writeFileSync(`${out}/device-log.txt`, adb('logcat', '-d', '-t', '4000')), writeFileSync(`${out}/windows.txt`, adb('shell', 'dumpsys', 'window'));
process.exit();

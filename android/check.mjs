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
  else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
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

  for (const [i, id] of ['pop-party', 'tumble-town'].entries()){
    await send('Page.navigate', { url: `${page.url.split('?')[0]}?game=${id}` });
    await until(`${id}: the camera and the tracker`, () => run('window.__pose?.ready && __pose.usingCamera'), 120);
    await until(`${id}: GO`, () => run(`(() => { const st = __start(); if (st && st.t >= (st.waitAt ?? Infinity)) __join()?.start(); return __mode() === 'play' && !!__round() && !st; })()`), 240);
    await wait(5000); picture(`${i + 2}-${id}`);
    about[id] = await run('({ people: __pose.seenCount, looks: __pose.fps, ms: __pose.inferMs, video: __pose.video.videoWidth + "x" + __pose.video.videoHeight })');
    /* the virtual camera has nobody in it: the same tracker is shown a photo of one person */
    if (photo) about[id].photo = await run(`(async () => { const i = new Image(); i.src = 'data:image/jpeg;base64,${photo}'; await i.decode();
      const t = performance.now(), r = __pose.lm.detectForVideo(i, t + 1000); return { people: r.landmarks.length, ms: Math.round(performance.now() - t) }; })()`);
    assert.equal(about[id].photo?.people ?? 1, 1, 'the person in the photo is found');
  }
  shell('input', 'keyevent', 'KEYCODE_BACK');
  await until('Back pauses', () => run('/Keep playing/.test(document.body.innerText)'), 20);
  picture('4-back-pauses');
  assert.equal(shell('dumpsys', 'activity', 'activities').includes(`topResumedActivity=ActivityRecord`) && shell('dumpsys', 'activity', 'activities').match(/topResumedActivity=.*/)[0].includes(APP), true, 'Back never leaves the app');
  assert.deepEqual(errors, []);
  console.log('played cleanly');
} catch (e) { about.stopped = e.message; try { picture('stopped-here'); } catch { about.device = 'gone'; } about.mode = await run('window.__mode?.()').catch(() => null); about.reason = await run('window.__pose && (__pose.reason + " " + __pose.detail)').catch(() => null); process.exitCode = 1; }
console.log(JSON.stringify({ ...about, errors }, null, 1));
writeFileSync(`${out}/about.json`, JSON.stringify({ ...about, errors }, null, 1));
if (!about.device) writeFileSync(`${out}/device-log.txt`, adb('logcat', '-d', '-t', '4000'));
process.exit();

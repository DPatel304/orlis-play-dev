/* The phone camera lag test's pad program (the owner, 2026-12-20): the phone is the camera. It finds the body itself (MediaPipe, the same lite
   model as the Box) and sends only the 33 body points to the TV, never the picture. Each message carries how long the phone took, from the
   frame being taken (or arriving, where Chrome does not say) to the points being sent (`age`, ms), the model's own time (`inf`) and the link's round trip (`rtt`), so the TV can show the lag.
   The camera needs a secure page: over the Box's http address Chrome refuses it unless the owner adds the address under
   chrome://flags/#unsafely-treat-insecure-origin-as-secure, and an iPhone needs the https door, tools/https-pads.mjs (the page says so). */
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.1.0';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export default function start(api) {
  const root = api.root;
  root.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;font:600 20px system-ui;color:#2f2b45;text-align:center;padding:20px';
  const say = document.createElement('div'), btn = document.createElement('button'), video = document.createElement('video');
  btn.style.cssText = 'font:700 22px system-ui;padding:14px 26px;border-radius:14px;border:3px solid #2f2b45;background:#fffdf8';
  video.style.cssText = 'width:40vw;max-width:200px;border-radius:10px;transform:scaleX(-1)';
  video.muted = video.playsInline = true;
  root.append(say, btn, video);
  let facing = 'environment', stream = null, lm = null, dead = false;

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    say.textContent = /iPhone|iPad/.test(navigator.userAgent)
      ? 'The camera needs the secure address. On the Orlis computer run: node tools/https-pads.mjs, then open the https address it shows.'
      : `Chrome blocks the camera on this address. Open chrome://flags/#unsafely-treat-insecure-origin-as-secure, add ${location.origin}, turn it on, relaunch Chrome and come back.`;
    btn.remove(); video.remove();
    return { stop() {} };
  }
  say.textContent = 'Stand the phone up facing the room, then start.';
  btn.textContent = 'Start the camera';

  async function camera() {
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60 } } });
    video.srcObject = stream; await video.play();
  }

  btn.onclick = async () => {
    btn.disabled = true;
    try {
      if (!lm) {
        say.textContent = 'Loading the body finder...';
        await camera();
        const { FilesetResolver, PoseLandmarker } = await import(`${MP}/vision_bundle.mjs`);
        const files = await FilesetResolver.forVisionTasks(`${MP}/wasm`);
        lm = await PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate: 'GPU' }, runningMode: 'VIDEO', numPoses: 1 });
        say.textContent = 'Sending body points to the TV.';
        btn.textContent = 'Switch camera';
        video.requestVideoFrameCallback(frame);
      } else { facing = facing === 'user' ? 'environment' : 'user'; await camera(); video.requestVideoFrameCallback(frame); }
    } catch (e) { say.textContent = 'The camera or body finder did not start: ' + (e && e.message || e); }
    btn.disabled = false;
  };

  function frame(at, meta) {
    if (dead) return;
    const t0 = performance.now(), res = lm.detectForVideo(video, t0), t1 = performance.now();
    const p = res.landmarks && res.landmarks[0];
    /* x, y and visibility, each 0..1000; x mirrored like the Box's own camera */
    const j = p ? p.flatMap(k => [Math.round((1 - k.x) * 1000), Math.round(k.y * 1000), Math.round((k.visibility ?? 1) * 1000)]) : null;
    api.send({ j, age: Math.round(t1 - ((meta && meta.captureTime) || at)), inf: Math.round(t1 - t0), rtt: api.rtt(), front: facing === 'user' });
    video.requestVideoFrameCallback(frame);
  }
  return { stop() { dead = true; if (stream) stream.getTracks().forEach(t => t.stop()); } };
}

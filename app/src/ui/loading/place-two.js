/* Place camera 2 (Settings > Testing > Two cameras > Place camera 2; owner only, while Two cameras is being tried). The guided setup of the
   two-camera plan: what each camera finds, drawn as stick figures side by side (never the camera picture: decisions 0011, 0044), one plain
   tip at a time (tracking/place-two.js), how far round the side camera 2 is once it is calibrated, and the walk-around step from here.
   The camera is on while this page is up (main.js CAMERA). Back or Done goes Home. */
import { screen, h } from '../../toolbox/page.js';
import { button, onPick } from '../../toolbox/cursor.js';
import { sfx } from '../../audio/sound.js';
import { pose } from '../../tracking/pose.js';
import { BONES } from '../../tracking/pose-shared.js';
import { switchOn } from '../../tracking/switches.js';
import { viewAngle } from '../../tracking/stereo.js';
import { CALIBRATE_SECS, RECAL_SECS } from '../../tracking/crossview.js';
import { PlaceTwoWatch, angleWords, SAFE } from '../../tracking/place-two.js';
import { color } from '../../games/assets/palette.js';

const PANEL = color('shade.ink'), LINE = color('night.star'), INK_A = color('night.star'), INK_B = color('touch.mint');

const vis = (k) => (k && (k.v ?? k.visibility ?? 1)) || 0;
const FRESH_MS = 1000;                    /* a camera's bodies older than this are not shown (the camera stopped, or nobody is there) */
const LIGHT_EVERY = 0.5;                  /* seconds between looks at camera 2's light (a small copy of its picture, read and dropped) */

/* the bodies a camera found lately, in its own picture */
function fresh(L, now){ return L && now - L.t < FRESH_MS ? L.people : []; }

/* one camera's panel: its frame, the "keep everyone inside" dashes, the bodies as stick figures */
export function drawPanel(c, x, y, w, hgt, label, people, { ink = INK_B, safe = false } = {}){
  c.save();
  c.fillStyle = PANEL; c.fillRect(x, y, w, hgt);
  c.globalAlpha = 0.35; c.strokeStyle = LINE; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, w - 2, hgt - 2);
  if (safe){
    c.setLineDash([8, 6]); c.globalAlpha = 0.28;
    c.strokeRect(x + w * SAFE.side, y + hgt * SAFE.top, w * (1 - 2 * SAFE.side), hgt * (1 - SAFE.top - SAFE.bottom));
    c.setLineDash([]);
  }
  c.globalAlpha = 1;
  c.lineCap = 'round'; c.lineWidth = Math.max(3, hgt * 0.014); c.strokeStyle = ink; c.fillStyle = ink;
  for (const lm of people){
    if (!lm || lm.length < 29) continue;
    for (const [i, j] of BONES){
      if (vis(lm[i]) < 0.3 || vis(lm[j]) < 0.3) continue;
      c.beginPath(); c.moveTo(x + lm[i].x * w, y + lm[i].y * hgt); c.lineTo(x + lm[j].x * w, y + lm[j].y * hgt); c.stroke();
    }
    const n = lm[0];
    if (vis(n) >= 0.3){
      const sh = Math.hypot((lm[11].x - lm[12].x) * w, (lm[11].y - lm[12].y) * hgt);
      c.beginPath(); c.arc(x + n.x * w, y + n.y * hgt, Math.max(5, sh * 0.32), 0, Math.PI * 2); c.stroke();
    }
  }
  c.font = `700 ${Math.round(hgt * 0.07)}px system-ui, sans-serif`; c.textBaseline = 'top'; c.fillStyle = LINE; c.globalAlpha = 0.85;
  c.fillText(label, x + hgt * 0.04, y + hgt * 0.04);
  if (!people.length){ c.textAlign = 'center'; c.textBaseline = 'middle'; c.globalAlpha = 0.5; c.fillText('Nobody seen', x + w / 2, y + hgt / 2); }
  c.restore();
}

export function placeTwoScreen(onDone){
  const s = screen('dim placetwo');
  const title = h('h2', '', 'Place camera 2');
  const lede = h('p', 'lede', 'Stand where you play, and move camera 2 until the tip says it is a good spot. Best: off to one side, about chest height, facing the players.');
  const cv = document.createElement('canvas'); cv.className = 'placetwo-view'; cv.width = 1280; cv.height = 380;
  cv.style.cssText = 'width:min(92vw,1280px);height:auto;border-radius:14px;margin:1.5vh auto;display:block;';
  const tip = h('p', 'lede placetwo-tip', 'Starting camera 2…'); tip.style.cssText = 'font-weight:800;font-size:clamp(20px,2.6vw,38px);margin:1vh 0;';
  const facts = h('p', 'keyhint placetwo-facts', '');
  const row = h('div', 'placetwo-buttons'); row.style.cssText = 'display:flex;gap:2vw;justify-content:center;margin-top:1.5vh;';
  const cal = onPick(button('Calibrate (20 s)'), () => {
    sfx.select?.();
    const tc = pose.twocam;
    if (!tc){ facts.textContent = 'Camera 2 is not ready yet.'; return; }
    const secs = tc.bumped() && tc.cal.fitted ? RECAL_SECS : CALIBRATE_SECS;
    pose.twoCamCalibrate(secs);
  });
  const done = onPick(button('Done'), () => { if (!live) return; live = false; sfx.select?.(); onDone(); });
  row.append(cal, done);
  s.append(title, lede, cv, tip, facts, row);

  const c = cv.getContext('2d');
  const watch = new PlaceTwoWatch();
  let live = true, lightIn = 0, backlit = false;

  return {
    tick(dt){
      if (!live || !c) return;
      const now = performance.now(), tc = pose.twocam;
      let A = [], B = [];
      if (!switchOn('twocam')) tip.textContent = 'Turn Two cameras on in Settings > Testing first.';
      else if (!tc) tip.textContent = pose.twoNote ? `Camera 2: ${pose.twoNote}.` : 'Starting camera 2…';
      else {
        A = fresh(tc.latest.A, now); B = fresh(tc.latest.B, now);
        lightIn -= dt;
        if (lightIn <= 0){ lightIn = LIGHT_EVERY; backlit = pose.twoCamLight() === 'backlit'; }
        const fitted = !!tc.cal.fitted, angle = fitted ? viewAngle(tc.cal) : null;
        const t = watch.step(dt, { A, B, fitted, angle, backs: tc.backsFraction(), backlit, bumped: tc.bumped() });
        const run = tc.calibrationState(now);
        tip.textContent = run ? `Walk around and wave: ${Math.ceil(run.left)} s left` : t ? t.text : '';
        const last = tc.lastRun && !run ? (tc.lastRun.ok ? `Calibrated: the two views agree to ${(tc.lastRun.rms * 100).toFixed(1)}% of the picture.` : tc.lastRun.reason) : '';
        facts.textContent = [angleWords(angle), last].filter(Boolean).join('  ·  ');
        cal.textContent = tc.bumped() && fitted ? `Calibrate again (${RECAL_SECS} s)` : `Calibrate (${CALIBRATE_SECS} s)`;
      }
      const W = cv.width, H = cv.height, gap = W * 0.02, pw = (W - gap) / 2, ph = Math.min(H, pw * 9 / 16), py = (H - ph) / 2;
      c.clearRect(0, 0, W, H);
      drawPanel(c, 0, py, pw, ph, 'Main camera', A, { ink: INK_A });
      drawPanel(c, pw + gap, py, pw, ph, 'Camera 2', B, { ink: INK_B, safe: true });
    },
    draw(){}
  };
}

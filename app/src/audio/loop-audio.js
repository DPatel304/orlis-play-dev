/* A song that goes round with no gap. A looping <audio> element leaves a few hundredths of a second of silence each time round, enough to trip a fast beat;
   a Web Audio buffer runs on to the sample. This has the parts of an <audio> element the song player uses (songs.js), and is a plain looping <audio> if the file can't be decoded.
   The file runs on .1 s past `secs`, the length of one time round: the loop goes round from EDGE to EDGE + secs, clear of the few milliseconds an encoder spoils at each edge. */
const EDGE = 0.05;
let ac = null;
export function loopAudio(src, secs){
  let buf = null, plain = null, node = null, at = 0, from = 0, want = false, vol = 1;
  ac ??= new AudioContext();
  const out = ac.createGain(); out.connect(ac.destination);
  const run = () => {
    if (!want || !buf || node) return;
    node = ac.createBufferSource(); node.buffer = buf; node.connect(out);
    node.loop = true; node.loopStart = EDGE; node.loopEnd = EDGE + secs;
    node.start(0, at); from = ac.currentTime - at;
  };
  const halt = () => { if (!node) return; at = (ac.currentTime - from) % secs; node.stop(); node.disconnect(); node = null; };
  fetch(src).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { buf = b; run(); })
    .catch(() => { plain = new Audio(src); plain.loop = true; plain.volume = vol; if (want) plain.play().catch(() => {}); });
  return {
    addEventListener(){}, ended: false, seeking: false,
    get readyState(){ return buf || plain ? 4 : 0; },
    get paused(){ return !want; },
    get volume(){ return vol; },
    set volume(v){ vol = out.gain.value = v; if (plain) plain.volume = v; },
    get currentTime(){ return plain ? plain.currentTime : node ? (ac.currentTime - from) % secs : at; },
    set currentTime(t){ if (plain) plain.currentTime = t; halt(); at = t; run(); },
    pause(){ want = false; halt(); plain?.pause(); },
    /* (a browser that holds sound back until a click leaves the context waiting: said as a refusal, so the player tries again on the click) */
    async play(){
      want = true;
      if (plain) return plain.play();
      run();
      await Promise.race([ac.resume(), new Promise(r => setTimeout(r, 500))]);
      if (ac.state !== 'running') throw new Error('sound is waiting for a click');
    }
  };
}

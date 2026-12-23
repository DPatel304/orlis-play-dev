import { createServer } from 'node:http'; import { spawn, execSync } from 'node:child_process';
import { readFileSync, existsSync, readdirSync, rmSync, statSync } from 'node:fs'; import { join } from 'node:path';
const root = join(process.env.LOCALAPPDATA, 'com.orlisplay.client.beta', 'web'), exe = 'client/src-tauri/target/release/orlis-play.exe';
let offer = null, log = [];
createServer((q, s) => {
  const f = q.url.slice(1); let note = `${f} ${q.headers.range || ''}`;
  if (f === 'latest.json'){
    if (!offer){ s.writeHead(204).end(); return; }
    const b = 'http://127.0.0.1:8123/web-' + offer;
    s.setHeader('content-type', 'application/json');
    s.end(JSON.stringify({ version: offer, platforms: { 'windows-x86_64': { signature: 'x', url: 'http://127.0.0.1:8123/setup.exe' } },
      web: { shell: 'testshell', index: b + '.json', signature: readFileSync(`feed/web-${offer}.json.sig`, 'utf8').trim(), pack: b + '.pack' } })); log.push(note); return; }
  if (!existsSync('feed/' + f)){ log.push(note + ' 404'); s.writeHead(404).end(); return; }
  let b = readFileSync('feed/' + f), m = /bytes=(\d+)-(\d+)/.exec(q.headers.range || '');
  if (m){ b = b.subarray(+m[1], +m[2] + 1); s.statusCode = 206; }
  log.push(`${note} -> ${b.length}`); s.end(b);
}).listen(8123);
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const state = () => existsSync(join(root, 'state')) ? readFileSync(join(root, 'state'), 'utf8') : '(none)';
const bad = () => existsSync(join(root, 'bad')) ? readFileSync(join(root, 'bad'), 'utf8') : '(none)';
let fail = 0; const is = (what, ok) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) fail++; };
async function start(name, secs = 30){
  log = []; const p = spawn(exe, [], { stdio: ['ignore', 'pipe', 'pipe'] }); let said = '';
  p.stderr.on('data', d => said += d); let exit = null; p.on('exit', c => exit = c);
  const seen = []; for (let i = 0; i < secs * 2; i++){ await wait(500); if (seen.at(-1) !== state()) seen.push(state()); if (/ ok$/.test(state()) && i > 20) break; }
  console.log(`\n== ${name}\n  asked: ${log.join('\n         ')}\n  state: ${seen.join(' > ')}  bad: ${bad()}  exited: ${exit}\n  said: ${said.trim()}`);
  try { console.log('  kept:', readdirSync(root).filter(d => statSync(join(root, d)).isDirectory()).map(d => `${d} (${readdirSync(join(root, d), { recursive: true }).length} files)`).join()); } catch {}
  is('still running', exit === null);
  try { execSync('taskkill /F /T /PID ' + p.pid, { stdio: 'ignore' }); } catch {} await wait(1500);
}
const got = () => log.map(l => +(l.split('-> ')[1] || 0)).reduce((a, b) => a + b, 0);
rmSync(root, { recursive: true, force: true });
await start('no update', 15); is('nothing kept', state() === '(none)');
offer = '0.1.2'; await start('a good update'); is('reached home', state() === '0.1.2 ok'); is(`small: ${got()} bytes`, got() > 0 && got() < 3e6);
await start('again', 25); is('nothing downloaded again', got() === 0 && state() === '0.1.2 ok');
offer = '0.1.3'; await start('a broken update, 1st start', 20); is('1 try', state() === '0.1.3 1');
await start('2nd start', 20); is('2 tries', state() === '0.1.3 2');
await start('3rd start', 20); is('dropped', bad() === '0.1.3' && state() === '(none)'); is('asks for the installer', log.some(l => l.startsWith('setup.exe')));
offer = '0.1.2'; await start('the next good one after that'); is('works', state() === '0.1.2 ok');
process.exit(fail ? 1 : 0);

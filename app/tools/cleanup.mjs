#!/usr/bin/env node
/* What could be tidied (the monthly cleanup, docs/cleanup.md): it only lists, a person or Claude decides. Usage (from app/): node tools/cleanup.mjs
   A name is "used" when any other code says it, so a line here is worth a look, not proof: a name put together from pieces ('mr' + n) is missed. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { unitSizes } from './sizes.mjs';

const APP = fileURLToPath(new URL('..', import.meta.url));
const walk = (dir, end) => fs.readdirSync(path.join(APP, dir), { recursive: true }).map(f => `${dir}/${f}`.replaceAll('\\', '/')).filter(f => end.test(f) && !/node_modules|\/dist\/|\.gen\./.test(f));
const read = (f) => fs.readFileSync(path.join(APP, f), 'utf8').replace(/(?<![\w.*~'"`])\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, '');
const words = (s) => new Set(s.match(/[A-Za-z_$][\w$-]*/g) || []);
const app = [...walk('src', /\.js$/), ...walk('kit', /\.m?js$/)], rest = [...walk('test', /\.m?js$/), ...walk('tools', /\.(m?js|html)$/), ...walk('client', /\.m?js$/), 'vite.config.js', 'index.html'];
const code = new Map([...app, ...rest].map(f => [f, read(f)])), said = new Map([...code].map(([f, s]) => [f, words(s)]));
const all = [...said], elsewhere = (f, n, among) => all.some(([g, w]) => g !== f && among(g) && w.has(n));
const count = (s, n) => s.split(new RegExp(`(?<![\\w$])${n.replaceAll('$', '\\$')}(?![\\w$])`)).length - 1;
const promised = new Set(Object.values(JSON.parse(fs.readFileSync(path.join(APP, 'kit/names.json'), 'utf8'))).flatMap(l => Array.isArray(l) ? l.map(x => x.split(' ').pop()) : [...l.core, ...l.more]));      /* (the kit's names stay: 0312) */
const out = { 'Imports a file never uses': [], 'Exports nothing uses': [], 'Exports only the tests or tools use': [], 'Files nothing loads': [], 'Style classes no code names': [], 'The same code in two places (12 lines or more)': [], 'Nearest their own size limit': [] };
const say = (k, line) => out[k].push(line), inApp = (g) => app.includes(g);

for (const f of app){
  const s = code.get(f);
  for (const [, names] of s.matchAll(/import\s*\{([^}]*)\}\s*from/g)) for (const n of names.split(',').map(x => x.trim().split(/\s+as\s+/).pop()).filter(Boolean)) if (count(s, n) < 2) say('Imports a file never uses', `${f}: ${n}`);
  if (!f.startsWith('kit/')) for (const [, n] of s.matchAll(/^export (?:async )?(?:const|let|class|function\*?) ([\w$]+)/gm)){
    if (promised.has(n) || elsewhere(f, n, inApp)) continue;
    const own = count(s, n) > 1, other = elsewhere(f, n, () => true);
    if (other && !own) say('Exports only the tests or tools use', `${f}: ${n}`); else if (!other && !own) say('Exports nothing uses', `${f}: ${n}`);
  }
  const name = path.basename(f);
  if (f !== 'src/main.js' && ![...code].some(([g, t]) => g !== f && t.includes(name))) say('Files nothing loads', f);
}
const spoken = new Set([...said].flatMap(([, w]) => [...w])), classes = new Map();
for (const f of walk('src', /\.css$/)) for (const [, c] of read(f).replace(/\{[^{}]*\}/g, '{}').matchAll(/\.([A-Za-z_][\w-]*)/g)) if (!spoken.has(c)) classes.set(c, f);
for (const [c, f] of classes) say('Style classes no code names', `${f}: .${c}`);

const N = 12, seen = new Map(), told = new Set();
for (const f of app){
  const L = code.get(f).split('\n').map(l => l.trim()).filter(l => l.length > 3 && !l.startsWith('import '));
  for (let i = 0; i + N <= L.length; i++){
    const k = L.slice(i, i + N).join('\n'), was = seen.get(k);
    if (!was) seen.set(k, f); else if (!told.has(was + f)){ told.add(was + f); say('The same code in two places (12 lines or more)', `${was} and ${f}: ${L[i].slice(0, 80)}`); }
  }
}
for (const u of unitSizes().filter(u => u.share > .85)) say('Nearest their own size limit', `${u.id}: ${Math.round(u.share * 100)}%`);
for (const [k, list] of Object.entries(out)) console.log(`## ${k} (${list.length})\n${list.map(l => '- ' + l).join('\n')}\n`);

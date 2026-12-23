/* A game that calls a helper it forgot to import runs fine until that line is reached, then crashes (Leaf Pile's squirrel and Big Swing's water
   tower, 2026-12-23). So: every helper (a name some file exports) that a file calls is imported or made there. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { parseAst } from 'vite';
const src = new URL('../src/', import.meta.url);

/* the names a file makes (imports, functions, classes, variables, parameters) and the plain names it calls */
function names(code){
  const made = new Set(), called = new Set();
  const bind = (p) => { if (!p) return; if (p.type === 'Identifier') made.add(p.name); else for (const q of p.elements || p.properties || [p.left || p.argument || p.value]) bind(q); };
  const walk = (n) => {
    if (Array.isArray(n)) return n.forEach(walk);
    if (!n || typeof n.type !== 'string') return;
    if (n.local && n.type.startsWith('Import')) bind(n.local);
    if (/^(Function|Class|ArrowFunction)/.test(n.type)){ bind(n.id); (n.params || []).forEach(bind); }
    if (n.type === 'VariableDeclarator') bind(n.id);
    if (n.type === 'CatchClause') bind(n.param);
    if (/^(Call|New)Expression$/.test(n.type) && n.callee.type === 'Identifier') called.add(n.callee.name);
    Object.values(n).forEach(v => { if (v && typeof v === 'object') walk(v); });
  };
  walk(parseAst(code));
  return [...called].filter(n => !made.has(n));
}
const files = readdirSync(src, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => /\.js$/.test(f) && !/\.gen\.js$/.test(f)).map(f => [f, readFileSync(new URL(f, src), 'utf8')]);

test('every helper a file calls is imported or made there', () => {
  const helpers = new Set(files.flatMap(([, s]) => [...s.matchAll(/^export (?:async )?(?:function\*?|const|let|class) (\w+)/gm)].map(m => m[1])));
  assert.deepEqual(files.flatMap(([f, s]) => names(s).filter(n => helpers.has(n)).map(n => `${f}: ${n}()`)), []);
});

// Shared by tools/decisions-page.mjs and app/test/decisions-current.test.mjs: reads the decision records and their statuses.
import { readFileSync, readdirSync } from 'node:fs';
export const DIR = new URL('../docs/decisions/', import.meta.url);

// The README index can say a record is replaced when the record's own Status line does not (for example 0011).
export function readmeStatuses() {
  const out = {};
  for (const line of readFileSync(new URL('README.md', DIR), 'utf8').split('\n')) {
    const m = line.match(/^\|\s*(\d{4})\s*\|.*\|\s*([^|]+?)\s*\|\s*$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

// 'old' = superseded, replaced or shelved: not in force. Otherwise 'ok', 'prop' or 'open'.
export function kindOf(status) {
  if (/^(Superseded|Replaced|Shelved)/i.test(status)) return 'old';
  if (/^Proposed/i.test(status)) return 'prop';
  if (/^Open/i.test(status)) return 'open';
  return 'ok';
}

export function recordFiles() {
  return readdirSync(DIR).filter(f => /^\d{4}-.*\.md$/.test(f)).sort();
}

export function readRecords() {
  const index = readmeStatuses();
  return recordFiles().map(f => {
    const t = readFileSync(new URL(f, DIR), 'utf8');
    const n = f.slice(0, 4);
    const title = (t.match(/^#\s*\d{4}:\s*(.+)$/m) || [])[1] || f;
    const fileStatus = ((t.match(/^Status:\s*(.+)$/m) || [])[1] || '').trim();
    const indexStatus = index[n] || '';
    // The record's own line wins unless the README index says it is replaced or superseded.
    const status = kindOf(indexStatus) === 'old' && kindOf(fileStatus) !== 'old' ? indexStatus : fileStatus;
    const secs = {}; let cur = null;
    for (const line of t.split('\n')) { const h = line.match(/^##\s+(.+)$/); if (h) { cur = h[1].trim(); secs[cur] = []; } else if (cur) secs[cur].push(line); }
    return { n, file: f, title, status, fileStatus, indexStatus, secs };
  });
}

// Every record cited in CURRENT.md as a link: [0066](0066-....md)
export function citations(md) {
  return [...md.matchAll(/\[(\d{4})\]\(([^)\s]+)\)/g)].map(m => ({ n: m[1], file: m[2] }));
}

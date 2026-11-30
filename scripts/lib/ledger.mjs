// Generation ledger: work/gmi/ledger.csv — one row per paid job, updated in place as status changes.
import fs from 'node:fs';
import path from 'node:path';
import { p } from './util.mjs';

export const LEDGER = p('work/gmi/ledger.csv');
export const COLUMNS = ['timestamp', 'version', 'shot_id', 'model_id', 'job_id', 'duration_s', 'resolution',
  'quality_mode', 'estimated_cost_usd', 'actual_cost_usd', 'status', 'output_path', 'note'];

const esc = (v) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

function parseLine(line) {
  const out = []; let cur = ''; let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out;
}

export function readLedger() {
  if (!fs.existsSync(LEDGER)) return [];
  const [head, ...lines] = fs.readFileSync(LEDGER, 'utf8').split(/\r?\n/).filter(Boolean);
  const cols = parseLine(head);
  return lines.map((l) => Object.fromEntries(parseLine(l).map((v, i) => [cols[i], v])));
}

export function writeLedger(rows) {
  fs.mkdirSync(path.dirname(LEDGER), { recursive: true });
  fs.writeFileSync(LEDGER, [COLUMNS.join(','), ...rows.map((r) => COLUMNS.map((c) => esc(r[c])).join(','))].join('\n') + '\n');
}

export function upsert(row) {
  const rows = readLedger();
  const i = rows.findIndex((r) => r.job_id && r.job_id === row.job_id);
  if (i >= 0) rows[i] = { ...rows[i], ...row }; else rows.push(row);
  writeLedger(rows);
}

export const ensureLedger = () => { if (!fs.existsSync(LEDGER)) writeLedger([]); };

// Shared helpers: project paths, child processes, .env loading. No third-party deps.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const p = (...parts) => path.join(ROOT, ...parts);

export function run(cmd, args, { quiet = false } = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw new Error(`${cmd} failed to start: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`${cmd} exited ${r.status}\n${r.stderr}`);
  if (!quiet && r.stderr) process.stderr.write('');
  return r.stdout;
}

export const ffmpeg = (args) => run('ffmpeg', ['-hide_banner', '-v', 'error', '-y', ...args]);
export const ffprobeJson = (file) =>
  JSON.parse(run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file]));

// drawtext needs an explicit font file on Windows builds without fontconfig.
const FONT_CANDIDATES = ['C:/Windows/Fonts/arialbd.ttf', 'C:/Windows/Fonts/arial.ttf',
  '/System/Library/Fonts/Helvetica.ttc', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'];
export function fontOpt() {
  const f = FONT_CANDIDATES.find((c) => fs.existsSync(c));
  return f ? `fontfile='${f.replace(/:/g, '\\:')}':` : '';
}

export const readJson =(f) => JSON.parse(fs.readFileSync(f, 'utf8'));
export const writeJson = (f, o) => {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(o, null, 2) + '\n');
};

// Minimal .env loader. Never logs values.
export function loadEnv() {
  const f = p('.env');
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m || line.trim().startsWith('#')) continue;
    const v = m[2].replace(/^(['"])(.*)\1$/, '$2');
    if (!(m[1] in process.env)) process.env[m[1]] = v;
  }
}

export function args(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      if (v !== undefined) out[k] = v;
      else if (argv[i + 1] && !argv[i + 1].startsWith('--')) out[k] = argv[++i];
      else out[k] = true;
    } else out._.push(a);
  }
  return out;
}

export const VERSIONS = ['pencil', 'animated'];
export function assertVersion(v) {
  if (!VERSIONS.includes(v)) throw new Error(`--version must be one of ${VERSIONS.join(', ')} (got ${v})`);
  return v;
}

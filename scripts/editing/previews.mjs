// Small README previews from a finished edit: a 12-shot contact sheet (JPG), a hero still and short GIFs.
// Only these small files are committed (docs/media/); full MP4s stay in output/ and are git-ignored.
// Usage: node scripts/editing/previews.mjs --version pencil [--gifs SH0060,SH0120] [--hero SH0110]
import fs from 'node:fs';
import { p, ffmpeg, readJson, args, assertVersion, fontOpt } from '../lib/util.mjs';

const a = args();
const version = assertVersion(a.version);
const src = p(`output/final/karmacoma_${version}_1080p.mp4`);
if (!fs.existsSync(src)) throw new Error(`missing ${src} — run the edit first`);
const { shots } = readJson(p('prompts/shared/shots.json'));
const edl = readJson(p('scripts/editing/edl.json'));
const overrides = edl.versions[version].overrides;

// Start time of each shot in the programme.
let t = 0;
const timeline = shots.map((s) => {
  const o = overrides[s.id] ?? {};
  const d = (o.out ?? s.edit_out) - (o.in ?? s.edit_in);
  const row = { id: s.id, start: t, dur: d };
  t += d;
  return row;
});
const at = (id) => timeline.find((x) => x.id === id);
fs.mkdirSync(p('docs/media'), { recursive: true });

// Contact sheet: middle frame of every shot, 4x3.
const inputs = timeline.flatMap((x) => ['-ss', (x.start + x.dur / 2).toFixed(3), '-i', src]);
const cells = timeline.map((x, i) =>
  `[${i}:v]trim=end_frame=1,scale=480:-2,drawtext=${fontOpt()}text='${x.id}':x=8:y=30:fontsize=16:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=4[c${i}]`).join(';');
const layout = timeline.map((_, i) => `${(i % 4) * 484}_${Math.floor(i / 4) * 274}`).join('|');
ffmpeg([...inputs, '-filter_complex', `${cells};${timeline.map((_, i) => `[c${i}]`).join('')}xstack=inputs=12:layout=${layout}:fill=black`,
  '-frames:v', '1', '-q:v', '3', p(`docs/media/${version}_contact_sheet.jpg`)]);
console.log(`docs/media/${version}_contact_sheet.jpg`);

const hero = at(a.hero || 'SH0110');
ffmpeg(['-ss', (hero.start + hero.dur / 2).toFixed(3), '-i', src, '-frames:v', '1', '-vf', 'scale=1280:-2', '-q:v', '3',
  p(`docs/media/${version}_hero.jpg`)]);
console.log(`docs/media/${version}_hero.jpg`);

for (const id of String(a.gifs || 'SH0060,SH0120').split(',')) {
  const x = at(id);
  const out = p(`docs/media/${version}_${id}.gif`);
  ffmpeg(['-ss', x.start.toFixed(3), '-t', x.dur.toFixed(3), '-i', src, '-vf',
    'fps=10,scale=400:-2:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=48:stats_mode=diff[pal];[s1][pal]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle', out]);
  console.log(`${out.replace(p(''), '')} (${(fs.statSync(out).size / 1024).toFixed(0)} KB)`);
}

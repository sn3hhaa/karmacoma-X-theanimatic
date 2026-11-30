// Crop the 12 drawn panels out of the master contact sheet, losslessly, at native size and aspect.
// Writes assets/storyboard/panels/SH0010.png … SH0120.png and docs/media/storyboard_panels.jpg.
// Usage: node scripts/storyboard/extract_panels.mjs
import fs from 'node:fs';
import { p, ffmpeg, ffprobeJson, readJson, fontOpt } from '../lib/util.mjs';

const g = readJson(p('scripts/storyboard/panel_geometry.json'));
const src = p(g.source);
const outDir = p('assets/storyboard/panels');
fs.mkdirSync(outDir, { recursive: true });

g.shots.forEach((shot, i) => {
  const row = g.rows[Math.floor(i / 4)];
  const x = g.columns_x[i % 4];
  const out = `${outDir}/${shot}.png`;
  ffmpeg(['-i', src, '-vf', `crop=${g.width}:${row.height}:${x}:${row.y}`, '-frames:v', '1', out]);
  const s = ffprobeJson(out).streams[0];
  console.log(`${shot}  ${s.width}x${s.height}  (${(s.width / s.height).toFixed(3)}:1)  from x=${x} y=${row.y}`);
});

// Verification contact sheet: every panel scaled to the same box with its ID burned in.
fs.mkdirSync(p('docs/media'), { recursive: true });
const inputs = g.shots.flatMap((s) => ['-i', `${outDir}/${s}.png`]);
const cells = g.shots
  .map((s, i) => `[${i}:v]scale=405:-2,pad=405:220:(ow-iw)/2:(oh-ih)/2:black,` +
    `drawtext=${fontOpt()}text='${s}':x=6:y=6:fontsize=14:fontcolor=white:box=1:boxcolor=black@0.7:boxborderw=3[c${i}]`)
  .join(';');
const layout = g.shots.map((_, i) => `${(i % 4) * 409}_${Math.floor(i / 4) * 224}`).join('|');
const stack = g.shots.map((_, i) => `[c${i}]`).join('') + `xstack=inputs=12:layout=${layout}:fill=black`;
ffmpeg([...inputs, '-filter_complex', `${cells};${stack}`, '-frames:v', '1', '-q:v', '3', p('docs/media/storyboard_panels.jpg')]);
console.log('contact sheet -> docs/media/storyboard_panels.jpg');

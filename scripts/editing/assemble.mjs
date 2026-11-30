// Assemble one version's final edit with FFmpeg: trim each shot, normalise frame rate / resolution /
// pixel format, apply one consistent letterbox, hard-cut in storyboard order, fade from/to black.
// Silent master — no audio track is created.
//
// Usage:
//   node scripts/editing/assemble.mjs --version pencil
//   node scripts/editing/assemble.mjs --version animated
//   node scripts/editing/assemble.mjs --version pencil --from-panels   # free dry run: holds each storyboard panel
import fs from 'node:fs';
import { p, ffmpeg, ffprobeJson, readJson, args, assertVersion } from '../lib/util.mjs';

const a = args();
const version = assertVersion(a.version);
const fromPanels = Boolean(a['from-panels']);
const edl = readJson(p('scripts/editing/edl.json'));
const { shots } = readJson(p('prompts/shared/shots.json'));
const overrides = edl.versions[version]?.overrides ?? {};
const { fps, width: W, height: H } = edl;

// Optional letterbox (edl.letterbox_ratio); null = clean full 16:9 frame (the author's choice for both versions).
const bar = edl.letterbox_ratio ? (H - Math.round(W / edl.letterbox_ratio / 2) * 2) / 2 : 0;
const frameFilter = [
  `scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos`,
  `crop=${W}:${H}`,
  `setsar=1`,
  `fps=${fps}`,
  ...(bar > 0 ? [`drawbox=x=0:y=0:w=iw:h=${bar}:color=black:t=fill`, `drawbox=x=0:y=ih-${bar}:w=iw:h=${bar}:color=black:t=fill`] : []),
  `format=yuv420p`,
].join(',');

// Pencil v4 first frames were ~1.6:1 sketches pillarboxed to 16:9 with white paper. With
// edl.versions.<v>.crop_to_sketch, each shot is centre-cropped to its sketch's width (keeping 16:9, so a
// little top/bottom is trimmed) and scaled back to full frame — no white side strips, no bars.
const cropToSketch = !fromPanels && edl.versions[version]?.crop_to_sketch;
const sketchGeo = cropToSketch ? readJson(p('scripts/storyboard/sketch_geometry.json')) : null;
function sketchCrop(id) {
  const i = sketchGeo.shots.indexOf(id);
  const h = sketchGeo.rows[Math.floor(i / 4)].height;
  const f = (sketchGeo.width / (h * 16 / 9)) * 0.985; // drawing width as a share of the 16:9 frame, 1.5% safety
  return `crop=trunc(iw*${f.toFixed(4)}/2)*2:trunc(ih*${f.toFixed(4)}/2)*2`;
}

const tmp = p('work/edit', version + (fromPanels ? '_panels' : ''));
fs.mkdirSync(tmp, { recursive: true });

const parts = [];
let total = 0;
for (const s of shots) {
  const o = overrides[s.id] ?? {};
  const tin = o.in ?? s.edit_in;
  const tout = o.out ?? s.edit_out;
  const dur = +(tout - tin).toFixed(3);
  const out = `${tmp}/${s.id}.mp4`;
  if (fromPanels) {
    ffmpeg(['-loop', '1', '-framerate', String(fps), '-i', p(`assets/storyboard/panels/${s.id}.png`),
      '-t', String(dur), '-vf', frameFilter, '-an', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', out]);
  } else {
    const src = p(`output/${version}/shots/${s.id}.mp4`);
    if (!fs.existsSync(src)) throw new Error(`missing clip ${src} — generate it first`);
    const clipDur = +ffprobeJson(src).format.duration;
    if (tout > clipDur + 1e-3) throw new Error(`${s.id}: out point ${tout}s beyond clip length ${clipDur}s`);
    const vf = cropToSketch ? `${sketchCrop(s.id)},${frameFilter}` : frameFilter;
    ffmpeg(['-ss', String(tin), '-i', src, '-t', String(dur), '-vf', vf, '-an',
      '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', out]);
  }
  parts.push(out);
  total += dur;
  console.log(`${s.id}  in ${tin.toFixed(2)}  out ${tout.toFixed(2)}  (${dur.toFixed(2)} s)`);
}

if (total < 27 || total > 30) throw new Error(`edit is ${total.toFixed(2)} s — must be 27–30 s`);

// Hard cuts (the storyboard has no transitions), then one fade in/out on the whole programme.
const list = `${tmp}/concat.txt`;
fs.writeFileSync(list, parts.map((f) => `file '${f.replace(/\\/g, '/')}'`).join('\n'));
fs.mkdirSync(p('output/final'), { recursive: true });
const final = p(`output/final/karmacoma_${version}${fromPanels ? '_panels_dryrun' : ''}_${H}p.mp4`);
const fades = [
  ...(edl.fade_in > 0 ? [`fade=t=in:st=0:d=${edl.fade_in}`] : []),
  ...(edl.fade_out > 0 ? [`fade=t=out:st=${(total - edl.fade_out).toFixed(3)}:d=${edl.fade_out}`] : []),
];
ffmpeg(['-f', 'concat', '-safe', '0', '-i', list,
  ...(fades.length ? ['-vf', fades.join(',')] : []),
  '-an', '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
  '-r', String(fps), '-movflags', '+faststart', final]);

const info = ffprobeJson(final);
const v = info.streams.find((s) => s.codec_type === 'video');
console.log(`\n-> ${final}\n   ${v.width}x${v.height} @ ${v.r_frame_rate}, ${(+info.format.duration).toFixed(2)} s, ` +
  `audio streams: ${info.streams.filter((s) => s.codec_type === 'audio').length}`);

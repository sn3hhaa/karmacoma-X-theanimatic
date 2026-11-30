// Pull still style references out of the author's reference video (see video_refs.json).
// FFmpeg crop (+ optional neutral colour grade) only — no generation.
// Usage: node scripts/references/extract_video_refs.mjs
import { p, ffmpeg, readJson } from '../lib/util.mjs';

const cfg = readJson(p('scripts/references/video_refs.json'));
for (const f of cfg.frames) {
  const vf = [`crop=${cfg.picture_crop}`, `crop=${f.crop}`, ...(f.grade ? [cfg.neutral_grade] : [])].join(',');
  ffmpeg(['-ss', String(f.t), '-i', p(cfg.source), '-frames:v', '1', '-vf', vf, p(f.out)]);
  console.log(`${f.out}  (t=${f.t}s${f.grade ? ', neutral grade' : ''})`);
}

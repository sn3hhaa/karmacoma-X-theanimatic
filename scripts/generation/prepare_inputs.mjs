// Prepare the first-frame image sent to the video model for each shot.
// This is NOT image generation or enhancement: the original panel is (1) padded with black bars from its
// native ~1.91:1 to 16:9 and (2) resampled with a plain Lanczos filter to 1280x720, because the extracted
// panels are ~405x212 and Kling requires at least 300 px per side. Pixels are not redrawn or restyled.
// The same file is used for both versions.
// Usage: node scripts/generation/prepare_inputs.mjs   (also called by generate.mjs)
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { p, ffmpeg, readJson, ffprobeJson } from '../lib/util.mjs';

export const INPUT_W = 1280;
export const INPUT_H = 720;

// Encoded as high-quality JPEG (q:v 2): a 1280x720 PNG of a detailed panel is ~1.1 MB (~1.5 MB as base64),
// and on 2026-11-30 every PNG submission timed out between GMI and its Kling provider. JPEG is ~8x smaller.
// Plain re-encode — still the same pixels, not generative.
export function prepareInput(id, { source = 'panels' } = {}) {
  const out = p(`work/gmi/inputs/${source === 'sketch' ? 'sketch_' : ''}${id}.jpg`);
  fs.mkdirSync(p('work/gmi/inputs'), { recursive: true });
  // panels (~1.91:1): letterbox to 16:9 with black. sketch (~1.6:1, the author's ChatGPT redraws): pillarbox to
  // 16:9 with white paper so the drawing is never cropped. Then Lanczos to 1280x720. No generative step.
  const fit = source === 'sketch'
    ? 'pad=ceil(ih*16/9/2)*2:ih:(ow-iw)/2:0:white'
    : 'pad=iw:ceil(iw*9/16/2)*2:0:(oh-ih)/2:black';
  ffmpeg(['-i', p(`assets/storyboard/${source}/${id}.png`), '-vf',
    `${fit},scale=${INPUT_W}:${INPUT_H}:flags=lanczos,setsar=1,format=yuvj444p`,
    '-frames:v', '1', '-q:v', '2', out]);
  assertKlingImage(out);
  return out;
}

// Version B (reference mode): the panel is a composition REFERENCE, not a first frame — so no letterbox bars
// (the model could copy them). Same pixels, Lanczos-resampled to 600 px tall to clear Kling's 300 px minimum.
export function prepareReference(id) {
  const out = p(`work/gmi/refs/${id}.jpg`);
  fs.mkdirSync(p('work/gmi/refs'), { recursive: true });
  ffmpeg(['-i', p(`assets/storyboard/panels/${id}.png`), '-vf', 'scale=-2:600:flags=lanczos,setsar=1,format=yuvj444p',
    '-frames:v', '1', '-q:v', '2', out]);
  return out;
}

// Pencil v3 first frame: the storyboard panel turned into a flat digital-pen storyboard drawing with FFmpeg
// only (no AI): black edge lines multiplied over three flat tones — white paper, lavender fill, mid-grey block —
// padded to 16:9 with white paper. Kling then animates from a frame that is already in the target look; on its
// own, Kling kept the panel's detailed anime rendering and added colour (v2, rejected).
export const PEN_FIRST_FRAME_FILTER =
  "scale=1280:-2:flags=lanczos,pad=1280:720:0:(oh-ih)/2:white,split[a][b];" +
  "[a]format=gray,gblur=sigma=1.2,edgedetect=low=0.12:high=0.30:mode=wires,negate,lut=c0='if(lt(val\\,128)\\,40\\,255)',format=gbrp[ink];" +
  "[b]format=gray,median=radius=6,gblur=sigma=4,lut=c0='if(lt(val\\,80)\\,1\\,if(lt(val\\,140)\\,2\\,3))',median=radius=4,format=gbrp," +
  "lutrgb=r='if(eq(val\\,1)\\,118\\,if(eq(val\\,2)\\,206\\,253))':g='if(eq(val\\,1)\\,118\\,if(eq(val\\,2)\\,168\\,253))':b='if(eq(val\\,1)\\,122\\,if(eq(val\\,2)\\,214\\,253))',format=gbrp[tone];" +
  '[tone][ink]blend=all_mode=multiply,format=yuvj444p';

export function preparePenFirstFrame(id) {
  const out = p(`work/gmi/inputs/pen_${id}.jpg`);
  fs.mkdirSync(p('work/gmi/inputs'), { recursive: true });
  ffmpeg(['-i', p(`assets/storyboard/panels/${id}.png`), '-filter_complex', PEN_FIRST_FRAME_FILTER, '-frames:v', '1', '-q:v', '2', out]);
  assertKlingImage(out);
  return out;
}

// Style reference: optional crop (e.g. screenshot borders), then Lanczos-scaled to 600 px tall so every
// reference clears Kling's 300 px minimum and carries similar weight.
export function prepareStyleRef(ref) {
  const out = p(`work/gmi/refs/${ref.name}.jpg`);
  fs.mkdirSync(p('work/gmi/refs'), { recursive: true });
  const vf = [...(ref.crop ? [`crop=${ref.crop}`] : []), 'scale=-2:600:flags=lanczos', 'setsar=1', 'format=yuvj444p'].join(',');
  ffmpeg(['-i', p(ref.file), '-vf', vf, '-frames:v', '1', '-q:v', '2', out]);
  assertKlingImage(out);
  return out;
}

// Kling rejects images outside 1:2.5–2.5:1 or under 300 px a side (learned the hard way: 12 failed jobs).
export function assertKlingImage(file) {
  const s = ffprobeJson(file).streams[0];
  const r = s.width / s.height;
  if (r > 2.5 || r < 0.4 || Math.min(s.width, s.height) < 300)
    throw new Error(`${file}: ${s.width}x${s.height} (ratio ${r.toFixed(2)}) is outside Kling's limits`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { shots } = readJson(p('prompts/shared/shots.json'));
  for (const s of shots) console.log(`${s.id} -> ${prepareInput(s.id)}`);
}

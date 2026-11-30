// Social cut for posting: the animated master + the author's X handle as a watermark (bottom-left, white,
// 60% opacity) + the song. FFmpeg only. The song file stays local — audio is git-ignored and never committed.
// Usage:
//   node scripts/editing/social_cut.mjs --audio "assets/audio/karmacoma.mp3" [--audio-start 0] [--handle @sn3hhaa]
//   node scripts/editing/social_cut.mjs            # no --audio: silent watermark preview
import fs from 'node:fs';
import { p, ffmpeg, ffprobeJson, args } from '../lib/util.mjs';

const a = args();
const handle = a.handle || '@sn3hhaa';
const src = p('output/final/karmacoma_animated_1080p.mp4');
if (!fs.existsSync(src)) throw new Error(`missing ${src}`);
const dur = +ffprobeJson(src).format.duration;
const audio = a.audio ? p(a.audio) : null;
if (audio && !fs.existsSync(audio)) throw new Error(`audio not found: ${audio}`);
const audioStart = Number(a['audio-start'] || 0);

// White at 60% opacity, bottom-left with a 48 px margin at 1080p.
const watermark = `drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':text='${handle}':` +
  'fontcolor=white@0.6:fontsize=44:x=48:y=h-th-48';

const out = p(`output/final/karmacoma_animated_x_post${audio ? '' : '_preview_silent'}.mp4`);
const cmd = ['-i', src];
if (audio) cmd.push('-ss', String(audioStart), '-i', audio);
cmd.push('-vf', `${watermark},format=yuv420p`, '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-r', '24');
if (audio) {
  // Song cut to the film's length with a 1.5 s fade-out so it ends with the last shot.
  cmd.push('-map', '0:v', '-map', '1:a', '-af', `atrim=0:${dur},afade=t=out:st=${(dur - 1.5).toFixed(2)}:d=1.5`,
    '-c:a', 'aac', '-b:a', '192k', '-shortest');
} else {
  cmd.push('-an');
}
cmd.push('-movflags', '+faststart', out);
ffmpeg(cmd);

const info = ffprobeJson(out);
const v = info.streams.find((s) => s.codec_type === 'video');
const au = info.streams.find((s) => s.codec_type === 'audio');
console.log(`-> ${out}\n   ${v.width}x${v.height} @ ${v.r_frame_rate}, ${(+info.format.duration).toFixed(2)} s, ` +
  `audio: ${au ? `${au.codec_name} ${au.sample_rate} Hz` : 'none'}`);

// Cost estimate for Batch A (pencil) and Batch B (animated). No network calls.
// Uses the doc price in models.json, or a live per-second price if gmi_check saved one.
// Usage: node scripts/generation/estimate.mjs [--model <id>]
import fs from 'node:fs';
import { p, readJson, args } from '../lib/util.mjs';

const a = args();
const cfg = readJson(p('scripts/generation/models.json'));
const modelId = a.model || cfg.default;
const m = cfg.models[modelId];
const snapFile = p('work/gmi/live_check.json');
const live = fs.existsSync(snapFile) ? readJson(snapFile) : null;
const livePrice = live?.models?.[modelId]?.usd_per_second_live ?? null;
const rate = livePrice ?? m.usd_per_second;
const shots = readJson(p('prompts/shared/shots.json')).shots.length;

const perShot = m.duration_s * rate;
const batch = perShot * shots;
console.log(`Model ${modelId} — ${m.quality_mode}, ${m.resolution}, ${m.duration_s} s/clip, audio off`);
console.log(`Rate: $${rate}/s (${livePrice !== null ? 'LIVE from GMI' : 'documented price — confirm live before approving'})`);
console.log(`Availability: ${live ? (live.models?.[modelId]?.available ? 'listed live' : 'NOT listed live') : 'not yet checked (run gmi:check)'}`);
console.log('');
console.log('| Batch | Version | Clips | Clip length | Resolution | Per clip | Total |');
console.log('|---|---|---|---|---|---|---|');
for (const [b, v] of [['A', 'pencil'], ['B', 'animated']])
  console.log(`| ${b} | ${v} | ${shots} | ${m.duration_s} s | ${m.resolution} | $${perShot.toFixed(3)} | $${batch.toFixed(2)} |`);
console.log(`| A+B | both | ${shots * 2} | | | | $${(batch * 2).toFixed(2)} |`);
console.log(`\nGenerated seconds per batch: ${shots * m.duration_s} s; used in the edit: 30 s.`);

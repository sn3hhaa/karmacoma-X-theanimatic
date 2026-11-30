// FREE: verify the API key works and inspect live model availability, parameters and any pricing info.
// No generation requests are made. The key is never printed.
// Writes work/gmi/live_check.json (local only).
// Usage: node scripts/generation/gmi_check.mjs
import fs from 'node:fs';
import { p, readJson, writeJson } from '../lib/util.mjs';
import * as gmi from '../lib/gmi.mjs';

const cfg = readJson(p('scripts/generation/models.json'));

if (!gmi.hasKey()) {
  // Diagnose without ever printing a value.
  const envFile = p('.env');
  let why = '.env file not found in the project root (is it saved, and named exactly ".env", not ".env.txt"?)';
  if (fs.existsSync(envFile)) {
    const line = fs.readFileSync(envFile, 'utf8').split(/\r?\n/).find((l) => /^\s*﻿?\s*GMI_API_KEY\s*=/.test(l));
    why = !line ? '.env exists but has no "GMI_API_KEY=" line'
      : 'GMI_API_KEY line found but its value is empty (is the file saved?)';
  }
  console.error(`GMI_API_KEY: missing — ${why}. Do not paste the key into chat.`);
  process.exit(2);
}
console.log('GMI_API_KEY: present (value not shown)');

const list = await gmi.listModels().catch((e) => { console.error(`Auth/list failed: ${e.message}`); process.exit(1); });
const ids = list.model_ids ?? list.models?.map((x) => x.model ?? x.id) ?? [];
console.log(`Authenticated. ${ids.length} models listed live.`);

const i2v = ids.filter((id) => /i2v|image2video|image-to-video|kling|r2v|reference/i.test(id)).sort();
console.log(`\nLive image/reference-to-video candidates (${i2v.length}):\n  ${i2v.join('\n  ')}`);

const snapshot = { checked_at: new Date().toISOString(), model_count: ids.length, models: {} };
for (const id of Object.keys(cfg.models)) {
  const available = ids.includes(id);
  const entry = { available };
  if (available) {
    try {
      const d = await gmi.getModel(id);
      entry.parameters = d.parameters;
      entry.price_info = d.price_info ?? null;
      entry.brief_description = d.brief_description;
      // price_info.price is in micro-USD: verified 2026-11-30 against two models whose live values match their
      // doc prices exactly (kling-v2-6 70000 = $0.07/s, Kling-Image2Video-V2.1-Standard 56000 = $0.056/s).
      // GMI returns ONE rate per model, not per mode — treat it as the rate that applies (conservative).
      const pi = entry.price_info;
      entry.usd_per_second_live = pi && pi.unit === 'second' && typeof pi.price === 'number' ? pi.price / 1e6 : null;
    } catch (e) { entry.error = e.message; }
  }
  snapshot.models[id] = entry;
  console.log(`\n== ${id}: ${available ? 'AVAILABLE' : 'not listed'}`);
  if (entry.parameters) for (const prm of entry.parameters)
    console.log(`   - ${prm.name}${prm.required ? ' (required)' : ''} [${prm.type}]: ${String(prm.description ?? '').slice(0, 140)}`);
  if (available) console.log(`   price_info: ${JSON.stringify(entry.price_info)} -> $${entry.usd_per_second_live}/s live`);
}
writeJson(p('work/gmi/live_check.json'), snapshot);
console.log('\nSaved work/gmi/live_check.json');

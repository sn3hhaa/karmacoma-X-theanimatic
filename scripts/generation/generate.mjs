// PAID: submit one image-to-video job per storyboard shot for ONE version, poll, download, record in the ledger.
//
//   original panel (first frame) + version style prompt + shot motion prompt -> GMI image-to-video -> clip
//
// Safety rules enforced here:
//   * --approve <version> must be passed and must equal --version (a batch is never implied by another).
//   * One job per shot per version. Shots already `success` or still pending in the ledger are never resubmitted;
//     pending jobs are resumed by polling, so a crash or rerun cannot double-spend.
//   * No automatic retries. A failed shot is recorded and skipped; it is only resubmitted when named in
//     --retry SH0050[,SH0060] (which you pass only after approving that retry).
//   * --dry-run builds every payload and writes it to work/gmi/jobs/ without any network call.
//
// Usage:
//   node scripts/generation/generate.mjs --version pencil --dry-run
//   node scripts/generation/generate.mjs --version pencil --approve pencil
//   node scripts/generation/generate.mjs --version pencil --approve pencil --retry SH0050
//   options: --model <id> (default from models.json)  --shots SH0010,SH0020  --image-format raw|datauri
import fs from 'node:fs';
import { p, readJson, writeJson, args, assertVersion, ffprobeJson } from '../lib/util.mjs';
import * as gmi from '../lib/gmi.mjs';
import { readLedger, upsert, ensureLedger } from '../lib/ledger.mjs';
import { prepareInput, prepareReference, prepareStyleRef, preparePenFirstFrame } from './prepare_inputs.mjs';

const a = args();
const version = assertVersion(a.version);
const dry = Boolean(a['dry-run']);
if (!dry && a.approve !== version) {
  console.error(`Refusing to spend: pass --approve ${version} (only after the ${version} batch has been explicitly approved).`);
  process.exit(2);
}
const cfg = readJson(p('scripts/generation/models.json'));
const modelId = a.model || cfg.default_by_version?.[version] || cfg.default;
const m = cfg.models[modelId];
if (!m) throw new Error(`unknown model ${modelId}; add an adapter to scripts/generation/models.json`);
const imageFormat = a['image-format'] || 'raw';
const only = a.shots ? new Set(String(a.shots).split(',')) : null;
const retry = new Set(a.retry ? String(a.retry).split(',') : []);
const POLL_MS = 10_000;
const TIMEOUT_MS = 20 * 60_000;
const CONCURRENCY = Number(a.concurrency || 2);

const compiled = readJson(p(`prompts/${version}/compiled.json`)).shots.filter((s) => !only || only.has(s.id));
const liveFile = p('work/gmi/live_check.json');
const liveRate = fs.existsSync(liveFile) ? readJson(liveFile).models?.[modelId]?.usd_per_second_live ?? null : null;
const estCost = +(m.duration_s * (liveRate ?? m.usd_per_second)).toFixed(4);
const now = () => new Date().toISOString();

async function imageValue(id) {
  const file = prepareInput(id, { source: readJson(p(`prompts/${version}/template.json`)).first_frame_source || 'panels' });
  const buf = fs.readFileSync(file);
  if (m.image_transport === 'public_url') {
    if (dry) return '<public upload URL — not created in dry run>';
    return gmi.uploadPublic(buf, 'jpg');
  }
  const b64 = buf.toString('base64');
  return imageFormat === 'datauri' ? `data:image/jpeg;base64,${b64}` : b64;
}

// Reference mode (Kling v3 Omni): storyboard panel = <<<image_1>>>, style refs = <<<image_2..>>>.
// No `type` on any entry, so none of them is a first frame. Style refs are uploaded once per run.
let styleUrls = null;
async function upload(file) {
  if (dry) return `<public upload URL for ${file.split(/[\\/]/).pop()} — not created in dry run>`;
  return gmi.uploadPublic(fs.readFileSync(file), 'jpeg');
}
async function buildOmniPayload(shot) {
  const t = readJson(p(`prompts/${version}/template.json`));
  if (!styleUrls) styleUrls = await Promise.all(t.style_refs.map((r) => upload(prepareStyleRef(r))));
  if (t.first_frame === 'pen_filter') {
    // Pencil v3: pen-filtered panel is the FIRST FRAME (<<<image_1>>>), style refs follow as references.
    // The first frame defines the aspect (16:9), so aspect_ratio is omitted as the schema describes.
    const firstUrl = await upload(preparePenFirstFrame(shot.id));
    const { aspect_ratio, ...fixed } = m.fixed;
    return { prompt: shot.prompt, image_list: [{ image_url: firstUrl, type: 'first_frame' }, ...styleUrls.map((u) => ({ image_url: u }))], ...fixed };
  }
  const panelUrl = await upload(prepareReference(shot.id));
  return { prompt: shot.prompt, image_list: [panelUrl, ...styleUrls].map((u) => ({ image_url: u })), ...m.fixed };
}

async function buildPayload(shot) {
  if (m.kind === 'omni_reference') return buildOmniPayload(shot);
  const payload = { [m.image_field]: await imageValue(shot.id), prompt: shot.prompt, ...m.fixed };
  if (m.supports_negative) payload.negative_prompt = shot.negative_prompt;
  if (m.supports_cfg && shot.cfg_scale !== undefined) payload.cfg_scale = shot.cfg_scale;
  return payload;
}

const redactImage = (payload) => (m.image_field
  ? { ...payload, [m.image_field]: String(payload[m.image_field]).slice(0, 48) + '…' }
  : payload);

async function download(url, out) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download HTTP ${res.status}`);
  fs.mkdirSync(p(`output/${version}/shots`), { recursive: true });
  fs.writeFileSync(out, Buffer.from(await res.arrayBuffer()));
}

async function pollUntilDone(row) {
  const start = Date.now();
  for (;;) {
    let r;
    try { r = await gmi.getRequest(row.job_id); }
    catch (e) { console.warn(`  ${row.shot_id}: poll error (will keep polling): ${e.message}`); await new Promise((s) => setTimeout(s, POLL_MS)); continue; }
    writeJson(p(`work/gmi/jobs/${version}_${row.shot_id}_${row.job_id}.json`), r);
    if (gmi.TERMINAL.has(r.status)) return r;
    if (Date.now() - start > TIMEOUT_MS) return { status: 'pending', timedOut: true };
    process.stdout.write(`  ${row.shot_id}: ${r.status}\n`);
    await new Promise((s) => setTimeout(s, POLL_MS));
  }
}

async function finish(row) {
  const r = await pollUntilDone(row);
  if (r.timedOut) {
    upsert({ ...row, status: 'pending', note: 'poll timed out; rerun the same command to resume polling (no resubmit)' });
    console.log(`  ${row.shot_id}: still running — rerun to resume`);
    return;
  }
  if (r.status !== 'success') {
    upsert({ ...row, timestamp: now(), status: r.status, note: JSON.stringify(r.outcome ?? '').slice(0, 300) });
    console.log(`  ${row.shot_id}: ${r.status.toUpperCase()} — recorded. Not retried automatically.`);
    return;
  }
  const url = gmi.outputUrl(r.outcome);
  const out = `output/${version}/shots/${row.shot_id}.mp4`;
  try {
    if (!url) throw new Error('no output URL in outcome');
    await download(url, p(out));
    const v = ffprobeJson(p(out)).streams.find((s) => s.codec_type === 'video');
    const cost = gmi.reportedCost(r);
    upsert({ ...row, timestamp: now(), status: 'success', output_path: out, resolution: `${v.width}x${v.height}`,
      actual_cost_usd: cost ?? '', note: cost === null ? 'actual cost not returned by API — reconcile from GMI console billing' : '' });
    console.log(`  ${row.shot_id}: success -> ${out} (${v.width}x${v.height})`);
  } catch (e) {
    upsert({ ...row, timestamp: now(), status: 'success_download_failed', note: e.message });
    console.log(`  ${row.shot_id}: generated but download failed (${e.message}); rerun to retry the download only`);
  }
}

async function main() {
  ensureLedger();
  const ledger = readLedger().filter((r) => r.version === version);
  const latest = (id) => ledger.filter((r) => r.shot_id === id).at(-1);

  console.log(`${dry ? 'DRY RUN' : 'PAID RUN'} — version=${version} model=${modelId} mode=${m.quality_mode} ` +
    `${m.duration_s}s ${m.resolution}, est $${estCost}/shot`);

  const toPoll = [];
  let consecutiveSubmitFailures = 0;
  const BREAKER = 3; // stop submitting if the provider looks down; never auto-retries
  for (const shot of compiled) {
    if (consecutiveSubmitFailures >= BREAKER) {
      console.log(`${shot.id}: not submitted — ${BREAKER} submissions in a row failed, provider looks unavailable`);
      continue;
    }
    const prev = latest(shot.id);
    if (prev && ['success'].includes(prev.status)) { console.log(`${shot.id}: already succeeded — skip`); continue; }
    if (prev && ['pending', 'queued', 'processing', 'dispatched', 'created', 'success_download_failed'].includes(prev.status)) {
      console.log(`${shot.id}: resuming job ${prev.job_id} (no resubmit)`); toPoll.push(prev); continue;
    }
    if (prev && ['failed', 'cancelled', 'submit_error'].includes(prev.status) && !retry.has(shot.id)) {
      console.log(`${shot.id}: previous attempt ${prev.status} — skipped (needs approved --retry ${shot.id})`); continue;
    }
    const payload = await buildPayload(shot);
    if (dry) {
      writeJson(p(`work/gmi/jobs/dryrun_${version}_${shot.id}.json`), { model: modelId, payload: redactImage(payload) });
      console.log(`${shot.id}: payload OK (${payload.prompt.length} chars prompt) -> work/gmi/jobs/dryrun_${version}_${shot.id}.json`);
      continue;
    }
    const base = { version, shot_id: shot.id, model_id: modelId, duration_s: m.duration_s, resolution: m.resolution,
      quality_mode: m.quality_mode, estimated_cost_usd: estCost, actual_cost_usd: '', output_path: '' };
    try {
      const res = await gmi.submit(modelId, payload);
      const row = { ...base, timestamp: now(), job_id: res.request_id, status: res.status || 'queued', note: retry.has(shot.id) ? 'approved retry' : '' };
      upsert(row);
      console.log(`${shot.id}: submitted ${res.request_id}`);
      toPoll.push(row);
      consecutiveSubmitFailures = 0;
    } catch (e) {
      consecutiveSubmitFailures++;
      upsert({ ...base, timestamp: now(), job_id: `submit_error_${shot.id}_${Date.now()}`, status: 'submit_error', note: e.message.slice(0, 300) });
      console.log(`${shot.id}: SUBMIT FAILED — recorded, not retried: ${e.message}`);
    }
  }

  // Poll with limited concurrency.
  const queue = [...toPoll];
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
    while (queue.length) await finish(queue.shift());
  }));

  const rows = readLedger().filter((r) => r.version === version);
  const ok = new Set(rows.filter((r) => r.status === 'success').map((r) => r.shot_id));
  if (!dry) console.log(`\n${version}: ${ok.size}/12 shots succeeded. Ledger: work/gmi/ledger.csv`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });

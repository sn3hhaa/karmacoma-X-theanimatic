// FREE, read-only: list the requests GMI has on record for a model (to reconcile the ledger, e.g. after a
// submit error or an interrupted run). Prints id, status and created time only — no payloads.
// Usage: node scripts/generation/gmi_requests.mjs [--model kling-v3-image-to-video]
import { readJson, p, args } from '../lib/util.mjs';
import * as gmi from '../lib/gmi.mjs';

const a = args();
const model = a.model || readJson(p('scripts/generation/models.json')).default;
const res = await gmi.listRequests(model);
const items = Array.isArray(res) ? res : res.requests ?? res.items ?? res.data ?? [];
console.log(`${model}: ${items.length} request(s) on record`);
for (const r of items)
  console.log(`  ${r.request_id ?? r.id}  ${r.status}  ${r.created_at ? new Date(r.created_at * 1000).toISOString() : ''}`);
if (!items.length && !Array.isArray(res)) console.log('  raw keys:', Object.keys(res));

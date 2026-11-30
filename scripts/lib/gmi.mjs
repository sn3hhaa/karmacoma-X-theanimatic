// Minimal GMI Cloud request-queue client (API-key auth). No third-party deps.
// Docs: https://docs.gmicloud.ai/inference-engine/api-reference/video-api-reference
// The API key is read from the environment and never logged; any accidental echo in an
// error body is redacted before it reaches the console.
import { loadEnv } from './util.mjs';

loadEnv();
const KEY = process.env.GMI_API_KEY ?? '';
const BASE = (process.env.GMI_BASE_URL || 'https://console.gmicloud.ai').replace(/\/+$/, '');
const API = `${BASE}/api/v1/ie/requestqueue/apikey`;

export const hasKey = () => KEY.trim().length > 0;
const redact = (s) => (KEY ? String(s).split(KEY).join('[REDACTED]') : String(s));

async function call(method, path, body) {
  if (!hasKey()) throw new Error('GMI_API_KEY is not set (create .env from .env.example)');
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`GMI ${method} ${path} -> HTTP ${res.status}: ${redact(text).slice(0, 600)}`);
  try { return JSON.parse(text); } catch { return text; }
}

export const listModels = () => call('GET', '/models');
export const getModel = (id) => call('GET', `/models/${encodeURIComponent(id)}`);
export const submit = (model, payload) => call('POST', '/requests', { model, payload });
export const listRequests = (modelId) => call('GET', `/requests?model_id=${encodeURIComponent(modelId)}`);
export const getRequest = (id) => call('GET', `/requests/${encodeURIComponent(id)}`);

// Only needed by models that accept URLs but not base64. Produces a PUBLIC URL — avoided by default.
export async function uploadPublic(buffer, fileType = 'png') {
  const { upload_url, public_url } = await call('POST', '/upload-url', { file_type: fileType });
  const mime = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' }[fileType] ?? `image/${fileType}`;
  const put = await fetch(upload_url, { method: 'PUT', headers: { 'Content-Type': mime }, body: buffer });
  if (!put.ok) throw new Error(`upload PUT failed: HTTP ${put.status}`);
  return public_url;
}

export const TERMINAL = new Set(['success', 'failed', 'cancelled']);

// Output location differs by model generation: outcome.video_url (older Kling/Veo) or outcome.media_urls[].url (newer).
export function outputUrl(outcome) {
  if (!outcome) return null;
  if (outcome.video_url) return outcome.video_url;
  if (Array.isArray(outcome.media_urls) && outcome.media_urls.length) return outcome.media_urls[0].url ?? outcome.media_urls[0];
  return null;
}

// Actual cost, only if the API reports one. Never inferred.
export function reportedCost(r) {
  const o = r?.outcome ?? {};
  for (const k of ['cost', 'price', 'charge', 'amount', 'billing_amount'])
    for (const src of [o, r]) if (src && typeof src[k] === 'number') return src[k];
  return null;
}

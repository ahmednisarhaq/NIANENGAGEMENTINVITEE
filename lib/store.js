// Where RSVP replies are kept.
//
// • On Vercel: an Upstash Redis database (free tier is plenty). Connect it from the
//   Vercel dashboard (Storage → Upstash → Redis) and Vercel adds the two variables below
//   automatically. Nothing to install: we talk to its REST API with fetch().
// • On your own computer (npm start) with no database variables: a JSON file in ./data.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

const REDIS_URL = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/$/, '');
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const KEY = process.env.RSVP_KEY || 'engagement:rsvps';

export const usingRedis = Boolean(REDIS_URL && REDIS_TOKEN);
export const onVercel = Boolean(process.env.VERCEL);

async function redis(commands) {
  const res = await fetch(`${REDIS_URL}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
  });
  if (!res.ok) throw new Error(`Database error ${res.status}`);
  const out = await res.json();
  const failed = out.find((r) => r.error);
  if (failed) throw new Error(`Database error: ${failed.error}`);
  return out.map((r) => r.result);
}

/* ── local JSON file fallback ─────────────────────────────── */
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'rsvps.json');
let fileCache = null;
let writeChain = Promise.resolve();
function loadFile() {
  if (fileCache) return fileCache;
  try { fileCache = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { fileCache = []; }
  return fileCache;
}
const memHits = new Map();

/* ── public API ───────────────────────────────────────────── */
export function assertStorage() {
  if (onVercel && !usingRedis) {
    throw new Error('No database connected. In Vercel, open Storage, add an Upstash Redis database to this project, then redeploy.');
  }
}

export async function addRsvp(record) {
  assertStorage();
  if (usingRedis) { await redis([['RPUSH', KEY, JSON.stringify(record)]]); return; }
  const list = loadFile();
  list.push(record);
  writeChain = writeChain.then(async () => {
    await fsp.mkdir(DATA_DIR, { recursive: true });
    const tmp = `${DB_FILE}.${process.pid}.tmp`;
    await fsp.writeFile(tmp, JSON.stringify(list, null, 2));
    await fsp.rename(tmp, DB_FILE);
  });
  await writeChain;
}

export async function listRsvps() {
  assertStorage();
  if (usingRedis) {
    const [items] = await redis([['LRANGE', KEY, '0', '-1']]);
    return (items || []).map((s) => { try { return JSON.parse(s); } catch { return null; } }).filter(Boolean);
  }
  return [...loadFile()];
}

// Returns true when this IP has sent more than `max` replies in `windowSec` seconds.
export async function rateLimited(ip, max = 10, windowSec = 600) {
  if (usingRedis) {
    const k = `${KEY}:rl:${ip}`;
    const [, count] = await redis([['SET', k, '0', 'EX', String(windowSec), 'NX'], ['INCR', k]]);
    return Number(count) > max;
  }
  const now = Date.now();
  const list = (memHits.get(ip) || []).filter((t) => now - t < windowSec * 1000);
  list.push(now);
  memHits.set(ip, list);
  return list.length > max;
}

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

export const usingRedis = false;
export const onVercel = Boolean(process.env.VERCEL);
export const usingPostgres = Boolean(process.env.DATABASE_URL);

let sqlPromise;

async function database() {
  assertStorage();

  if (!sqlPromise) {
    sqlPromise = import('@neondatabase/serverless')
      .then(({ neon }) => neon(process.env.DATABASE_URL))
      .catch(error => {
        sqlPromise = null;
        throw error;
      });
  }

  return sqlPromise;
}

export function assertStorage() {
  if (onVercel && !usingPostgres) {
    throw new Error(
      'DATABASE_URL is missing. Connect Neon to Production and redeploy.'
    );
  }
}

// JSON storage is only used locally when DATABASE_URL is absent.
const DATA_DIR =
  process.env.DATA_DIR || path.join(process.cwd(), 'data');

const DB_FILE = path.join(DATA_DIR, 'rsvps.json');

let writeChain = Promise.resolve();

function loadFile() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

export async function addRsvp(record) {
  assertStorage();

  if (usingPostgres) {
    const sql = await database();

    await sql`
      INSERT INTO engagement_rsvps (
        id,
        created_at,
        name,
        attending,
        guests,
        dietary,
        message
      )
      VALUES (
        ${record.id},
        ${record.createdAt},
        ${record.name},
        ${record.attending},
        ${record.guests},
        ${record.dietary},
        ${record.message}
      )
    `;

    return;
  }

  const task = writeChain.catch(() => {}).then(async () => {
    const list = loadFile();
    list.push(record);

    await fsp.mkdir(DATA_DIR, { recursive: true });

    const temporaryFile = `${DB_FILE}.${process.pid}.tmp`;

    await fsp.writeFile(
      temporaryFile,
      JSON.stringify(list, null, 2)
    );

    await fsp.rename(temporaryFile, DB_FILE);
  });

  writeChain = task;
  await task;
}

export async function listRsvps() {
  assertStorage();

  if (!usingPostgres) {
    await writeChain;
    return loadFile();
  }

  const sql = await database();

  const rows = await sql`
    SELECT *
    FROM engagement_rsvps
    ORDER BY created_at ASC, id ASC
  `;

  return rows.map(record => ({
    id: record.id,
    createdAt: new Date(record.created_at).toISOString(),
    name: record.name,
    attending: record.attending,
    guests: Number(record.guests),
    dietary: record.dietary,
    message: record.message
  }));
}

const memoryHits = new Map();

export async function rateLimited(
  ip,
  max = 10,
  windowSec = 600
) {
  assertStorage();

  if (usingPostgres) {
    const sql = await database();

    const key = createHash('sha256')
      .update(String(ip))
      .digest('hex');

    const rows = await sql`
      INSERT INTO engagement_rate_limits (
        key,
        hits,
        expires_at
      )
      VALUES (
        ${key},
        1,
        NOW() + ${windowSec} * INTERVAL '1 second'
      )
      ON CONFLICT (key) DO UPDATE SET
        hits = CASE
          WHEN engagement_rate_limits.expires_at <= NOW()
            THEN 1
          ELSE engagement_rate_limits.hits + 1
        END,
        expires_at = CASE
          WHEN engagement_rate_limits.expires_at <= NOW()
            THEN NOW() + ${windowSec} * INTERVAL '1 second'
          ELSE engagement_rate_limits.expires_at
        END
      RETURNING hits
    `;

    return Number(rows[0].hits) > max;
  }

  const now = Date.now();

  for (const [key, times] of memoryHits) {
    if (!times.some(time => now - time < windowSec * 1000)) {
      memoryHits.delete(key);
    }
  }

  const hits = (memoryHits.get(ip) || []).filter(
    time => now - time < windowSec * 1000
  );

  hits.push(now);
  memoryHits.set(ip, hits);

  return hits.length > max;
}

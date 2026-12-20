// Local preview server: `npm start`, then open http://localhost:3000
// (Not used on Vercel, which runs api/*.js and serves dist/ itself.)
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
try {
  for (const line of fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
} catch { /* no .env */ }

const { handleRsvp } = await import('./lib/rsvp.js');
const { adminEnabled, isAuthorised, adminPage, csv } = await import('./lib/admin.js');
const { listRsvps } = await import('./lib/store.js');

const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 3000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ics': 'text/calendar', '.json': 'application/json', '.txt': 'text/plain' };

const send = (res, status, body, type = 'application/json') => {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
};

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const p = decodeURIComponent(url.pathname);

    if (p === '/api/rsvp') {
      if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
      let raw = '';
      for await (const c of req) { raw += c; if (raw.length > 8192) return send(res, 413, { error: 'Too large' }); }
      let body;
      try { body = JSON.parse(raw || '{}'); } catch { return send(res, 400, { error: 'Invalid request.' }); }
      const ip = process.env.TRUST_PROXY === '1' ? String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() : req.socket.remoteAddress;
      const out = await handleRsvp(body, ip);
      return send(res, out.status, out.body);
    }

    if (p === '/admin' || p === '/admin/rsvps.csv') {
      if (!adminEnabled()) return send(res, 503, 'Admin is off: set ADMIN_PASSWORD in .env', 'text/plain');
      if (!isAuthorised(req.headers.authorization)) {
        res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="RSVP admin", charset="UTF-8"', 'Content-Type': 'text/plain' });
        return res.end('Authentication required.');
      }
      const rsvps = await listRsvps();
      if (p.endsWith('.csv')) {
        res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="rsvps.csv"' });
        return res.end(csv(rsvps));
      }
      return send(res, 200, adminPage(rsvps), 'text/html; charset=utf-8');
    }

    let file = path.normalize(path.join(DIST, p));
    if (!file.startsWith(DIST)) return send(res, 403, 'Forbidden', 'text/plain');
    try { if ((await fsp.stat(file)).isDirectory()) file = path.join(file, 'index.html'); } catch { return send(res, 404, 'Not found', 'text/plain'); }
    const stat = await fsp.stat(file).catch(() => null);
    if (!stat) return send(res, 404, 'Not found', 'text/plain');
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
    if (range) { // lets audio play on iPhones
      const start = Number(range[1] || 0);
      const end = range[2] ? Math.min(Number(range[2]), stat.size - 1) : stat.size - 1;
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${stat.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': stat.size, 'Accept-Ranges': 'bytes' });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    console.error(e);
    send(res, 500, { error: e.message });
  }
}).listen(PORT, () => console.log(`Invite running at http://localhost:${PORT}  (admin: /admin)`));

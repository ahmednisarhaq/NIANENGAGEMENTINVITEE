// Password check, dashboard page and CSV export for the family's RSVP view.
import crypto from 'node:crypto';
import content from '../public/content.js';

const ADMIN_USER = () => process.env.ADMIN_USER || 'family';
const ADMIN_PASSWORD = () => process.env.ADMIN_PASSWORD || '';

export function adminEnabled() { return Boolean(ADMIN_PASSWORD()); }

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// `header` is the request's Authorization header (HTTP Basic auth).
export function isAuthorised(header) {
  if (!adminEnabled()) return false;
  const [scheme, token] = String(header || '').split(' ');
  if (scheme !== 'Basic' || !token) return false;
  const decoded = Buffer.from(token, 'base64').toString('utf8');
  const i = decoded.indexOf(':');
  if (i < 0) return false;
  return safeEqual(decoded.slice(0, i), ADMIN_USER()) && safeEqual(decoded.slice(i + 1), ADMIN_PASSWORD());
}

const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = (iso) => new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function adminPage(rsvps) {
  const yes = rsvps.filter((r) => r.attending === 'yes');
  const t = { yes: yes.length, no: rsvps.length - yes.length, guests: yes.reduce((n, r) => n + (r.guests || 0), 0), all: rsvps.length };
  const rows = [...rsvps].reverse().map((r) => `
    <tr>
      <td data-l="Received">${h(fmtDate(r.createdAt))}</td>
      <td data-l="Name"><strong>${h(r.name)}</strong></td>
      <td data-l="Reply"><span class="pill ${r.attending === 'yes' ? 'yes' : 'no'}">${r.attending === 'yes' ? 'Joining' : 'Not joining'}</span></td>
      <td data-l="Guests">${r.attending === 'yes' ? h(r.guests) : '–'}</td>
    </tr>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>RSVPs · ${h(content.couple.shortNames)}</title>
<style>
:root{--pink:#F8D7E0;--rose:#E8A5B8;--text:#3A2830;--soft:#6A4F5A}
*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif;background:var(--pink);color:var(--text)}
header{padding:1.6rem 1.2rem .4rem;max-width:900px;margin:auto;display:flex;flex-wrap:wrap;gap:1rem;align-items:end;justify-content:space-between}
h1{font:500 1.7rem Georgia,serif;margin:0}.sub{color:var(--soft);margin:.2rem 0 0}
.btn{display:inline-block;background:var(--rose);color:var(--text);text-decoration:none;padding:.7rem 1.2rem;border-radius:999px;font-weight:600;font-size:.85rem}
.stats{max-width:900px;margin:1rem auto;padding:0 1.2rem;display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:.8rem}
.stat{background:#fff;border-radius:16px;padding:1rem 1.2rem;box-shadow:0 8px 20px -14px rgba(120,50,75,.5)}
.stat b{display:block;font:500 2.2rem Georgia,serif}.stat span{color:var(--soft);font-size:.8rem;text-transform:uppercase;letter-spacing:.12em}
.wrap{max-width:900px;margin:0 auto 3rem;padding:0 1.2rem}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 8px 20px -14px rgba(120,50,75,.5)}
th,td{padding:.75rem .9rem;text-align:left;border-bottom:1px solid #f3e1e7}
th{font-size:.72rem;text-transform:uppercase;letter-spacing:.12em;color:var(--soft);background:#fffafb}
.pill{display:inline-block;padding:.15rem .6rem;border-radius:999px;font-size:.78rem;white-space:nowrap}.pill.yes{background:#F4C2D0}.pill.no{background:#eee}
.empty{padding:2rem;text-align:center;background:#fff;border-radius:16px}
</style></head><body>
<header><div><h1>RSVPs · ${h(content.couple.shortNames)}</h1><p class="sub">${h(content.event.dateLabel)} · newest first · times in PKT</p></div>
<a class="btn" href="/admin/rsvps.csv">Export CSV</a></header>
<section class="stats">
  <div class="stat"><b>${t.yes}</b><span>Joining</span></div>
  <div class="stat"><b>${t.no}</b><span>Not joining</span></div>
  <div class="stat"><b>${t.guests}</b><span>Total guests</span></div>
  <div class="stat"><b>${t.all}</b><span>Replies</span></div>
</section>
<div class="wrap">${rsvps.length ? `<table><thead><tr><th>Received</th><th>Name</th><th>Reply</th><th>Guests</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="empty">No replies yet.</p>'}</div>
</body></html>`;
}

export function csv(rsvps) {
  const cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
  const lines = [['Received (PKT)', 'Name', 'Joining', 'Guests'].map(cell).join(',')];
  for (const r of rsvps) lines.push([fmtDate(r.createdAt), r.name, r.attending === 'yes' ? 'Yes' : 'No', r.attending === 'yes' ? r.guests : 0].map(cell).join(','));
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

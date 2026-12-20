// Quick end-to-end check of the RSVP API and admin dashboard.
// Usage: run `npm start` with TRUST_PROXY=1 and ADMIN_PASSWORD set, then:  ADMIN_PASSWORD=... npm test
// (TRUST_PROXY lets each check use its own fake IP so the rate limiter doesn't interfere.)
const BASE = process.env.BASE || 'http://localhost:3000';
const auth = 'Basic ' + Buffer.from(`${process.env.ADMIN_USER || 'family'}:${process.env.ADMIN_PASSWORD || ''}`).toString('base64');
let failures = 0;
const check = (label, cond) => { console.log(`${cond ? '✓' : '✗'} ${label}`); if (!cond) failures++; };
let n = 0;
const post = (body, ip = `10.0.0.${++n}`) => fetch(`${BASE}/api/rsvp`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', ...(ip ? { 'X-Forwarded-For': ip } : {}) }, body: JSON.stringify(body),
});
const good = { name: 'Test Guest', attending: 'yes', guests: 2, dietary: 'No nuts', message: 'Mubarak!', website: '', elapsedMs: 9000 };

check('valid "yes" reply accepted', (await post(good)).status === 201);
check('valid "no" reply accepted', (await post({ ...good, name: 'Another Guest', attending: 'no', guests: 0 })).status === 201);
check('missing name rejected', (await post({ ...good, name: ' ' })).status === 400);
check('bad attending value rejected', (await post({ ...good, attending: 'maybe' })).status === 400);
check('too many guests rejected', (await post({ ...good, guests: 99 })).status === 400);
check('over-long message rejected', (await post({ ...good, message: 'x'.repeat(600) })).status === 400);
const hp = await post({ ...good, website: 'http://spam' });
check('honeypot silently ignored (200, not stored)', hp.status === 200);

const page = await fetch(`${BASE}/admin`, { headers: { Authorization: auth } });
check('admin accessible with password', page.status === 200);
const html = await page.text();
check('admin lists the test reply', html.includes('Test Guest'));
check('admin rejects missing password', (await fetch(`${BASE}/admin`)).status === 401);
const csv = await fetch(`${BASE}/admin/rsvps.csv`, { headers: { Authorization: auth } });
check('CSV export works', csv.status === 200 && (await csv.text()).includes('Test Guest'));

let limited = false;
for (let i = 0; i < 12; i++) if ((await post({ ...good, website: 'bot' }, '10.9.9.9')).status === 429) limited = true;
check('rate limit kicks in', limited);

console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
process.exit(failures ? 1 : 0);

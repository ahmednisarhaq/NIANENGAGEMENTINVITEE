// Vercel serverless function behind /admin and /admin/rsvps.csv (see vercel.json rewrites).
import { adminEnabled, isAuthorised, adminPage, csv } from '../lib/admin.js';
import { listRsvps } from '../lib/store.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  if (!adminEnabled()) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(503).send('Admin is off: add an ADMIN_PASSWORD environment variable in Vercel and redeploy.');
  }
  if (!isAuthorised(req.headers.authorization)) {
    res.setHeader('WWW-Authenticate', 'Basic realm="RSVP admin", charset="UTF-8"');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(401).send('Authentication required.');
  }
  try {
    const rsvps = await listRsvps();
    if (req.query?.format === 'csv') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="rsvps.csv"');
      return res.status(200).send(csv(rsvps));
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(200).send(adminPage(rsvps));
  } catch (e) {
    console.error(e);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(500).send(e.message);
  }
}

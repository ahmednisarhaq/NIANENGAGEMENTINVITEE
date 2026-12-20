// Build step (Vercel runs this automatically; `npm run build` locally).
// Copies public/ to dist/, writes the calendar file and fills in the site address
// for the WhatsApp/Open Graph link preview.
import fs from 'node:fs';
import path from 'node:path';
import { buildIcs } from '../lib/ics.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const src = path.join(root, 'public');
const out = path.join(root, 'dist');

const siteUrl = (process.env.SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
  || (process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`)
  || 'http://localhost:3000').replace(/\/$/, '');

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true });
const indexPath = path.join(out, 'index.html');
fs.writeFileSync(indexPath, fs.readFileSync(indexPath, 'utf8').replaceAll('%SITE_URL%', siteUrl));
fs.writeFileSync(path.join(out, 'event.ics'), buildIcs());
console.log(`Built dist/ for ${siteUrl}`);

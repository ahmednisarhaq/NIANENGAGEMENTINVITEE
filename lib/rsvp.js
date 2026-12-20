// RSVP checks shared by the Vercel function (api/rsvp.js) and the local server (server.js).
import crypto from 'node:crypto';
import content from '../public/content.js';
import { addRsvp, rateLimited } from './store.js';

function clean(s, max) {
  if (s == null) return '';
  if (typeof s !== 'string') return null;
  const out = s.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').replace(/[ \t]+/g, ' ').trim();
  return out.length > max ? null : out;
}

export function validate(b) {
  const name = clean(b.name, 80);
  if (!name || name.length < 2) return { error: 'Please enter your full name (2–80 characters).' };
  if (b.attending !== 'yes' && b.attending !== 'no') return { error: 'Please choose whether you will be joining us.' };
  let guests = 0;
  if (b.attending === 'yes') {
    guests = Number(b.guests);
    if (!Number.isInteger(guests) || guests < 1 || guests > content.rsvp.maxGuests) {
      return { error: `Number of guests must be between 1 and ${content.rsvp.maxGuests}.` };
    }
  }
  const dietary = clean(b.dietary, 200);
  const message = clean(b.message, 500);
  if (dietary === null || message === null) return { error: 'One of the fields is too long.' };
  return { data: { name, attending: b.attending, guests, dietary, message } };
}

// Returns { status, body } for any incoming reply.
export async function handleRsvp(body, ip) {
  if (await rateLimited(ip || 'unknown')) {
    return { status: 429, body: { error: 'Too many replies from this connection. Please wait a few minutes.' } };
  }
  if (!body || typeof body !== 'object') return { status: 400, body: { error: 'Invalid request.' } };

  // Honeypot or impossibly fast submission: pretend it worked so bots learn nothing.
  if ((typeof body.website === 'string' && body.website.trim() !== '') || Number(body.elapsedMs) < 2500) {
    return { status: 200, body: { ok: true } };
  }

  const v = validate(body);
  if (v.error) return { status: 400, body: { error: v.error } };
  await addRsvp({ id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...v.data });
  return { status: 201, body: { ok: true } };
}

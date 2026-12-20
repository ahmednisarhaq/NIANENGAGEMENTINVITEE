// Builds the "Add to calendar" file from content.js.
import content from '../public/content.js';

export function buildIcs() {
  const stamp = (iso) => iso.replace(/[-:]/g, '').replace(/\.\d+/, '');
  const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ahmed & Neha//Engagement Invite//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:engagement-ahmed-neha-20270124@invite',
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(content.event.startUtc)}`,
    `DTEND:${stamp(content.event.endUtc)}`,
    `SUMMARY:${esc(`${content.couple.shortNames} – Engagement celebration`)}`,
    `LOCATION:${esc(content.venue.address)}`,
    `DESCRIPTION:${esc(`Guests to arrive at ${content.event.arrivalLabel}.\nDirections: ${content.venue.mapLink}`)}`,
    `URL:${content.venue.mapLink}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Engagement celebration tomorrow', 'TRIGGER:-P1D', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}

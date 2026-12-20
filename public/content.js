// ─────────────────────────────────────────────────────────────
//  ALL EVENT CONTENT LIVES HERE. Edit this one file to change
//  names, date, venue, schedule, FAQ or phone numbers.
//  (The server reads this file too, e.g. for the guest maximum.)
// ─────────────────────────────────────────────────────────────

const content = {
  couple: {
    first: 'Ahmed Nisar',
    second: 'Neha Imran',
    shortNames: 'Ahmed & Neha',
    monogram: 'A&N',
    heroFirst: 'Ahmed',   // names as shown large on the opening page
    heroSecond: 'Neha',
  },

  event: {
    title: 'Engagement celebration',
    inviteLine: 'With joy, we invite you to the engagement ceremony of',
    dateLabel: 'Sunday, 24 January 2027',
    arrivalLabel: '5:00 PM',
    // Countdown target, fixed in UTC so it is correct in every time zone.
    // 24 January 2027, 17:00 PKT (UTC+5) = 12:00 UTC.
    startUtc: '2027-01-24T12:00:00Z',
    // Calendar (.ics) end: 21:00 PKT = 16:00 UTC.
    endUtc: '2027-01-24T16:00:00Z',
    timeZoneLabel: 'Pakistan Standard Time',
  },

  venue: {
    name: 'Plot D208',
    address: 'Plot D208, Clifton Block 5, near Aunty Park, Karachi',
    addressLines: ['Plot D208, Clifton Block 5', 'near Aunty Park, Karachi'],
    mapLink: 'https://maps.app.goo.gl/Qviex1qQnGkLpGKw9',
    // Keyless Google Maps embed (no API key). If the pin is slightly off,
    // change this search text, e.g. to the house name or coordinates "24.81,67.03".
    mapEmbedQuery: 'Aunty Park, Clifton Block 5, Karachi',
    heroImage: {
      // Lightly painted version of the venue garden photo, sky removed
      base: 'assets/images/venue-garden-painted',
      alt: 'The venue garden: tables and cushioned chairs set with white roses, beneath trees hung with crystal chandeliers',
    },
  },

  schedule: [
    { time: '5:00 PM', title: 'Arrival and Photos' },
    { time: '6:00 PM', title: 'Sundowner' },
    { time: '6:45 PM', title: 'Ring Ceremony' },
    { time: '7:30 PM', title: 'Food and Refreshments' },
    { time: '9:00 PM', title: 'Close of the night' },
  ],

  faq: [
    {
      q: 'What is the dress code?',
      // TODO: confirm the dress-code wording with the family.
      a: 'Traditional or semi-formal Pakistani attire is welcome. Soft pastels and festive colours are encouraged, and we would love to see you in them.',
    },
    {
      q: 'Is there parking, and how do I find the venue?',
      a: 'Yes, valet parking will be available at the venue. Tap "Get directions" for the exact location near Aunty Park.',
    },
  ],

  rsvp: {
    maxGuests: 6, // highest "Number of guests attending" a guest can choose
    contacts: [
      { name: 'Imran Balagamwala', phone: '0300-9247918' },
      { name: 'Nisar Ul Haq', phone: '0300-3971358' },
      { name: 'Muntaha Nisar', phone: '0339-2757119' },
      // TODO: replace placeholder number for Shoaib Balagamwala.
      { name: 'Shoaib Balagamwala', phone: '0300-0000000', placeholder: true },
    ],
  },

  music: {
    // Swap this file for your own track (see README, "Replace the music").
    src: 'assets/music/invite-music.mp3',
    volume: 0.55,
  },
};

export default content;

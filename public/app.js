import content from './content.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
// Preview mode (static hosting with no RSVP server): set window.INVITE_PREVIEW = true.
const PREVIEW = window.INVITE_PREVIEW === true;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── Fill text from content.js ─────────────────────────────── */
const textMap = {
  first: content.couple.first,
  second: content.couple.second,
  shortNames: content.couple.shortNames,
  monogram: content.couple.monogram,
  inviteLine: content.event.inviteLine,
  heroFirst: content.couple.heroFirst,
  heroSecond: content.couple.heroSecond,
  dateLabel: content.event.dateLabel,
  arrivalLabel: content.event.arrivalLabel,
  addr1: content.venue.addressLines[0],
  addr2: content.venue.addressLines[1],
};
$$('[data-c]').forEach((el) => { el.textContent = textMap[el.dataset.c] ?? ''; });
$$('img[data-alt="heroAlt"]').forEach((img) => { img.alt = content.venue.heroImage.alt; });

$('#dir-btn').href = content.venue.mapLink;
const mapSrc = `https://maps.google.com/maps?q=${encodeURIComponent(content.venue.mapEmbedQuery)}&z=16&output=embed`;

// Schedule
$('#timeline').innerHTML = content.schedule.map((s, i) => `
  <li class="tl-item" style="--d:${(i * 0.12).toFixed(2)}s">
    <span class="tl-time">${esc(s.time)}</span>
    <span class="tl-title">${esc(s.title)}</span>
  </li>`).join('');

// FAQ
$('#faq-list').innerHTML = content.faq.map((f) => `
  <details class="qa">
    <summary><span>${esc(f.q)}</span><span class="pm" aria-hidden="true"></span></summary>
    <div class="answer"><p>${esc(f.a)}</p></div>
  </details>`).join('');

// Phone contacts (entries still marked `placeholder: true` are hidden from guests)
const phoneIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.6a1 1 0 0 1-.25 1z"/></svg>';
$('#contacts').innerHTML = content.rsvp.contacts.filter((c) => !c.placeholder).map((c) => `
  <li><a href="tel:${toIntl(c.phone)}" aria-label="Call ${esc(c.name)} on ${esc(c.phone)}">
    <span class="c-name">${esc(c.name)}</span>
    <span class="c-num">${phoneIcon}${esc(c.phone)}</span>
  </a></li>`).join('');


/* ── Hanging florals and fairy lights (drawn, not photos) ──── */
function rand(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }
function garland(el, count, seed, maxLen) {
  const r = rand(seed);
  const strands = Array.from({ length: count }, (_, i) => {
    const x = ((i + 0.5) / count) * 100 + (r() - 0.5) * (60 / count);
    const len = maxLen * (0.35 + r() * 0.65);
    const blooms = Array.from({ length: Math.round(len / 13) }, (_, k) => {
      const y = 8 + k * 13 + r() * 4;
      const big = k === Math.round(len / 13) - 1;
      const c = r() < 0.55 ? 'var(--rose-accent)' : (r() < 0.6 ? '#FFFFFF' : 'var(--baby-pink-mid)');
      return `<circle cx="${(r() - 0.5) * 5}" cy="${y}" r="${big ? 5 : 2.6 + r() * 2}" fill="${c}" stroke="rgba(168,86,111,.35)" stroke-width=".6"/>` +
        (r() < 0.4 ? `<path d="M0 ${y} q${r() < 0.5 ? '-' : ''}7 -3 9 2" fill="none" stroke="var(--gold)" stroke-width=".8"/>` : '');
    }).join('');
    return `<g transform="translate(${x * 4} 0)"><path d="M0 0V${len}" stroke="var(--gold)" stroke-width=".7" opacity=".7"/>${blooms}</g>`;
  }).join('');
  el.innerHTML = `<svg viewBox="0 0 400 ${maxLen + 20}" preserveAspectRatio="xMidYMin slice">${strands}</svg>`;
}
function fairyLights(el, count, seed, maxLen) {
  const r = rand(seed);
  const strands = Array.from({ length: count }, (_, i) => {
    const x = ((i + 0.5) / count) * 400;
    const len = maxLen * (0.45 + r() * 0.55);
    const dots = Array.from({ length: Math.round(len / 9) }, (_, k) =>
      `<circle cx="${x}" cy="${6 + k * 9}" r="${1 + r() * 0.9}" style="animation-delay:${(r() * 3).toFixed(2)}s"/>`).join('');
    return `<path d="M${x} 0V${len}" stroke="var(--gold)" stroke-width=".5" opacity=".55"/>${dots}`;
  }).join('');
  el.innerHTML = `<svg viewBox="0 0 400 ${maxLen + 10}" preserveAspectRatio="xMidYMin slice"><g class="twinkle">${strands}</g></svg>`;
}
garland($('#hero-garland'), 14, 7, 130);
garland($('#closing-garland'), 12, 23, 110);

function esc(s) { return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }
function toIntl(p) { const d = p.replace(/\D/g, ''); return d.startsWith('0') ? `+92${d.slice(1)}` : `+${d}`; }

/* ── Lazy images (data-src / data-srcset) ──────────────────── */
function loadImg(pic) {
  $$('source[data-srcset]', pic).forEach((s) => { s.srcset = s.dataset.srcset; s.removeAttribute('data-srcset'); });
  $$('img[data-src]', pic).forEach((i) => { i.src = i.dataset.src; i.removeAttribute('data-src'); });
}
const pics = $$('picture');
const heroPic = $('.scene-pic');
const imgObserver = 'IntersectionObserver' in window
  ? new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { loadImg(e.target); imgObserver.unobserve(e.target); }
    }), { rootMargin: '700px 0px' })
  : null;
// Only the envelope is needed up front; everything else loads once the page has settled.
window.addEventListener('load', () => {
  loadImg(heroPic);
  pics.filter((p) => p !== heroPic).forEach((p) => (imgObserver ? imgObserver.observe(p) : loadImg(p)));
});

/* ── Music ─────────────────────────────────────────────────── */
const audio = $('#bg-music');
const musicBtn = $('#music-btn');
audio.src = content.music.src;
audio.volume = content.music.volume;
function setMusicUI(on) {
  musicBtn.setAttribute('aria-pressed', String(on));
  musicBtn.setAttribute('aria-label', on ? 'Mute music' : 'Play music');
}
function playMusic() {
  return audio.play().then(() => setMusicUI(true)).catch(() => setMusicUI(false));
}
musicBtn.addEventListener('click', () => {
  if (audio.paused) playMusic();
  else { audio.pause(); setMusicUI(false); }
});
audio.addEventListener('error', () => { musicBtn.hidden = true; });
// Pause when the guest switches away (e.g. back to WhatsApp), resume on return if it was playing.
let resumeOnShow = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { resumeOnShow = !audio.paused; audio.pause(); }
  else if (resumeOnShow) playMusic();
});

/* ── Envelope (opens, and can be closed again from the ending) ── */
const envelope = $('#envelope');
const main = $('#invite');
const openBtn = $('#open-btn');
let opened = false;
let firstOpenDone = false;

function openInvite() {
  if (opened) return;
  opened = true;
  musicBtn.hidden = false;
  playMusic(); // the tap is the user gesture that lets browsers start audio
  document.body.classList.add('is-opening');
  main.removeAttribute('aria-hidden');
  startPetals();
  const total = reduceMotion ? 650 : 3000;
  setTimeout(() => {
    document.body.classList.remove('is-sealed', 'is-opening');
    document.body.classList.add('is-opened');
    envelope.hidden = true;
    if (!firstOpenDone) {
      firstOpenDone = true;
      if (PREVIEW) $('.map-frame').innerHTML = `<a class="map-fallback" href="${content.venue.mapLink}" target="_blank" rel="noopener">Open the map in Google Maps</a>`;
      else $('#map').src = mapSrc;
      startReveals();
    }
    $('.names').setAttribute('tabindex', '-1');
    $('.names').focus({ preventScroll: true });
  }, total);
  // reveal the hero a little before the envelope has fully faded
  setTimeout(() => $$('.hero .reveal').forEach((el) => el.classList.add('in')), reduceMotion ? 300 : 2300);
}

function resealInvite() {
  if (!opened) return;
  const body = document.body;
  // 1. put the envelope back in its "open" pose, invisibly, without animating
  envelope.hidden = false;
  body.classList.add('no-anim', 'is-opening', 'is-resealing');
  body.classList.remove('is-opened');
  void envelope.offsetWidth;
  // 2. fade it in, slide the card back, close the flap, press the seal back on
  requestAnimationFrame(() => {
    body.classList.remove('no-anim', 'is-opening');
    body.classList.add('is-sealed');
  });
  audio.pause();
  setTimeout(() => window.scrollTo({ top: 0, behavior: 'instant' }), reduceMotion ? 50 : 750);
  setTimeout(() => {
    body.classList.remove('is-resealing');
    $$('.hero .reveal').forEach((el) => el.classList.remove('in'));
    main.setAttribute('aria-hidden', 'true');
    stopPetals();
    audio.currentTime = 0;
    musicBtn.hidden = true;
    opened = false;
    openBtn.focus({ preventScroll: true });
  }, reduceMotion ? 700 : 2400);
}

openBtn.addEventListener('click', openInvite);
envelope.addEventListener('click', (e) => { if (!openBtn.contains(e.target)) openInvite(); });
document.addEventListener('keydown', (e) => {
  if (!opened && (e.key === 'Enter' || e.key === ' ') && document.activeElement !== openBtn) { e.preventDefault(); openInvite(); }
});
$('#reseal-btn').addEventListener('click', resealInvite);
openBtn.focus({ preventScroll: true });

/* ── Scroll reveals + parallax ─────────────────────────────── */
function startReveals() {
  const targets = [...$$('.reveal'), ...$$('.tl-item'), $('.venue-scene')];
  if (!('IntersectionObserver' in window)) { targets.forEach((t) => t.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  targets.forEach((t) => io.observe(t));

  if (reduceMotion) return;
  const heroImg = $('#hero-garland');
  const rsvpImg = $('.rsvp-bg img');
  const rsvp = $('#rsvp');
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      if (y < window.innerHeight * 1.2) heroImg.style.transform = `translate3d(0, ${(y * 0.25).toFixed(1)}px, 0)`;
      const r = rsvp.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) rsvpImg.style.transform = `translate3d(0, ${(r.top * 0.08).toFixed(1)}px, 0) scale(1.08)`;
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ── Falling pink & white petals ───────────────────────────── */
const petalCanvas = $('#petals');
const pctx = petalCanvas.getContext('2d');
const PETAL_COLOURS = ['#F4C2D0', '#E8A5B8', '#FFFFFF', '#F8D7E0', '#EFB0C3', '#FFFFFF'];
let petals = [];
let petalRaf = 0;
let petalsOn = false;
let lastT = 0;
function sizePetalCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  petalCanvas.width = innerWidth * dpr;
  petalCanvas.height = innerHeight * dpr;
  pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function newPetal(anyY) {
  const blossom = Math.random() < 0.22;
  return {
    x: Math.random() * innerWidth,
    y: anyY ? Math.random() * innerHeight : -30 - Math.random() * 80,
    s: blossom ? 6 + Math.random() * 3 : 6 + Math.random() * 6,  // size
    vy: 28 + Math.random() * 34,                                  // fall speed, px/s
    sway: 18 + Math.random() * 26, swayF: 0.5 + Math.random() * 0.7, ph: Math.random() * 6.28,
    rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 1.6,
    flipF: 0.8 + Math.random() * 1.4,
    c: PETAL_COLOURS[(Math.random() * PETAL_COLOURS.length) | 0],
    blossom,
  };
}
function drawPetalShape(s) {
  pctx.beginPath();
  pctx.moveTo(0, -s);
  pctx.bezierCurveTo(s * 0.95, -s * 0.55, s * 0.7, s * 0.75, 0, s);
  pctx.bezierCurveTo(-s * 0.7, s * 0.75, -s * 0.95, -s * 0.55, 0, -s);
}
function drawPetal(p, t) {
  pctx.save();
  pctx.translate(p.x + Math.sin(t * p.swayF + p.ph) * p.sway, p.y);
  pctx.rotate(p.rot);
  pctx.globalAlpha = 0.92;
  if (p.blossom) {
    for (let i = 0; i < 5; i++) {
      pctx.save();
      pctx.rotate((i * Math.PI * 2) / 5);
      pctx.translate(0, -p.s * 0.55);
      drawPetalShape(p.s * 0.5);
      pctx.fillStyle = p.c; pctx.fill();
      pctx.strokeStyle = 'rgba(168,86,111,.35)'; pctx.lineWidth = 0.6; pctx.stroke();
      pctx.restore();
    }
    pctx.beginPath(); pctx.arc(0, 0, p.s * 0.2, 0, 6.28); pctx.fillStyle = '#E2C07E'; pctx.fill();
  } else {
    pctx.scale(Math.max(0.15, Math.abs(Math.cos(t * p.flipF + p.ph))), 1); // gentle 3D tumble
    drawPetalShape(p.s);
    const g = pctx.createLinearGradient(0, -p.s, 0, p.s);
    g.addColorStop(0, p.c); g.addColorStop(1, p.c === '#FFFFFF' ? '#F6DCE4' : '#E59AB0');
    pctx.fillStyle = g; pctx.fill();
    pctx.strokeStyle = 'rgba(168,86,111,.28)'; pctx.lineWidth = 0.6; pctx.stroke();
    pctx.beginPath(); pctx.moveTo(0, -p.s * 0.6); pctx.quadraticCurveTo(p.s * 0.12, 0, 0, p.s * 0.7);
    pctx.strokeStyle = 'rgba(168,86,111,.22)'; pctx.stroke();
  }
  pctx.restore();
}
function petalFrame(now) {
  const t = now / 1000;
  const dt = Math.min(0.05, lastT ? t - lastT : 0.016);
  lastT = t;
  pctx.clearRect(0, 0, innerWidth, innerHeight);
  for (const p of petals) {
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    if (p.y > innerHeight + 30) Object.assign(p, newPetal(false));
    drawPetal(p, t);
  }
  petalRaf = requestAnimationFrame(petalFrame);
}
function startPetals() {
  if (reduceMotion || petalsOn) return;
  petalsOn = true;
  sizePetalCanvas();
  const n = innerWidth < 600 ? 18 : 30;
  petals = Array.from({ length: n }, () => newPetal(false));
  petals.forEach((p, i) => { p.y -= i * 40; }); // let them arrive in a gentle stream
  petalCanvas.classList.add('on');
  lastT = 0;
  petalRaf = requestAnimationFrame(petalFrame);
}
function stopPetals() {
  petalsOn = false;
  cancelAnimationFrame(petalRaf);
  petalCanvas.classList.remove('on');
  pctx.clearRect(0, 0, innerWidth, innerHeight);
}
window.addEventListener('resize', () => { if (petalsOn) sizePetalCanvas(); });

/* ── A Sky Full of Stars ───────────────────────────────────── */
(() => {
  const cv = $('#stars');
  const ctx = cv.getContext('2d');
  const sky = $('#sky');
  let stars = []; let w = 0; let h = 0; let raf = 0; let visible = false; let shoot = null; let nextShoot = 2;
  // a small heart-shaped constellation, in fractions of the sky's size
  const heart = [[.5, .34], [.42, .26], [.34, .28], [.31, .37], [.37, .47], [.5, .58], [.63, .47], [.69, .37], [.66, .28], [.58, .26]];
  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = sky.clientWidth; h = sky.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round((w * h) / 2600);
    stars = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h * 0.88, r: Math.random() < 0.12 ? 1.4 + Math.random() : 0.4 + Math.random() * 0.8,
      ph: Math.random() * 6.28, f: 0.6 + Math.random() * 1.8, gold: Math.random() < 0.18,
    }));
  }
  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    for (const s of stars) {
      const a = reduceMotion ? 0.8 : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.f + s.ph));
      ctx.globalAlpha = a;
      ctx.fillStyle = s.gold ? '#F3DDA8' : '#FFFFFF';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.28); ctx.fill();
      if (s.r > 1.4) { ctx.globalAlpha = a * 0.25; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 3, 0, 6.28); ctx.fill(); }
    }
    // constellation
    const cx = Math.min(w, 560); const ox = (w - cx) / 2; const cy = Math.min(h * 0.5, 300);
    const pts = heart.map(([px, py]) => [ox + px * cx, py * cy + h * 0.02]);
    ctx.globalAlpha = 0.35; ctx.strokeStyle = '#F3DDA8'; ctx.lineWidth = 0.7;
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke();
    pts.forEach(([x, y], i) => {
      ctx.globalAlpha = reduceMotion ? 0.9 : 0.6 + 0.4 * Math.sin(t * 1.3 + i);
      ctx.fillStyle = '#FFF6E0'; ctx.beginPath(); ctx.arc(x, y, 1.7, 0, 6.28); ctx.fill();
    });
    // occasional shooting star
    if (!reduceMotion) {
      if (!shoot && t > nextShoot) shoot = { x: w * (0.2 + Math.random() * 0.6), y: h * (0.05 + Math.random() * 0.25), t0: t };
      if (shoot) {
        const k = (t - shoot.t0) / 0.9;
        if (k >= 1) { shoot = null; nextShoot = t + 3 + Math.random() * 4; } else {
          const x = shoot.x + k * 160; const y = shoot.y + k * 70;
          const g = ctx.createLinearGradient(x - 70, y - 31, x, y);
          g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,248,230,.9)');
          ctx.globalAlpha = 1 - k; ctx.strokeStyle = g; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(x - 70, y - 31); ctx.lineTo(x, y); ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  function loop(now) { draw(now / 1000); if (visible && !reduceMotion) raf = requestAnimationFrame(loop); }
  size();
  draw(0);
  new ResizeObserver(() => { size(); draw(performance.now() / 1000); }).observe(sky);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(loop);
    }).observe(sky);
  }
})();

/* ── Countdown (fixed UTC target → correct in every time zone) ─ */
const target = Date.parse(content.event.startUtc);
const units = { d: $('[data-unit="d"]'), h: $('[data-unit="h"]'), m: $('[data-unit="m"]'), s: $('[data-unit="s"]') };
const pad = (n) => String(n).padStart(2, '0');
let cdTimer;
function tick() {
  const diff = target - Date.now();
  if (diff <= 0) {
    clearInterval(cdTimer);
    $('#cd-grid').hidden = true;
    const done = $('#cd-done');
    done.hidden = false;
    done.classList.add('in');
    return;
  }
  const s = Math.floor(diff / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  units.d.textContent = d;
  units.h.textContent = pad(h);
  units.m.textContent = pad(m);
  units.s.textContent = pad(s % 60);
  $('#cd-sr').textContent = `${d} days, ${h} hours and ${m} minutes to go`;
}
tick();
cdTimer = setInterval(tick, 1000);

/* ── FAQ: smooth open/close ────────────────────────────────── */
$$('.qa').forEach((d) => {
  const sum = $('summary', d);
  const body = $('.answer', d);
  sum.addEventListener('click', (e) => {
    if (reduceMotion || !body.animate) return;
    e.preventDefault();
    if (d.open) {
      const a = body.animate([{ height: `${body.offsetHeight}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 320, easing: 'ease' });
      a.onfinish = () => { d.open = false; };
    } else {
      d.open = true;
      body.animate([{ height: '0px', opacity: 0 }, { height: `${body.offsetHeight}px`, opacity: 1 }], { duration: 380, easing: 'ease' });
    }
  });
});

/* ── RSVP ──────────────────────────────────────────────────── */
const form = $('#rsvp-form');
const guestsField = $('#guests-field');
const statusEl = $('#form-status');
const submitBtn = $('#rsvp-submit');
const startedAt = Date.now();

form.addEventListener('change', (e) => {
  if (e.target.name === 'attending') {
    guestsField.hidden = e.target.value !== 'yes';
    setErr('attending', '');
  }
});
form.name.addEventListener('input', () => setErr('name', ''));

// Guest stepper (1 … maxGuests)
let guestCount = 1;
function setGuests(n) {
  guestCount = Math.max(1, Math.min(content.rsvp.maxGuests, n));
  $('#g-count').textContent = guestCount;
  $('#f-guests').value = guestCount;
  $('#g-minus').disabled = guestCount <= 1;
  $('#g-plus').disabled = guestCount >= content.rsvp.maxGuests;
}
$('#g-minus').addEventListener('click', () => setGuests(guestCount - 1));
$('#g-plus').addEventListener('click', () => setGuests(guestCount + 1));
setGuests(1);

function setErr(field, msg) {
  const el = $(`#err-${field}`);
  if (el) el.textContent = msg;
  if (field === 'name') form.name.setAttribute('aria-invalid', msg ? 'true' : 'false');
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = form.name.value.trim();
  const attending = form.attending.value;
  let ok = true;
  if (name.length < 2) { setErr('name', 'Please enter your full name.'); ok = false; }
  if (!attending) { setErr('attending', 'Please let us know if you can join.'); ok = false; }
  if (!ok) { (name.length < 2 ? form.name : $('input[name=attending]')).focus(); return; }

  const payload = {
    name,
    attending,
    guests: attending === 'yes' ? guestCount : 0,
    dietary: '',
    message: '',
    website: form.website.value, // honeypot
    elapsedMs: Date.now() - startedAt,
  };

  submitBtn.disabled = true;
  submitBtn.textContent = 'Sending…';
  statusEl.textContent = '';
  statusEl.classList.remove('is-error');
  if (PREVIEW) {
    showThanks(attending, name);
    $('#thanks-text').textContent += ' (Preview: replies are saved once the invite runs on its own server.)';
    submitBtn.disabled = false; submitBtn.textContent = 'Send my reply';
    return;
  }
  try {
    const res = await fetch('api/rsvp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');
    showThanks(attending, name);
  } catch (err) {
    statusEl.textContent = `${err.message && err.message !== 'Failed to fetch' ? err.message : 'We could not send your reply.'} Please try again, or call one of the numbers below.`;
    statusEl.classList.add('is-error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Send my reply';
  }
});

function showThanks(attending, name) {
  const first = name.split(/\s+/)[0];
  $('#thanks-title').textContent = attending === 'yes' ? 'Thank you!' : 'You will be missed';
  $('#thanks-text').textContent = attending === 'yes'
    ? `${first}, we are so happy you will be celebrating with us. See you on 24 January!`
    : `Thank you for letting us know, ${first}. You will be in our hearts on the day.`;
  form.hidden = true;
  const t = $('#thanks');
  t.hidden = false;
  t.focus();
}
$('#rsvp-again').addEventListener('click', () => {
  form.reset();
  setGuests(1);
  guestsField.hidden = true;
  $('#thanks').hidden = true;
  form.hidden = false;
  form.name.focus();
});

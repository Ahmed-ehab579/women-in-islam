// The contact form: one question at a time. Works without the 3D story.
const VIDEO = '';      // e.g. 'assets/video/contact.mp4'. Empty: the still photo.

import { t, here } from './words.js';
import { SEND_URL, SEND_KEY } from './send.js';
const sheet = document.getElementById('contact'), flow = sheet.querySelector('.c-left'), count = sheet.querySelector('.c-count');
const steps = [...sheet.querySelectorAll('.c-step')];
const answers = {};
let step = 0, busy = false;

const rules = {
  name: v => v ? '' : t('Please tell us your name.'),
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : t('Please enter a full email address.'),
  message: v => v ? '' : t('Please write a short message.'),
};

steps.forEach((el, i) => { el.inert = i !== 0; });
flow.dataset.step = 0; count.textContent = '01/03';

/* no address for the messages yet (js/send.js): the form is open, and the last screen says plainly that nothing was sent, and lets the reader keep the words */
const done = sheet.querySelector('.done');
if (!SEND_KEY) {
  done.classList.add('c-beta'); done.querySelector('.tick').remove(); done.querySelector('.c-again').remove();
  done.querySelector('.c-q').textContent = t('We can’t receive messages yet.');
  const row = document.createElement('div'); row.className = 'c-actions'; row.dataset.rise = ''; row.style.setProperty('--d', '210ms');
  row.innerHTML = '<button class="c-btn" type="button" aria-live="polite"></button><a class="c-again"></a>'; done.append(row);
  const copy = row.firstChild, read = row.lastChild; copy.textContent = t('Copy my message'); read.textContent = t('Start reading'); read.href = here + 'read/chapter-introduction.html';
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(answers.message); }
    catch { const f = sheet.querySelector('textarea').cloneNode(); f.removeAttribute('id'); f.value = answers.message; f.style.cssText = 'position:fixed;opacity:0'; document.body.append(f); f.select(); const ok = document.execCommand('copy'); f.remove(); if (!ok) return; }      // a page without https
    copy.textContent = t('Message copied'); setTimeout(() => { copy.textContent = t('Copy my message'); }, 2500);
  };
}

function show(next) {
  const from = steps[step], to = steps[next];
  if (from === to) return;
  from.classList.remove('is-on'); from.classList.add('is-out'); from.inert = true;
  to.classList.remove('is-out'); to.classList.add('is-on'); to.inert = false;
  setTimeout(() => from.classList.remove('is-out'), 400);
  step = next; flow.dataset.step = next; count.textContent = '0' + Math.min(next + 1, 3) + '/03';
  // carry on typing on a computer; on a phone the keyboard waits for a tap
  if (matchMedia('(pointer: fine)').matches) setTimeout(() => (to.querySelector('input, textarea') || to.querySelector('.c-q')).focus({ preventScroll: true }), 260);
}

function complain(field, text) {
  const wrap = field.closest('.field');
  field.setAttribute('aria-invalid', String(!!text));
  wrap.querySelector('.err').textContent = text;
  if (text) { wrap.classList.remove('shake'); void wrap.offsetWidth; wrap.classList.add('shake'); field.focus({ preventScroll: true }); }
}

async function advance() {
  const form = steps[step], field = form.querySelector('input, textarea');
  if (busy || !field) return;
  const value = field.value.trim(), problem = rules[field.name](value);
  complain(field, problem);
  if (problem) return;
  answers[field.name] = value;
  if (field.name === 'name') sheet.querySelectorAll('[data-name]').forEach(n => { n.textContent = value.split(/\s+/)[0]; });
  if (step === 2 && !SEND_KEY) done.querySelector('.c-note').textContent = t('Thank you, {name}. This website is still in beta, so your message was not sent or saved. Please copy it and try again soon.', { name: answers.name.split(/\s+/)[0] });
  if (step === 2 && SEND_KEY) {
    const button = form.querySelector('.c-btn');
    busy = true; button.disabled = true; button.textContent = t('Sending…');
    try {
      const stop = new AbortController(), late = setTimeout(() => stop.abort(), 20000);
      try {
        const reply = await fetch(SEND_URL, {
          method: 'POST', signal: stop.signal,
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ access_key: SEND_KEY, subject: 'Women in Islam website: message from ' + answers.name, from_name: 'Women in Islam website', ...answers, language: document.documentElement.lang || 'en' }),
        });
        if (!reply.ok || !(await reply.json()).success) throw new Error(reply.status);
      } finally { clearTimeout(late); }
    } catch {
      complain(field, t('It could not be sent. Please try again.')); return;
    } finally { busy = false; button.disabled = false; button.textContent = t('Send'); }
  }
  show(step + 1);
}

steps.forEach(form => {
  form.addEventListener('submit', e => { e.preventDefault(); advance(); });
  form.querySelector('input, textarea')?.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') complain(e.target, ''); });
});
sheet.querySelector('textarea')?.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); advance(); }
});
sheet.querySelectorAll('.c-back').forEach(b => b.addEventListener('click', () => show(step - 1)));
sheet.querySelector('button.c-again')?.addEventListener('click', () => { sheet.querySelector('textarea').value = ''; show(0); });

/* the photo becomes a short silent loop once there is a video file */
if (VIDEO && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const photo = sheet.querySelector('.c-photo img'), video = document.createElement('video');
  Object.assign(video, { src: VIDEO, poster: photo.src, muted: true, loop: true, playsInline: true, preload: 'metadata' });
  video.setAttribute('aria-label', photo.alt);
  video.addEventListener('loadeddata', () => photo.replaceWith(video), { once: true });
  new MutationObserver(() => sheet.classList.contains('is-in') ? video.play().catch(() => {}) : video.pause())
    .observe(sheet, { attributes: true, attributeFilter: ['class'] });
  video.load();
}

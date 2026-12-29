// The contact form: one question at a time. Works without the 3D story.
const SEND_URL = '';   // where messages are posted as JSON. Empty: nothing is sent yet.
const VIDEO = '';      // e.g. 'assets/video/contact.mp4'. Empty: the still photo.

import { t } from './words.js';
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
  if (step === 2 && SEND_URL) {
    const button = form.querySelector('.c-btn');
    busy = true; button.disabled = true; button.textContent = t('Sending…');
    try {
      const reply = await fetch(SEND_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(answers) });
      if (!reply.ok) throw new Error(reply.status);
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
sheet.querySelector('textarea').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); advance(); }
});
sheet.querySelectorAll('.c-back').forEach(b => b.addEventListener('click', () => show(step - 1)));
sheet.querySelector('.c-again').addEventListener('click', () => { sheet.querySelector('textarea').value = ''; show(0); });
document.querySelectorAll('[data-social]').forEach(a => a.addEventListener('click', e => e.preventDefault()));   // no accounts given yet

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

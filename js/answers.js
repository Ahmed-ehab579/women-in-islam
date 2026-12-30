/* A short answer for every question on the homepage. A mouse: the card opens with its corner under the pointer, and a click keeps it open.
   A finger (phone): the same card in the middle of the screen. The words are in answers-<lang>.js, made by read-build/answers.py. */
import { lang, here, site } from './words.js';

export function initAnswers({ CHAPTERS, isPhone, onToggle }) {
  const items = [...document.querySelectorAll('[data-q]')], list = items[0].closest('section'), stage = document.getElementById('stage');
  let words = null, asked = -1, pinned = false, timer = 0, px = 0, py = 0, from = null;
  const scrim = document.createElement('div'); scrim.className = 'an-scrim';
  const card = document.createElement('section'); card.className = 'an-card'; card.id = 'an-card'; card.tabIndex = -1; card.inert = true; card.setAttribute('role', 'dialog');
  card.innerHTML = `<button type="button" class="an-x"><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
    <div class="an-pic"><img alt="" decoding="async"></div><p class="an-ch"></p><h3></h3><p class="an-b"></p>
    <a class="an-go"><span></span><svg width="14" height="9" viewBox="0 0 14 9" aria-hidden="true"><path fill="currentColor" d="M0 5.1V3.72H11.13L8.26.85L9.11 0L13.52 4.41L9.11 8.83L8.26 7.98L11.14 5.1H0Z"/></svg></a>`;
  stage.append(scrim, card);
  const $ = s => card.querySelector(s), img = $('img');
  const load = () => words ||= import(`./answers-${lang}.js`).then(m => { $('.an-go span').textContent = m.default.more; $('.an-x').setAttribute('aria-label', m.default.close); return m.default; }).catch(() => { words = null; });
  const pic = c => `${site}read/art/${c}-small.webp`;

  /* the top left corner is under the pointer. Near the right or the lower edge of the screen the card opens to the other side, and another corner is there */
  function place() {
    const s = Math.min(1.3, Math.max(.85, parseFloat(getComputedStyle(stage).getPropertyValue('--s')) || 1)), gap = 12, room = Math.max(innerHeight - gap - py - 2, py - 2 - gap);
    // 278px wide as in Figma. In the middle of a low screen it has no room above or below the pointer: a little wider may be enough to keep its corner there,
    // if not it keeps its own width and stands beside the pointer
    let wide = 278; card.style.cssText = `--w:${wide}px`;
    while (wide < 334 && card.offsetHeight * s > room) card.style.setProperty('--w', (wide += 8) + 'px');
    if (card.offsetHeight * s > room) card.style.setProperty('--w', (wide = 278) + 'px');
    const w = card.offsetWidth * s, h = card.offsetHeight * s;
    const left = px + 2 + w > innerWidth - gap, up = py + 2 + h > innerHeight - gap && py - 2 - h >= gap;
    const x = left ? Math.max(gap, px - 2 - w) : px + 2, y = up ? py - 2 - h : Math.max(gap, Math.min(py + 2, innerHeight - gap - h));
    // it is scaled from the corner at the pointer, so that corner's own place is what is set
    card.style.cssText = `--w:${wide}px;left:${(left ? x + w - card.offsetWidth : x).toFixed(1)}px;top:${(up ? y + h - card.offsetHeight : y).toFixed(1)}px;scale:${s.toFixed(3)};--ox:${left ? '100%' : '0%'};--oy:${up ? '100%' : '0%'}`;
  }
  async function open(i, pin) {
    clearTimeout(timer);
    const w = await load(); if (!w || !items[i].classList.contains('is-on')) return;
    const phone = isPhone(), a = w.list[i];
    if (asked !== i) {
      if (asked >= 0) items[asked].classList.remove('asked');
      card.classList.remove('on'); asked = i;
      img.src = pic(a.c); $('.an-ch').textContent = `${String(a.c).padStart(2, '0')}  ${CHAPTERS[a.c - 1].t}`; $('h3').textContent = a.a; $('.an-b').textContent = a.b;
      $('.an-go').href = `${here}read/${CHAPTERS[a.c - 1].p}`; card.setAttribute('aria-label', items[i].querySelector('.sr')?.textContent || a.a);
      card.classList.toggle('sheet', phone); card.style.cssText = ''; if (!phone) place();
      card.offsetWidth;                                            // it grows from its corner each time
    }
    pinned = pin || pinned; items[i].classList.add('asked'); list.classList.add('asking'); buttons[i].setAttribute('aria-expanded', 'true');
    buttons.forEach((b, n) => { if (n !== i) b.setAttribute('aria-expanded', 'false'); });
    card.inert = false; card.classList.toggle('pin', pinned); card.classList.add('on');
    if (phone) { scrim.classList.add('on'); onToggle(true); }
    if (pin) { from = buttons[i]; card.focus({ preventScroll: true }); }
  }
  function close(back) {
    clearTimeout(timer); if (asked < 0) return;
    items[asked].classList.remove('asked'); buttons[asked].setAttribute('aria-expanded', 'false'); list.classList.remove('asking');
    if (card.classList.contains('sheet')) onToggle(false);
    asked = -1; pinned = false; card.classList.remove('on', 'pin'); card.inert = true; scrim.classList.remove('on');
    if (back && from) from.focus({ preventScroll: true }); from = null;
  }
  const later = () => { clearTimeout(timer); if (!pinned) timer = setTimeout(close, 260); };   // time enough to reach the card

  const buttons = items.map((li, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'an-q'; b.setAttribute('aria-label', li.querySelector('.sr')?.textContent || li.textContent);
    b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'an-card'); li.querySelector('.sr')?.setAttribute('aria-hidden', 'true'); li.append(b);
    const at = e => { px = e.clientX; py = e.clientY; };
    b.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse' || isPhone()) return; at(e); clearTimeout(timer); if (pinned || asked === i) return; load(); timer = setTimeout(() => open(i), 140); });
    b.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && asked !== i) at(e); });
    b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !isPhone()) later(); });
    b.addEventListener('click', e => {
      if (asked === i && pinned) return close(true);
      if (e.detail) { if (asked !== i) at(e); } else { const r = li.getBoundingClientRect(); px = r.left; py = r.bottom; }          // from the keyboard: under the question
      open(i, true);
    });
    return b;
  });
  card.addEventListener('pointerenter', () => clearTimeout(timer));
  card.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !card.classList.contains('sheet')) later(); });
  $('.an-x').addEventListener('click', () => close(true)); scrim.addEventListener('click', () => close(true));
  addEventListener('pointerdown', e => { if (asked >= 0 && !card.classList.contains('sheet') && !e.target.closest('.an-card, .an-q')) close(); });
  addEventListener('keydown', e => { if (asked >= 0 && e.key === 'Escape') { e.stopImmediatePropagation(); close(true); } }, true);
  addEventListener('wheel', () => { if (!card.classList.contains('sheet')) close(); }, { passive: true, capture: true });
  addEventListener('resize', () => close());
  // the questions have come: their answers and pictures are fetched quietly. They leave: so does the card
  let ready = false;
  new MutationObserver(() => {
    if (!items[0].classList.contains('is-on')) return close();
    if (!ready) { ready = true; setTimeout(() => load()?.then(w => w?.list.forEach(a => { new Image().src = pic(a.c); })), 900); }
  }).observe(items[0], { attributes: true, attributeFilter: ['class'] });
}

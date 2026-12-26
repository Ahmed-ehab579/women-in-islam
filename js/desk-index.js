/* Desktop Index: a panel under the header (Figma 743:7702). Phones have their own, js/phone-menu.js. */
export function initDeskIndex({ CHAPTERS, THEMES, current, openChapter, onToggle }) {
  const root = document.getElementById('dindex'), btn = document.getElementById('dindex-btn'), head = document.getElementById('head');
  if (!root || !btn) return null;
  const list = root.querySelector('.dx-cols'), title = root.querySelector('.dx-card h2'), text = root.querySelector('.dx-card p');
  const pad = i => String(i + 1).padStart(2, '0');
  let isOpen = false, shown = 0, fetched = false;

  THEMES.forEach(([name, ids], n) => {
    const col = document.createElement('section');
    col.style.setProperty('--n', n);
    col.innerHTML = `<h3>${name}</h3><ul>${ids.map(i => `<li><button type="button" class="dx-row" data-i="${i}"><span>${pad(i)}</span>${CHAPTERS[i].t}</button></li>`).join('')}</ul>`;
    list.append(col);
  });
  const rows = [...list.querySelectorAll('.dx-row')];
  const pic = root.querySelector('.dx-pic'), art = i => new URL(`../read/art/${i + 1}-small.webp`, import.meta.url).href;
  const card = root.querySelector('.dx-card'), body = root.querySelector('.dx-body');
  card.style.setProperty('--n', THEMES.length);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  function show(i) {
    if (isOpen && i !== shown && !calm.matches) body.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    shown = i;
    pic.src = art(i);
    title.textContent = CHAPTERS[i].t;
    text.textContent = CHAPTERS[i].s;
    rows.forEach(r => r.classList.toggle('is-shown', +r.dataset.i === i));
  }
  function set(on, back) {
    if (on === isOpen) return;
    isOpen = on;
    root.classList.toggle('is-open', on);
    root.inert = !on;
    head.classList.toggle('has-index', on);
    btn.setAttribute('aria-expanded', on);
    onToggle(on);
    if (on) {
      if (!fetched) { fetched = true; CHAPTERS.forEach((c, i) => { new Image().src = art(i); }); }     // the pictures are ready before the pointer gets there
      const at = current();
      rows.forEach(r => r.toggleAttribute('aria-current', +r.dataset.i === at));
      shown = at;                                          // no swap animation on the way in
      show(at);
    } else if (back) btn.focus({ preventScroll: true });
    else document.activeElement?.blur();
  }
  function open(e) {
    set(true);
    if (e && !e.detail) rows.find(r => r.hasAttribute('aria-current'))?.focus({ preventScroll: true });   // opened from the keyboard
  }
  function go(i) { set(false); openChapter(i); }

  btn.addEventListener('click', e => isOpen ? set(false) : open(e));
  const see = e => { const r = e.target.closest('.dx-row'); if (r && +r.dataset.i !== shown) show(+r.dataset.i); };
  list.addEventListener('pointerover', see);
  list.addEventListener('focusin', see);
  list.addEventListener('click', e => { const r = e.target.closest('.dx-row'); if (r) go(+r.dataset.i); });
  root.querySelector('.dx-read').addEventListener('click', () => go(shown));
  root.querySelector('.dx-scrim').addEventListener('click', () => set(false));
  addEventListener('keydown', e => { if (isOpen && e.key === 'Escape') { e.stopImmediatePropagation(); set(false, true); } }, true);
  /* the header's own X closes the panel; any other link in the header closes it on its way */
  head.addEventListener('click', e => {
    if (!isOpen || btn.contains(e.target)) return;
    if (e.target.closest('#menu-btn')) { e.stopPropagation(); set(false, true); }
    else if (e.target.closest('a')) set(false);
  }, true);
  addEventListener('resize', () => { if (isOpen && document.documentElement.classList.contains('is-portrait')) set(false); });
  return { close: () => set(false) };
}

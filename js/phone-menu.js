/* Phone menu and Index (Figma 732:9139, frames 726:9061 and 726:8849): burger -> menu from the right -> Index on top of it.
   The phone's Back goes one level up. Desktop never sees any of this. */
import { t as tr, here as ours } from './words.js';
export function initPhoneMenu({ CHAPTERS, THEMES, current, openChapter, jump, onToggle }) {
  const box = document.getElementById('pmenu');
  if (!box) return null;
  const burger = document.getElementById('pburger'), list = box.querySelector('.pm-list');
  const main = box.querySelector('.pm-main'), index = box.querySelector('.pm-index'), subs = { index, marks: box.querySelector('.pm-marks'), search: box.querySelector('.pm-search') };
  let level = 0, shown = -1, sub = 'index';     // 0 closed, 1 menu, 2 the Index, My bookmarks or the search
  const pad = i => String(i + 1).padStart(2, '0');

  const row = i => `<article class="pm-ch${i === current() ? ' on' : ''}${i === shown ? ' open' : ''}">
    <button class="pm-head" type="button" data-peek="${i}" aria-expanded="${i === shown}"${i === current() ? ' aria-current="true"' : ''}><span class="n">${pad(i)}</span><span class="t">${CHAPTERS[i].t}</span><small>${CHAPTERS[i].m} min</small></button>
    <div class="pm-more"><div><p>${CHAPTERS[i].s}</p><button class="pm-go" type="button" data-ch="${i}">${tr('Read the chapter')}</button></div></div></article>`;
  main.querySelectorAll('.pm-link').forEach((b, n) => b.style.setProperty('--n', n));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function draw() {
    shown = current();
    list.innerHTML = THEMES.map(t => `<h3>${t[0]}</h3>${t[1].map(row).join('')}`).join('');
  }
  /* the lines follow each other in, starting from the first one that is on screen */
  function stagger() {
    const top = list.getBoundingClientRect().top;
    let n = 1;
    [...list.children].forEach(el => el.style.setProperty('--n', el.getBoundingClientRect().bottom > top && n < 10 ? n++ : 0));
  }
  /* one chapter closes while the other opens: hold the tapped line steady, and bring all of it into view */
  let steer = 0;
  function follow(r) {
    cancelAnimationFrame(steer);
    const box = list.getBoundingClientRect(), from = r.getBoundingClientRect().top;
    let to = from;
    if (r.classList.contains('open')) {
      const full = 20 + r.querySelector('.t').offsetHeight + r.querySelector('.pm-more > div').scrollHeight;     // 20 above the title
      to = Math.max(box.top, Math.min(from, box.bottom - full));
    }
    const t0 = performance.now(), ms = calm.matches ? 0 : 780;
    const step = now => {
      const k = ms ? Math.min(1, (now - t0) / ms) : 1, e = k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
      list.scrollTop += r.getBoundingClientRect().top - (from + (to - from) * e);
      if (k < 1) steer = requestAnimationFrame(step);
    };
    steer = requestAnimationFrame(step);
  }
  list.addEventListener('touchstart', () => cancelAnimationFrame(steer), { passive: true });
  list.addEventListener('wheel', () => cancelAnimationFrame(steer), { passive: true });

  function set(n) {
    if (n === level) return;
    if (n === 2 && level < 2) { box.classList.toggle('marks', sub === 'marks'); box.classList.toggle('search', sub === 'search'); }
    if (n === 2 && level < 2 && sub === 'index') { draw(); list.scrollTop = 0; const on = list.querySelector('.open'); if (on && current() > 1) list.scrollTop += on.getBoundingClientRect().top - list.getBoundingClientRect().top - 60; stagger(); }
    const was = level; level = n;
    box.classList.toggle('open', n > 0); box.classList.toggle('deep', n > 1);
    main.inert = n !== 1; for (const k in subs) subs[k].inert = n !== 2 || k !== sub;
    burger.setAttribute('aria-expanded', n > 0);
    onToggle(n > 0);
    if (n) (n === 2 ? subs[sub] : main).focus({ preventScroll: true });
    else if (was) burger.focus({ preventScroll: true });
    if (n === 2 && sub === 'search') dispatchEvent(new Event('phone-search'));      // the field is ready to type in (js/search.js)
  }
  const go = n => { for (let i = level + 1; i <= n; i++) history.pushState({ pm: i }, ''); set(n); };
  const back = n => { const steps = level - n; if (steps <= 0) return; set(n); if (history.state?.pm) history.go(-Math.min(steps, history.state.pm)); };
  addEventListener('popstate', e => set(e.state?.pm || 0));
  if (history.state?.pm) history.replaceState(null, '');      // a reload starts closed

  burger.addEventListener('click', () => go(1));
  addEventListener('lang-picked', () => back(0));                // a new language: show the page in it
  box.addEventListener('keydown', e => { if (e.key === 'Escape') back(level - 1); });
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if ('close' in d) back(0);
    else if ('back' in d) back(1);
    else if ('index' in d) { sub = 'index'; go(2); }
    else if ('search' in d) { sub = 'search'; go(2); }
    else if ('bookmarks' in d) { sub = 'marks'; go(2); }
    else if (d.to) { back(0); setTimeout(() => jump(d.to), 60); }
    else if (d.ch) { back(0); setTimeout(() => openChapter(+d.ch), 320); }     // the pages turn as the panel leaves
    else if (d.peek) {
      shown = shown === +d.peek ? -1 : +d.peek;
      list.querySelectorAll('.pm-list > *').forEach(el => el.style.setProperty('--n', 0));
      list.querySelectorAll('.pm-ch').forEach(r => { const h = r.querySelector('.pm-head'), o = +h.dataset.peek === shown; r.classList.toggle('open', o); h.setAttribute('aria-expanded', o); });
      follow(b.closest('.pm-ch')); if (shown >= 0) setTimeout(() => window.warmUp?.(new URL(`read/${CHAPTERS[shown]?.p}`, ours).href), 850);   // after the line has opened
    }
  });
  return { openIndex: () => { sub = 'index'; go(2); }, openMarks: () => { sub = 'marks'; go(2); }, close: () => back(0), isOpen: () => level > 0 };
}

/* The footer, on the homepage and under every chapter: share the book, open the chapters, the bookmarks or the languages. The social icons come back when there are accounts (they were here until 79c4889). */
import { t, here } from './words.js';
const foot = document.getElementById('foot'), $ = q => document.querySelector(q);
const box = document.createElement('span'); box.className = 'f-say'; box.setAttribute('role', 'status'); foot.querySelector('.foot-in').append(box);
let timer = 0;
/* a small message over the thing that was pressed */
function say(el, words) {
  const s = foot.querySelector('.foot-in').getBoundingClientRect(), k = s.width / foot.querySelector('.foot-in').offsetWidth, r = el.getBoundingClientRect();
  box.classList.remove('on'); box.textContent = words;
  const half = box.offsetWidth / 2, x = (r.left + r.width / 2 - s.left) / k, wide = foot.querySelector('.foot-in').offsetWidth;
  box.style.left = Math.max(half + 8, Math.min(wide - half - 8, x)) + 'px'; box.style.top = (r.top - s.top) / k + 'px';
  void box.offsetWidth; box.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => box.classList.remove('on'), 2200);
}
foot.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if ('share' in b.dataset) {
    const url = here;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: document.querySelector('meta[property="og:title"]')?.content || document.title, url }); } catch {} return; }
    try { await navigator.clipboard.writeText(url); say(b, t('Link copied')); } catch { say(b, url); }
    return;
  }
  if (b.dataset.open === 'lang') $('#lang-btn')?.click();
  if (b.dataset.open === 'index') (document.documentElement.classList.contains('is-portrait') ? $('.pmenu [data-index]') : $('#dindex-btn'))?.click();
  if (b.dataset.open === 'marks') (document.documentElement.classList.contains('is-portrait') ? $('.pmenu [data-bookmarks]') : $('#marks-btn'))?.click();
});

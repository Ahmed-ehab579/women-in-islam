/* The words of the scripts in the language of the page. English is written in the code itself. Every other language has its own pages in its own folder (es/ ...)
   and one small file, es/words.js, made by read-build/translate.py and loaded before the scripts; a line that is missing there stays English. */
const W = window.WII || {};
export const lang = W.lang || 'en';
export const t = (s, v = {}) => (W.ui?.[s] ?? s).replace(/\{(\w+)\}/g, (all, k) => v[k] ?? all);
export const site = new URL('..', import.meta.url).href;              // pictures, sounds, scripts: one copy for all languages
export const here = site + (W.lang ? W.lang + '/' : '');             // the pages of this language
export const own = W;

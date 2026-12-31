/* The menus of the homepage: phone menu, Index, My bookmarks, search. They work from the first moment; the story (js/main.js) is much bigger and needs the 3D library,
   so it comes later and joins in with meet(). A place in the story asked for before that is kept, and shown when the book is there. */
import { initPhoneMenu } from './phone-menu.js';
import { initDeskIndex } from './desk-index.js';
import { initMarks } from './marks.js';
import { initSearch } from './search.js';
import { CHAPTERS } from './chapters.js';
import { THEMES } from './themes.js';

let story = null, asked = '', held = false;
const onToggle = on => { held = on; story?.hold(on); };                 // the story holds still behind a menu
const jump = to => { if (story?.ready()) story.jump(to); else asked = to; };
/* 'Read the chapter' in either Index opens that chapter's own page */
const openChapter = i => (window.openWith || (u => location.assign(u)))('read/' + CHAPTERS[i].p);
const menus = { CHAPTERS, THEMES, current: () => story ? story.current() : 0, openChapter, onToggle };

const phone = initPhoneMenu({ ...menus, jump });                        // Figma 732:9139
const desk = initDeskIndex(menus);                                      // the same Index on a desktop (Figma 743:7702)
initMarks({ CHAPTERS, phone, closeIndex: desk?.close, onToggle });      // My bookmarks (Continue is in js/home-start.js)
initSearch({ CHAPTERS, phone, onToggle });

/* the story: current() the chapter it shows, hold(on), jump(name), ready() */
export function meet(s) { story = s; if (held) s.hold(true); }
/* the book is there: go to the place that was asked for meanwhile */
export function bookIsThere() { if (asked) { const to = asked; asked = ''; story.jump(to); } }
/* "Read for free", the header's links and Scroll, pressed in the moment before the book is there: remembered in the same way */
addEventListener('click', e => { const a = e.target.closest?.('[data-go], [data-jump]'); if (!a || story?.ready()) return; e.preventDefault(); asked = a.dataset.go || a.dataset.jump; });

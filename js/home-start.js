/* The homepage, first step: small and quick. The first screen already stands there (a picture of the book in the exact place of the 3D one), "Continue" is put in,
   and then the story itself is loaded. In the frame that js/page-turn.js lays over a chapter page the picture is all that is needed. */
import { CHAPTERS } from './chapters.js';
import { initContinue } from './marks.js';
initContinue({ CHAPTERS });
const menu = self === top && import('./home-menu.js').catch(() => {});      // the menu answers first; it does not wait for the 3D book
const go = async () => { await menu; import('./contact.js'); import('./main.js?v=5'); };
/* the 3D book takes the whole computer for a moment, so it waits until the page has landed (js/transitions.js). A later screen needs it at once */
if (window.opening) window.opening.then(go);                              // the opening draws first (js/opening.js); a tap hurries it on
else if (self === top) document.documentElement.classList.contains('deep') || !window.landed ? go() : Promise.race([window.landed, new Promise(r => setTimeout(r, 2500))]).then(() => setTimeout(go, 60));

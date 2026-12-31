/* From page to page: the page is folded over by its corner (js/page-turn.js). An ordinary script in the head on purpose: it must be ready before the new page is first drawn. */
{
  const root = document.documentElement, me = document.currentScript, page = +me.dataset.page, base = new URL('..', me.src).href;   // page 0 = the homepage
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), real = () => !calm.matches && self === top;

  /* everything the first look needs: the words in their own letters, the pictures, the scripts. On a later screen of the homepage, the 3D book too */
  const drawn = () => {
    const parsed = document.readyState === 'loading' ? new Promise(r => addEventListener('DOMContentLoaded', r, { once: true })) : 0;
    const all = Promise.resolve(parsed).then(() => Promise.all([
      document.fonts?.load('500 20px "EB Garamond"'), document.fonts?.load('400 17px Manrope'), document.fonts?.ready,
      ...[...document.querySelectorAll('.art, .still img, .hero-flowers')].map(i => i.decode?.().catch(() => {})),
      !page && location.hash.length > 1 ? new Promise(r => { (function look() { document.querySelector('.stage.is-live') || root.classList.contains('no-webgl') ? r() : setTimeout(look, 30); })(); }) : 0,
    ])).catch(() => {}).then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    return Promise.race([all, new Promise(r => setTimeout(r, !page && location.hash.length > 1 ? 4000 : 1500))]);
  };
  addEventListener('pagereveal', e => {
    let turned = ''; try { turned = sessionStorage.getItem('turned') || ''; sessionStorage.setItem('turned', ''); } catch {}
    root.classList.toggle('turned', !!turned);                       // the page was turned already and the new one looks the same. Otherwise (the browser's own Back) it is a soft fade
    root.classList.remove('shown'); window.landed = e.viewTransition?.finished.catch(() => {}); if (e.viewTransition) drawn().then(() => root.classList.add('shown'));
  });

  let turner = null; const load = () => turner ||= import(base + 'js/page-turn.js');
  window.openWith = url => real() ? load().then(t => t.turnTo(url)).catch(() => location.assign(url)) : location.assign(url);
  const linkOf = e => { const a = e.target.closest?.('a[href]'); return a && !a.target && !a.hasAttribute('download') && a.origin === location.origin && !/\.pdf$/.test(a.pathname) && a.pathname !== location.pathname ? a : null; };
  addEventListener('click', e => { const a = linkOf(e); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !real()) return; e.preventDefault(); window.openWith(a.href); });
  addEventListener('pointerdown', e => { const a = linkOf(e); if (a && real()) load().then(t => t.warm(a.href)); }, { passive: true });   // the next page starts loading while the finger is still down
  window.warmUp = url => { if (real()) load().then(t => t.warm(new URL(url, location.href).href)); };                                    // or earlier, when it is likely to be asked for
  let over = 0; addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; clearTimeout(over); const a = linkOf(e); if (a) over = setTimeout(() => window.warmUp(a.href), 90); }, { passive: true });
  if (real()) addEventListener('load', load);

  /* The opening (js/opening.js): the first screen stays hidden until it plays. Once in a visit, and only for a visit that starts on the first screen of the homepage; not in a language whose cover is painted later (js/lang.js) */
  const get = (box, k) => { try { return window[box].getItem(k); } catch { return '1'; } }, again = /[?&]opening\b/.test(location.search), tongue = get('localStorage', 'wii-lang');
  const starts = !page && real() && !(location.hash.length > 1 && location.hash !== '#hero') && !(root.lang === 'en' && tongue && tongue !== 'en');
  if (starts && (again || !get('sessionStorage', 'opened') && !get('sessionStorage', 'turned')) && Element.prototype.animate) {
    root.classList.add('opening'); window.opening = new Promise(r => { window.openingDone = r; });
    const css = document.createElement('style'); css.textContent = `.opening:not(.opening-page) .stage { opacity: 0; } .opening .still { display: block; } .opening #book { opacity: .001 !important; } .cue { animation: none !important; } html:not(.no-webgl) .stage:not(.is-live) #contact, html:not(.no-webgl) .stage:not(.is-live) #contact * { pointer-events: none !important; }`; document.head.append(css);
    const js = document.createElement('script'), give = () => { root.classList.remove('opening'); window.openingDone(); }; js.src = base + 'js/opening.js'; js.onerror = give; document.head.append(js); setTimeout(() => { if (!window.endOpening) { js.onload = null; give(); } }, 4000);
  } else if (self === top && (page || location.hash.length > 1)) try { sessionStorage.setItem('opened', '1'); } catch {}
}

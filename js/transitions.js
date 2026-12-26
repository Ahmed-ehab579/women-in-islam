/* From page to page: the page is folded over by its corner (js/page-turn.js). An ordinary script in the head on purpose: it must be ready before the new page is first drawn. */
{
  const root = document.documentElement, me = document.currentScript, page = +me.dataset.page, base = new URL('..', me.src).href;   // page 0 = the homepage
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), real = () => !calm.matches && self === top;

  addEventListener('pagereveal', e => {
    let turned = ''; try { turned = sessionStorage.getItem('turned') || ''; sessionStorage.setItem('turned', ''); } catch {}
    root.classList.toggle('turned', !!turned);                       // the page was turned already: nothing more to show. The browser's own Back gets a soft fade
    if (e.viewTransition && !page) {                                 // the homepage arrives as blank paper and shows itself when its 3D book is ready
      root.classList.add('arriving'); const t0 = Date.now();
      (function look() { if (window.story || root.classList.contains('no-webgl') || Date.now() - t0 > 4000) requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('arriving'))); else setTimeout(look, 40); })();
    }
  });

  let turner = null; const load = () => turner ||= import(base + 'js/page-turn.js');
  window.openWith = url => real() ? load().then(t => t.turnTo(url)).catch(() => location.assign(url)) : location.assign(url);
  const linkOf = e => { const a = e.target.closest?.('a[href]'); return a && !a.target && !a.hasAttribute('download') && a.origin === location.origin && a.pathname !== location.pathname ? a : null; };
  addEventListener('click', e => { const a = linkOf(e); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !real()) return; e.preventDefault(); window.openWith(a.href); });
  addEventListener('pointerdown', e => { const a = linkOf(e); if (a && real()) load().then(t => t.warm(a.href)); }, { passive: true });   // the next page starts loading while the finger is still down
  if (real()) addEventListener('load', load);
}

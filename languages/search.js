// Finds a language by its own name, its English name, its code, or its name in any of the site's languages
// ("alemán" and "allemand" both find Deutsch). Accents do not matter and one wrong letter is forgiven.
import { LANGS } from './langs.js';
const flat = t => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i').trim();
let index;
const build = () => LANGS.map(l => {
  const own = [l.name, l.en, l.id], other = [];
  for (const k of LANGS) try { other.push(new Intl.DisplayNames([k.id], { type: 'language' }).of(l.id)); } catch {}
  return { own: own.map(flat), other: [...new Set(other.map(flat))] };
});
function near(a, b) { // at most one wrong, missing, extra or swapped letter
  if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const A = a.slice(i), B = b.slice(i); return A.slice(1) === B.slice(1) || A.slice(1) === B || A === B.slice(1) || (A[0] === B[1] && A[1] === B[0] && A.slice(2) === B.slice(2));
}
const typo = (t, w) => t.length > 3 && [0, 1, -1].some(d => near(t, w.slice(0, t.length + d)));
export function find(text) { // the numbers of the languages that fit, best first
  const t = flat(text); if (!t) return []; index ||= build();
  const score = x => x.own.some(w => w === t) ? 0 : x.own.some(w => w.startsWith(t)) ? 1 : x.other.some(w => w.startsWith(t)) ? 2
    : t.length > 2 && [...x.own, ...x.other].some(w => w.includes(t)) ? 3 : x.own.some(w => typo(t, w)) ? 4 : x.other.some(w => typo(t, w)) ? 5 : 9;
  const r = index.map((x, i) => [score(x), i]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return (r.some(x => x[0] < 4) ? r.filter(x => x[0] < 4) : r).map(x => x[1]); // guesses only when nothing really fits
}

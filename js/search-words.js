/* How the search understands words (js/search.js): "divorced" finds "divorce", "hijab" finds "veil", "inheritence" finds "inheritance". */
import { t as tr } from './words.js';
/* small letters, no accents, no apostrophes: "Quran" finds "Qur’an" */
export const flat = t => t.normalize('NFD').replace(/[\u0300-\u036f'’‘`]/g, '').toLowerCase();
/* one form for the whole family of a word */
const FAMILY = { women: 'woman', men: 'man', wives: 'wife', children: 'child', lives: 'life', daughters: 'daughter', marriage: 'marri', marry: 'marri', married: 'marri', marries: 'marri', marrying: 'marri', beaten: 'beat', taught: 'teach', bred: 'breed', gave: 'give', given: 'give' };
function stem(w) {
  if (FAMILY[w]) return FAMILY[w];
  if (/^\d/.test(w) || w.length < 4) return w;
  if (/[^sui]s$/.test(w)) w = w.slice(0, -1);
  if (FAMILY[w]) return FAMILY[w];
  const s = w.replace(/^(.{4,}?)(?:ations?|ating|ated|ate|ances?|ences?|ings?|ions?|ious|ous|ed)$/, '$1');
  return s.length > 4 ? s.replace(/e$/, '').replace(/y$/, 'i') : s === w ? w : s;
}
/* words a visitor may use, and the book's own words for them. [the words, true = say so above the results] */
const SAME = {
  hijab: [['veil'], true], niqab: [['veil'], true], burqa: [['veil'], true], burka: [['veil'], true], headscarf: [['veil'], true], scarf: [['veil'], true], khimar: [['veil'], true], abaya: [['veil'], true],
  koran: [['quran', 'quranic'], true], equality: [['equally', 'equal']], menses: [['menstruation'], true], period: [['menstruation']], menstruation: [['menstruous', 'menstruating']], polygyny: [['polygamy'], true], polygamous: [['polygamy']], polygamy: [['polygamous']],
  heritage: [['inheritance'], true], heir: [['inheritance']], testimony: [['witness', 'testify']], testify: [['testimony', 'witness']], witness: [['testimony']], mahr: [['dowry', 'gift'], true], dower: [['dowry', 'gift'], true], dowry: [['gift']],
  school: [['education']], study: [['education']], learning: [['education']], mum: [['mother'], true], mom: [['mother'], true], spouse: [['husband', 'wife'], true], wedding: [['marriage'], true], muhammad: [['mohammed']], mohammed: [['muhammad']], mohammad: [['muhammad', 'mohammed'], true],
  jew: [['jewish', 'judaism']], judaism: [['jewish', 'jew']], christianity: [['christian']], islam: [['islamic']], adultery: [['adulterer', 'adulteress', 'adulterous']], adulterer: [['adultery']], unfaithful: [['adultery']], cheating: [['adultery'], true],
  infanticide: [['bury', 'burying', 'buried'], true], feminism: [['feminist']], modest: [['modesty']], money: [['wealth', 'property']], poor: [['poverty']], widowed: [['widow']], menstrual: [['menstruation'], true],
};
const SAYINGS = ['hadith', 'hadeeth', 'hadiths', 'ahadith', 'sunnah', 'sunna'];                 // they find the sayings of the Prophet
export const SMALL = new Set('a an and are as at be been but by can did do does for from had has have how i if in into is it its of on or she he so than that the their them then there these they this to was were what when where which who whom why will with would'.split(' '));

const EN = { stem, same: SAME, sayings: SAYINGS, small: SMALL, hadith: 'hadith', show: w => w.replace('quran', 'Qur’an') };      // another language brings its own: js/search-es.js

/* how many letters are wrong, missing, extra or swapped; stops counting after max */
export function wrong(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return 9;
  let before = [], row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) { next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1); }
    before = row; row = next;
  }
  return row[b.length];
}

/* cut: takes a joined article off a word, where a language has them (js/search-it.js: "l’Islam" is "Islam") */
export function reader({ stem, same: SAME, sayings: SAYINGS, small: SMALL, hadith, show, cut = w => w } = EN) {
  const seen = new Map();                                                 // how the book writes a word, with its accents and capitals
  const book = new Map();                                                 // every word of the book, and how often it stands there
  /* the words of a text: [from, to, the word, its family] */
  function words(t, own) {
    return [...t.matchAll(/[\p{L}\p{N}](?:[\p{L}\p{N}\p{M}'’‘`:]*[\p{L}\p{N}\p{M}])?/gu)].map(m => { const w = flat(cut(m[0])); if (own) { book.set(w, (book.get(w) || 0) + 1); if (!seen.has(w)) seen.set(w, m[0]); } return [m.index, m.index + m[0].length, w, stem(w)]; });
  }
  let families = null;
  /* a word that is being typed ("divo") finds what starts with it; a whole word finds its family ("man" does not find "many") */
  function term(w) {
    families ||= new Set([...book.keys()].map(stem));
    const known = book.has(w) || families.has(stem(w)), begins = !known && w.length > 1 && [...book.keys()].some(x => x.startsWith(w));
    const same = SAME[w] || SAME[w.replace(/s$/, '')], kin = new Set([...(known ? [stem(w)] : []), ...(same ? same[0].map(stem) : [])]);
    if (SAYINGS.includes(w)) return { kind: 'h', fits: x => x[3] === hadith, note: tr('Showing the sayings of the Prophet Muhammad (hadith).') };
    if (!kin.size && !begins) return null;
    return { fits: x => kin.has(x[3]) || (begins || known && w.length > 4) && x[2].startsWith(w), note: same?.[1] && !known ? tr('The book’s word for “{q}” is <b>“{word}”</b>.', { q: show(w), word: show(same[0][0], seen) }) : '' };
  }
  function guess(w) {
    if (w.length > 2) { const k = [...Object.keys(SAME), ...SAYINGS].find(k => k.startsWith(w)); if (k) return [k, false]; }     // "hija" on the way to "hijab"
    if (w.length < 4 || /\d/.test(w)) return null;
    const max = w.length > 6 ? 2 : 1; let best = null;
    for (const [x, n] of [...book, ...Object.keys(SAME).map(k => [k, 1]), ...SAYINGS.map(k => [k, 1])]) {
      if (x.length < 4) continue; const d = wrong(w, x, max); if (d > max) continue;
      const cost = d * 10 + (x[0] !== w[0] ? 8 : 0) - Math.min(5, Math.log2(n + 1)); if (!best || cost < best[0]) best = [cost, x];
    }
    return best && [best[1], true];
  }
  function ask(q) {
    let list = [...new Set(words(q).map(x => x[2]))]; const main = list.filter(w => !SMALL.has(w)); list = main;
    const notes = [], terms = list.map(w => {
      let t = term(w);
      if (!t) { const g = guess(w); if (g) { t = term(g[0]); if (t && g[1]) t = { ...t, note: tr('Showing results for <b>“{word}”</b>.', { word: show(g[0], seen) }) + (t.note ? ' ' + t.note : '') }; } }
      t ||= { fits: () => false }; if (t.note) notes.push(t.note);
      return { ...t, in: ws => ws.some(t.fits) };
    });
    return { terms, notes };
  }
  const spots = (ws, terms) => ws.filter(x => terms.some(t => t.fits(x))).map(x => [x[0], x[1]]);
  return { words, ask, spots };
}

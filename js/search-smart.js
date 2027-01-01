/* A whole question in the search ("What does Islam say about divorce?") finds the sections that are about it, also when they never use its words.
   js/search-topics-en.json says how people ask about each section; it holds no answers, the results are always the book's own words. No AI, no server. */
const ASKING = `about say says said saying tell tells explain explains explained think thinks mean means meaning meant thing things something anything someone anyone view views opinion opinions position know want need please question answer talk talks
  allow allows allowed allowing permitted permit permissible haram halal forbidden forbid ok okay right wrong sin true really actually ever exactly always often much many lot get gets got getting make makes let lets just only like also even still any some all you your yours me my mine her hers it its we our us him his not no yes dont doesnt didnt cant isnt arent am shall may might must should could
  according religion religious according see sees seen consider considered believe believes rule rules ruling law teach teaches teaching give gives given happen happens happened find look long way kind case`;
const FAITH = { i: 'islam islamic muslim muslims quran quranic koran prophet muhammad mohammed hadith sunnah allah', c: 'christian christians christianity church catholic jesus gospel testament bible biblical', j: 'jew jews jewish judaism torah talmud talmudic rabbi rabbis israel bible biblical testament' };

/* read: js/search-words.js; data: the chapters as js/search.js holds them */
export function smart(read, data, topics, small, wrong) {      // another language brings its own words for asking and for the faiths, in its topics file
  const asking = new Set(topics.filler || ASKING.split(/\s+/)), faithOf = {}; for (const [k, l] of Object.entries(topics.faith || FAITH)) for (const w of l.split(' ')) for (const x of topics.faith ? new Set([w, read.words(w)[0][3]]) : [w]) if (!faithOf[x]?.includes(k)) faithOf[x] = (faithOf[x] || '') + k;
  const apart = new Set(topics.apart), key = w => apart.has(w[2]) ? w[2] : w[3],      // "wives" is not only more than one "wife"
    plain = t => read.words(t).filter(w => !small.has(w[2]) && !asking.has(w[2]));
  const same = {}; for (const [w, l] of Object.entries(topics.same)) { const k = key(read.words(w)[0]); same[k] = new Set([...(same[k] || []), ...l.map(x => key(read.words(x)[0]))]); }
  const parts = [], vocab = new Map(), count = new Map();
  for (const c of data) c.s.forEach((s, i) => {
    const asks = topics.ask[`${c.n}.${i + 1}`].map(plain), title = [...plain(s.t), ...plain(c.t)], b = c.b.filter(x => x.sec === i + 1);
    const p = { c, i, s, b, asks: asks.map(a => new Set(a.map(key).filter(k => !faithOf[k]))), topic: new Set([...asks.flat(), ...title].map(key)), text: new Set(b.flatMap(x => x.w.map(key))) };
    p.f = [...'icj'].filter(f => b.filter(x => x.f.includes(f)).length >= b.length / 2).join('');
    for (const w of [...asks.flat(), ...title, ...b.flatMap(x => x.w)]) if (w[2].length > 1) vocab.set(w[2], key(w));
    parts.push(p);
  });
  for (const w of Object.keys(topics.same)) vocab.set(w, key(read.words(w)[0]));
  for (const p of parts) { for (const k of p.topic) count.set(k, (count.get(k) || 0) + 1); for (const k of p.text) if (!p.topic.has(k)) count.set(k, (count.get(k) || 0) + .5); }
  const rare = k => Math.log(1 + parts.length / (count.get(k) || .7));

  /* the words of the question that carry its subject. The last one may still be being typed; a small slip in a longer word is forgiven */
  function subject(q) {
    const all = read.words(q), faith = new Set(), list = new Map();
    all.forEach((w, n) => {
      if (faithOf[w[2]] || faithOf[w[3]]) return [...(faithOf[w[2]] || faithOf[w[3]])].forEach(f => faith.add(f));
      if (small.has(w[2]) || asking.has(w[2])) return;
      const typing = n === all.length - 1 && all.length > 1 && !/[^\p{L}\p{N}]$/u.test(q); if (typing && w[2].length < 3) return;
      let k = key(w), fix = ''; const one = k.replace(/([^aeiou])\1$/, '$1'); if (!count.has(k) && !same[k] && (count.has(one) || same[one])) k = one;      // hitting: hit
      if (!count.has(k) && !same[k]) {
        const last = typing && [...vocab.keys()].filter(x => x.startsWith(w[2])).sort((a, b) => (count.get(vocab.get(b)) || 0) - (count.get(vocab.get(a)) || 0))[0];
        if (last) k = vocab.get(last);
        else if (w[2].length > 4) { let best = 9; for (const [x, s] of vocab) if (x[0] === w[2][0] && x.length > 4) { const max = w[2].length > 6 ? 2 : 1, d = wrong(w[2], x, max); if (d < best && d <= max) { best = d; k = s; fix = x; } } }
      }
      if (!list.has(k)) list.set(k, { k, fix, rare: rare(k), kin: same[k] || new Set() });
    });
    return { words: [...list.values()], faith, long: all.length };
  }

  /* 0 to about 1.5: how much a section is about these words */
  function ask(q) {
    const { words, faith, long } = subject(q); if (!words.length) return long > 2 ? faith.size ? ask(q.replace(/\s\S{1,2}$/, '') + ' ' + (topics.main || 'women')) : { empty: true } : null;      // "what does Islam say": about women, the subject of the book
    const sum = words.reduce((n, w) => n + w.rare, 0), has = (set, w) => set.has(w.k) ? 1 : [...w.kin].some(k => set.has(k)) ? .7 : 0;
    const list = parts.map(p => {
      const topic = words.reduce((n, w) => n + w.rare * has(p.topic, w), 0) / sum, text = words.reduce((n, w) => n + w.rare * has(p.text, w), 0) / sum;
      let near = 0; for (const a of p.asks) { let both = 0, extra = 0; for (const w of words) both += w.rare * has(a, w); for (const k of a) if (!words.some(w => w.k === k || w.kin.has(k))) extra += rare(k); near = Math.max(near, both / (sum + extra)); }
      const whole = words.length > 3 && p.b.some(b => { const s = new Set(b.w.map(key)); return words.every(w => s.has(w.k)); });
      let score = .4 * topic + .45 * near + .15 * text + (whole ? .2 : 0);
      if (faith.size && faith.size < 3) score *= [...faith].some(f => p.f.includes(f)) ? 1.12 : .6; else if (p.f.includes('i')) score *= 1.12;
      return { p, score, topic, near, text, whole };
    }).sort((a, b) => b.score - a.score);
    const top = list[0]; if (top.topic < .2 && !top.whole) return { none: true, words, long, faith };
    return { words, faith, long, sure: top.score >= .5 && top.topic >= .5 || top.whole, list: list.filter(x => x.score >= top.score * .6 && x.topic > .2).slice(0, 5), fits: (b, w) => b.w.filter(x => key(x) === w.k || w.kin.has(key(x))) };
  }
  return ask;
}

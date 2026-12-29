/* How the search understands Italian (js/search-words.js holds the English rules and explains each part) */
const flat = t => t.normalize('NFD').replace(/[\u0300-\u036f'’‘`]/g, '').toLowerCase();
const cut = w => w.replace(/^(?:nell|dell|all|dall|sull|coll|quell|bell|sant|un|l|d|c|n|s|m|t|v)['’‘`](?=.)/i, '');
const all = (root, words) => Object.fromEntries(words.split(' ').map(w => [w, root]));
const FAMILY = {
  ...all('donna', 'donna donne'), ...all('uomo', 'uomo uomini'), ...all('moglie', 'moglie mogli'), ...all('marito', 'marito mariti'), ...all('madre', 'madre madri'), ...all('padre', 'padre padri'), ...all('figlia', 'figlia figlie'), ...all('figlio', 'figlio figli'),
  ...all('dio', 'dio'), ...all('casa', 'casa case'), ...all('caso', 'caso casi'), ...all('legge', 'legge leggi legale legali'), ...all('velo', 'velo veli velata velate velarsi'), ...all('voto', 'voto voti'), ...all('dote', 'dote doti'), ...all('dono', 'dono doni'), ...all('vedov', 'vedova vedove vedovanza'),
  ...all('matrimoni', 'matrimonio matrimoni matrimoniale matrimoniali sposa spose sposo sposi sposare sposarsi sposarla sposarlo sposato sposata sposati sposate risposarsi risposare nozze nuziale nuziali'),
  ...all('ebre', 'ebreo ebrea ebrei ebree ebraico ebraica ebraici ebraiche ebraismo'), ...all('cristian', 'cristiano cristiana cristiani cristiane cristianesimo'), ...all('coran', 'corano coranico coranica coranici coraniche'), ...all('islam', 'islam islamico islamica islamici islamiche'),
  ...all('divorzi', 'divorzio divorzi divorziare divorzia divorziato divorziata divorziati divorziate'), ...all('eredit', 'eredita ereditare ereditario ereditaria ereditari ereditarie erede eredi ereditano ereditava ereditavano ereditarla'), ...all('testimon', 'testimone testimoni testimonianza testimonianze testimoniare'),
  ...all('mestru', 'mestruazione mestruazioni mestruale mestruali mestruata'), ...all('batt', 'battere battetele battono batteva picchiare picchia percosse percossa'), ...all('pudor', 'pudore pudica pudico pudiche'), ...all('impur', 'impuro impura impuri impure impurita'),
  ...all('istru', 'istruzione istruire istruita istruito'), ...all('preg', 'preghiera preghiere pregare prega pregano'), ...all('suora', 'suora suore monaca monache'), ...all('poligam', 'poligamia poligamo poligama poligami poligamico poligamica'), ...all('adulter', 'adulterio adultero adultera adulteri adultere'),
};
function stem(w) {
  if (FAMILY[w]) return FAMILY[w];
  if (/^\d/.test(w) || w.length < 5) return w;
  const s = w.replace(/(?:azioni|azione|amenti|amento|imenti|imento|atrici|atrice|atori|atore|mente|abili|abile|ibili|ibile)$/, '');
  if (s.length > 3 && s !== w) return s;
  const v = w.replace(/(?:arono|erono|irono|avano|evano|ivano|ando|endo|arsi|ersi|irsi|asse|esse|isse|ava|eva|iva|ato|ata|ati|ate|uto|uta|uti|ute|ito|ita|iti|ite|are|ere|ire|ano|ono|chi|che|ghi|ghe|io|ia|ie|ii|a|e|i|o)$/, '');
  return v.length > 3 ? v : w.replace(/[aeio]$/, '');
}
/* the visitor's word, and the book's words for it. true = say so above the results */
const SAME = {
  hijab: [['velo'], true], niqab: [['velo'], true], burqa: [['velo'], true], burka: [['velo'], true], chador: [['velo'], true], foulard: [['velo'], true], fazzoletto: [['velo'], true],
  quran: [['corano'], true], koran: [['corano'], true], allah: [['dio']], maometto: [['muhammad'], true], mohamed: [['muhammad'], true], mohammed: [['muhammad'], true],
  ciclo: [['mestruazioni'], true], sporca: [['impura'], true], sesso: [['rapporti', 'sessuali'], true], mahr: [['dote', 'dono'], true], dote: [['dono']],
  paradiso: [['giardino']], eden: [['giardino'], true], scuola: [['istruzione']], studiare: [['istruzione']], educazione: [['istruzione'], true], mamma: [['madre'], true], papa: [['padre'], true], coniuge: [['marito', 'moglie'], true], poliginia: [['poligamia'], true],
  tradimento: [['adulterio'], true], infedelta: [['adulterio'], true], tradire: [['adulterio'], true], modestia: [['pudore'], true], violenza: [['battere']], promessa: [['voto']], giuramento: [['voto']], separazione: [['divorzio'], true], bibbia: [['testamento']],
};
const SAYINGS = ['hadith', 'hadit', 'adith', 'sunna', 'sunnah'];
const SMALL = new Set('a ad ai al alla alle allo agli anche che chi ci come con cosa da dal dalla dai dalle degli dei del della delle dello di do dove e ed era essere fa gli ha hanno il in io la le lei lo loro lui ma me mi ne nei nel nella nelle nello no non o per perche piu possono posso puo quale quando questa questo qui se si sia sono su sua sue sugli sui sul sulla sulle suo suoi tra fra tu un una uno vi'.split(' '));
const SHOW = { eredita: 'eredità', impurita: 'impurità', muhammad: 'Muhammad', corano: 'Corano', giardino: 'Giardino', dio: 'Dio' };
export default { cut, stem: w => stem(flat(w)), same: SAME, sayings: SAYINGS, small: SMALL, hadith: stem('hadith'), show: w => SHOW[w] || w };

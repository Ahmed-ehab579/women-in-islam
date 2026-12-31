/* How the search understands Spanish (js/search-words.js holds the English rules and explains each part) */
const flat = t => t.normalize('NFD').replace(/[\u0300-\u036f'’‘`]/g, '').toLowerCase();
const FAMILY = { hombre: 'hombre', padre: 'padre', madre: 'madre', mujeres: 'mujer', hombres: 'hombre', padres: 'padre', madres: 'madre', dios: 'dios', caso: 'caso', casos: 'caso', casa: 'casa', casas: 'casa', casar: 'matrimoni', casarse: 'matrimoni', casado: 'matrimoni', casada: 'matrimoni', casados: 'matrimoni', casadas: 'matrimoni', matrimonio: 'matrimoni', matrimonios: 'matrimoni', matrimonial: 'matrimoni', boda: 'matrimoni', ley: 'ley', leyes: 'ley', legal: 'ley', luz: 'luz' };
function stem(w) {
  if (FAMILY[w]) return FAMILY[w];
  if (/^\d/.test(w) || w.length < 5) return w.replace(/^(\w{3})s$/, '$1');
  const s = w.replace(/(?:amientos?|imientos?|aciones|acion|adoras?|adores|ador|idades|idad|mente|ables?|ibles?)$/, '');
  if (s.length > 3 && s !== w) return s;
  const v = w.replace(/(?:ciones|cion|iendo|ando|aban|aba|ados?|adas?|idos?|idas?|arse|erse|irse|aron|ieron|ar|er|ir|an|en|es|as|os|io|ia|a|e|o|s)$/, '');
  return v.length > 3 ? v : w.replace(/s$/, '');
}
/* the visitor's word, and the book's words for it. true = say so above the results */
const SAME = {
  hiyab: [['velo'], true], hijab: [['velo'], true], niqab: [['velo'], true], burka: [['velo'], true], burqa: [['velo'], true], panuelo: [['velo'], true], chador: [['velo'], true],
  coran: [['coranico', 'coranica']], quran: [['coran'], true], koran: [['coran'], true], ala: [['dios'], true], allah: [['dios'], true], mahoma: [['muhammad'], true], mohamed: [['muhammad'], true], mohammed: [['muhammad'], true],
  regla: [['menstruacion'], true], periodo: [['menstruacion']], menstruacion: [['menstrua', 'menstruaba', 'menstruando', 'menstrual']], impura: [['impureza', 'impuro']], sucia: [['impura', 'impureza']], sexo: [['relaciones', 'sexuales'], true],
  dote: [['regalo']], mahr: [['dote', 'regalo'], true], herencia: [['heredar', 'heredera', 'heredero']], heredar: [['herencia']], testigo: [['testimonio']], testimonio: [['testigo']], testificar: [['testimonio', 'testigo'], true],
  paraiso: [['jardin'], true], eden: [['jardin'], true],
  escuela: [['educacion']], estudiar: [['educacion']], mama: [['madre'], true], esposo: [['marido']], marido: [['esposo']], conyuge: [['marido', 'esposa'], true], boda: [['matrimonio'], true], poliginia: [['poligamia'], true], poligamo: [['poligamia']],
  judio: [['judaismo']], judaismo: [['judio', 'judia']], cristianismo: [['cristiano', 'cristiana']], islam: [['islamico', 'islamica']], musulman: [['musulmana']], adulterio: [['adultero', 'adultera']], infidelidad: [['adulterio'], true], infiel: [['adulterio'], true],
  rezar: [['oracion', 'oraciones'], true], rezo: [['oracion', 'oraciones'], true], pudor: [['recato'], true], modestia: [['recato'], true], pegar: [['peguenles']], maltrato: [['pegar', 'peguenles'], true], viudez: [['viuda']], promesa: [['voto']],
};
const SAYINGS = ['hadiz', 'hadices', 'hadith', 'hadit', 'sunna', 'sunnah'];
const SMALL = new Set('a al ante como con cual cuando de del desde donde e el ella ellas ellos en entre era es esa ese eso esta este esto fue ha han hay la las le les lo los mas me mi muy ni no nos o para pero por porque que quien se segun ser si sin sobre son su sus tambien te tiene tu un una uno unos y ya'.split(' '));
const SHOW = { paraiso: 'paraíso', eden: 'edén', jardin: 'Jardín', panuelo: 'pañuelo', ala: 'Alá', conyuge: 'cónyuge', coran: 'Corán', menstruacion: 'menstruación', oracion: 'oración', dios: 'Dios', muhammad: 'Muhammad', islamico: 'islámico' };
export default { stem: w => stem(flat(w)), same: SAME, sayings: SAYINGS, small: SMALL, hadith: stem('hadiz'), show: w => SHOW[w] || w };

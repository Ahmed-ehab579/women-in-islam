/* How the search understands French (js/search-words.js holds the English rules and explains each part) */
const flat = t => t.normalize('NFD').replace(/[\u0300-\u036f'’‘`]/g, '').toLowerCase().replace(/œ/g, 'oe');
const cut = w => w.replace(/^(?:jusqu|lorsqu|puisqu|quoiqu|qu|l|d|c|j|n|s|m|t)['’‘`](?=.)/i, '');
const all = (root, words) => Object.fromEntries(words.split(' ').map(w => [w, root]));
const FAMILY = {
  ...all('femme', 'femme femmes'), ...all('homme', 'homme hommes'), ...all('epouse', 'epouse epouses'), ...all('mari', 'mari maris'), ...all('mere', 'mere meres maternite'), ...all('pere', 'pere peres'), ...all('fille', 'fille filles'), ...all('fils', 'fils'),
  ...all('dieu', 'dieu'), ...all('loi', 'loi lois'), ...all('voile', 'voile voiles voilee voilees voiler'), ...all('voeu', 'voeu voeux'), ...all('dot', 'dot dots'), ...all('don', 'don dons'), ...all('veuv', 'veuve veuves veuvage'), ...all('oeuvre', 'oeuvre oeuvres'),
  ...all('mariage', 'mariage mariages marier marie mariee mariees maries remarier remariage nuptial nuptiaux epouser epousent epousez epousee epousees'),
  ...all('juif', 'juif juive juifs juives judaisme'), ...all('chretien', 'chretien chretienne chretiens chretiennes christianisme chretiente'), ...all('coran', 'coran coranique coraniques'), ...all('islam', 'islam islamique islamiques'), ...all('musulman', 'musulman musulmane musulmans musulmanes'),
  ...all('divorc', 'divorce divorces divorcer divorcee divorcees divorcez divorcent divorcant'), ...all('herit', 'heritage heritages heriter herite heritent heritait heritaient heritee heritier heritiers heritiere heritieres'), ...all('temoin', 'temoin temoins temoignage temoignages temoigner'),
  ...all('regles', 'menstruation menstruations menstruel menstruelle'), ...all('frapp', 'frapper frappez frappees frappe frappent coups'), ...all('pudeur', 'pudeur pudique pudiques impudique impudiques'), ...all('impur', 'impur impure impurs impures impurete'),
  ...all('educ', 'education instruire instruites instruit instruite'), ...all('prier', 'priere prieres prier prie prient'), ...all('polygam', 'polygamie polygame polygames'), ...all('adulter', 'adultere adulteres'), ...all('oeil', 'oeil yeux'), ...all('soeur', 'soeur soeurs'),
};
function stem(w) {
  if (FAMILY[w]) return FAMILY[w];
  if (/^\d/.test(w) || w.length < 5) return w;
  const s = w.replace(/(?:ations?|ateurs?|atrices?|ements?|ments?|ables?|ibles?|iques?|eurs?|euses?|ences?|ances?)$/, '');
  if (s.length > 3 && s !== w) return s;
  const v = w.replace(/(?:eraient|erait|eront|aient|assent|issent|issant|erent|irent|ant|ait|ees|ent|era|ez|er|ir|ee|es|aux|al|e|s|x)$/, '');
  return v.length > 3 ? v : w.replace(/[esx]$/, '');
}
/* the visitor's word, and the book's words for it. true = say so above the results */
const SAME = {
  hijab: [['voile'], true], niqab: [['voile'], true], burqa: [['voile'], true], burka: [['voile'], true], tchador: [['voile'], true], foulard: [['voile']], fichu: [['voile'], true],
  quran: [['coran'], true], koran: [['coran'], true], allah: [['dieu']], mahomet: [['muhammad'], true], mohamed: [['muhammad'], true], mohammed: [['muhammad'], true], mohammad: [['muhammad'], true],
  regles: [['menstruations']], sale: [['impure'], true], sexe: [['rapports', 'sexuels']], mahr: [['dot', 'don'], true], dot: [['don']],
  paradis: [['jardin']], eden: [['jardin'], true], ecole: [['education']], etudier: [['education']], etudes: [['education']], maman: [['mere'], true], papa: [['pere'], true], conjoint: [['mari', 'epouse']], polygynie: [['polygamie'], true],
  tromperie: [['adultere']], infidelite: [['adultere']], tromper: [['adultere']], modestie: [['pudeur'], true], violence: [['frapper']], battre: [['frapper'], true], battez: [['frapper'], true], promesse: [['voeu']], serment: [['voeu']], separation: [['divorce']], repudiation: [['divorce'], true], repudier: [['divorce'], true], bible: [['testament']],
};
const SAYINGS = ['hadith', 'hadiths', 'hadit', 'sunna', 'sunnah'];
const SMALL = new Set('a ai au aux avec c ce ces cet cette comme comment d dans de des du elle elles en est et eu il ils j je l la le les leur leurs lui m ma mais me mes mon n ne nos notre nous on ont ou par pas plus pour pourquoi qu que quel quelle quelles quels qui quoi s sa sans se ses si son sont sur t ta te tu un une vos votre vous y'.split(' '));
const SHOW = { heritage: 'héritage', education: 'éducation', adultere: 'adultère', mere: 'mère', pere: 'père', voeu: 'vœu', muhammad: 'Muhammad', coran: 'Coran', jardin: 'Jardin', dieu: 'Dieu' };
export default { cut, stem: w => stem(flat(w)), same: SAME, sayings: SAYINGS, small: SMALL, hadith: stem('hadith'), show: w => SHOW[w] || w };

/* How the search understands German (js/search-words.js holds the English rules and explains each part) */
const flat = t => t.normalize('NFD').replace(/[\u0300-\u036f'’‘`]/g, '').toLowerCase().replace(/ß/g, 'ss');
const FAMILY = { ehe: 'ehe', ehen: 'ehe', ehelich: 'ehe', eheliche: 'ehe', ehelichen: 'ehe', erbe: 'erb', erben: 'erb', erbt: 'erb', erbte: 'erb', geerbt: 'erb', vererbt: 'erb', erbin: 'erb', frauen: 'frau', geschieden: 'scheid', geschiedene: 'scheid', geschiedenen: 'scheid', geschlagen: 'schlag', schlagt: 'schlag', verheiratet: 'heirat', verheiratete: 'heirat', verheirateten: 'heirat', verheirateter: 'heirat', juden: 'jud', jude: 'jud', eva: 'eva', evas: 'eva', gesetz: 'gesetz', bildung: 'bildung' };
function stem(x) {
  const w = x.replace(/ß/g, 'ss');
  if (FAMILY[w]) return FAMILY[w];
  if (/^\d/.test(w) || w.length < 5) return w;
  const cut = w.replace(/tet$/, 't').replace(/^(.{3,}?)(?:innen|ien|ers|ern|ie|en|er|em|es|e|n|s)$/, '$1');
  return cut.replace(/^(.{3,}?)(?:ung|heit|keit|isch|lich|in)$/, '$1');
}
/* the visitor's word, and the book's words for it. true = say so above the results */
const VEIL = [['schleier', 'kopftuch', 'kopfbedeckung'], true];
const SAME = {
  hidschab: VEIL, hijab: VEIL, hidjab: VEIL, niqab: VEIL, nikab: VEIL, burka: VEIL, burqa: VEIL, tschador: VEIL, verschleierung: [['schleier']], schleier: [['verschleierung']], kopftuch: [['schleier']],
  quran: [['koran'], true], allah: [['gott'], true], mohammed: [['muhammad'], true], mohamed: [['muhammad'], true],
  regel: [['menstruation']], tage: [['menstruation']], periode: [['menstruation']], menstruation: [['menstruierende', 'menstruierenden', 'menstruierte', 'periode']], sex: [['geschlechtsverkehr'], true], unreinheit: [['unrein']], unrein: [['unreinheit']],
  mitgift: [['brautgabe']], brautgabe: [['mitgift']], mahr: [['brautgabe'], true], morgengabe: [['brautgabe'], true], erbe: [['erbrecht', 'erbregeln', 'erbfolge']], erbschaft: [['erbe'], true], zeuge: [['zeugenaussage']], zeugin: [['zeugenaussage']], aussage: [['zeugenaussage']], zeugnis: [['zeugenaussage', 'zeugin'], true],
  paradies: [['garten']], eden: [['garten'], true], schule: [['bildung']], bildung: [['studium', 'lernen']], lernen: [['bildung']], studieren: [['studium', 'bildung']], mama: [['mutter'], true], ehemann: [['mann']], gatte: [['ehemann'], true], ehefrau: [['frau']], gattin: [['ehefrau'], true], hochzeit: [['heirat'], true], ehe: [['heirat']], heirat: [['ehe']], trennung: [['scheidung']], scheidung: [['scheiden', 'scheidebrief']],
  polygynie: [['polygamie'], true], vielehe: [['polygamie'], true], mehrehe: [['polygamie']], polygam: [['polygamie']], polygamie: [['polygame', 'polygamen', 'mehrehe']],
  jude: [['judisch', 'judentum']], judentum: [['juden', 'judisch']], christ: [['christentum', 'christlich']], christentum: [['christlich', 'christen']], muslim: [['muslimisch', 'islam']], moslem: [['muslim', 'muslimisch'], true], islam: [['islamisch']],
  ehebruch: [['ehebrecher', 'ehebrecherin']], untreue: [['ehebruch']], fremdgehen: [['ehebruch'], true], seitensprung: [['ehebruch'], true], affare: [['ehebruch']],
  beten: [['gebet']], gebet: [['beten']], keuschheit: [['sittsamkeit']], anstand: [['sittsamkeit'], true], bescheidenheit: [['sittsamkeit'], true], schamhaftigkeit: [['sittsamkeit'], true], schlagen: [['schlagt']], prugel: [['schlagen'], true], gewalt: [['schlagen']], misshandlung: [['schlagen'], true], versprechen: [['gelubde']], schwur: [['eid'], true], eid: [['gelubde']], witwer: [['witwe']],
};
const SAYINGS = ['hadith', 'hadithe', 'hadithen', 'hadit', 'hadis', 'sunna', 'sunnah'];
const SMALL = new Set('aber als am an auch auf aus bei bin bis da darf das dass dem den der des die doch du durch ein eine einem einen einer eines er es fur hat hatte hatten ich ihm ihn ihr ihre ihrem ihren ihrer im in ist ja kann man mein mit muss nach nicht noch nur ob oder sagt sehr sein seine seinem seinen seiner sich sie sind so soll und uns vom von vor war warum was wenn wer wie wir wird wo zu zum zur uber'.split(' '));
const SHOW = { schleier: 'Schleier', koran: 'Koran', gott: 'Gott', muhammad: 'Muhammad', affare: 'Affäre', prugel: 'Prügel' };
export default { stem: w => stem(flat(w)), same: SAME, sayings: SAYINGS, small: SMALL, hadith: stem('hadith'), show: (w, seen) => SHOW[w] || seen?.get(w) || w[0].toUpperCase() + w.slice(1) };

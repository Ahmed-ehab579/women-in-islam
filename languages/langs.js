// The languages on the shelf and the words of the site in each of them. DRAFTS: to be read by someone who speaks the language.
// The chapters themselves are still in English only (see NOTE).
// every book has the same off-white cloth (shelf.css --cloth); H and T: height and thickness on the shelf
const L = (id,code,name,en,H,T,title,t,o={}) => ({ id,code,name,en,H,T,title,t,rtl:false,cs:1,...o });
// t: choose, index, author, contact, headline, sub, read, audio (not used yet)
export const LANGS = [
  L('en','EN','English','English',440,64,'Woman<br>in Islam',['Choose your language','Index','The author','Contact','Unveil<br>the truth','Women in Islam versus women in the Judaeo-Christian tradition: the myth and the reality','Read for free','Audio book']),
  L('fr','FR','Français','French',426,60,'La femme<br>en Islam',['Choisissez votre langue','Sommaire','L’auteur','Contact','Dévoiler<br>la vérité','La femme en Islam et la femme dans la tradition judéo-chrétienne : le mythe et la réalité','Lire gratuitement','Livre audio'],{cs:.92}),
  L('es','ES','Español','Spanish',446,66,'La mujer<br>en el Islam',['Elige tu idioma','Índice','El autor','Contacto','Revela<br>la verdad','La mujer en el Islam y la mujer en la tradición judeocristiana: el mito y la realidad','Leer gratis','Audiolibro'],{cs:.88}),
  L('de','DE','Deutsch','German',430,60,'Die Frau<br>im Islam',['Wählen Sie Ihre Sprache','Inhalt','Der Autor','Kontakt','Die Wahrheit<br>enthüllen','Die Frau im Islam und die Frau in der jüdisch-christlichen Tradition: Mythos und Wirklichkeit','Kostenlos lesen','Hörbuch'],{cs:.95}),
  L('it','IT','Italiano','Italian',418,58,'La donna<br>nell’Islam',['Scegli la tua lingua','Indice','L’autore','Contatti','Svela<br>la verità','La donna nell’Islam e la donna nella tradizione giudaico-cristiana: il mito e la realtà','Leggi gratis','Audiolibro'],{cs:.9}),
  L('pt','PT','Português','Portuguese',440,64,'A mulher<br>no Islã',['Escolha o seu idioma','Índice','O autor','Contato','Revele<br>a verdade','A mulher no Islã e a mulher na tradição judaico-cristã: o mito e a realidade','Ler grátis','Audiolivro'],{cs:.95}),
  L('ru','RU','Русский','Russian',432,62,'Женщина<br>в исламе',['Выберите язык','Содержание','Об авторе','Контакты','Открыть<br>истину','Женщина в исламе и женщина в иудео-христианской традиции: миф и реальность','Читать бесплатно','Аудиокнига'],{cs:.84}),
  L('tr','TR','Türkçe','Turkish',422,60,'İslam’da<br>kadın',['Dilinizi seçin','İçindekiler','Yazar','İletişim','Gerçeği<br>keşfedin','İslam’da kadın ve Yahudi-Hristiyan geleneğinde kadın: efsane ve gerçek','Ücretsiz oku','Sesli kitap']),
  L('ar','ع','العربية','Arabic',446,68,'المرأة<br>في الإسلام',['اختر لغتك','الفهرس','المؤلف','تواصل معنا','اكشف<br>الحقيقة','المرأة في الإسلام والمرأة في التقاليد اليهودية والمسيحية: الأسطورة والحقيقة','اقرأ مجانًا','الكتاب الصوتي'],{rtl:true,cs:.95}),
  L('ur','اردو','اردو','Urdu',428,60,'اسلام میں<br>عورت',['اپنی زبان منتخب کریں','فہرست','مصنف','رابطہ','حقیقت<br>جانیے','اسلام میں عورت اور یہودی و مسیحی روایت میں عورت: افسانہ اور حقیقت','مفت پڑھیں','آڈیو کتاب'],{rtl:true}),
  L('id','ID','Bahasa Indonesia','Indonesian',438,64,'Wanita<br>dalam Islam',['Pilih bahasa Anda','Daftar isi','Penulis','Kontak','Singkap<br>kebenaran','Wanita dalam Islam dan wanita dalam tradisi Yahudi-Kristen: mitos dan kenyataan','Baca gratis','Buku audio'],{cs:.82}),
  L('bn','বাংলা','বাংলা','Bengali',420,60,'ইসলামে<br>নারী',['আপনার ভাষা বেছে নিন','সূচিপত্র','লেখক','যোগাযোগ','সত্য<br>উন্মোচন','ইসলামে নারী এবং ইহুদি-খ্রিস্টান ঐতিহ্যে নারী: মিথ ও বাস্তবতা','বিনামূল্যে পড়ুন','অডিও বই']),
  L('zh','中文','中文','Chinese',444,62,'伊斯兰教<br>中的女性',['选择语言','目录','作者','联系我们','揭示<br>真相','伊斯兰教中的女性与犹太-基督教传统中的女性：迷思与真实','免费阅读','有声书'],{cs:.86}),
  L('ja','日本語','日本語','Japanese',430,58,'イスラームに<br>おける女性',['言語を選択','目次','著者','お問い合わせ','真実を<br>明らかに','イスラームにおける女性と、ユダヤ・キリスト教の伝統における女性：神話と現実','無料で読む','オーディオブック'],{cs:.68}),
];

// words of the search: placeholder, nothing found (drafts, like every text here)
export const FIND = { en:['Type your language','No language found'], fr:['Tapez votre langue','Aucune langue trouvée'], es:['Escribe tu idioma','No se encontró el idioma'], de:['Sprache eingeben','Keine Sprache gefunden'], it:['Scrivi la tua lingua','Nessuna lingua trovata'], pt:['Digite o seu idioma','Idioma não encontrado'], ru:['Введите ваш язык','Язык не найден'], tr:['Dilinizi yazın','Dil bulunamadı'], ar:['اكتب لغتك','لم نجد هذه اللغة'], ur:['اپنی زبان لکھیں','زبان نہیں ملی'], id:['Ketik bahasa Anda','Bahasa tidak ditemukan'], bn:['আপনার ভাষা লিখুন','ভাষা পাওয়া যায়নি'], zh:['输入您的语言','未找到该语言'], ja:['言語を入力','言語が見つかりません'] };

// the other words of the site: home, download PDF, questions, reviews, my bookmarks, menu, continue
export const SITE = {
  fr:['Accueil','Télécharger le PDF','Questions','Avis','Mes signets','Menu','Continuer'],
  es:['Inicio','Descargar PDF','Preguntas','Reseñas','Mis marcadores','Menú','Continuar'],
  de:['Startseite','PDF laden','Fragen','Rezensionen','Meine Lesezeichen','Menü','Weiterlesen'],
  it:['Home','Scarica il PDF','Domande','Recensioni','I miei segnalibri','Menu','Continua'],
  pt:['Início','Baixar PDF','Perguntas','Avaliações','Meus marcadores','Menu','Continuar'],
  ru:['Главная','Скачать PDF','Вопросы','Отзывы','Мои закладки','Меню','Продолжить'],
  tr:['Ana sayfa','PDF indir','Sorular','Yorumlar','Yer imlerim','Menü','Devam et'],
  ar:['الرئيسية','تحميل PDF','أسئلة','آراء القراء','إشاراتي المرجعية','القائمة','متابعة القراءة'],
  ur:['سرورق','PDF ڈاؤن لوڈ','سوالات','تبصرے','میرے بک مارکس','مینو','پڑھنا جاری رکھیں'],
  id:['Beranda','Unduh PDF','Pertanyaan','Ulasan','Markah saya','Menu','Lanjutkan'],
  bn:['হোম','PDF ডাউনলোড','প্রশ্ন','পর্যালোচনা','আমার বুকমার্ক','মেনু','পড়া চালিয়ে যান'],
  zh:['首页','下载 PDF','问题','读者评价','我的书签','菜单','继续阅读'],
  ja:['ホーム','PDFをダウンロード','質問','レビュー','ブックマーク','メニュー','続きを読む'],
};
// said wherever a translation is not there yet, so nobody expects a translated chapter
export const NOTE = {
  fr:'Pour l’instant, les chapitres et le PDF sont en anglais.', es:'Por ahora, los capítulos y el PDF están en inglés.', de:'Die Kapitel und das PDF gibt es vorerst nur auf Englisch.',
  it:'Per ora i capitoli e il PDF sono in inglese.', pt:'Por enquanto, os capítulos e o PDF estão em inglês.', ru:'Пока главы и PDF доступны на английском языке.', tr:'Bölümler ve PDF şimdilik İngilizcedir.',
  ar:'الفصول وملف PDF متاحة حاليًا بالإنجليزية.', ur:'فی الحال ابواب اور PDF انگریزی میں ہیں۔', id:'Untuk saat ini, bab-bab dan PDF tersedia dalam bahasa Inggris.', bn:'আপাতত অধ্যায়গুলো ও PDF ইংরেজিতে আছে।', zh:'目前，各章节和 PDF 仅有英文版。', ja:'現在、各章とPDFは英語版のみです。',
};

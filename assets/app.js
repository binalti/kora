/* ===== COSTALIKA KORA — app ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TZ = 'Africa/Cairo';
const DAY = 864e5;

const S = {
  leagues: [], tables: {}, teams: [], news: [], egy: null, builtAt: '',
  favs: JSON.parse(localStorage.getItem('ck_favs') || '[]'),
  theme: localStorage.getItem('ck_theme') || 'dark',
  notify: localStorage.getItem('ck_notify') === '1',
  scores: new Map(),
};

const EGY_LEAGUE = { slug: 'egy.1', ar: 'الدوري المصري', country: 'مصر', group: 'عربي', order: 0, logo: '', egy: true };

/* ---------- utils ---------- */
// hide any broken crest/logo instead of showing a broken-image icon
document.addEventListener('error', (e) => {
  const t = e.target;
  if (t && t.tagName === 'IMG') t.style.visibility = 'hidden';
}, true);

const ARD = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
const arDigits = (s) => String(s === null || s === undefined ? '' : s).replace(/[0-9]/g, (d) => ARD[+d]);
const arNum = (n) => (n === null || n === undefined || n === '' ? '-' : arDigits(n));
function dayKey(d) {
  const x = new Date(d);
  return `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}${String(x.getDate()).padStart(2, '0')}`;
}
function dayOffset(n) { const d = new Date(); d.setDate(d.getDate() + n); return d; }
function fmtTime(iso) {
  try { return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit', timeZone: TZ, hour12: true, numberingSystem: 'arab' }).format(new Date(iso)); }
  catch { return ''; }
}
function fmtDay(iso) {
  try { return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ, numberingSystem: 'arab' }).format(new Date(iso)); }
  catch { return ''; }
}
const MONTHS_AR = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function arDate(str) {
  if (!str) return '';
  const m = String(str).match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (m) {
    const idx = ['january','february','march','april','may','june','july','august','september','october','november','december'].indexOf(m[2].toLowerCase());
    if (idx >= 0) return arDigits(m[1]) + ' ' + MONTHS_AR[idx] + ' ' + arDigits(m[3]);
  }
  return arDigits(str);
}
function relTime(iso) {
  if (!iso) return '';
  const diff = (Date.now() - new Date(iso)) / 60000;
  if (diff < 1) return 'الآن';
  if (diff < 60) return `من ${arNum(Math.round(diff))} دقيقة`;
  if (diff < 1440) return `من ${arNum(Math.round(diff / 60))} ساعة`;
  return `من ${arNum(Math.round(diff / 1440))} يوم`;
}
const STATUS_AR = {
  'First Half': 'الشوط الأول', 'Second Half': 'الشوط الثاني', 'Halftime': 'بين الشوطين',
  'Full Time': 'انتهت', 'Scheduled': 'لم تبدأ', 'Extra Time': 'وقت إضافي', 'Penalties': 'ركلات ترجيح',
  'Postponed': 'مؤجلة', 'Canceled': 'ملغية', 'Delayed': 'متأخرة', 'FT': 'انتهت', 'HT': 'بين الشوطين',
};
function statusAr(st) {
  const d = (st?.type?.description || '').trim();
  return STATUS_AR[d] || (st?.type?.state === 'post' ? 'انتهت' : d);
}
const AR = { teams: {}, leagues: {}, stats: {}, players: {} };
let PHOTOS = {};
const photoOf = (name) => (name && PHOTOS[name]) || '';
const PERSON_SVG = (sz, col) => `<svg viewBox="0 0 24 24" width="${sz}" height="${sz}" aria-hidden="true" style="fill:${col || 'currentColor'};opacity:.6"><circle cx="12" cy="8.1" r="4.1"/><path d="M12 13.5c-4.3 0-7.8 2.6-7.8 5.8V22h15.6v-2.7c0-3.2-3.5-5.8-7.8-5.8z"/></svg>`;
const CLUB_SUFFIX = /\s+(FC|AFC|CF|SC|AC|SV|VfL|FSV|CD|CA|CS|UD|RC|AS|US|SS|BK|IF|FF|KSV|SK)$/i;
const TR_MAP = [
  ['tch','تش'],['sch','ش'],['ch','تش'],['sh','ش'],['th','ث'],['ph','ف'],['kh','خ'],['gh','غ'],['ck','ك'],['qu','كو'],
  ['oo','و'],['ee','ي'],['ea','ي'],['ai','اي'],['ay','اي'],['ou','و'],['ow','و'],['oi','وي'],['oy','وي'],['au','و'],['ie','ي'],['ue','و'],
  ['tion','شن'],['sion','جن'],['a','ا'],['b','ب'],['c','ك'],['d','د'],['e','ي'],['f','ف'],['g','غ'],['h','ه'],['i','ي'],['j','ج'],
  ['k','ك'],['l','ل'],['m','م'],['n','ن'],['o','و'],['p','ب'],['q','ق'],['r','ر'],['s','س'],['t','ت'],['u','و'],['v','ف'],
  ['w','و'],['x','كس'],['y','ي'],['z','ز'],['é','ي'],['á','ا'],['í','ي'],['ó','و'],['ú','و'],['ñ','ني'],['ç','س'],['ã','ا'],['õ','و'],['ø','و'],['å','ا'],['ä','ا'],['ö','و'],['ü','و'],
];
function translit(word) {
  let w = word.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z' ]/g, '');
  const out = w.split(' ').map((word2) => {
    let x = word2;
    if (x.length > 3 && x.endsWith('e') && !/[aeiou]$/.test(x.slice(-2, -1))) x = x.slice(0, -1);
    for (const [k, v] of TR_MAP) x = x.split(k).join('\u0001' + v + '\u0002');
    x = x.replace(/\u0001|\u0002/g, '');
    x = x.replace(/(.)\1+/g, '$1');
    return x;
  }).join(' ');
  return out;
}
const NAME_TOKENS = {
  "abd":"عبد","abdallah":"عبدالله","abdel":"عبد","abdelaziz":"عبدالعزيز","abdelhamid":"عبدالحميد","abdelkader":"عبدالقادر","abdelkarim":"عبدالكريم","abdelmajid":"عبدالمجيد",
  "abdelrahim":"عبدالرحيم","abdelrahman":"عبدالرحمن","abdo":"عبده","abdu":"عبد","abdul":"عبد","abdulaziz":"عبدالعزيز","abdulelah":"عبدالإله","abdulkarim":"عبدالكريم",
  "abdulla":"عبدالله","abdullah":"عبدالله","abdulmalik":"عبدالملك","abdulrahman":"عبدالرحمن","abdulsalam":"عبدالسلام","abdurrahman":"عبدالرحمن","abu":"أبو","achraf":"أشرف",
  "adam":"آدم","adams":"آدامز","adel":"عادل","adil":"عادل","adrian":"أدريان","adrien":"أدريان","afonso":"أفونسو","afsha":"أفشة",
  "ahmad":"أحمد","ahmed":"أحمد","al":"ال","ala":"علاء","alaa":"علاء","alan":"آلان","alaoui":"العلوي","albert":"ألبرت",
  "alberto":"ألبرتو","alejandro":"أليخاندرو","alessandro":"أليساندرو","alessio":"أليسيو","alex":"أليكس","alexandre":"ألكسندر","ali":"علي","aliou":"أليو",
  "allan":"آلان","almeida":"ألميدا","alonso":"ألونسو","amadou":"أمادو","amar":"عمار","amin":"أمين","amine":"أمين","ammar":"عمار",
  "amr":"عمرو","amrani":"العمراني","anas":"أنس","anazi":"العنزي","andrade":"أندرادي","andrea":"أندريا","anis":"أنيس","anthony":"أنتوني",
  "antoine":"أنطوان","antonio":"أنطونيو","araujo":"أراوخو","arthur":"آرثر","ashour":"عاشور","ashraf":"أشرف","asiri":"العسيري","attia":"عطية",
  "augusto":"أوغوستو","awad":"عوض","axel":"أكسل","aya":"آية","ayman":"أيمن","aymen":"أيمن","ayoub":"أيوب","bafode":"بافودي",
  "bah":"باه","balushi":"البلوشي","bamba":"بامبا","barbosa":"باربوسا","bastos":"باستوس","belhaj":"بلحاج","ben":"بن","benali":"بن علي",
  "benjamin":"بنيامين","bennani":"بناني","bilal":"بلال","bin":"بن","boateng":"بواتينغ","boushal":"بوشال","brooks":"بروكس","bukhari":"البخاري",
  "busaidi":"البوسعيدي","caleb":"كالب","camara":"كامارا","campos":"كامبوس","cardoso":"كاردوسو","carlos":"كارلوس","carvalho":"كارفاليو","charlie":"تشارلي",
  "cheikh":"شيخ","christian":"كريستيان","christie":"كريستي","cisse":"سيسي","correia":"كوريا","costa":"كوستا","coulibaly":"كوليبالي","coutinho":"كوينيو",
  "cruz":"كروز","cunha":"كونيا","da":"دا","daan":"دان","dani":"داني","daniel":"دانيال","darko":"داركو","david":"ديفيد",
  "de":"دي","dean":"دين","dembele":"ديمبيلي","dennis":"دينيس","der":"دير","di":"دي","diallo":"ديالو","diarra":"ديارا",
  "dias":"دياس","diaye":"نداي","diego":"دييغو","diogo":"دييغو","djibril":"جبريل","djordje":"دجوردي","dosari":"الدوسري","dossari":"الدوسري","dawsari":"الدوسري","dawasari":"الدوسري",
  "duarte":"دوارتي","duwaihi":"الدويحي","edoardo":"إدواردو","edris":"إدريس","ehab":"إيهاب","el":"ال","elias":"إلياس","elneny":"النني",
  "elshenawy":"الشناوي","emam":"إمام","enzo":"إنزو","fabio":"فابيو","fady":"فادي","fahad":"فهد","fahd":"فهد","faisal":"فيصل",
  "fallatah":"فلاتة","faris":"فارس","fathi":"فتحي","fathy":"فتحي","fawaz":"فواز","fawzi":"فوزي","faysal":"فيصل","federico":"فيديريكو",
  "fernandes":"فرنانديز","fernandez":"فرنانديز","fernando":"فرناندو","ferreira":"فيريرا","filip":"فيليب","finn":"فين","florian":"فلوريان","fofana":"فوفانا",
  "forster":"فورستر","fouad":"فؤاد","francesco":"فرانشيسكو","francisco":"فرانسيسكو","fraser":"فريزر","freitas":"فريتاس","fuad":"فؤاد","furtado":"فورتادو",
  "gabriel":"غابرييل","gabriele":"غابرييلي","garcia":"غارسيا","ghamdi":"الغامدي","ghanem":"غانم","gharbi":"الغربي","ghazi":"غازي","giacomo":"جياكومو",
  "gil":"خيل","giovanni":"جيوفاني","gomaa":"جمعة","gomes":"غوميز","gonzalez":"غونزاليس","gustavo":"غوستافو","habib":"حبيب","haddad":"حداد",
  "haithem":"هيثم","hajj":"حاج","hakim":"حكيم","hakimi":"حكيمي","hala":"هالة","halabi":"الحلبي","hamada":"حمادة","hamdan":"حمدان",
  "hamdi":"حمدي","hamza":"حمزة","hani":"هاني","hany":"هاني","harbi":"الحربي","harold":"هارولد","harvey":"هارفي","hasan":"حسن",
  "hassan":"حسن","hatem":"حاتم","hatim":"حاتم","hawsawi":"الهوساوي","hayden":"هايدن","hazem":"حازم","hegazi":"حجازي","hicham":"هشام",
  "hijazi":"حجازي","hisham":"هشام","hossam":"حسام","hugo":"هوغو","husain":"حسين","husam":"حسام","hussain":"حسين","hussein":"حسين",
  "ibraheem":"إبراهيم","ibrahim":"إبراهيم","ibrahima":"إبراهيما","idris":"إدريس","idrissa":"إدريسا","idrissi":"الإدريسي","isa":"عيسى","isaac":"إسحاق",
  "islam":"إسلام","ismaeel":"إسماعيل","ismail":"إسماعيل","issa":"عيسى","ivan":"إيفان","jabbar":"جبار","jaber":"جابر","jack":"جاك",
  "jacob":"جاكوب","jamal":"جمال","james":"جيمس","jan":"يان","jasper":"ياسبر","javier":"خافيير","jay":"جاي","jayden":"جايدن",
  "jean":"جان","jens":"ينس","jesse":"جيسي","joel":"جويل","jon":"جون","jonah":"جوناه","jonathan":"جوناثان","jorge":"خورخي",
  "joseph":"جوزيف","josh":"جوش","juan":"خوان","julian":"خوليان","julien":"جوليان","julio":"خوليو","junior":"جونيور","justin":"جاستن",
  "kaabi":"الكعبي","kamal":"كمال","karim":"كريم","kassem":"قاسم","keita":"كيتا","kevin":"كيفن","khaibari":"الخيبري","khaled":"خالد",
  "khalid":"خالد","khelifi":"خليفي","khulaif":"خليف","kim":"كيم","kindi":"الكندي","kone":"كوني","konstantinos":"كونستانتينوس","kuiper":"كويبر",
  "la":"لا","lahlou":"لحلو","lamine":"لامين","le":"لو","lee":"لي","leo":"ليو","leon":"ليون","leonardo":"ليوناردو",
  "lima":"ليما","lion":"ليون","lopes":"لوبيز","lopez":"لوبيز","lorenzo":"لورينزو","louis":"لويس","luca":"لوكا","lucas":"لوكاس",
  "luis":"لويس","luka":"لوكا","lukas":"لوكاس","mabrouk":"مبروك","machado":"ماتشادو","mack":"ماك","magdy":"مجدي","mahdi":"مهدي",
  "maher":"ماهر","mahmoud":"محمود","majed":"ماجد","majid":"ماجد","majrashi":"المجرشي","malik":"مالك","mamadou":"مامادو","mansour":"منصور",
  "mansouri":"المنصوري","marc":"مارك","marco":"ماركو","mario":"ماريو","martin":"مارتن","martinez":"مارتينيز","marvin":"مارفن","marwan":"مروان",
  "marzouk":"مرزوق","marzouq":"مرزوق","masri":"مصري","mathis":"ماتيس","mathys":"ماتيس","matos":"ماتوس","matteo":"ماتيو","mattia":"ماتيا",
  "max":"ماكس","maximilian":"ماكسيميليان","mazen":"مازن","mazrouei":"المزروعي","medhat":"مدحت","mees":"ميس","melo":"ميلو","melvin":"ملفين",
  "mendes":"مينديز","mendy":"ميندي","menna":"منة","mensah":"مينساه","meziane":"مزيان","michael":"مايكل","michele":"ميكيلي","miguel":"ميغيل",
  "mikel":"ميكيل","milan":"ميلان","miranda":"ميراندا","misrati":"مصراتي","mohamad":"محمد","mohamed":"محمد","mohammad":"محمد","mohammed":"محمد",
  "mohsen":"محسن","monteiro":"مونتيرو","moreira":"موريرا","moreno":"مورينو","mortada":"مرتضى","mostafa":"مصطفى","mouhamadou":"محمدو","mouhamed":"محمد",
  "mounir":"منير","moura":"مورا","moussa":"موسى","moustafa":"مصطفى","mubarak":"مبارك","muhammad":"محمد","muhammed":"محمد","muhannad":"مهند",
  "muhsin":"محسن","murtada":"مرتضى","musa":"موسى","mustafa":"مصطفى","mutairi":"المطيري","nabil":"نبيل","nael":"نائل","naji":"ناجي",
  "naser":"ناصر","nasser":"ناصر","nathanael":"ناثانيل","navarro":"نافارو","nawaf":"نواف","ndiaye":"نداي","nesma":"نسمة","neto":"نيتو",
  "neves":"نيفيس","nick":"نيك","nicolas":"نيكولاس","niklas":"نيكلاس","nils":"نيلس","noah":"نواه","nour":"نور","nunes":"نونيس",
  "nur":"نور","oliveira":"أوليفيرا","oliver":"أوليفر","omar":"عمر","omri":"عمري","osama":"أسامة","oskar":"أوسكار","otaibi":"العتيبي",
  "othman":"عثمان","otto":"أوتو","oussama":"أسامة","owen":"أوين","owusu":"أووسو","park":"بارك","patrick":"باتريك","pau":"باو",
  "paulo":"باولو","pedro":"بيدرو","pereira":"بيريرا","perez":"بيريز","philipp":"فيليب","pierre":"بيير","pinto":"بينتو","qahtani":"القحطاني",
  "qasem":"قاسم","qassem":"قاسم","rachid":"رشيد","radif":"رديف","rafael":"رافاييل","rakan":"راكان","ramadan":"رمضان","rami":"رامي",
  "ramirez":"راميريز","ramos":"راموس","ramy":"رامي","ramzi":"رمزي","rana":"رنا","rashid":"رشيد","rashidi":"الرشيدي","rayan":"ريان",
  "reis":"ريس","riad":"رياض","ribeiro":"ريبيرو","robin":"روبن","rocha":"روشا","rodrigo":"رودريغو","rodriguez":"رودريغيز","ryan":"رايان",
  "saad":"سعد","saber":"صابر","sabri":"صبري","saeed":"سعيد","sahafi":"الصحفي","said":"سعيد","salah":"صلاح","salama":"سلامة",
  "saleh":"صالح","salem":"سالم","salih":"صالح","samba":"سامبا","sami":"سامي","samir":"سمير","samuel":"صامويل","sanchez":"سانشيز",
  "sane":"سانيه","santiago":"سانتياغو","santos":"سانتوس","sarr":"سار","saud":"سعود","sebastian":"سيباستيان","sekou":"سيكو","sem":"سيم",
  "shaikh":"شيخ","shami":"الشامي","shammari":"الشمري","shamri":"الشمري","shamsi":"الشامسي","shanqiti":"الشنقيطي","sharahili":"الشراحيلي","sharif":"شريف",
  "sheikh":"شيخ","shenawy":"الشناوي","sherif":"شريف","shika":"شيكا","sibyani":"الصبياني","silas":"سيلاس","silva":"سيلفا","silveira":"سيلفيرا",
  "simon":"سيمون","simone":"سيموني","smith":"سميث","soares":"سواريس","sobhi":"صبحي","sory":"سوري","sousa":"سوزا","souza":"سوزا",
  "spencer":"سبنسر","stefano":"ستيفانو","steven":"ستيفن","subaie":"السبيعي","subiani":"الصبياني","sulaiman":"سليمان","sulayhim":"السليهم","suleiman":"سليمان",
  "sultan":"سلطان","suwaidi":"السويدي","tambakti":"تمبكتي","tamer":"تامر","tarek":"طارق","tariq":"طارق","tavares":"تافاريس","teixeira":"تيكسيرا",
  "theo":"تيو","thiago":"تياغو","thijs":"تايس","thomas":"توماس","tiago":"تياغو","tim":"تيم","tobias":"توبياس","tom":"توم",
  "toni":"توني","torres":"توريس","toumi":"تومي","toure":"توريه","traore":"تراوري","trezeguet":"تريزيغيه","turki":"تركي","tyler":"تايلر",
  "umar":"عمر","unai":"أوناي","usama":"أسامة","uthman":"عثمان","van":"فان","vaz":"فاز","veljko":"فيلكو","vieira":"فييرا",
  "waled":"وليد","waleed":"وليد","walid":"وليد","william":"ويليام","yacoub":"يعقوب","yahya":"يحيى","yanis":"يانيس","yannick":"يانيك",
  "yaqoub":"يعقوب","yaser":"ياسر","yasser":"ياسر","yassin":"ياسين","yassine":"ياسين","younes":"يونس","younis":"يونس","yousef":"يوسف",
  "yousif":"يوسف","youssef":"يوسف","yusuf":"يوسف","zahrani":"الزهراني","zaid":"زيد","zaidi":"زايدي","zakaria":"زكريا","zaki":"زكي",
  "zayed":"زايد","ziad":"زياد","ziyad":"زياد","zizo":"زيزو",
};



function playerTranslit(name) {
  const parts = String(name).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/['\u2019]/g, '').replace(/[^a-z\-\s]/g, ' ').split(/[\s\-]+/).filter(Boolean);
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    const t = parts[i];
    const hit = NAME_TOKENS[t];
    if (hit) {
      const joinNext = t === 'al' || t === 'el' || t === 'abd' || t === 'abdu' || t === 'abdul';
      if (joinNext && i + 1 < parts.length) {
        let nx = NAME_TOKENS[parts[i + 1]] || translit(parts[i + 1]);
        if (nx.startsWith('ال')) { out.push(nx); i++; continue; }
        out.push(hit + nx);
        i++;
        continue;
      }
      out.push(hit);
      continue;
    }
    let tr = translit(t);
    if (tr) {
      if (/^o/.test(t) && tr[0] === 'و') tr = 'أ' + tr;
      else if (/^[ei]/.test(t) && tr[0] === 'ي') tr = 'إ' + tr;
      else if (/^a/.test(t) && tr[0] === 'ا') tr = 'أ' + tr.slice(1);
      out.push(tr);
    }
  }
  return out.join(' ').trim();
}

function arName(name) {
  if (!name) return '';
  if (AR.teams[name]) return AR.teams[name];
  const hit = S.teams.find((t) => t.name === name);
  if (hit && hit.name_ar) return hit.name_ar;
  const bare = name.replace(CLUB_SUFFIX, '').trim();
  if (bare !== name && AR.teams[bare]) return AR.teams[bare];
  if (/[\u0600-\u06FF]/.test(name)) return name;
  return translit(name) || name;
}
function teamAr(name) { return arName(name); }
function playerAr(name) {
  if (!name) return '';
  const hit = AR.players && AR.players[name];
  if (hit && !/[A-Za-z]/.test(hit)) return hit.replace(/\s*\([^)]*\)\s*$/, '');
  if (/[\u0600-\u06FF]/.test(name) && !/[A-Za-z]/.test(name)) return name;
  let out = playerTranslit(name);
  if (!out || /[A-Za-z]/.test(out)) out = out.replace(/[A-Za-z]/g, '').trim();
  return out || name;
}
function leagueAr(name) {
  if (!name) return '';
  const base = String(name).split(',')[0].trim();
  return AR.leagues[base] || OTHER_AR[base] || AR.leagues[name] || OTHER_AR[name] || base;
}
function crestUrl(team) {
  if (!team) return '';
  const logos = team.logos || [];
  const url = team.logo || (logos[0] && logos[0].href) || '';
  return url ? url.replace('/500/', '/500/') : '';
}
function crest(team, cls = 'crest') {
  const url = crestUrl(team);
  const name = esc(team?.displayName || team?.name || '');
  if (!url) return `<span class="${cls}-fb">${esc((team?.abbreviation || team?.displayName || '?').slice(0, 3))}</span>`;
  return `<img class="${cls}" src="${esc(url)}" alt="${name}" loading="lazy" onerror="this.style.visibility='hidden'">`;
}
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 2400);
}
function sheet(html) {
  const w = $('#sheet');
  $('#sheetBody').innerHTML = html;
  w.hidden = false;
  w.querySelector('[data-close]').onclick = closeSheet;
}
function closeSheet() { $('#sheet').hidden = true; }
function isFav(id) { return S.favs.some((f) => f.id === id); }
function toggleFav(t, slug) {
  if (!t?.id) return;
  const i = S.favs.findIndex((f) => f.id === t.id);
  if (i >= 0) S.favs.splice(i, 1);
  else S.favs.push({ id: t.id, name: t.displayName || t.name, name_ar: teamAr(t.displayName || t.name), logo: crestUrl(t), slug });
  localStorage.setItem('ck_favs', JSON.stringify(S.favs));
  toast(i >= 0 ? 'اتشالت من المفضلة' : 'اتضافت للمفضلة ⭐');
}

/* ---------- network ---------- */
const memCache = new Map();
async function api(url, ttl = 45000) {
  const now = Date.now();
  const hit = memCache.get(url);
  if (hit && now - hit.t < ttl) return hit.v;
  let stored = null;
  try { stored = JSON.parse(sessionStorage.getItem('ckc_' + url) || 'null'); } catch { }
  if (stored && now - stored.t < ttl) { memCache.set(url, stored); return stored.v; }
  const grab = async (u) => {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 14000);
    try {
      const r = await fetch(u, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally { clearTimeout(to); }
  };
  let v;
  try {
    v = await grab(url);
  } catch (e) {
    const alt = url.replace('//site.api.espn.com/', '//site.web.api.espn.com/');
    if (alt === url) throw e;
    v = await grab(alt);
  }
  const rec = { t: now, v };
  memCache.set(url, rec);
  try { sessionStorage.setItem('ckc_' + url, JSON.stringify(rec)); } catch { }
  return v;
}
const ESPN = localStorage.getItem('ck_espn') || 'https://site.api.espn.com/apis/site/v2/sports/soccer';
const scoreboard = (slug, date) => api(`${ESPN}/${slug}/scoreboard?dates=${date}&limit=100`, 45000);
const standingsApi = (slug) => api(`https://site.api.espn.com/apis/v2/sports/soccer/${slug}/standings`, 3e5);
const summaryApi = (slug, id) => api(`${ESPN}/${slug}/summary?event=${id}`, 6e4);

async function loadStatic() {
  const j = async (p) => { try { const r = await fetch(p + '?v=' + Math.floor(Date.now() / 6e5)); return r.ok ? r.json() : null; } catch { return null; } };
  const [lg, tb, tm, nw, eg, bd, fg, ar] = await Promise.all([
    j('data/leagues.json'), j('data/tables.json'), j('data/teams.json'), j('data/news.json'), j('data/egy.json'), j('data/built.json'), j('data/filgoal.json'), j('data/ar.json'),
  ]);
  if (ar) { AR.teams = ar.teams || {}; AR.leagues = ar.leagues || {}; AR.stats = ar.stats || {}; }
  try {
    const rp = await j('data/ar-players.json');
    if (rp && rp.players) AR.players = rp.players;
  } catch { }
  try {
    const pp = await j('data/player-photos.json');
    if (pp && pp.photos) PHOTOS = pp.photos;
  } catch { }
  S.leagues = lg || [];
  S.tables = tb || {};
  S.teams = tm || [];
  S.news = nw || [];
  S.egy = eg || null;
  S.builtAt = bd?.builtAt || '';
  S.fg = fg || null;
}


/* ---------- Egyptian league (FilGoal feed) ---------- */
const EGY_LEAGUE_HINTS = ['مصري', 'مصر', 'أفريقيا', 'افريقيا'];
function egyDayKey(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function egyFor(offset = 0) {
  const days = (S.fg && S.fg.days) || {};
  const list = days[egyDayKey(offset)] || [];
  return list.filter((m) => EGY_LEAGUE_HINTS.some((h) => (m.league || '').includes(h)));
}
function egyToday() { return egyFor(0); }
function fgKick(m) {
  if (m.start) return `<span class="kick">${esc(fmtTime(m.start))}</span>`;
  return m.time ? `<span class="kick">${esc(m.time)}</span>` : '';
}
function fgStatus(m) {
  const st = (m.status || '').trim();
  if (!st) return fgKick(m);
  if (st.includes('انتهت')) return '<span class="pill ft">انتهت</span>';
  if (st.includes('لم تبدأ') || st.includes('قريبا') || st.includes('لم تبدا')) return fgKick(m);
  return `<span class="pill live">${esc(st)}</span>`;
}
function fgCard(m) {
  const hasScore = (m.home_score || m.away_score) && m.status && !m.status.includes('لم تبدأ');
  const mid = hasScore
    ? `<span class="score">${arNum(m.home_score || '0')} - ${arNum(m.away_score || '0')}</span>${fgStatus(m)}`
    : fgStatus(m);
  return `<a class="match ${m.status && !m.status.includes('انتهت') && !m.status.includes('لم تبدأ') ? 'is-live' : ''}" href="${esc(m.url || '#')}" target="_blank" rel="noopener">
    <div class="team">${m.home_logo ? `<img class="crest" src="${esc(m.home_logo)}" alt="" loading="lazy">` : ''}<span class="team-name">${esc(m.home)}</span></div>
    <div class="match-mid">${mid}</div>
    <div class="team away">${m.away_logo ? `<img class="crest" src="${esc(m.away_logo)}" alt="" loading="lazy">` : ''}<span class="team-name">${esc(m.away)}</span></div>
  </a>`;
}
function egyBlock(offset = 0) {
  const list = egyFor(offset);
  if (!list.length) return '';
  return `<div class="league-block">
    <div class="league-head"><span style="font-size:15px">🇪🇬</span><span>الدوري المصري</span><span class="flag">فيلجول</span></div>
    ${list.map(fgCard).join('')}
  </div>`;
}

/* ---------- shared components ---------- */
function pillFor(m) {
  const st = m.status || {};
  const state = st.type?.state;
  if (state === 'in') return `<span class="pill live">${esc(statusAr(st))}</span>`;
  if (state === 'post') return `<span class="pill ft">انتهت</span>`;
  return '';
}
function matchCard(m, opts = {}) {
  const c = m.competitions?.[0] || {};
  const comps = c.competitors || [];
  const home = comps.find((x) => x.homeAway === 'home') || comps[0] || {};
  const away = comps.find((x) => x.homeAway === 'away') || comps[1] || {};
  const state = m.status?.type?.state;
  const live = state === 'in';
  const post = state === 'post';
  const hs = home.score, as = away.score;
  const scoreTxt = live || post ? `<span class="score">${arNum(hs)} - ${arNum(as)}</span>` : `<span class="score dim">${fmtTime(m.date)}</span>`;
  const mid = live ? `${scoreTxt}<span class="pill live">${arDigits(m.status?.displayClock || '')}</span>`
    : post ? `${scoreTxt}<span class="pill ft">${esc(statusAr(m.status))}</span>`
      : `${scoreTxt}`;
  const tv = (c.broadcasts || []).flatMap((b) => b.names || []).slice(0, 2);
  const href = `#/match/${opts.slug}/${m.id}`;
  return `<a class="match ${live ? 'is-live' : ''}" href="${href}">
    <div class="team">${crest(home.team)}<span class="team-name">${esc(teamAr(home.team?.displayName || ''))}</span></div>
    <div class="match-mid">${mid}</div>
    <div class="team away">${crest(away.team)}<span class="team-name">${esc(teamAr(away.team?.displayName || ''))}</span></div>
    ${tv.length ? `<div class="match-foot">${tv.map((n) => `<span class="tv-tag">📺 ${esc(n)}</span>`).join('')}</div>` : ''}
  </a>`;
}
function leagueBlock(slug, league, matches, other) {
  if (!matches.length) return '';
  const lg = league || S.leagues.find((l) => l.slug === slug) || {};
  const head = `<div class="league-head">
      ${lg.logo ? `<img src="${esc(lg.logo)}" alt="" loading="lazy">` : ''}
      <span>${esc(lg.ar || lg.name_en || slug)}</span>
      <span class="flag">${esc(lg.country || '')}</span>
    </div>`;
  const headLink = other ? head : `<a class="league-head" href="#/league/${slug}">
      ${lg.logo ? `<img src="${esc(lg.logo)}" alt="" loading="lazy">` : ''}
      <span>${esc(lg.ar || lg.name_en || slug)}</span>
      <span class="flag">${esc(lg.country || '')}</span>
    </a>`;
  return `<div class="league-block">${headLink}${matches.map((m) => matchCard(m, { slug })).join('')}</div>`;
}
function skeletons(n = 4) { return Array.from({ length: n }, () => '<div class="skel"></div>').join(''); }
function emptyBox(icon, title, sub) {
  return `<div class="empty"><div class="em-ic">${icon}</div><b>${esc(title)}</b><span>${esc(sub)}</span></div>`;
}

/* ---------- data assembly ---------- */
const OTHER_AR = {
  'A-League Men': 'الدوري الأسترالي', 'A-League': 'الدوري الأسترالي', 'A-League Women': 'الدوري الأسترالي للسيدات', 'Scottish Premiership': 'الدوري الأسكتلندي',
  'Liga MX': 'الدوري المكسيكي', 'MLS': 'الدوري الأمريكي', 'Turkish Super Lig': 'الدوري التركي',
  'Belgian Pro League': 'الدوري البلجيكي', 'Greek Super League': 'الدوري اليوناني',
  'Swiss Super League': 'الدوري السويسري', 'Austrian Bundesliga': 'الدوري النمساوي',
  'Copa Libertadores': 'كوبا ليبرتادوريس', 'Copa Sudamericana': 'كوبا سودأمريكانا',
  'Brazilian Serie A': 'الدوري البرازيلي', 'Argentine Liga Profesional de Futbol': 'الدوري الأرجنتيني',
  'Club Friendly': 'مباريات ودية', 'Club Friendlies': 'مباريات ودية',
  'Egyptian Premier League': 'الدوري المصري', 'CAF Champions League': 'دوري أبطال أفريقيا',
  'CAF Confederation Cup': 'كأس الكونفدرالية', 'English FA Cup': 'كأس إنجلترا',
  'Copa del Rey': 'كأس ملك إسبانيا', 'Coppa Italia': 'كأس إيطاليا', 'DFB-Pokal': 'كأس ألمانيا',
  'Coupe de France': 'كأس فرنسا', 'English Carabao Cup': 'كأس الرابطة الإنجليزية',
  'English League Championship': 'دوري الدرجة الأولى الإنجليزي', '2. Bundesliga': 'الدرجة الثانية الألماني',
  'Spanish LALIGA 2': 'الدرجة الثانية الإسباني', 'Italian Serie B': 'الدرجة الثانية الإيطالي',
  'French Ligue 2': 'الدرجة الثانية الفرنسي', 'UEFA Champions League': 'دوري أبطال أوروبا',
  'UEFA Europa League': 'الدوري الأوروبي', 'FIFA World Cup': 'كأس العالم', 'Africa Cup of Nations': 'كأس الأمم الأفريقية',
};

// ESPN league id → the slug the app tracks (ids verified against ESPN's scoreboard payloads)
const LEAGUE_ID = {
  '700': 'eng.1', '740': 'esp.1', '730': 'ita.1', '720': 'ger.1', '710': 'fra.1',
  '775': 'uefa.champions', '776': 'uefa.europa', '715': 'por.1', '725': 'ned.1',
  '21231': 'ksa.1', '3908': 'caf.nations', '606': 'fifa.world',
};
const lidOf = (e) => ((e.uid || '').match(/~l:(\d+)~/) || [])[1];

async function dayMatches(dateStr, slugs) {
  const want = slugs || S.leagues.map((l) => l.slug);
  const wantAll = want.length >= S.leagues.length;
  let events = null;
  // one request per day covers every competition — much lighter on a phone than one per league
  try {
    const d = await api(`${ESPN}/all/scoreboard?dates=${dateStr}&limit=1000`, 45000);
    events = d.events || [];
  } catch { events = null; }
  if (!events || !events.length) {
    // fallback: ask the tracked leagues one by one
    const res = await Promise.all(want.map((slug) => scoreboard(slug, dateStr)
      .then((d) => ({ slug, events: d.events || [] }))
      .catch(() => ({ slug, events: [] }))));
    return res.filter((r) => r.events.length)
      .map((r) => ({ slug: r.slug, league: S.leagues.find((l) => l.slug === r.slug), events: r.events }));
  }
  const bySlug = new Map();
  const other = new Map();
  for (const e of events) {
    const slug = LEAGUE_ID[lidOf(e)];
    if (slug && want.includes(slug)) {
      if (!bySlug.has(slug)) bySlug.set(slug, []);
      bySlug.get(slug).push(e);
    } else if (wantAll) {
      const name = e.competitions?.[0]?.altGameNote || 'دوريات تانية';
      if (!other.has(name)) other.set(name, []);
      other.get(name).push(e);
    }
  }
  const blocks = [];
  for (const [slug, evs] of bySlug) blocks.push({ slug, league: S.leagues.find((l) => l.slug === slug), events: evs });
  for (const [name, evs] of other) {
    const lid = lidOf(evs[0] || {});
    blocks.push({
      slug: 'all', other: true,
      league: { slug: 'all', ar: leagueAr(name), country: '', logo: lid ? `https://a.espncdn.com/i/leaguelogos/soccer/500/${lid}.png` : '' },
      events: evs,
    });
  }
  const order = new Map(S.leagues.map((l) => [l.slug, l.order]));
  blocks.sort((a, b) => ((order.get(a.slug) ?? 900) - (order.get(b.slug) ?? 900)) || String(a.league?.ar || '').localeCompare(String(b.league?.ar || ''), 'ar'));
  return blocks;
}

function flatten(blocks) {
  const out = [];
  for (const b of blocks) for (const e of b.events) out.push({ ...e, _slug: b.slug, _league: b.league });
  return out.sort((a, b) => new Date(a.date) - new Date(b.date));
}

/* ---------- router ---------- */
const routes = [];
function route(re, fn) { routes.push({ re, fn }); }
function go() {
  const hash = location.hash.replace(/^#\/?/, '') || '';
  const view = $('#view');
  const [, tab] = hash.split('/');
  const path = hash.split('?')[0];
  $$('#tabbar a').forEach((a) => a.classList.toggle('on', a.dataset.tab === (path.split('/')[0] || 'home')));
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) { view.scrollTop = 0; window.scrollTo({ top: 0 }); r.fn(view, m); return; }
  }
  view.innerHTML = emptyBox('🧭', 'الصفحة مش موجودة', 'ارجع للرئيسية من الشريط تحت.');
}
window.addEventListener('hashchange', go);

/* ---------- HOME ---------- */
route(/^$|^home$/, async (view) => {
  const today = dayKey(dayOffset(0));
  view.innerHTML = `
    <section class="hero hero-cover">
      <div class="hero-shot">
        <img src="assets/banner.jpg" alt="كوستاليكا كورة — COSTALIKA KORA" width="1600" height="900" fetchpriority="high">
      </div>
      <p class="hero-sub">كل ماتشات النهاردة، النتايج لحظة بلحظة، الجداول، والأخبار… في مكان واحد.</p>
      <div class="hero-stats">
        <div class="hero-stat live"><b id="hsLive">-</b><span>مباشر دلوقتي</span></div>
        <div class="hero-stat"><b id="hsToday">-</b><span>ماتش النهاردة</span></div>
        <div class="hero-stat"><b id="hsLeagues">${arNum(S.leagues.length + 1)}</b><span>دوري</span></div>
      </div>
    </section>
    <div id="homeEgy"></div>
    <div id="homeLive"></div>
    <div id="homeToday"><div class="sec"><div class="sec-head"><h2>ماتشات النهاردة</h2></div><div class="stack">${skeletons(5)}</div></div></div>
    <div id="homeDone"></div>
    <div id="homeNews"></div>`;

  // news + Egyptian matches first (local, instant)
  renderHomeNews();
  const egyEl = $('#homeEgy');
  if (egyEl) {
    const list = egyToday();
    egyEl.innerHTML = list.length ? `<div class="sec"><div class="sec-head"><h2>الدوري المصري النهاردة</h2><a href="#/league/egy.1">الجدول</a></div>
      <div class="stack">${egyBlock()}</div></div>` : '';
  }

  try {
    const blocks = await dayMatches(today);
    const all = flatten(blocks);
    const live = all.filter((m) => m.status?.type?.state === 'in');
    const eg = egyToday();
    const egLive = eg.filter((m) => m.status && !m.status.includes('انتهت') && !m.status.includes('لم تبدأ'));
    $('#hsLive').textContent = arNum(live.length + egLive.length);
    $('#hsToday').textContent = arNum(all.length + eg.length);
    const order = new Map(S.leagues.map((l) => [l.slug, l.order]));
    blocks.sort((a, b) => (order.get(a.slug) ?? 99) - (order.get(b.slug) ?? 99));

    if (live.length) {
      $('#homeLive').innerHTML = `<div class="sec">
        <div class="sec-head"><h2>مباشر دلوقتي</h2><a href="#/matches">شوف الكل</a></div>
        <div class="rail">${live.map((m) => liveCard(m)).join('')}</div></div>`;
    }
    const upcoming = blocks.map((b) => ({ ...b, events: b.events.filter((e) => e.status?.type?.state !== 'post') }));
    const done = blocks.map((b) => ({ ...b, events: b.events.filter((e) => e.status?.type?.state === 'post') })).filter((b) => b.events.length);
    const main = upcoming.filter((b) => b.events.length && !b.other);
    const otherB = upcoming.filter((b) => b.events.length && b.other);
    const html = [...main, ...otherB.slice(0, 3)].map((b) => leagueBlock(b.slug, b.league, b.events, b.other)).join('');
    $('#homeToday').innerHTML = `<div class="sec"><div class="sec-head"><h2>ماتشات النهاردة</h2><a href="#/matches">الجدول الكامل</a></div>
      <div class="stack">${html || emptyBox('⚽', 'مفيش ماتشات النهاردة', 'بص على بكرة أو على الدوريات التانية من صفحة الماتشات.')}</div></div>`;
    const doneEl = $('#homeDone');
    if (doneEl) doneEl.innerHTML = done.length ? `<div class="sec"><div class="sec-head"><h2>خلصت النهاردة</h2></div><div class="stack">${done.slice(0, 4).map((b) => leagueBlock(b.slug, b.league, b.events, b.other)).join('')}</div></div>` : '';
  } catch (e) {
    $('#homeToday').innerHTML = `<div class="sec"><div class="error-box">مش قادرين نجيب ماتشات النهاردة دلوقتي. اسحب لتحديث الصفحة أو جرّب تاني بعد شوية.</div></div>`;
  }
});

function liveCard(m) {
  const c = m.competitions?.[0] || {};
  const comps = c.competitors || [];
  const home = comps.find((x) => x.homeAway === 'home') || comps[0] || {};
  const away = comps.find((x) => x.homeAway === 'away') || comps[1] || {};
  const lg = m._league || {};
  return `<a class="live-card" href="#/match/${m._slug}/${m.id}">
    <div class="lg">${lg.logo ? `<img src="${esc(lg.logo)}" alt="">` : ''}<span>${esc(lg.ar || '')}</span>
      <span class="pill live" style="margin-inline-start:auto">${arDigits(m.status?.displayClock || '')}</span></div>
    <div class="live-row"><span class="t">${crest(home.team)} ${esc(teamAr(home.team?.displayName || ''))}</span><span class="s">${arNum(home.score)}</span></div>
    <div class="live-row"><span class="t">${crest(away.team)} ${esc(teamAr(away.team?.displayName || ''))}</span><span class="s">${arNum(away.score)}</span></div>
  </a>`;
}

function renderHomeNews() {
  const el = $('#homeNews');
  if (!el) return;
  const top = S.news.slice(0, 5);
  if (!top.length) return;
  el.innerHTML = `<div class="sec"><div class="sec-head"><h2>آخر الأخبار</h2><a href="#/news">كل الأخبار</a></div>
    <div class="stack">${top.map((n) => newsItem(n)).join('')}</div></div>`;
}
function newsItem(n) {
  return `<a class="news-item" href="${esc(n.link)}" target="_blank" rel="noopener">
    <div><h3>${esc(n.title)}</h3><div class="news-meta"><span class="src-chip">${esc(n.source)}</span><span>${esc(relTime(n.date))}</span></div></div>
    ${n.image ? `<img src="${esc(n.image)}" alt="" loading="lazy" onerror="this.style.display='none'">` : ''}
  </a>`;
}

/* ---------- MATCHES ---------- */
const DAYS = [{ k: 0, label: 'النهاردة' }, { k: -1, label: 'امبارح' }, { k: 1, label: 'بكرة' }];
let matchState = { day: 0, league: 'all' };
route(/^matches$/, async (view) => {
  view.innerHTML = `
    <div class="daytabs">${DAYS.map((d) => `<button data-day="${d.k}" class="${matchState.day === d.k ? 'on' : ''}">${d.label}</button>`).join('')}
      <a class="cal-open" href="#/calendar"><svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2.4"/><path d="M3.5 10h17M8 3.2v3.4M16 3.2v3.4"/></svg>يوم تاني</a></div>
    <div class="chips" id="mChips"></div>
    <div id="mList" class="stack">${skeletons(6)}</div>`;
  renderChips();
  $$('#view .daytabs button').forEach((b) => b.onclick = () => { matchState.day = Number(b.dataset.day); go(); });
  await renderMatchList();
});
function renderChips() {
  const el = $('#mChips'); if (!el) return;
  const all = [{ slug: 'all', ar: 'كل الدوريات' }, ...S.leagues];
  el.innerHTML = all.map((l) => `<button class="chip ${matchState.league === l.slug ? 'on' : ''}" data-lg="${l.slug}">
    ${l.logo ? `<img src="${esc(l.logo)}" alt="">` : ''}${esc(l.ar)}</button>`).join('');
  $$('#mChips .chip').forEach((c) => c.onclick = () => { matchState.league = c.dataset.lg; renderChips(); renderMatchList(); });
}
async function renderMatchList() {
  const list = $('#mList'); if (!list) return;
  const date = dayKey(dayOffset(matchState.day));
  const slugs = matchState.league === 'all' ? S.leagues.map((l) => l.slug) : [matchState.league];
  list.innerHTML = skeletons(6);
  const blocks = await dayMatches(date, slugs);
  if (!blocks.length) {
    list.innerHTML = emptyBox('📅', 'مفيش ماتشات في اليوم ده', 'جرّب يوم تاني أو دوري تاني من الفلاتر فوق.');
    return;
  }
  const order = new Map(S.leagues.map((l) => [l.slug, l.order]));
  blocks.sort((a, b) => (order.get(a.slug) ?? 99) - (order.get(b.slug) ?? 99));
  const total = blocks.reduce((n, b) => n + b.events.length, 0);
  const egyBlockHtml = matchState.league === 'all' ? egyBlock(matchState.day) : '';
  list.innerHTML = `<div class="tiny muted" style="margin:0 2px 4px">${arNum(total)} ماتش · ${esc(fmtDay(dayOffset(matchState.day).toISOString()))}</div>` +
    egyBlockHtml +
    blocks.map((b) => leagueBlock(b.slug, b.league, b.events, b.other)).join('');
}

/* ---------- CALENDAR (v2 — the heart of the app) ---------- */
const WEEK_AR = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
const WEEK_SHORT = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];
const calState = { y: new Date().getFullYear(), m: new Date().getMonth(), sel: null, team: null };
const calIndex = { days: {}, builtAt: '', loaded: false };
const calCounts = new Map();      // ymd -> {n, t}  (live fallback for days outside the index)
const calDays = new Map();        // ymd -> {blocks, off, egy}  (day matches, cached)
const calTeam = { key: '', map: new Map(), loading: false };

const p2 = (n) => String(n).padStart(2, '0');
const ymdOf = (d) => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}`;
const dateOfYmd = (s) => new Date(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8));
const todayYmd = () => ymdOf(new Date());
const calTtl = (ymd) => (ymd < todayYmd() ? 3 * 864e5 : 12 * 6e4);
const fmtDateAr = (d) => `${arNum(d.getDate())} ${MONTHS_AR[d.getMonth()]} ${arNum(d.getFullYear())}`;

/* calendar index: one small file with how many matches each day has */
async function calLoadIndex() {
  if (calIndex.loaded) return;
  try {
    const r = await fetch('data/cal.json?v=' + Math.floor(Date.now() / 36e5));
    if (r.ok) {
      const j = await r.json();
      calIndex.days = j.days || {};
      calIndex.builtAt = j.builtAt || '';
    }
  } catch { }
  calIndex.loaded = true;
}

/* day count: team filter → its own schedule, else the index, else a live request */
function calCountOf(ymd) {
  if (calState.team) {
    const evs = calTeam.map.get(ymd);
    return evs ? evs.length : 0;
  }
  const idx = calIndex.days[ymd];
  if (idx) return idx.n;
  const hit = calCounts.get(ymd);
  if (hit && Date.now() - hit.t < calTtl(ymd)) return hit.n;
  return undefined;
}
async function calCountLive(ymd) {
  try {
    const d = await api(`${ESPN}/all/scoreboard?dates=${ymd}&limit=1000`, 6e4);
    const n = (d.events || []).length;
    calCounts.set(ymd, { n, t: Date.now() });
    return n;
  } catch {
    calCounts.set(ymd, { n: 0, t: Date.now() });
    return 0;
  }
}

/* a followed team's whole season in one request — the calendar then knows every match day */
async function calLoadTeam(team) {
  const key = `${team.slug}:${team.id}`;
  if (calTeam.key === key) return;
  calTeam.key = key; calTeam.map = new Map(); calTeam.loading = true;
  try {
    const d = await api(`${ESPN}/${team.slug}/teams/${team.id}/schedule`, 6e5);
    const map = new Map();
    for (const e of d.events || []) {
      if (!e.date) continue;
      const ymd = dayKey(new Date(e.date));
      if (!map.has(ymd)) map.set(ymd, []);
      map.get(ymd).push(e);
    }
    calTeam.map = map;
  } catch { calTeam.map = new Map(); }
  calTeam.loading = false;
}

/* ---------- notifications ---------- */
const NOTIF = { list: JSON.parse(localStorage.getItem('ck_notifs') || '[]') };
const saveNotifs = () => localStorage.setItem('ck_notifs', JSON.stringify(NOTIF.list.slice(0, 60)));
const notifPref = (k) => localStorage.getItem('ck_np_' + k) !== '0';
function pushNotif(kind, title, body, href) {
  if (!notifPref(kind)) return;
  const rec = { id: 'n' + Date.now() + Math.random().toString(36).slice(2, 6), t: Date.now(), kind, title, body, href: href || '', read: false };
  NOTIF.list.unshift(rec);
  saveNotifs();
  toast(title);
  if (S.notify && 'Notification' in window && Notification.permission === 'granted') {
    try { new Notification(title, { body, icon: 'assets/icon-192.png' }); } catch { }
  }
  paintNotifBadge();
}
const notifUnread = () => NOTIF.list.filter((n) => !n.read).length;
function paintNotifBadge() {
  const b = $('#notifBadge');
  if (!b) return;
  const n = notifUnread();
  b.textContent = n ? arNum(n > 9 ? '9+' : n) : '';
  b.hidden = !n;
}

/* ---------- reminders + saved matches ---------- */
const REM = { list: JSON.parse(localStorage.getItem('ck_rem') || '[]') };
const SAVED = { list: JSON.parse(localStorage.getItem('ck_saved') || '[]') };
const saveRem = () => localStorage.setItem('ck_rem', JSON.stringify(REM.list));
const saveSaved = () => localStorage.setItem('ck_saved', JSON.stringify(SAVED.list));
const remOf = (id) => REM.list.find((r) => String(r.id) === String(id));
const isSaved = (id) => SAVED.list.some((r) => String(r.id) === String(id));
const LEAD_OPTS = [{ m: 5, t: '٥ دقايق' }, { m: 10, t: '١٠ دقايق' }, { m: 15, t: '١٥ دقيقة' }, { m: 30, t: 'نص ساعة' }, { m: 60, t: 'ساعة' }, { m: 120, t: 'ساعتين' }];

function matchInfo(m, slug) {
  const c = m.competitions?.[0] || {};
  const comps = c.competitors || [];
  const home = comps.find((x) => x.homeAway === 'home') || comps[0] || {};
  const away = comps.find((x) => x.homeAway === 'away') || comps[1] || {};
  return {
    id: m.id, slug,
    kick: m.date,
    home: teamAr(home.team?.displayName || ''), away: teamAr(away.team?.displayName || ''),
    hid: home.team?.id, aid: away.team?.id,
    hl: crestUrl(home.team), al: crestUrl(away.team),
    league: (m._league && m._league.ar) || c.altGameNote || '',
  };
}
function openReminder(info) {
  const cur = remOf(info.id);
  const when = info.kick ? new Date(info.kick) : null;
  const past = when && when.getTime() < Date.now();
  sheet(`<h3>تنبيه قبل الماتش</h3>
    <div class="rem-card">
      <b>${esc(info.home)} × ${esc(info.away)}</b>
      <span>${esc(fmtDay(info.kick))} · ${esc(fmtTime(info.kick))}</span>
    </div>
    ${past ? `<div class="notice" style="margin:10px 0">⏱️ <span>الماتش ده بدأ خلاص، التنبيه بيتظبط قبل البداية بس.</span></div>` : `
    <div class="lead-grid" id="leadGrid">
      ${LEAD_OPTS.map((o) => `<button class="lead ${cur && cur.lead === o.m ? 'on' : ''}" data-lead="${o.m}">${o.t}</button>`).join('')}
    </div>
    <div class="tiny muted" style="margin:12px 2px">التنبيه بيوصلك والتطبيق مفتوح أو في الخلفية على الموبايل.</div>`}
    <div class="stack" style="margin-top:14px">
      <button class="btn block primary" id="remIcs">📅 ضيفه لتقويم الموبايل</button>
      ${cur ? `<button class="btn block" id="remDel">شيل التنبيه</button>` : ''}
      <button class="btn block" id="remClose">قفل</button>
    </div>`);
  $('#remClose').onclick = closeSheet;
  $$('#leadGrid .lead').forEach((b) => b.onclick = () => {
    const lead = Number(b.dataset.lead);
    const i = REM.list.findIndex((r) => String(r.id) === String(info.id));
    const rec = { ...info, lead, fired: false };
    if (i >= 0) REM.list[i] = rec; else REM.list.push(rec);
    saveRem();
    toast(`هيوصلك تنبيه قبل الماتش بـ${LEAD_OPTS.find((o) => o.m === lead).t}`);
    closeSheet();
    calRepaintRows();
  });
  const del = $('#remDel');
  if (del) del.onclick = () => {
    REM.list = REM.list.filter((r) => String(r.id) !== String(info.id));
    saveRem(); toast('اتشال التنبيه'); closeSheet(); calRepaintRows();
  };
  $('#remIcs').onclick = () => downloadIcs(info);
}

/* .ics so the reminder also lands in the phone calendar and works with the app closed */
function downloadIcs(info) {
  if (!info.kick) return toast('ميعاد الماتش مش معروف');
  const dt = (iso) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const end = new Date(new Date(info.kick).getTime() + 2 * 3600e3);
  const lead = (remOf(info.id)?.lead || 15);
  const body = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//COSTALIKA KORA//AR//',
    'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:kora-${info.id}@costalika`,
    `DTSTAMP:${dt(new Date())}`,
    `DTSTART:${dt(info.kick)}`,
    `DTEND:${dt(end)}`,
    `SUMMARY:⚽ ${info.home} × ${info.away}`,
    `DESCRIPTION:${info.league || ''} — كوستاليكا كورة`,
    'BEGIN:VALARM', 'TRIGGER:-PT' + lead + 'M', 'ACTION:DISPLAY',
    `DESCRIPTION:${info.home} × ${info.away} بعد ${lead} دقيقة`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const blob = new Blob([body], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `kora-${info.home}-${info.away}.ics`.replace(/\s+/g, '-');
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('اتنزل ملف التقويم — افتحه يتحفظ في موبايلك');
}

function checkReminders() {
  if (!REM.list.length) return;
  const now = Date.now();
  let changed = false;
  for (const r of REM.list) {
    if (r.fired || !r.kick) continue;
    const fireAt = new Date(r.kick).getTime() - (r.lead || 15) * 60000;
    if (now >= fireAt && now < fireAt + 10 * 60000) {
      r.fired = true; changed = true;
      pushNotif('kickoff', `⏰ ${r.home} × ${r.away}`, `الماتش بعد ${arNum(r.lead || 15)} دقيقة — ${fmtTime(r.kick)}`, `#/match/${r.slug}/${r.id}`);
    }
  }
  if (changed) saveRem();
}

/* ---------- calendar painting ---------- */
function calPaintHeader() {
  const t = $('#calTitle');
  if (t) t.innerHTML = `<b>${MONTHS_AR[calState.m]} ${arNum(calState.y)}</b>`;
  const sub = $('#calSub');
  if (sub) {
    const n = calMonthTotal();
    sub.textContent = n === null ? 'بيتحمّل…' : (n ? `${arNum(n)} ماتش الشهر ده` : 'مفيش ماتشات الشهر ده');
  }
  const tb = $('#calTeamBtn');
  if (tb) {
    tb.classList.toggle('on', !!calState.team);
    tb.innerHTML = calState.team
      ? `${calState.team.logo ? `<img src="${esc(calState.team.logo)}" alt="">` : ''}<span>${esc(calState.team.name_ar || calState.team.name)}</span><i class="x">×</i>`
      : `<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span>كل الفرق</span>`;
  }
  const sn = $('#calSavedN');
  if (sn) { sn.textContent = SAVED.list.length ? SAVED.list.length : ''; sn.hidden = !SAVED.list.length; }
}
function calMonthTotal() {
  const ym = `${calState.y}${p2(calState.m + 1)}`;
  let n = 0, known = false;
  const dim = new Date(calState.y, calState.m + 1, 0).getDate();
  for (let d = 1; d <= dim; d++) {
    const c = calCountOf(`${ym}${p2(d)}`);
    if (c === undefined) continue;
    known = true; n += c;
  }
  return known ? n : null;
}
function calApplyCell(ymd) {
  const el = $(`#calGrid [data-ymd="${ymd}"]`);
  if (!el) return;
  const n = calCountOf(ymd);
  const c = el.querySelector('.c');
  el.classList.toggle('today', ymd === todayYmd());
  el.classList.toggle('on', ymd === calState.sel);
  if (n === undefined) { c.textContent = ''; el.classList.remove('has', 'none'); return; }
  el.classList.toggle('has', n > 0);
  el.classList.toggle('none', n === 0);
  c.textContent = n > 0 ? (n > 99 ? '٩٩+' : arNum(n)) : '';
}
function calPaint() {
  const grid = $('#calGrid');
  if (!grid) return;
  const { y, m } = calState;
  const startDow = new Date(y, m, 1).getDay();
  const dim = new Date(y, m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push('<div class="cal-cell empty"></div>');
  for (let d = 1; d <= dim; d++) {
    const ymd = `${y}${p2(m + 1)}${p2(d)}`;
    const dt = new Date(y, m, d);
    cells.push(`<button class="cal-cell" data-ymd="${ymd}" aria-label="${d} ${MONTHS_AR[m]} ${y}">
      <b>${arNum(d)}</b><i class="c"></i></button>`);
  }
  grid.innerHTML = cells.join('');
  grid.querySelectorAll('[data-ymd]').forEach((b) => { b.onclick = () => calPick(b.dataset.ymd); });
  calPaintHeader();
  const days = cells.length;
  for (let d = 1; d <= dim; d++) calApplyCell(`${y}${p2(m + 1)}${p2(d)}`);
  calFillUnknowns();
}
async function calFillUnknowns() {
  const { y, m } = calState;
  const dim = new Date(y, m + 1, 0).getDate();
  const unknown = [];
  for (let d = 1; d <= dim; d++) {
    const ymd = `${y}${p2(m + 1)}${p2(d)}`;
    if (calCountOf(ymd) === undefined) unknown.push(ymd);
  }
  if (!unknown.length) return;
  const t = todayYmd();
  unknown.sort((a, b) => Math.abs(+a - +t) - Math.abs(+b - +t));
  const run = calRunToken;
  let i = 0;
  const worker = async () => {
    while (i < unknown.length) {
      const ymd = unknown[i++];
      await calCountLive(ymd);
      if (run !== calRunToken) return;
      calApplyCell(ymd);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  if (run === calRunToken) calPaintHeader();
}
let calRunToken = 0;
function calShift(delta) {
  const d = new Date(calState.y, calState.m + delta, 1);
  calState.y = d.getFullYear(); calState.m = d.getMonth();
  calRunToken++;
  calPaint();
}
async function calPick(ymd) {
  calState.sel = ymd;
  $$('#calGrid [data-ymd]').forEach((b) => b.classList.toggle('on', b.dataset.ymd === ymd));
  await calDay(ymd);
  const head = $('#calDayHead');
  if (head) head.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- the day panel ---------- */
function calRow(m, slug) {
  const c = m.competitions?.[0] || {};
  const comps = c.competitors || [];
  const home = comps.find((x) => x.homeAway === 'home') || comps[0] || {};
  const away = comps.find((x) => x.homeAway === 'away') || comps[1] || {};
  const st = m.status?.type?.state;
  const live = st === 'in', post = st === 'post';
  const info = matchInfo(m, slug);
  const rem = remOf(info.id), saved = isSaved(info.id);
  const mid = live
    ? `<span class="sc live">${arNum(home.score)} - ${arNum(away.score)}</span><i class="mrow-st live">${arDigits(m.status?.displayClock || statusAr(m.status))}</i>`
    : post
      ? `<span class="sc">${arNum(home.score)} - ${arNum(away.score)}</span><i class="mrow-st">${esc(statusAr(m.status) || 'انتهت')}</i>`
      : `<span class="sc dim">${esc(fmtTime(m.date))}</span><i class="mrow-st">${esc(statusAr(m.status) || '')}</i>`;
  return `<div class="mrow ${live ? 'is-live' : ''}" data-mid="${esc(info.id)}" data-slug="${esc(slug)}">
    <a class="mrow-main" href="#/match/${esc(slug)}/${esc(info.id)}">
      <span class="tm h">${crest(home.team)}<b>${esc(teamAr(home.team?.displayName || ''))}</b></span>
      <span class="mrow-mid">${mid}</span>
      <span class="tm a"><b>${esc(teamAr(away.team?.displayName || ''))}</b>${crest(away.team)}</span>
    </a>
    <span class="mrow-act">
      <button class="ibtn ${rem ? 'on' : ''}" data-act="rem" aria-label="تنبيه"><svg viewBox="0 0 24 24"><path d="M18 15.5V11a6 6 0 10-12 0v4.5L4.5 18h15z"/><path d="M9.8 20.5a2.3 2.3 0 004.4 0"/></svg></button>
      <button class="ibtn ${saved ? 'on gold' : ''}" data-act="save" aria-label="حفظ"><svg viewBox="0 0 24 24"><path d="M12 3.6l2.5 5.4 5.9.8-4.3 4.1 1.1 5.9-5.2-2.8-5.2 2.8 1.1-5.9L3.6 9.8l5.9-.8z"/></svg></button>
    </span>
  </div>`;
}
function calWireRows(root) {
  $$('.mrow', root).forEach((row) => {
    const id = row.dataset.mid, slug = row.dataset.slug;
    const find = () => {
      const st = calDays.get(calState.sel);
      const blocks = (st && st.blocks) || [];
      for (const b of blocks) for (const e of b.events) if (String(e.id) === String(id)) return { m: e, slug: b.slug, league: b.league };
      return null;
    };
    $$('.ibtn', row).forEach((b) => b.onclick = (ev2) => {
      ev2.preventDefault(); ev2.stopPropagation();
      const hit = find();
      if (!hit) return;
      const info = matchInfo(hit.m, hit.slug);
      info.league = hit.league?.ar || info.league;
      if (b.dataset.act === 'rem') return openReminder(info);
      const i = SAVED.list.findIndex((r) => String(r.id) === String(info.id));
      if (i >= 0) { SAVED.list.splice(i, 1); toast('اتشال من المحفوظات'); }
      else { SAVED.list.push(info); toast('اتحفظ في المحفوظات ⭐'); }
      saveSaved(); calRepaintRows(); calPaintHeader();
    });
  });
}
function calDayHtml(state) {
  const { blocks, egy } = state;
  const total = blocks.reduce((n, b) => n + b.events.length, 0);
  const out = [];
  if (total) out.push(`<div class="tiny muted" style="margin:0 2px 2px">${arNum(total)} ماتش</div>`);
  if (egy) out.push(egy);
  for (const b of blocks) {
    const lg = b.league || {};
    const head = b.other
      ? `<div class="league-head"><span>${esc(lg.ar || 'دوريات تانية')}</span></div>`
      : `<a class="league-head" href="#/league/${esc(b.slug)}">
           ${lg.logo ? `<img src="${esc(lg.logo)}" alt="" loading="lazy">` : ''}
           <span>${esc(lg.ar || b.slug)}</span><span class="flag">${esc(lg.country || '')}</span></a>`;
    out.push(`<div class="league-block">${head}${b.events.map((m) => calRow(m, b.slug)).join('')}</div>`);
  }
  return out.join('');
}
function calRepaintRows() {
  const list = $('#calDayList');
  const state = calDays.get(calState.sel);
  if (!list || !state) return;
  list.innerHTML = calDayHtml(state);
  calWireRows(list);
}
async function calDay(ymd) {
  const out = $('#calDayOut');
  if (!out) return;
  const dt = dateOfYmd(ymd);
  const off = Math.round((dateOfYmd(ymd) - new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())) / DAY);
  const rel = off === 0 ? 'النهاردة' : off === 1 ? 'بكرة' : off === -1 ? 'امبارح' : '';
  out.innerHTML = `<div class="sec-head" id="calDayHead"><h2>${esc(fmtDateAr(dt))}</h2>
      ${rel ? `<span class="pill ${off === 0 ? 'live' : 'soon'}">${rel}</span>` : ''}</div>
    <div class="stack" id="calDayList">${skeletons(4)}</div>`;
  const list = $('#calDayList');
  let blocks = null;
  if (calState.team) {
    if (calTeam.loading) await new Promise((r) => setTimeout(r, 400));
    const events = calTeam.map.get(ymd) || [];
    blocks = events.length ? [{ slug: calState.team.slug, league: { ar: 'ماتشات الفريق' }, events, other: true }] : [];
    if (events.length && off >= -1 && off <= 1) {
      try {
        const live = await dayMatches(ymd, [calState.team.slug]);
        if (live.length) blocks = live;
      } catch { }
    }
  } else {
    const cached = calDays.get(ymd);
    if (cached) blocks = cached.blocks;
    else {
      try { blocks = await dayMatches(ymd); } catch { blocks = []; }
    }
  }
  blocks = blocks || [];
  if (!$('#calDayList')) return;
  const order = new Map(S.leagues.map((l) => [l.slug, l.order]));
  blocks.sort((a, b) => (order.get(a.slug) ?? 99) - (order.get(b.slug) ?? 99));
  const total = blocks.reduce((n, b) => n + b.events.length, 0);
  const hasEgy = blocks.some((b) => String(b.league?.ar || '').includes('مصري'));
  const egyHtml = !calState.team && !hasEgy && off >= -1 && off <= 1 ? egyBlock(off) : '';
  if (!total && !egyHtml) {
    calDays.set(ymd, { blocks: [], off, egy: '' });
    list.innerHTML = emptyBox('🗓️', 'مفيش ماتشات في اليوم ده', calState.team
      ? `مفيش ماتشات لـ${esc(calState.team.name_ar || calState.team.name)} في اليوم ده.`
      : 'اختار يوم تاني من التقويم فوق، أو اضغط على اسم الشهر تروح لأي شهر.');
    clearInterval(calLiveTimer);
    return;
  }
  const state = { blocks, off, egy: egyHtml };
  if (calDays.size > 10) calDays.delete(calDays.keys().next().value);
  calDays.set(ymd, state);
  list.innerHTML = calDayHtml(state);
  calWireRows(list);
  calScheduleLiveRefresh(blocks);
}

/* live day → keep the scores moving while the calendar is open */
let calLiveTimer = null;
function calScheduleLiveRefresh(blocks) {
  clearInterval(calLiveTimer);
  const live = blocks.some((b) => b.events.some((e) => e.status?.type?.state === 'in'));
  if (!live) return;
  calLiveTimer = setInterval(async () => {
    if (document.visibilityState !== 'visible' || !$('#calDayList')) return;
    const ymd = calState.sel;
    calDays.delete(ymd);
    await calDay(ymd);
  }, 45000);
}

/* ---------- month / year picker ---------- */
function openCalPicker() {
  let y = calState.y;
  sheet(`<h3>روح لأي شهر</h3>
    <div class="yr-row"><button class="cal-nav" id="yrPrev">‹</button><b id="yrLabel">${arNum(y)}</b><button class="cal-nav" id="yrNext">›</button></div>
    <div class="mo-grid" id="moGrid"></div>
    <div class="tiny muted" style="text-align:center;margin-top:10px">دوس على أي شهر، وبعدها اختار اليوم من التقويم</div>`);
  const paint = () => {
    $('#yrLabel').textContent = arNum(y);
    $('#moGrid').innerHTML = MONTHS_AR.map((m, i) => {
      const ym = `${y}${p2(i + 1)}`;
      let n = 0, known = false;
      const dim = new Date(y, i + 1, 0).getDate();
      for (let d = 1; d <= dim; d++) { const c = calCountOf(`${ym}${p2(d)}`); if (c !== undefined) { known = true; n += c; } }
      const on = y === calState.y && i === calState.m;
      return `<button class="mo ${on ? 'on' : ''}" data-m="${i}"><b>${m}</b><i>${known && n ? arNum(n) + ' ماتش' : ''}</i></button>`;
    }).join('');
    $$('#moGrid .mo').forEach((b) => b.onclick = () => {
      calState.y = y; calState.m = Number(b.dataset.m);
      calState.sel = ymdOf(new Date(y, calState.m, 1));
      calRunToken++; closeSheet(); calPaint(); calDay(calState.sel);
    });
  };
  $('#yrPrev').onclick = () => { y--; paint(); };
  $('#yrNext').onclick = () => { y++; paint(); };
  paint();
}

/* ---------- team picker ---------- */
function openTeamPicker() {
  const favs = S.favs.map((f) => ({ ...f, name_ar: f.name_ar || f.name }));
  sheet(`<h3>ماتشات فريق معين</h3>
    <div class="searchbar sm"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
      <input id="tpQ" placeholder="اكتب اسم الفريق…" autocomplete="off"></div>
    <div id="tpList" class="tp-list"></div>
    <button class="btn block" id="tpAll" style="margin-top:10px">اعرض كل الفرق</button>`);
  const paint = (q = '') => {
    const query = q.trim().toLowerCase();
    let list = S.teams;
    if (query) list = S.teams.filter((t) => `${t.name} ${t.name_ar || ''}`.toLowerCase().includes(query));
    if (!query && favs.length) list = [...favs, ...S.teams.filter((t) => !favs.some((f) => String(f.id) === String(t.id)))];
    $('#tpList').innerHTML = list.slice(0, 60).map((t) => `<button class="tp-row" data-id="${esc(t.id)}" data-slug="${esc(t.slug)}" data-name="${esc(t.name)}">
      ${t.logo ? `<img src="${esc(t.logo)}" alt="" loading="lazy">` : `<span class="crest-fb">${esc((t.name || '?').slice(0, 3))}</span>`}
      <b>${esc(t.name_ar || arName(t.name))}</b><span class="tiny muted">${esc(leagueAr((S.leagues.find((l) => l.slug === t.slug) || {}).name_en || (S.leagues.find((l) => l.slug === t.slug) || {}).ar || ''))}</span></button>`).join('')
      || '<div class="empty"><b>مفيش نتايج</b><span>جرّب اسم تاني.</span></div>';
    $$('#tpList .tp-row').forEach((b) => b.onclick = async () => {
      const t = S.teams.find((x) => String(x.id) === b.dataset.id) || { id: b.dataset.id, name: b.dataset.name, slug: b.dataset.slug };
      calState.team = t;
      closeSheet();
      toast('بيجيب ماتشات الفريق…');
      await calLoadTeam(t);
      calState.sel = calState.sel || todayYmd();
      calPaint();
      calDay(calState.sel);
    });
  };
  paint();
  $('#tpQ').oninput = (e) => paint(e.target.value);
  $('#tpAll').onclick = () => { calState.team = null; calTeam.key = ''; calTeam.map = new Map(); closeSheet(); calPaint(); calDay(calState.sel); };
}

/* ---------- saved matches ---------- */
function openSaved() {
  const list = SAVED.list.slice().sort((a, b) => new Date(a.kick) - new Date(b.kick));
  sheet(`<h3>الماتشات المحفوظة</h3>
    ${list.length ? `<div class="saved-list">${list.map((s) => `<a class="saved-row" href="#/match/${esc(s.slug)}/${esc(s.id)}">
      <span class="saved-d">${esc(fmtDay(s.kick))}<i>${esc(fmtTime(s.kick))}</i></span>
      <span class="saved-t"><b>${esc(s.home)} × ${esc(s.away)}</b><i>${esc(s.league || '')}</i></span></a>`).join('')}</div>`
      : `<div class="empty"><b>مفيش ماتشات محفوظة</b><span>دوس على النجمة جنب أي ماتش يتحفظ هنا.</span></div>`}
    <button class="btn block" id="savedClose" style="margin-top:12px">قفل</button>`);
  $('#savedClose').onclick = closeSheet;
}

/* ---------- the calendar view ---------- */
route(/^calendar(?:\/(\d{8}))?$/, async (view, m) => {
  const sel = m[1] ? dateOfYmd(m[1]) : new Date();
  calState.y = sel.getFullYear();
  calState.m = sel.getMonth();
  calState.sel = ymdOf(sel);
  clearInterval(calLiveTimer);
  view.innerHTML = `
    <section class="cal-hero">
      <div class="cal-bar">
        <button class="cal-nav" id="calPrev" aria-label="الشهر اللي فات"><svg viewBox="0 0 24 24"><path d="M9.5 5 16 12l-6.5 7"/></svg></button>
        <button class="cal-title" id="calTitleBtn"><b id="calTitle"></b><i id="calSub"></i></button>
        <button class="cal-nav" id="calNext" aria-label="الشهر اللي جاي"><svg viewBox="0 0 24 24"><path d="M14.5 5 8 12l6.5 7"/></svg></button>
      </div>
      <div class="cal-tools">
        <button class="cal-tool" id="calTodayBtn">النهاردة</button>
        <button class="cal-tool" id="calTeamBtn"></button>
        <button class="cal-tool" id="calSavedBtn"><svg viewBox="0 0 24 24"><path d="M12 3.6l2.5 5.4 5.9.8-4.3 4.1 1.1 5.9-5.2-2.8-5.2 2.8 1.1-5.9L3.6 9.8l5.9-.8z"/></svg><span>محفوظات</span><i class="badge" id="calSavedN" hidden></i></button>
      </div>
      <div class="cal-week">${WEEK_SHORT.map((w, i) => `<span title="${WEEK_AR[i]}">${w}</span>`).join('')}</div>
      <div class="cal-grid" id="calGrid"></div>
    </section>
    <div id="calDayOut" class="stack"></div>`;
  $('#calPrev').onclick = () => calShift(-1);
  $('#calNext').onclick = () => calShift(1);
  $('#calTodayBtn').onclick = () => {
    const d = new Date();
    calState.y = d.getFullYear(); calState.m = d.getMonth(); calState.sel = todayYmd();
    calRunToken++; calPaint(); calDay(calState.sel);
  };
  $('#calTitleBtn').onclick = openCalPicker;
  $('#calTeamBtn').onclick = openTeamPicker;
  $('#calSavedBtn').onclick = openSaved;
  // swipe the grid to change months
  let sx = null, sy = null;
  const grid = $('#calGrid');
  grid.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  grid.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx;
    const dy = e.changedTouches[0].clientY - sy;
    sx = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) calShift(dx < 0 ? 1 : -1);
  }, { passive: true });
  await calLoadIndex();
  if (calState.team) await calLoadTeam(calState.team);
  calPaint();
  await calDay(calState.sel);
});

/* ---------- TABLES ---------- */
route(/^tables$/, (view) => {
  const all = [EGY_LEAGUE, ...S.leagues];
  view.innerHTML = `<div class="sec-head" style="margin-top:4px"><h2>الجداول والمسابقات</h2><a href="#/stats">الإحصائيات</a></div>
    <div class="grid2">${all.map((l) => `<a class="league-card" href="#/league/${l.slug}">
      ${l.logo ? `<img src="${esc(l.logo)}" alt="" loading="lazy">` : `<span class="crest-fb" style="width:34px;height:34px;flex:0 0 34px;font-size:12px">🇪🇬</span>`}
      <span class="lc-t"><b>${esc(l.ar)}</b><span>${esc(l.country || '')}</span></span></a>`).join('')}</div>`;
});

route(/^league\/([\w.]+)$/, async (view, m) => {
  const slug = m[1];
  if (slug === 'egy.1') return renderEgypt(view);
  const lg = S.leagues.find((l) => l.slug === slug) || { ar: slug, slug };
  view.innerHTML = `
    <div class="sec-head" style="margin-top:2px"><h2>${esc(lg.ar)}</h2></div>
    <div class="seg" id="lgSeg"><button class="on" data-t="table">الجدول</button><button data-t="scorers">الهدافين</button><button data-t="fixtures">المواعيد</button><button data-t="results">النتايج</button></div>
    <div id="lgBody" style="margin-top:12px">${skeletons(4)}</div>`;
  const body = $('#lgBody');
  const tabs = $$('#lgSeg button');
  const show = async (t) => {
    tabs.forEach((b) => b.classList.toggle('on', b.dataset.t === t));
    body.innerHTML = skeletons(4);
    if (t === 'table') return renderTable(body, slug);
    if (t === 'scorers') { body.innerHTML = await renderScorers(slug); return; }
    if (t === 'fixtures') {
      const blocks = await dayMatches(dayKey(dayOffset(7)), [slug]);
      const blocks2 = await dayMatches(dayKey(dayOffset(14)), [slug]);
      const ev = [...(blocks[0]?.events || []), ...(blocks2[0]?.events || [])];
      body.innerHTML = ev.length ? `<div class="stack">${ev.map((e) => matchCard(e, { slug })).join('')}</div>` : emptyBox('📅', 'مفيش مواعيد قريبة', 'مفيش ماتشات مجدولة في الفترة الجاية.');
      return;
    }
    const past = await dayMatches(dayKey(dayOffset(-7)), [slug]);
    const past2 = await dayMatches(dayKey(dayOffset(-14)), [slug]);
    const ev = [...(past[0]?.events || []), ...(past2[0]?.events || [])].filter((e) => e.status?.type?.state === 'post');
    body.innerHTML = ev.length ? `<div class="stack">${ev.map((e) => matchCard(e, { slug })).join('')}</div>` : emptyBox('📋', 'مفيش نتايج قديمة', 'مفيش نتايج مسجلة في الفترة اللي فاتت.');
  };
  tabs.forEach((b) => b.onclick = () => show(b.dataset.t));
  show('table');
});

async function renderTable(body, slug) {
  let data = S.tables[slug];
  if (!data) {
    try {
      const doc = await standingsApi(slug);
      const kids = doc.children || [];
      const groups = kids.length ? kids.map((k) => ({ name: k.name || '', entries: (k.standings || {}).entries || [] })) : [{ name: '', entries: (doc.standings || {}).entries || [] }];
      data = { groups: groups.filter((g) => g.entries.length).map((g) => ({ name: g.name, rows: g.entries.map((e) => { const s = {}; (e.stats || []).forEach((x) => s[x.name] = x.value); const t = e.team || {}; return { rank: s.rank, id: t.id, name: t.displayName, name_ar: teamAr(t.displayName), logo: (t.logos || [{}])[0]?.href, played: s.gamesPlayed, win: s.wins, draw: s.ties, loss: s.losses, gf: s.pointsFor, ga: s.pointsAgainst, gd: s.pointDifferential, pts: s.points, form: e.form || '' }; }) })) };
    } catch { body.innerHTML = emptyBox('📊', 'الجدول مش متاح دلوقتي', 'جرّب تحدّث الصفحة بعد شوية.'); return; }
  }
  const group = data.groups[0];
  if (!group) { body.innerHTML = emptyBox('📊', 'الجدول لسه مش كامل', 'الموسم لسه في أوله.'); return; }
  body.innerHTML = `<div class="card" style="overflow-x:auto">
    <table class="tbl">
      <thead><tr><th>#</th><th style="text-align:start">الفريق</th><th>لعب</th><th>ف</th><th>ت</th><th>خ</th><th>له</th><th>عليه</th><th>+/-</th><th>نقط</th></tr></thead>
      <tbody>${group.rows.map((r) => `<tr class="${isFav(r.id) ? 'me' : ''}" data-tid="${esc(r.id || '')}" data-name="${esc(r.name || '')}">
        <td><span class="rank-badge rank-${r.rank}">${arNum(r.rank)}</span></td>
        <td><div class="tm">${r.logo ? `<img src="${esc(r.logo)}" alt="" loading="lazy">` : `<span class="crest-fb" style="width:20px;height:20px;flex:0 0 20px;font-size:8.5px">${esc((r.name_ar || r.name || '?').slice(0, 2))}</span>`}<span>${esc(r.name_ar || r.name)}</span></div></td>
        <td>${arNum(r.played)}</td><td>${arNum(r.win)}</td><td>${arNum(r.draw)}</td><td>${arNum(r.loss)}</td>
        <td>${arNum(r.gf)}</td><td>${arNum(r.ga)}</td><td>${r.gd > 0 ? '+' + r.gd : arNum(r.gd)}</td><td class="pts">${arNum(r.pts)}</td>
      </tr>`).join('')}</tbody>
    </table></div>
    <div class="tiny muted" style="margin:10px 2px">اضغط على أي فريق تشوفه في المفضلة أو تفتح صفحته.</div>`;
  $$('#lgBody .tbl tbody tr').forEach((tr) => {
    tr.onclick = () => {
      const id = tr.dataset.tid;
      const row = group.rows.find((r) => String(r.id) === String(id));
      if (!row) return;
      sheet(`<h3>${esc(row.name_ar || row.name)}</h3>
        <div class="stack">
          <button class="btn block primary" id="shTeam">صفحة الفريق والتشكيل</button>
          <button class="btn block" id="shFav">${isFav(row.id) ? 'شيل من المفضلة' : 'ضيف للمفضلة ⭐'}</button>
        </div>`);
      $('#shTeam').onclick = () => { closeSheet(); location.hash = `#/team/${slug}/${row.id}`; };
      $('#shFav').onclick = () => { toggleFav({ id: row.id, displayName: row.name }, slug); closeSheet(); renderTable(document.querySelector('#lgBody'), slug); };
    };
  });
}

function renderEgypt(view) {
  const e = S.egy;
  view.innerHTML = `<div class="sec-head" style="margin-top:2px"><h2>الدوري المصري</h2></div>`;
  if (!e || !e.rows?.length) {
    view.innerHTML += emptyBox('🇪🇬', 'جدول الدوري المصري مش متاح دلوقتي', 'جرّب تحديث الصفحة بعد شوية.');
    return;
  }
  const days = [{ o: -1, t: 'امبارح' }, { o: 0, t: 'النهاردة' }, { o: 1, t: 'بكرة' }];
  for (const d of days) {
    if (!egyFor(d.o).length) continue;
    view.innerHTML += `<div class="sec" style="margin-top:6px"><div class="sec-head"><h2>ماتشات ${d.t}</h2><span class="tiny muted">فيلجول</span></div><div class="stack">${egyBlock(d.o)}</div></div>`;
  }
  view.innerHTML += `<div class="sec-head"><h2>جدول الترتيب</h2><span class="tiny muted">آخر تحديث ${esc(arDate(e?.updated || ''))}</span></div><div class="card" style="overflow-x:auto">
    <table class="tbl">
      <thead><tr><th>#</th><th style="text-align:start">الفريق</th><th>لعب</th><th>ف</th><th>ت</th><th>خ</th><th>له</th><th>عليه</th><th>+/-</th><th>نقط</th></tr></thead>
      <tbody>${e.rows.map((r) => `<tr>
        <td><span class="rank-badge rank-${r.rank}">${arNum(r.rank)}</span></td>
        <td><div class="tm">${r.logo ? `<img src="${esc(r.logo)}" alt="" loading="lazy">` : ''}<span>${esc(r.name_ar || r.name)}</span></div></td>
        <td>${arNum(r.played)}</td><td>${arNum(r.win)}</td><td>${arNum(r.draw)}</td><td>${arNum(r.loss)}</td>
        <td>${arNum(r.gf)}</td><td>${arNum(r.ga)}</td><td>${r.gd > 0 ? '+' + r.gd : arNum(r.gd)}</td><td class="pts">${arNum(r.pts)}</td>
      </tr>`).join('')}</tbody></table></div>
    ${e.topScorer ? `<div class="notice" style="margin-top:12px">⚽ <span>هداف الدوري: <b>${esc(e.topScorer)}</b></span></div>` : ''}
    <div class="notice" style="margin-top:10px">ℹ️ <span>جدول الدوري المصري بيتم تحديثه من مصادر عامة، وممكن يتأخر عن الماتشات بساعات. النتايج والمواعيد اللحظية لباقي الدوريات محدثة مباشرة.</span></div>`;
}

/* ---------- MATCH DETAIL ---------- */
route(/^match\/([\w.]+)\/(\d+)$/, async (view, m) => {
  const [, slug, id] = m;
  const lg = S.leagues.find((l) => l.slug === slug) || {};
  view.innerHTML = `<div class="stack">${skeletons(3)}</div>`;
  let sum = null;
  try { sum = await summaryApi(slug, id); } catch { }
  const comp = (sum?.header?.competitions?.[0]) || {};
  const comps = comp.competitors || [];
  const home = comps.find((x) => x.homeAway === 'home') || comps[0] || {};
  const away = comps.find((x) => x.homeAway === 'away') || comps[1] || {};
  const st = comp.status || {};
  const state = st.type?.state;
  const isLive = state === 'in';
  const scoreLine = (state === 'in' || state === 'post')
    ? `<div class="md-num">${arNum(home.score)} <span class="vs">-</span> ${arNum(away.score)}</div>`
    : `<div class="md-num"><span class="vs">${esc(fmtTime(comp.date || ''))}</span></div>`;
  const venue = comp.venue?.fullName || '';
  const tv = [...((comp.broadcasts) || []), ...((sum?.broadcasts) || [])].flatMap((b) => b.names || []).filter(Boolean);

  view.innerHTML = `
    <a class="tiny muted" href="#/matches" style="display:inline-block;margin-bottom:10px">← رجوع للماتشات</a>
    <section class="md-head">
      <div class="md-league">${lg.logo ? `<img src="${esc(lg.logo)}" alt="">` : ''}<span>${esc(lg.ar || '')}</span></div>
      <div class="md-score">
        <div class="md-team">${crest(home.team, 'md-crest')}<b>${esc(teamAr(home.team?.displayName || ''))}</b></div>
        ${scoreLine}
        <div class="md-team">${crest(away.team, 'md-crest')}<b>${esc(teamAr(away.team?.displayName || ''))}</b></div>
      </div>
      <div class="md-time">${isLive ? `<span class="pill live">${esc(statusAr(st))} ${arDigits(st.displayClock || '')}</span>` : esc(statusAr(st) || fmtDay(comp.date || ''))}
        ${venue ? ` · ${esc(venue)}` : ''}</div>
      <div style="display:flex;gap:8px;justify-content:center;margin-top:14px;flex-wrap:wrap">
        <button class="btn" id="mdFavH">${isFav(home.team?.id) ? '⭐ في المفضلة' : '⭐ تابع ' + esc(teamAr(home.team?.displayName || ''))}</button>
        <button class="btn" id="mdFavA">${isFav(away.team?.id) ? '⭐ في المفضلة' : '⭐ تابع ' + esc(teamAr(away.team?.displayName || ''))}</button>
      </div>
    </section>
    <div class="seg md-tabs" id="mdSeg">
      <button class="on" data-t="events">الأحداث</button>
      <button data-t="lineups">التشكيل</button>
      <button data-t="stats">الإحصائيات</button>
      <button data-t="h2h">المواجهات</button>
      <button data-t="pred">التوقع</button>
      <button data-t="tv">المشاهدة</button>
    </div>
    <div id="mdBody"></div>`;

  $('#mdFavH').onclick = () => { toggleFav(home.team, slug); go(); };
  $('#mdFavA').onclick = () => { toggleFav(away.team, slug); go(); };

  const body = $('#mdBody');
  const tabs = $$('#mdSeg button');
  const show = (t) => {
    tabs.forEach((b) => b.classList.toggle('on', b.dataset.t === t));
    if (t === 'events') body.innerHTML = renderEvents(sum);
    else if (t === 'lineups') body.innerHTML = renderLineups(sum);
    else if (t === 'stats') body.innerHTML = renderStats(sum);
    else if (t === 'h2h') body.innerHTML = renderH2H(sum);
    else if (t === 'pred') body.innerHTML = renderPrediction(sum, home, away);
    else body.innerHTML = renderTv(tv, lg);
  };
  mdState.tab = mdState.tab || 'events';
  tabs.forEach((b) => b.onclick = () => { mdState.tab = b.dataset.t; show(b.dataset.t); });
  show(mdState.tab);
  clearInterval(mdLiveTimer);
  if (state === 'in') {
    mdLiveTimer = setInterval(async () => {
      if (document.visibilityState !== 'visible' || !location.hash.startsWith('#/match/')) return;
      const y = window.scrollY;
      await go();
      window.scrollTo(0, y);
    }, 45000);
  }
});

let mdState = { slug: '', id: '', tab: 'events' };
let mdLiveTimer = null;

function renderH2H(sum) {
  const lf = sum?.lastFiveGames || [];
  const ss = (sum?.seasonseries || [])[0];
  const RES = { W: ['ف', 'w'], D: ['ت', 'n'], L: ['خ', 'l'] };
  const teamBlock = (t) => {
    const team = t.team || {};
    const evs = (t.events || []).slice(0, 5);
    if (!evs.length) return '';
    return `<div class="h2h-team">
      <h4>${crest(team)} <span>${esc(teamAr(team.displayName || ''))}</span> <span class="tiny muted">آخر ${arNum(evs.length)}</span></h4>
      ${evs.map((e) => {
      const pair = RES[e.gameResult] || ['•', 'n'];
      const opp = e.opponent?.displayName || '';
      const sc = String(e.score || '').split('-').map(arDigits).join(' - ');
      const where = e.atVs === '@' ? 'بره' : 'على أرضه';
      return `<div class="h2h-row"><span class="h2h-res ${pair[1]}">${pair[0]}</span>
        <span class="h2h-line">${esc(teamAr(opp))} <b>${sc}</b> <span class="tiny muted">${where}</span></span>
        <i class="tiny muted">${esc(fmtDay(e.gameDate || ''))}</i></div>`;
    }).join('')}
    </div>`;
  };
  const blocks = lf.map(teamBlock).filter(Boolean).join('');
  let series = '';
  if (ss) {
    const evs = (ss.events || []).slice().reverse().slice(0, 6);
    series = `<div class="h2h-team"><h4>المواجهات المباشرة بين الفريقين</h4>
      ${evs.map((e) => {
      const cs = e.competitions?.[0]?.competitors || [];
      const h = cs.find((x) => x.homeAway === 'home') || cs[0] || {};
      const a2 = cs.find((x) => x.homeAway === 'away') || cs[1] || {};
      const line = h.team ? `${teamAr(h.team.displayName || '')} ${arNum(h.score)} - ${arNum(a2.score)} ${teamAr(a2.team?.displayName || '')}` : 'مواجهة سابقة';
      return `<div class="h2h-row"><span class="h2h-res n">•</span><span class="h2h-line">${esc(line)}</span><i class="tiny muted">${esc(fmtDay(e.date || ''))}</i></div>`;
    }).join('')}</div>`;
  }
  if (!blocks && !series) return emptyBox('🤝', 'مفيش مواجهات سابقة', 'البيانات مش متاحة للماتش ده.');
  return `<div class="stack">${blocks}${series}</div>`;
}

function renderPrediction(sum, home, away) {
  const pc = (sum?.pickcenter || [])[0];
  const imp = (o) => {
    const v = Number(o?.moneyLine ?? o?.moneyline ?? o?.value);
    if (!v) return null;
    return v > 0 ? 100 / (v + 100) : Math.abs(v) / (Math.abs(v) + 100);
  };
  const h = imp(pc?.homeTeamOdds), d = imp(pc?.drawOdds), a = imp(pc?.awayTeamOdds);
  if (h === null && a === null) return emptyBox('📈', 'التوقع مش متاح', 'مفيش أرقام معلنة للماتش ده.');
  const tot = (h || 0) + (d || 0) + (a || 0) || 1;
  const hp = Math.round(((h || 0) / tot) * 100), dp = Math.round(((d || 0) / tot) * 100), ap = 100 - hp - dp;
  return `<div class="card" style="padding:16px">
    <div class="tiny muted" style="margin-bottom:10px">احتمالات مبنية على أرقام المراهنات المعلنة — تقدير إحصائي مش نتيجة مؤكدة.</div>
    <div class="pred-bar"><i class="h" style="width:${hp}%"></i><i class="d" style="width:${dp}%"></i><i class="a" style="width:${ap}%"></i></div>
    <div class="pred-legend">
      <span><b>${arNum(hp)}٪</b> ${esc(teamAr(home.team?.displayName || ''))}</span>
      <span><b>${arNum(dp)}٪</b> تعادل</span>
      <span><b>${arNum(ap)}٪</b> ${esc(teamAr(away.team?.displayName || ''))}</span>
    </div>
    ${pc?.provider?.name ? `<div class="tiny muted" style="margin-top:12px;text-align:center">المصدر: ${esc(pc.provider.name)}</div>` : ''}
  </div>`;
}

const EVENT_AR = {
  'goal': 'هدف', 'own goal': 'هدف في مرماه', 'penalty - scored': 'هدف من ركلة جزاء', 'penalty': 'ركلة جزاء',
  'yellow card': 'إنذار', 'red card': 'طرد', 'second yellow card': 'إنذار ثاني وطرد',
  'substitution': 'تبديل', 'var': 'الفار', 'penalty - missed': 'ركلة جزاء ضائعة',
};
function eventAr(t = '') {
  const k = t.toLowerCase().trim();
  return EVENT_AR[k] || t;
}

function renderEvents(sum) {
  const evs = [];
  const keys = sum?.keyEvents || [];
  for (const k of keys) {
    const type = (k.type?.text || '').toLowerCase();
    const players = (k.participants || []).map((p) => playerAr(p.athlete?.displayName)).filter(Boolean);
    const clock = k.clock?.displayValue || (k.clock?.value ? Math.floor(k.clock.value / 60) + "'" : '');
    let icon = '';
    if (type.includes('goal')) icon = '⚽';
    else if (type.includes('yellow')) icon = '🟨';
    else if (type.includes('red')) icon = '🟥';
    else if (type.includes('substitution')) icon = '🔁';
    else if (type.includes('penalty')) icon = '⚽';
    else continue;
    evs.push({ clock, icon, who: players.join(' / '), what: eventAr(k.type?.text || ''), teamId: k.team?.id });
  }
  if (!evs.length) {
    const det = (sum?.header?.competitions?.[0]?.details) || [];
    for (const d of det) {
      const t = (d.type?.text || '').toLowerCase();
      const icon = t.includes('goal') ? '⚽' : t.includes('yellow') ? '🟨' : t.includes('red') ? '🟥' : t.includes('substitution') ? '🔁' : '';
      if (!icon) continue;
      evs.push({ clock: arDigits(d.clock?.displayValue || ''), icon, who: (d.athletesIn || []).map((a) => playerAr(a.displayName)).join(' / '), what: eventAr(d.type?.text || ''), teamId: d.team?.id });
    }
  }
  if (!evs.length) return emptyBox('⏱️', 'مفيش أحداث لسه', 'أول ما الماتش يبدأ، الأهداف والكروت هتظهر هنا.');
  return `<div class="timeline">${evs.map((e) => `<div class="ev">
    <span class="min">${arDigits(e.clock || '')}</span>
    <span><span class="who">${esc(e.who || e.what)}</span><br><span class="what">${esc(e.what)}</span></span>
    <span class="ic">${e.icon}</span></div>`).join('')}</div>`;
}

function playerChip(p, team, side) {
  const name = playerAr(p.athlete?.displayName || '');
  const short = name.split(' ').slice(-1)[0] || name;
  const img = photoOf(p.athlete?.displayName || '');
  return `<div class="pchip ${side}">
    <div class="pav ${img ? 'has-img' : ''}">${img ? `<img src="${esc(img)}" alt="" loading="lazy" onerror="this.parentNode.classList.remove('has-img');this.remove()">` : ''}<span class="pini">${PERSON_SVG(18)}</span><b class="pnum">${arNum(p.jersey || '')}</b></div>
    <span class="pname">${esc(short)}</span>
  </div>`;
}

function pitchSide(r, side) {
  const team = r.team || {};
  const roster = (r.roster || []).filter((p) => p.starter);
  if (!roster.length) return '';
  const form = String(r.formation || '').trim();
  const lines = form.split('-').map((n) => parseInt(n, 10)).filter((n) => n > 0);
  const ordered = roster.slice().sort((a, b) => Number(a.formationPlace || 99) - Number(b.formationPlace || 99));
  const rows = [];
  if (!lines.length) {
    rows.push(ordered.slice(0, 1));
    const rest = ordered.slice(1);
    const per = Math.ceil(rest.length / 3) || 1;
    for (let i = 0; i < rest.length; i += per) rows.push(rest.slice(i, i + per));
  } else {
    rows.push(ordered.slice(0, 1));
    let i = 1;
    for (const n of lines) { rows.push(ordered.slice(i, i + n)); i += n; }
  }
  const html = rows.filter((r2) => r2.length).map((r2) => `<div class="prow">${r2.map((p) => playerChip(p, team, side)).join('')}</div>`).join('');
  return { html: side === 'away' ? html.split('</div><div class="prow">').reverse().join('</div><div class="prow">') : html, team, form };
}

function renderLineups(sum) {
  const rosters = sum?.rosters || [];
  if (!rosters.length) return emptyBox('👕', 'التشكيل لسه مش منزل', 'بيتنزل عادة قبل الماتش بحوالي ساعة.');
  const comp = sum?.header?.competitions?.[0] || {};
  const comps = comp.competitors || [];
  const hId = (comps.find((c) => c.homeAway === 'home') || {}).team?.id;
  const homeR = rosters.find((r) => String(r.team?.id) === String(hId)) || rosters[0];
  const awayR = rosters.find((r) => r !== homeR) || rosters[1] || rosters[0];
  const hSide = pitchSide(homeR, 'home');
  const aSide = pitchSide(awayR, 'away');
  const head = (r, side) => `<div class="pthead ${side}">
      ${crest(r.team)}<b>${esc(teamAr(r.team?.displayName || ''))}</b>
      ${r.formation ? `<span class="pf" dir="ltr">${esc(arDigits(String(r.formation)))}</span>` : ''}
    </div>`;
  const bench = (r) => {
    const list = (r.roster || []).filter((p) => !p.starter);
    if (!list.length) return '';
    return `<div class="bench">
      <h4>بدلاء ${esc(teamAr(r.team?.displayName || ''))} <span class="tiny muted">${arNum(list.length)}</span></h4>
      ${list.map((p) => `<div class="brow"><span class="bnum">${arNum(p.jersey || '')}</span>
        <span class="bname">${esc(playerAr(p.athlete?.displayName || ''))}</span>
        <span class="bpos">${esc(arPos(p.position?.name || p.position?.abbreviation || ''))}</span></div>`).join('')}
      <div class="tiny muted" style="margin-top:8px">صور اللاعبين من ويكيبيديا (رخصة CC)</div>
    </div>`;
  };
  return `<div class="pitchwrap">
    ${hSide ? `<div class="pitch">
      <div class="pitch-top">${head(homeR, 'home')}</div>
      <div class="pitch-field">${hSide.html}</div>
    </div>` : ''}
    ${aSide ? `<div class="pitch pitch-away">
      <div class="pitch-field">${aSide.html}</div>
      <div class="pitch-top">${head(awayR, 'away')}</div>
    </div>` : ''}
  </div>
  <div class="stack" style="margin-top:12px">${bench(homeR)}${bench(awayR)}</div>`;
}

const STAT_AR = {
  possessionPct: 'الاستحواذ', shotsSummary: 'التسديدات', shotsOnTarget: 'على المرمى', fouls: 'الأخطاء',
  yellowCards: 'كروت صفراء', redCards: 'كروت حمراء', offsides: 'تسلل', wonCorners: 'الركنيات',
  saves: 'تصديات', totalPasses: 'التمريرات', passPct: 'دقة التمرير',
};
function renderStats(sum) {
  const teams = sum?.boxscore?.teams || [];
  if (teams.length < 2) return emptyBox('📊', 'الإحصائيات مش متاحة', 'بتظهر بعد بداية الماتش.');
  const get = (t) => { const o = {}; (t.statistics || []).forEach((s) => o[s.name] = s.displayValue); return o; };
  const a = get(teams[0]), b = get(teams[1]);
  const keys = Object.keys(STAT_AR).filter((k) => a[k] !== undefined || b[k] !== undefined);
  const num = (v) => parseFloat(String(v || '0').replace('%', '')) || 0;
  if (!keys.length) return emptyBox('📊', 'الإحصائيات مش متاحة', 'بتظهر بعد بداية الماتش.');
  return `<div class="card" style="padding:14px">
    <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;margin-bottom:12px">
      <span>${esc(teamAr(teams[0].team?.displayName || ''))}</span><span>${esc(teamAr(teams[1].team?.displayName || ''))}</span>
    </div>
    ${keys.map((k) => {
    const va = num(a[k]), vb = num(b[k]);
    const tot = va + vb || 1;
    return `<div class="stats-row">
        <div class="sl"><span>${a[k] === undefined ? '-' : arDigits(a[k])}</span><span class="muted">${esc(AR.stats[k] || STAT_AR[k])}</span><span>${b[k] === undefined ? '-' : arDigits(b[k])}</span></div>
        <div class="bar"><i class="h" style="width:${(va / tot) * 100}%"></i><i class="a" style="width:${(vb / tot) * 100}%"></i></div>
      </div>`;
  }).join('')}</div>`;
}

function renderTv(tv) {
  const services = [
    { n: 'beIN SPORTS', d: 'الناقل الرسمي للدوريات الأوروبية في الشرق الأوسط', u: 'https://www.beinsports.com/ar', c: 'beIN' },
    { n: 'TOD', d: 'منصة beIN الرسمية للمشاهدة أونلاين', u: 'https://www.tod.tv/ar', c: 'TOD' },
    { n: 'شاهد', d: 'مسابقات ومحتوى رياضي رسمي', u: 'https://shahid.mbc.net/', c: 'Shahid' },
    { n: 'FIFA+', d: 'محتوى رسمي من الفيفا', u: 'https://www.plus.fifa.com/', c: 'FIFA+' },
  ];
  return `${tv.length ? `<div class="broadcast"><span class="b-ic">📺</span><div><b>${esc(tv.join(' · '))}</b><span>القنوات الناقلة للماتش</span></div></div>`
    : `<div class="notice" style="margin-bottom:10px">📺 <span>القناة الناقلة مش معلنة للماتش ده لحد دلوقتي.</span></div>`}
    <div class="notice" style="margin-bottom:12px">✅ <span>المشاهدة هنا على المنصات الرسمية بس. كوستاليكا كورة مش بينشر روابط بث غير قانونية.</span></div>
    <div class="svc">${services.map((s) => `<a class="svc-card" href="${s.u}" target="_blank" rel="noopener">
      <span class="svc-logo">${esc(s.c)}</span><b>${esc(s.n)}</b><span>${esc(s.d)}</span></a>`).join('')}</div>`;
}

/* ---------- NEWS ---------- */
const NEWS_FILTERS = [
  { k: 'all', label: 'كل الأخبار', words: [] },
  { k: 'egy', label: 'الأهلي والزمالك', words: ['الأهلي', 'الزمالك', 'بيراميدز', 'الدوري المصري', 'مصر', 'إمام عاشور', 'حسين الشحات'] },
  { k: 'eu', label: 'أوروبا', words: ['ريال', 'برشلونة', 'ليفربول', 'مانشستر', 'أرسنال', 'تشيلسي', 'بايرن', 'يوفنتوس', 'ميلان', 'باريس', 'دوري أبطال'] },
  { k: 'transfers', label: 'انتقالات', words: ['انتقال', 'صفقة', 'تعاقد', 'يرحل', 'ينتقل', 'عقد'] },
];
let newsFilter = 'all';
route(/^news$/, (view) => {
  view.innerHTML = `<div class="sec-head" style="margin-top:4px"><h2>أخبار الكورة</h2><span class="tiny muted">${S.news.length ? 'آخر تحديث ' + relTime(S.news[0].date) : ''}</span></div>
    <div class="chips" id="nChips">${NEWS_FILTERS.map((f) => `<button class="chip ${newsFilter === f.k ? 'on' : ''}" data-k="${f.k}">${f.label}</button>`).join('')}</div>
    <div id="nList" class="stack"></div>`;
  const paint = () => {
    const f = NEWS_FILTERS.find((x) => x.k === newsFilter);
    const items = newsFilter === 'all' ? S.news : S.news.filter((n) => f.words.some((w) => (n.title + n.summary).includes(w)));
    $('#nList').innerHTML = items.length ? items.map((n) => newsItem(n)).join('')
      : emptyBox('📰', 'مفيش أخبار في القسم ده دلوقتي', 'جرّب قسم تاني أو حدّث الصفحة بعد شوية.');
    $$('#nChips .chip').forEach((c) => c.classList.toggle('on', c.dataset.k === newsFilter));
  };
  $$('#nChips .chip').forEach((c) => c.onclick = () => { newsFilter = c.dataset.k; paint(); });
  paint();
});

/* ---------- WATCH ---------- */
route(/^watch$/, async (view) => {
  view.innerHTML = `<div class="sec-head" style="margin-top:4px"><h2>المشاهدة والبث</h2></div>
    <div class="notice" style="margin-bottom:12px">✅ <span><b>رسمي ١٠٠٪.</b> كوستاليكا كورة بيوريك القناة الناقلة لكل ماتش، وبيوديك على المنصات الرسمية بس — مفيش أي روابط بث مقرصنة.</span></div>
    <div class="svc" style="margin-bottom:16px">
      <a class="svc-card" href="https://www.beinsports.com/ar" target="_blank" rel="noopener"><span class="svc-logo">beIN</span><b>beIN SPORTS</b><span>الدوريات الأوروبية الكبرى</span></a>
      <a class="svc-card" href="https://www.tod.tv/ar" target="_blank" rel="noopener"><span class="svc-logo">TOD</span><b>TOD</b><span>مشاهدة أونلاين رسمية</span></a>
      <a class="svc-card" href="https://shahid.mbc.net/" target="_blank" rel="noopener"><span class="svc-logo">Shahid</span><b>شاهد</b><span>محتوى رياضي رسمي</span></a>
      <a class="svc-card" href="https://www.plus.fifa.com/" target="_blank" rel="noopener"><span class="svc-logo">FIFA+</span><b>FIFA+</b><span>ملخصات ومحتوى رسمي</span></a>
    </div>
    <div class="sec-head"><h2>ماتشات النهاردة على التليفزيون</h2><a href="#/videos">فيديوهات</a></div>
    <div id="wList" class="stack">${skeletons(5)}</div>`;
  try {
    const blocks = await dayMatches(dayKey(dayOffset(0)));
    const withTv = blocks.map((b) => ({ ...b, events: b.events.filter((e) => ((e.competitions?.[0]?.broadcasts) || []).flatMap((x) => x.names || []).length) })).filter((b) => b.events.length);
    $('#wList').innerHTML = withTv.length ? withTv.map((b) => leagueBlock(b.slug, b.league, b.events, b.other)).join('')
      : emptyBox('📺', 'مفيش قنوات معلنة لماتشات النهاردة', 'أوقات كتير القنوات بتتعلن قبل الماتش بساعات. جرّب تاني بعد شوية.');
  } catch {
    $('#wList').innerHTML = `<div class="error-box">مش قادرين نجيب بيانات البث دلوقتي.</div>`;
  }
});

/* ---------- FAVORITES ---------- */
route(/^favs$/, async (view) => {
  const favIds = new Set(S.favs.map((f) => f.id));
  view.innerHTML = `<div class="sec-head" style="margin-top:4px"><h2>المفضلة</h2><a href="#/search">ضيف فريق +</a></div>
    <div id="favTeams" class="stack"></div>
    <div class="sec-head"><h2>ماتشات فرقك</h2></div>
    <div id="favMatches" class="stack">${skeletons(3)}</div>`;
  $('#favTeams').innerHTML = S.favs.length ? S.favs.map((f) => `<div class="row">
      ${f.logo ? `<img src="${esc(f.logo)}" alt="" style="width:30px;height:30px;object-fit:contain">` : `<span class="crest-fb">${esc((f.name || '?').slice(0, 3))}</span>`}
      <div class="r-t"><b>${esc(f.name_ar || f.name)}</b><span>${esc(f.slug || '')}</span></div>
      <button class="star on" data-id="${esc(f.id)}"><svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.6 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.9l6-.8z"/></svg></button>
    </div>`).join('') : emptyBox('⭐', 'لسه مفيش فرق في المفضلة', 'افتح أي فريق من الجداول أو الماتشات واضغط «تابع».');
  $$('#favTeams .star').forEach((b) => b.onclick = () => {
    const f = S.favs.find((x) => String(x.id) === b.dataset.id);
    if (f) toggleFav({ id: f.id, displayName: f.name }, f.slug);
    go();
  });
  if (!S.favs.length) { $('#favMatches').innerHTML = ''; return; }
  const today = dayKey(dayOffset(0));
  const tomorrow = dayKey(dayOffset(1));
  const [b1, b2] = await Promise.all([dayMatches(today), dayMatches(tomorrow)]);
  const all = flatten([...b1, ...b2]).filter((m) => {
    const cs = m.competitions?.[0]?.competitors || [];
    return cs.some((c) => favIds.has(String(c.team?.id)));
  });
  $('#favMatches').innerHTML = all.length ? `<div class="stack">${all.map((m) => matchCard(m, { slug: m._slug })).join('')}</div>`
    : emptyBox('📅', 'مفيش ماتشات قريبة لفرقك', 'مفيش ماتشات لفرقك النهاردة ولا بكرة.');
});

/* ---------- SEARCH ---------- */
route(/^search$/, (view) => {
  view.innerHTML = `<div class="searchbar"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
      <input id="q" placeholder="دوّر على فريق أو بطولة أو خبر…" autocomplete="off"></div>
    <div id="srOut"></div>`;
  const paint = (q = '') => {
    const query = q.trim().toLowerCase();
    const out = $('#srOut');
    if (!query) {
      out.innerHTML = `<div class="card" id="srList">${S.teams.slice(0, 24).map((t) => `<a class="sr-item" href="#/team/${esc(t.slug)}/${esc(t.id)}">
        ${t.logo ? `<img src="${esc(t.logo)}" alt="" loading="lazy">` : ''}
        <div><b>${esc(arName(t.name))}</b><br><span>${esc(leagueAr((S.leagues.find((l) => l.slug === t.slug) || {}).ar || ''))}</span></div></a>`).join('')}</div>`;
      return;
    }
    const teams = S.teams.filter((t) => `${t.name} ${t.name_ar || ''} ${arName(t.name)}`.toLowerCase().includes(query)).slice(0, 12);
    const leagues = [...S.leagues, EGY_LEAGUE].filter((l) => `${l.ar || ''} ${l.slug}`.toLowerCase().includes(query)).slice(0, 6);
    const news = (S.news || []).filter((n) => `${n.title} ${n.summary || ''}`.toLowerCase().includes(query)).slice(0, 8);
    const block = (title, html) => html ? `<div class="sec-head"><h2>${title}</h2></div>${html}` : '';
    const teamHtml = teams.length ? `<div class="card">${teams.map((t) => `<a class="sr-item" href="#/team/${esc(t.slug)}/${esc(t.id)}">
        ${t.logo ? `<img src="${esc(t.logo)}" alt="" loading="lazy">` : ''}
        <div><b>${esc(arName(t.name))}</b><br><span>${esc(leagueAr((S.leagues.find((l) => l.slug === t.slug) || {}).ar || ''))}</span></div></a>`).join('')}</div>` : '';
    const lgHtml = leagues.length ? `<div class="card">${leagues.map((l) => `<a class="sr-item" href="#/league/${esc(l.slug)}">
        ${l.logo ? `<img src="${esc(l.logo)}" alt="" loading="lazy">` : '<span class="crest-fb">🏆</span>'}
        <div><b>${esc(l.ar)}</b><br><span>${esc(l.country || 'بطولة')}</span></div></a>`).join('')}</div>` : '';
    const newsHtml = news.length ? `<div class="card">${news.map((n) => `<a class="sr-item" href="${esc(n.link)}" target="_blank" rel="noopener">
        <div><b>${esc(n.title)}</b><br><span>${esc(n.source)} · ${esc(relTime(n.date))}</span></div></a>`).join('')}</div>` : '';
    const any = teams.length || leagues.length || news.length;
    out.innerHTML = any ? block('أندية', teamHtml) + block('بطولات', lgHtml) + block('أخبار', newsHtml)
      : `<div class="empty"><b>مفيش نتايج</b><span>جرّب اسم تاني — عربي أو إنجليزي.</span></div>`;
  };
  paint();
  $('#q').oninput = (e) => paint(e.target.value);
});

/* ---------- TEAM ---------- */
route(/^team\/([\w.]+)\/(\d+)$/, async (view, m) => {
  const [, slug, id] = m;
  const t = S.teams.find((x) => String(x.id) === String(id) && x.slug === slug) || S.teams.find((x) => String(x.id) === String(id)) || { id, name: id, slug };
  const lg = S.leagues.find((l) => l.slug === slug) || {};
  view.innerHTML = `<div class="stack">
    <div class="md-head" style="text-align:center">
      <div class="md-team" style="justify-items:center;gap:10px">
        ${t.logo ? `<img src="${esc(t.logo)}" alt="" style="width:76px;height:76px;object-fit:contain">` : crest(t, 'md-crest')}
        <b style="font-size:18px">${esc(arName(t.name))}</b>
        <span class="tiny muted">${esc(lg.ar || '')}</span>
      </div>
      <div style="margin-top:14px"><button class="btn ${isFav(t.id) ? 'primary' : ''}" id="tFav">${isFav(t.id) ? '⭐ متابع' : '⭐ تابع الفريق'}</button></div>
    </div>
    <div class="sec-head"><h2>مركز الفريق في الجدول</h2></div>
    <div id="tPos" class="card" style="padding:12px"><div class="tiny muted">بيتحمّل…</div></div>
    <div class="sec-head"><h2>آخر أخبار النادي</h2></div>
    <div id="tNews" class="stack"></div>
    <div class="sec-head"><h2>ماتشات الفريق</h2></div>
    <div id="tMatches" class="stack">${skeletons(3)}</div>
    <div class="sec-head"><h2>قائمة اللاعبين</h2></div>
    <div id="tSquad" class="stack">${skeletons(2)}</div>
  </div>`;
  $('#tFav').onclick = () => { toggleFav({ id: t.id, displayName: t.name }, slug); go(); };
  loadSquad(slug, id);
  // league position
  (async () => {
    const box = $('#tPos');
    let rows = (S.tables[slug] && S.tables[slug].groups?.[0]?.rows) || null;
    if (!rows) {
      try {
        const doc = await standingsApi(slug);
        const kids = doc.children || [];
        const entries = kids.length ? (kids[0].standings || {}).entries || [] : (doc.standings || {}).entries || [];
        rows = entries.map((e) => { const st = {}; (e.stats || []).forEach((x) => st[x.name] = x.value); return { id: e.team?.id, name: e.team?.displayName, rank: st.rank, pts: st.points, played: st.gamesPlayed, win: st.wins, draw: st.ties, loss: st.losses }; });
      } catch { rows = null; }
    }
    if (!box) return;
    const row = (rows || []).find((r) => String(r.id) === String(id));
    if (!row) { box.innerHTML = '<div class="tiny muted">الترتيب مش متاح دلوقتي</div>'; return; }
    box.innerHTML = `<div style="display:flex;align-items:center;gap:14px">
      <div style="font-size:26px;font-weight:900;color:var(--accent)">${arNum(row.rank)}</div>
      <div style="display:grid;gap:2px">
        <b style="font-size:13px">المركز ${arNum(row.rank)} · ${arNum(row.pts)} نقطة</b>
        <span class="tiny muted">${arNum(row.played)} ماتش · ${arNum(row.win)} ف · ${arNum(row.draw)} ت · ${arNum(row.loss)} خ</span>
      </div>
      <a class="btn" style="margin-inline-start:auto" href="#/league/${esc(slug)}">الجدول</a>
    </div>`;
  })();
  // club news
  (() => {
    const el = $('#tNews');
    if (!el) return;
    const names = [t.name_ar, arName(t.name), (t.name || '').split(' ')[0]].filter(Boolean);
    const list = (S.news || []).filter((n) => names.some((x) => x && (n.title + ' ' + (n.summary || '')).includes(x))).slice(0, 5);
    el.innerHTML = list.length ? `<div class="stack">${list.map((n) => newsItem(n)).join('')}</div>`
      : '<div class="tiny muted" style="margin:0 2px">مفيش أخبار عن الفريق ده دلوقتي.</div>';
  })();
  try {
    const d = await api(`${ESPN}/${slug}/teams/${id}/schedule`, 3e5);
    const evs = (d.events || []).slice(0, 12);
    $('#tMatches').innerHTML = evs.length ? `<div class="stack">${evs.map((e) => matchCard(e, { slug })).join('')}</div>`
      : emptyBox('📅', 'مفيش ماتشات متاحة', 'جدول الفريق مش متاح دلوقتي.');
  } catch {
    $('#tMatches').innerHTML = emptyBox('📅', 'جدول الفريق مش متاح', 'جرّب تاني بعد شوية.');
  }
});

/* ---------- NOTIFICATIONS SCREEN ---------- */
route(/^notifs$/, (view) => {
  const list = NOTIF.list;
  view.innerHTML = `<div class="sec-head" style="margin-top:4px"><h2>الإشعارات</h2>
      ${list.length ? '<button class="btn" id="nfClear" style="padding:7px 12px">مسح الكل</button>' : ''}</div>
    <div class="notice" style="margin-bottom:12px">🔔 <span>تنبيهات الأهداف والمواعيد بتوصلك هنا، وبتظهر كإشعار على الموبايل لما تسمح بيه من الإعدادات.</span></div>
    ${list.length ? `<div class="stack">${list.map((n) => `<a class="notif ${n.read ? '' : 'unread'}" href="${esc(n.href || '#/')}">
        <span class="n-ic">${n.kind === 'goal' ? '⚽' : n.kind === 'kickoff' ? '⏰' : n.kind === 'full' ? '🏁' : '📰'}</span>
        <span class="n-body"><b>${esc(n.title)}</b><span>${esc(n.body)}</span><i>${esc(relTime(new Date(n.t).toISOString()))}</i></span>
      </a>`).join('')}</div>`
      : emptyBox('🔔', 'مفيش إشعارات لسه', 'أول ما فريقك يسجل أو يبدأ ماتش، هيظهر هنا.')}`;
  const clr = $('#nfClear');
  if (clr) clr.onclick = () => { NOTIF.list = []; saveNotifs(); paintNotifBadge(); go(); };
  NOTIF.list.forEach((n) => { n.read = true; });
  saveNotifs();
  setTimeout(paintNotifBadge, 300);
});

/* ---------- STATS CENTRE ---------- */
let statsSlug = 'eng.1';
route(/^stats$/, async (view) => {
  view.innerHTML = `<div class="sec-head" style="margin-top:4px"><h2>الإحصائيات</h2></div>
    <div class="chips" id="stChips"></div>
    <div id="stBody">${skeletons(4)}</div>`;
  const all = [EGY_LEAGUE, ...S.leagues];
  $('#stChips').innerHTML = all.map((l) => `<button class="chip ${statsSlug === l.slug ? 'on' : ''}" data-lg="${esc(l.slug)}">
      ${l.logo ? `<img src="${esc(l.logo)}" alt="">` : ''}${esc(l.ar)}</button>`).join('');
  $$('#stChips .chip').forEach((c) => c.onclick = () => { statsSlug = c.dataset.lg; go(); });
  const body = $('#stBody');
  if (statsSlug === 'egy.1') {
    const e = S.egy;
    body.innerHTML = e?.topScorer ? `<div class="card" style="padding:14px">🥇 <b>هداف الدوري المصري:</b> ${esc(e.topScorer)}</div>`
      : emptyBox('📊', 'إحصائيات الدوري المصري مش متاحة', 'بتتحدث من المصدر بعد كل جولة.');
    return;
  }
  const sc = await scorersData(statsSlug);
  const table = (S.tables[statsSlug] && S.tables[statsSlug].groups?.[0]?.rows) || [];
  const plRow = (r, i, unit) => `<a class="pl" href="#/player/${esc(statsSlug)}/${esc(r.id)}" style="padding:9px 4px">
      <span class="num">${arNum(i + 1)}</span>
      ${photoOf(r.name) ? `<img src="${esc(photoOf(r.name))}" alt="" style="width:26px;height:26px;border-radius:50%;object-fit:cover">` : `<span class="crest-fb" style="width:26px;height:26px;flex:0 0 26px;color:#9DB0C6">${PERSON_SVG(15)}</span>`}
      <span style="display:grid;line-height:1.25"><b style="font-size:12.5px">${esc(playerAr(r.name))}</b>
        <span class="tiny muted">${esc(r.team_ar || arName(r.team || ''))}</span></span>
      <span class="pos" style="font-size:13px;font-weight:900;color:var(--accent)">${arNum(r.value)} <span style="font-size:9.5px;color:var(--muted)">${unit}</span></span>
    </a>`;
  const goals = (sc?.goals || []).slice(0, 10);
  const assists = (sc?.assists || []).slice(0, 10);
  const bestAtt = table.slice().sort((a, b) => Number(b.gf || 0) - Number(a.gf || 0)).slice(0, 3);
  const bestDef = table.slice().sort((a, b) => Number(a.ga || 999) - Number(b.ga || 999)).slice(0, 3);
  const teamRow = (r, unit) => `<div class="pl" style="padding:9px 4px"><span class="num">${r.logo ? `<img src="${esc(r.logo)}" alt="" style="width:20px;height:20px;object-fit:contain">` : ''}</span>
      <span style="flex:1">${esc(r.name_ar || arName(r.name || ''))}</span>
      <span class="pos" style="font-size:12.5px;font-weight:900;color:var(--accent)">${arNum(unit === 'له' ? r.gf : r.ga)} <span style="font-size:9.5px;color:var(--muted)">${unit}</span></span></div>`;
  body.innerHTML = `
    ${goals.length ? `<div class="sec-head"><h2>هدّافو البطولة</h2><span class="tiny muted">${esc(sc?.updated ? relTime(sc.updated) : '')}</span></div>
      <div class="card" style="padding:4px 12px">${goals.map((r, i) => plRow(r, i, 'هدف')).join('')}</div>` : ''}
    ${assists.length ? `<div class="sec-head"><h2>صنّاع الأهداف</h2></div>
      <div class="card" style="padding:4px 12px">${assists.map((r, i) => plRow(r, i, 'صناعة')).join('')}</div>` : ''}
    ${bestAtt.length ? `<div class="sec-head"><h2>أقوى هجوم</h2></div><div class="card" style="padding:4px 12px">${bestAtt.map((r) => teamRow(r, 'له')).join('')}</div>` : ''}
    ${bestDef.length ? `<div class="sec-head"><h2>أقوى دفاع</h2></div><div class="card" style="padding:4px 12px">${bestDef.map((r) => teamRow(r, 'عليه')).join('')}</div>` : ''}
    ${!goals.length && !assists.length && !bestAtt.length ? emptyBox('📊', 'الإحصائيات مش متاحة', 'جرّب بطولة تانية من فوق.') : ''}`;
});

/* ---------- ARCHIVE ---------- */
let arcSlug = 'eng.1';
let arcSeason = new Date().getFullYear() - 1;
route(/^archive$/, async (view) => {
  view.innerHTML = `<div class="sec-head" style="margin-top:4px"><h2>أرشيف المواسم</h2></div>
    <div class="chips" id="arcChips"></div>
    <div class="chips" id="arcYears"></div>
    <div id="arcBody">${skeletons(5)}</div>`;
  $('#arcChips').innerHTML = S.leagues.map((l) => `<button class="chip ${arcSlug === l.slug ? 'on' : ''}" data-lg="${esc(l.slug)}">
      ${l.logo ? `<img src="${esc(l.logo)}" alt="">` : ''}${esc(l.ar)}</button>`).join('');
  const nowY = new Date().getFullYear();
  $('#arcYears').innerHTML = Array.from({ length: 8 }, (_, i) => nowY - 1 - i).map((y) =>
    `<button class="chip ${arcSeason === y ? 'on' : ''}" data-y="${y}">${arNum(y)}-${arNum(String(y + 1).slice(2))}</button>`).join('');
  $$('#arcChips .chip').forEach((c) => c.onclick = () => { arcSlug = c.dataset.lg; go(); });
  $$('#arcYears .chip').forEach((c) => c.onclick = () => { arcSeason = Number(c.dataset.y); go(); });
  const body = $('#arcBody');
  try {
    const doc = await api(`https://site.api.espn.com/apis/v2/sports/soccer/${arcSlug}/standings?season=${arcSeason}`, 6e5);
    const kids = doc.children || [];
    const entries = kids.length ? (kids[0].standings || {}).entries || [] : (doc.standings || {}).entries || [];
    if (!entries.length) throw new Error('empty');
    const rows = entries.map((e) => {
      const st = {}; (e.stats || []).forEach((x) => st[x.name] = x.value);
      const t = e.team || {};
      return { rank: st.rank, name: t.displayName, logo: (t.logos || [])[0]?.href, pts: st.points, played: st.gamesPlayed, w: st.wins, d: st.ties, l: st.losses, gf: st.pointsFor, ga: st.pointsAgainst };
    }).sort((a, b) => Number(a.rank || 99) - Number(b.rank || 99));
    const lg = S.leagues.find((l) => l.slug === arcSlug) || {};
    body.innerHTML = `<div class="sec-head"><h2>${esc(lg.ar || '')} · موسم ${arNum(arcSeason)}-${arNum(String(arcSeason + 1).slice(2))}</h2></div>
      <div class="card" style="overflow-x:auto"><table class="tbl">
      <thead><tr><th>#</th><th style="text-align:start">الفريق</th><th>لعب</th><th>ف</th><th>ت</th><th>خ</th><th>له</th><th>عليه</th><th>نقط</th></tr></thead>
      <tbody>${rows.map((r) => `<tr>
        <td><span class="rank-badge rank-${r.rank}">${arNum(r.rank)}</span></td>
        <td><div class="tm">${r.logo ? `<img src="${esc(r.logo)}" alt="" loading="lazy">` : ''}<span>${esc(arName(r.name || ''))}</span></div></td>
        <td>${arNum(r.played)}</td><td>${arNum(r.w)}</td><td>${arNum(r.d)}</td><td>${arNum(r.l)}</td>
        <td>${arNum(r.gf)}</td><td>${arNum(r.ga)}</td><td class="pts">${arNum(r.pts)}</td></tr>`).join('')}</tbody></table></div>`;
  } catch {
    body.innerHTML = emptyBox('🗂️', 'الأرشيف مش متاح للموسم ده', 'جرّب موسم أو بطولة تانية.');
  }
});

/* ---------- VIDEOS ---------- */
const YT = 'https://www.youtube.com/results?search_query=';
route(/^videos$/, (view) => {
  const cats = [
    { t: 'ملخصات الماتشات', q: 'ملخص ماتش اليوم كورة', ic: '🎬' },
    { t: 'أهداف اليوم', q: 'اهداف اليوم كورة', ic: '⚽' },
    { t: 'دوري أبطال أوروبا', q: 'ملخصات دوري أبطال أوروبا', ic: '🏆' },
    { t: 'الدوري المصري', q: 'ملخصات الدوري المصري', ic: '🇪🇬' },
    { t: 'مؤتمرات صحفية', q: 'مؤتمر صحفي مدرب كورة', ic: '🎤' },
    { t: 'تحليلات رياضية', q: 'تحليل كورة', ic: '📊' },
  ];
  const channels = [
    { n: 'beIN SPORTS', d: 'القناة الرسمية على يوتيوب', u: 'https://www.youtube.com/@beINSPORTS' },
    { n: 'قناة الأهلي', d: 'القناة الرسمية للنادي الأهلي', u: 'https://www.youtube.com/@Alahly' },
    { n: 'قناة الزمالك', d: 'القناة الرسمية لنادي الزمالك', u: 'https://www.youtube.com/@zamalektv' },
    { n: 'FIFA', d: 'القناة الرسمية للفيفا', u: 'https://www.youtube.com/@FIFA' },
    { n: 'UEFA', d: 'القناة الرسمية للاتحاد الأوروبي', u: 'https://www.youtube.com/@UEFA' },
    { n: 'الدوري الإنجليزي', d: 'القناة الرسمية للبريميرليغ', u: 'https://www.youtube.com/@premierleague' },
  ];
  view.innerHTML = `<div class="sec-head" style="margin-top:4px"><h2>الفيديوهات</h2></div>
    <div class="notice" style="margin-bottom:12px">✅ <span>روابط لمصادر رسمية بس. التطبيق مش بيستضيف فيديوهات ولا بينشر محتوى مقرصن.</span></div>
    <div class="grid2" style="margin-bottom:14px">${cats.map((c) => `<a class="league-card" href="${YT}${encodeURIComponent(c.q)}" target="_blank" rel="noopener">
      <span class="crest-fb" style="width:34px;height:34px;flex:0 0 34px;font-size:16px">${c.ic}</span>
      <span class="lc-t"><b>${esc(c.t)}</b><span>على يوتيوب</span></span></a>`).join('')}</div>
    <div class="sec-head"><h2>قنوات رسمية</h2></div>
    <div class="svc">${channels.map((s) => `<a class="svc-card" href="${esc(s.u)}" target="_blank" rel="noopener">
      <span class="svc-logo">▶</span><b>${esc(s.n)}</b><span>${esc(s.d)}</span></a>`).join('')}</div>`;
});

/* ---------- COMPARE ---------- */
let cmpSlug = 'eng.1';
route(/^compare$/, async (view) => {
  view.innerHTML = `<div class="sec-head" style="margin-top:4px"><h2>مقارنة فريقين</h2></div>
    <div class="chips" id="cmpChips"></div>
    <div class="cmp-pick">
      <select id="cmpA" class="sel"></select>
      <span class="vs">×</span>
      <select id="cmpB" class="sel"></select>
    </div>
    <div id="cmpBody">${skeletons(3)}</div>`;
  $('#cmpChips').innerHTML = S.leagues.map((l) => `<button class="chip ${cmpSlug === l.slug ? 'on' : ''}" data-lg="${esc(l.slug)}">
      ${l.logo ? `<img src="${esc(l.logo)}" alt="">` : ''}${esc(l.ar)}</button>`).join('');
  $$('#cmpChips .chip').forEach((c) => c.onclick = () => { cmpSlug = c.dataset.lg; go(); });
  const body = $('#cmpBody');
  let rows = (S.tables[cmpSlug] && S.tables[cmpSlug].groups?.[0]?.rows) || null;
  if (!rows) {
    try {
      const doc = await standingsApi(cmpSlug);
      const kids = doc.children || [];
      const entries = kids.length ? (kids[0].standings || {}).entries || [] : (doc.standings || {}).entries || [];
      rows = entries.map((e) => { const st = {}; (e.stats || []).forEach((x) => st[x.name] = x.value); const t = e.team || {}; return { id: t.id, name: t.displayName, name_ar: arName(t.displayName || ''), logo: (t.logos || [])[0]?.href, rank: st.rank, pts: st.points, played: st.gamesPlayed, win: st.wins, draw: st.ties, loss: st.losses, gf: st.pointsFor, ga: st.pointsAgainst }; });
    } catch { rows = null; }
  }
  if (!rows || rows.length < 2) { body.innerHTML = emptyBox('⚖️', 'المقارنة مش متاحة', 'جرّب بطولة تانية من فوق.'); return; }
  const opts = rows.map((r) => `<option value="${esc(r.id)}">${esc(r.name_ar || r.name)}</option>`).join('');
  $('#cmpA').innerHTML = opts; $('#cmpB').innerHTML = opts;
  $('#cmpA').value = rows[0].id; $('#cmpB').value = rows[1].id;
  const paint = () => {
    const a = rows.find((r) => String(r.id) === $('#cmpA').value) || rows[0];
    const b = rows.find((r) => String(r.id) === $('#cmpB').value) || rows[1];
    const line = (label, ka, kb, inv) => {
      const na = Number(ka || 0), nb = Number(kb || 0);
      const wa = inv ? na < nb : na > nb, wb = inv ? nb < na : nb > na;
      return `<div class="cmp-row"><span class="v ${wa ? 'win' : ''}">${arNum(ka)}</span><span class="lbl">${label}</span><span class="v ${wb ? 'win' : ''}">${arNum(kb)}</span></div>`;
    };
    body.innerHTML = `<div class="cmp-head">
        <div class="cmp-t">${a.logo ? `<img src="${esc(a.logo)}" alt="">` : ''}<b>${esc(a.name_ar || a.name)}</b></div>
        <div class="cmp-t">${b.logo ? `<img src="${esc(b.logo)}" alt="">` : ''}<b>${esc(b.name_ar || b.name)}</b></div>
      </div>
      <div class="card" style="padding:12px">
        ${line('المركز', a.rank, b.rank, true)}
        ${line('النقاط', a.pts, b.pts)}
        ${line('ماتشات', a.played, b.played)}
        ${line('فوز', a.win, b.win)}
        ${line('تعادل', a.draw, b.draw)}
        ${line('خسارة', a.loss, b.loss, true)}
        ${line('أهداف له', a.gf, b.gf)}
        ${line('أهداف عليه', a.ga, b.ga, true)}
        ${line('فارق الأهداف', Number(a.gf || 0) - Number(a.ga || 0), Number(b.gf || 0) - Number(b.ga || 0))}
      </div>`;
  };
  $('#cmpA').onchange = paint; $('#cmpB').onchange = paint;
  paint();
});

/* ---------- SETTINGS ---------- */
route(/^settings$/, (view) => {
  const themeOn = S.theme === 'light';
  view.innerHTML = `<div class="sec-head" style="margin-top:4px"><h2>الإعدادات</h2></div>
    <div class="row"><div class="r-t"><b>الوضع الفاتح</b><span>بدّل بين الوضع الليلي والنهاري</span></div>
      <div class="switch ${themeOn ? 'on' : ''}" id="swTheme"><i></i></div></div>
    <div class="row"><div class="r-t"><b>إشعارات الأهداف</b><span>لما فريق من المفضلة يسجل</span></div>
      <div class="switch ${notifPref('goal') ? 'on' : ''}" id="npGoal"><i></i></div></div>
    <div class="row"><div class="r-t"><b>إشعارات الماتشات</b><span>قبل بداية الماتش اللي ظبطتله تنبيه</span></div>
      <div class="switch ${notifPref('kickoff') ? 'on' : ''}" id="npKick"><i></i></div></div>
    <div class="row"><div class="r-t"><b>مقارنة فريقين</b><span>جنب بعض في الجدول والإحصائيات</span></div><a class="btn" href="#/compare">افتح</a></div>
    <div class="row"><div class="r-t"><b>الفيديوهات</b><span>ملخصات وأهداف من قنوات رسمية</span></div><a class="btn" href="#/videos">افتح</a></div>
    <div class="row"><div class="r-t"><b>أرشيف المواسم</b><span>ترتيب المواسم اللي فاتت</span></div><a class="btn" href="#/archive">افتح</a></div>
    <div class="row"><div class="r-t"><b>الإحصائيات</b><span>هدافين وصنّاع وأقوى هجوم ودفاع</span></div><a class="btn" href="#/stats">افتح</a></div>
    <div class="row"><div class="r-t"><b>المفضلة</b><span>${S.favs.length} فريق متابع</span></div><a class="btn" href="#/favs">افتح</a></div>
    <div class="row"><div class="r-t"><b>تحديث البيانات</b><span>امسح الكاش وحدّث النتايج والأخبار</span></div><button class="btn" id="btnClear">تحديث</button></div>
    <div class="row"><div class="r-t"><b>عن التطبيق</b><span>كوستاليكا كورة — ماتشات، نتايج، جداول وأخبار. بيانات الماتشات من مصدر رياضي عالمي، الأخبار من مصادر عربية رسمية، وجدول الدوري المصري من فيلجول وويكيبيديا. صور اللاعبين من ويكيبيديا برخصة حرة (CC).</span></div></div>
    <div class="notice" style="margin-top:12px">📱 <span>التطبيق بيشتغل من المتصفح مباشرة ومن غير تسجيل دخول. إشعارات الموبايل الحقيقية (وانت بره التطبيق) بتحتاج نسخة APK.</span></div>
    <div class="tiny muted" style="text-align:center;margin-top:16px">كوستاليكا كورة · الإصدار ١.٠</div>`;
  const flip = (key, el) => {
    const cur = notifPref(key);
    localStorage.setItem('ck_np_' + key, cur ? '0' : '1');
    el.classList.toggle('on', !cur);
    if (!cur && 'Notification' in window && Notification.permission !== 'granted') {
      Notification.requestPermission().then((p) => {
        if (p === 'granted') { S.notify = true; localStorage.setItem('ck_notify', '1'); }
      }).catch(() => { });
    }
    toast(!cur ? 'التنبيهات اتفعلت' : 'التنبيهات اتقفلت');
  };
  $('#npGoal').onclick = (e) => flip('goal', e.currentTarget);
  $('#npKick').onclick = (e) => flip('kickoff', e.currentTarget);
  $('#swTheme').onclick = () => { S.theme = S.theme === 'light' ? 'dark' : 'light'; localStorage.setItem('ck_theme', S.theme); applyTheme(); go(); };
  $('#btnClear').onclick = () => {
    sessionStorage.clear(); memCache.clear();
    toast('اتحدثت البيانات');
    go();
  };
});


/* ---------- SCORERS + SQUAD + PLAYER ---------- */
const POS_FULL_AR = {
  'Goalkeeper': 'حراسة مرمى', 'Defender': 'دفاع', 'Midfielder': 'وسط ملعب', 'Forward': 'هجوم',
  'Attacker': 'مهاجم', 'Centre-Back': 'قلب دفاع', 'Full-Back': 'ظهير', 'Winger': 'جناح',
  'Defensive Midfielder': 'وسط مدافع', 'Attacking Midfielder': 'وسط مهاجم', 'Striker': 'مهاجم صريح',
};
const COUNTRY_AR = {
  'Norway': 'النرويج', 'England': 'إنجلترا', 'Spain': 'إسبانيا', 'France': 'فرنسا', 'Brazil': 'البرازيل',
  'Argentina': 'الأرجنتين', 'Portugal': 'البرتغال', 'Germany': 'ألمانيا', 'Italy': 'إيطاليا',
  'Netherlands': 'هولندا', 'Belgium': 'بلجيكا', 'Egypt': 'مصر', 'Morocco': 'المغرب', 'Algeria': 'الجزائر',
  'Tunisia': 'تونس', 'Saudi Arabia': 'السعودية', 'Nigeria': 'نيجيريا', 'Senegal': 'السنغال',
  'Ivory Coast': 'ساحل العاج', 'Ghana': 'غانا', 'Cameroon': 'الكاميرون', 'Croatia': 'كرواتيا',
  'Serbia': 'صربيا', 'Poland': 'بولندا', 'Denmark': 'الدنمارك', 'Sweden': 'السويد', 'Scotland': 'اسكتلندا',
  'Ireland': 'أيرلندا', 'Wales': 'ويلز', 'Turkey': 'تركيا', 'Greece': 'اليونان', 'Switzerland': 'سويسرا',
  'Austria': 'النمسا', 'Ukraine': 'أوكرانيا', 'Russia': 'روسيا', 'USA': 'أمريكا', 'United States': 'أمريكا',
  'Mexico': 'المكسيك', 'Colombia': 'كولومبيا', 'Uruguay': 'أوروغواي', 'Chile': 'تشيلي', 'Peru': 'بيرو',
  'Japan': 'اليابان', 'South Korea': 'كوريا الجنوبية', 'Australia': 'أستراليا', 'Canada': 'كندا',
  'Georgia': 'جورجيا', 'Albania': 'ألبانيا', 'Slovakia': 'سلوفاكيا', 'Czechia': 'التشيك', 'Hungary': 'المجر',
  'Romania': 'رومانيا', 'Bulgaria': 'بلغاريا', 'Israel': 'إسرائيل', 'Iraq': 'العراق', 'Jordan': 'الأردن',
  'Qatar': 'قطر', 'UAE': 'الإمارات', 'Kuwait': 'الكويت', 'Oman': 'عمان', 'Bahrain': 'البحرين',
  'South Africa': 'جنوب أفريقيا', 'Mali': 'مالي', 'Burkina Faso': 'بوركينا فاسو', 'DR Congo': 'الكونغو',
  'Guinea': 'غينيا', 'Angola': 'أنغولا', 'Zambia': 'زامبيا', 'Uganda': 'أوغندا', 'Kenya': 'كينيا',
  'Finland': 'فنلندا', 'Iceland': 'آيسلندا', 'Bosnia and Herzegovina': 'البوسنة', 'Slovenia': 'سلوفينيا',
  'North Macedonia': 'مقدونيا الشمالية', 'Montenegro': 'الجبل الأسود', 'Kosovo': 'كوسوفو', 'Armenia': 'أرمينيا',
};
const arPos = (p) => POS_FULL_AR[p] || p || '';
const arCountry = (c) => COUNTRY_AR[c] || (c && !/[\u0600-\u06FF]/.test(c) ? translit(c) : c) || '';

const POS_AR = { G: 'حراسة', GK: 'حراسة', D: 'دفاع', M: 'وسط', F: 'هجوم', '': 'لاعب' };

async function scorersData(slug) {
  if (!S.scorers) {
    try {
      const r = await fetch('data/scorers.json?v=' + Math.floor(Date.now() / 6e5));
      S.scorers = r.ok ? await r.json() : {};
    } catch { S.scorers = {}; }
  }
  return S.scorers[slug] || null;
}

async function renderScorers(slug) {
  const d = await scorersData(slug);
  if (!d || (!(d.goals || []).length && !(d.assists || []).length)) {
    return emptyBox('🥇', 'الهدافين لسه مش متاحين', 'بيظهروا بعد أول ماتشات الموسم.');
  }
  const row = (r, i, unit) => `<a class="pl" href="#/player/${slug}/${r.id}" style="padding:9px 4px">
      <span class="num">${arNum(i + 1)}</span>
      ${r.logo ? `<img src="${esc(r.logo)}" alt="" style="width:18px;height:18px;object-fit:contain">` : ''}
      <span style="display:grid;line-height:1.25"><b style="font-size:12.5px">${esc(playerAr(r.name))}</b>
        <span class="tiny muted">${esc(r.team_ar || r.team)}${r.pos ? ' · ' + esc(r.pos) : ''}</span></span>
      <span class="pos" style="font-size:13px;font-weight:900;color:var(--accent)">${arNum(r.value)} <span style="font-size:9.5px;color:var(--muted)">${unit}</span></span>
    </a>`;
  return `<div class="sec-head"><h2>الهدافين</h2><span class="tiny muted">${esc(relTime(d.updated))}</span></div>
    <div class="card" style="padding:4px 12px">${(d.goals || []).map((r, i) => row(r, i, 'هدف')).join('')}</div>
    <div class="sec-head"><h2>صناعة الأهداف</h2></div>
    <div class="card" style="padding:4px 12px">${(d.assists || []).map((r, i) => row(r, i, 'صناعة')).join('')}</div>`;
}

async function loadSquad(slug, teamId) {
  const el = $('#tSquad');
  if (!el) return;
  try {
    const d = await api(`${ESPN}/${slug}/teams/${teamId}/roster`, 3e5);
    const list = d.athletes || [];
    if (!list.length) { el.innerHTML = emptyBox('👥', 'القائمة مش متاحة', 'جرّب تاني بعد شوية.'); return; }
    const order = { G: 0, GK: 0, D: 1, M: 2, F: 3 };
    const groups = {};
    for (const a of list) {
      const pos = (a.position || {}).abbreviation || '';
      const k = POS_AR[pos] ? pos : '';
      (groups[k] = groups[k] || []).push(a);
    }
    const keys = Object.keys(groups).sort((a, b) => (order[a] ?? 9) - (order[b] ?? 9));
    el.innerHTML = keys.map((k) => `<div class="lineup-side">
        <h4>${esc(POS_AR[k] || 'لاعبين')} <span class="tiny muted">${groups[k].length}</span></h4>
        ${groups[k].sort((a, b) => Number(a.jersey || 99) - Number(b.jersey || 99)).map((a) => `<a class="pl" href="#/player/${slug}/${a.id}">
          <span class="num">${arNum(a.jersey || '')}</span><span>${esc(playerAr(a.displayName || ''))}</span>
          <span class="pos">${esc(arCountry(a.citizenship))}${a.age ? ' · ' + arNum(a.age) : ''}</span></a>`).join('')}
      </div>`).join('');
  } catch {
    el.innerHTML = emptyBox('👥', 'القائمة مش متاحة', 'جرّب تاني بعد شوية.');
  }
}

route(/^player\/([\w.]+)\/(\d+)$/, async (view, m) => {
  const [, slug, id] = m;
  const lg = S.leagues.find((l) => l.slug === slug) || {};
  view.innerHTML = `<div class="stack">${skeletons(2)}</div>`;
  let a = null;
  try {
    const d = await api(`https://site.api.espn.com/apis/common/v3/sports/soccer/${slug}/athletes/${id}`, 3e5);
    a = d.athlete || null;
  } catch { }
  if (!a) {
    view.innerHTML = emptyBox('👤', 'بيانات اللاعب مش متاحة', 'جرّب تفتحه من صفحة الفريق أو الهدافين.');
    return;
  }
  const team = a.team || {};
  let goals = '-', assists = '-';
  try {
    const sc = await scorersData(slug);
    if (sc) {
      const g = (sc.goals || []).find((x) => String(x.id) === String(id));
      const as = (sc.assists || []).find((x) => String(x.id) === String(id));
      if (g) goals = String(g.value);
      if (as) assists = String(as.value);
    }
  } catch { }

  view.innerHTML = `
    <a class="tiny muted" href="#/league/${slug}" style="display:inline-block;margin-bottom:10px">← ${esc(lg.ar || 'رجوع')}</a>
    <section class="md-head" style="text-align:center">
      <div class="md-team" style="justify-items:center;gap:8px">
        <span class="crest-fb" style="width:74px;height:74px;color:#9DB0C6">${PERSON_SVG(38)}</span>
        <b style="font-size:19px">${esc(playerAr(a.displayName || ''))}</b>
        <span class="tiny muted">${esc(arPos((a.position || {}).displayName || ''))}${a.jersey ? ' · رقم ' + arNum(a.jersey) : ''}</span>
      </div>
      <div class="hero-stats" style="margin-top:16px">
        <div class="hero-stat"><b>${arNum(goals)}</b><span>أهداف</span></div>
        <div class="hero-stat"><b>${arNum(assists)}</b><span>صناعة</span></div>
        <div class="hero-stat"><b>${arNum(a.age)}</b><span>السن</span></div>
      </div>
      <div class="tiny muted" style="margin-top:10px">${esc(arPos(a.position?.displayName || a.position?.abbreviation || ''))}${a.citizenship ? ' · ' + esc(arCountry(a.citizenship)) : ''}${a.jersey ? ' · رقم ' + arNum(a.jersey) : ''}</div>
      ${team.id ? `<div style="margin-top:14px"><a class="btn" href="#/team/${slug}/${team.id}">
        ${team.logos?.[0]?.href ? `<img src="${esc(team.logos[0].href)}" alt="" style="width:20px;height:20px;object-fit:contain">` : ''}
        ${esc(teamAr(team.displayName || ''))}</a></div>` : ''}
    </section>
    <div class="notice" style="margin-top:12px">📊 <span>إحصائيات اللاعب التفصيلية (أهداف/صناعة/كروت لكل موسم) جاية في التحديث الجاي — دلوقتي فيه بيانات الهدافين وصنّاع الأهداف لكل دوري من صفحة الدوري.</span></div>`;
});

/* ---------- theme + refresh + init ---------- */
function applyTheme() {
  document.documentElement.dataset.theme = S.theme;
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.content = S.theme === 'light' ? '#F2F5F9' : '#05080D';
}
function notifyGoal(title, body) {
  if (!S.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
  try { new Notification(title, { body, icon: 'assets/icon-192.png' }); } catch { }
}
async function watchScores() {
  if (!S.favs.length) return;
  const today = dayKey(dayOffset(0));
  const slugs = [...new Set(S.favs.map((f) => f.slug).filter(Boolean))];
  if (!slugs.length) return;
  try {
    const blocks = await dayMatches(today, slugs);
    for (const b of blocks) for (const e of b.events) {
      const cs = e.competitions?.[0]?.competitors || [];
      const line = cs.map((c) => `${c.team?.id}:${c.score}`).join('|');
      const prev = S.scores.get(e.id);
      if (prev && prev !== line && e.status?.type?.state === 'in') {
        const fav = cs.find((c) => S.favs.some((f) => String(f.id) === String(c.team?.id)));
        if (fav) {
          const other = cs.find((c) => c !== fav);
          pushNotif('goal', `⚽ هدف في ماتش ${teamAr(fav.team?.displayName || '')}`,
            `${teamAr(fav.team?.displayName || '')} ${arNum(fav.score)} - ${arNum(other?.score)} ${teamAr(other?.team?.displayName || '')}`,
            `#/match/${fav.slug || ''}/${e.id}`);
        }
      }
      S.scores.set(e.id, line);
    }
  } catch { }
}
let refreshing = false;
async function autoRefresh() {
  if (refreshing || document.visibilityState !== 'visible' || !$('#sheet').hidden) return;
  const path = location.hash.replace(/^#\/?/, '').split('?')[0];
  if (!/^(home|matches|favs|watch)?$/.test(path)) return;
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  refreshing = true;
  const y = window.scrollY;
  try { await go(); window.scrollTo(0, y); } finally { refreshing = false; }
}
async function boot() {
  applyTheme();
  await loadStatic();
  go();
  setTimeout(() => $('#splash').classList.add('hide'), 520);
  setInterval(autoRefresh, 60000);
  setInterval(watchScores, 45000);
  setInterval(checkReminders, 30000);
  checkReminders();
  paintNotifBadge();
  watchScores();
}
$('#btnTheme').onclick = () => { S.theme = S.theme === 'light' ? 'dark' : 'light'; localStorage.setItem('ck_theme', S.theme); applyTheme(); };
$('#btnSearch').onclick = () => { location.hash = '#/search'; };
$('#btnNotifs').onclick = () => { location.hash = '#/notifs'; };
$('#tabbar').addEventListener('click', (e) => {
  const a = e.target.closest('a'); if (!a) return;
  if (a.dataset.tab === 'home') matchState = { day: 0, league: 'all' };
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
boot();

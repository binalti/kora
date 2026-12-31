// COSTARICA KORA — data builder
// Pulls league metadata, tables, an Arabic news feed and the Egyptian league table.
// Runs locally before deploy and on a schedule from GitHub Actions.

import fs from 'node:fs/promises';
import path from 'node:path';

const OUT = path.resolve(process.cwd(), 'data');
const UA = 'Mozilla/5.0 (Linux; Android 14; realme C85) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
const WIKI_UA = 'CostaricaKora/1.0 (https://binalti.github.io/kora/; contact lpclqt@mail.instinct.com)';

const LEAGUES = [
  { slug: 'eng.1', ar: 'الدوري الإنجليزي', country: 'إنجلترا', group: 'أوروبا', order: 1 },
  { slug: 'esp.1', ar: 'الدوري الإسباني', country: 'إسبانيا', group: 'أوروبا', order: 2 },
  { slug: 'ita.1', ar: 'الدوري الإيطالي', country: 'إيطاليا', group: 'أوروبا', order: 3 },
  { slug: 'ger.1', ar: 'الدوري الألماني', country: 'ألمانيا', group: 'أوروبا', order: 4 },
  { slug: 'fra.1', ar: 'الدوري الفرنسي', country: 'فرنسا', group: 'أوروبا', order: 5 },
  { slug: 'uefa.champions', ar: 'دوري أبطال أوروبا', country: 'أوروبا', group: 'أوروبا', order: 6 },
  { slug: 'uefa.europa', ar: 'الدوري الأوروبي', country: 'أوروبا', group: 'أوروبا', order: 7 },
  { slug: 'por.1', ar: 'الدوري البرتغالي', country: 'البرتغال', group: 'أوروبا', order: 8 },
  { slug: 'ned.1', ar: 'الدوري الهولندي', country: 'هولندا', group: 'أوروبا', order: 9 },
  { slug: 'ksa.1', ar: 'الدوري السعودي', country: 'السعودية', group: 'عربي', order: 10 },
  { slug: 'caf.nations', ar: 'كأس الأمم الأفريقية', country: 'أفريقيا', group: 'أفريقيا', order: 11 },
  { slug: 'fifa.world', ar: 'كأس العالم', country: 'العالم', group: 'عالمي', order: 12 },
];

const TEAM_AR = {
  'Arsenal': 'أرسنال', 'Manchester City': 'مانشستر سيتي', 'Brighton & Hove Albion': 'برايتون',
  'Liverpool': 'ليفربول', 'Aston Villa': 'أستون فيلا', 'Leeds United': 'ليدز يونايتد',
  'Brentford': 'برينتفورد', 'Chelsea': 'تشيلسي', 'Hull City': 'هال سيتي',
  'Newcastle United': 'نيوكاسل يونايتد', 'Tottenham Hotspur': 'توتنهام', 'AFC Bournemouth': 'بورنموث',
  'Nottingham Forest': 'نوتنغهام فورست', 'Everton': 'إيفرتون', 'Sunderland': 'سندرلاند',
  'Coventry City': 'كوفنتري سيتي', 'Manchester United': 'مانشستر يونايتد', 'Fulham': 'فولهام',
  'Crystal Palace': 'كريستال بالاس', 'Ipswich Town': 'إبسويتش تاون',
  'Barcelona': 'برشلونة', 'Real Madrid': 'ريال مدريد', 'Atlético Madrid': 'أتلتيكو مدريد',
  'Real Betis': 'ريال بيتيس', 'Sevilla': 'إشبيلية', 'Athletic Club': 'أتلتيك بلباو',
  'Villarreal': 'فياريال', 'Real Sociedad': 'ريال سوسيداد', 'Alavés': 'ألافيس',
  'Espanyol': 'إسبانيول', 'Rayo Vallecano': 'رايو فاييكانو', 'Racing Santander': 'راسينغ سانتاندير',
  'Deportivo': 'ديبورتيفو', 'Osasuna': 'أوساسونا', 'Valencia': 'فالنسيا', 'Getafe': 'خيتافي',
  'Celta Vigo': 'سيلتا فيغو', 'Levante': 'ليفانتي', 'Elche': 'إلتشي', 'Málaga': 'مالقا',
  'Lazio': 'لاتسيو', 'Internazionale': 'إنتر ميلان', 'AC Milan': 'ميلان', 'AS Roma': 'روما',
  'Como': 'كومو', 'Juventus': 'يوفنتوس', 'Frosinone': 'فروزينوني', 'Bologna': 'بولونيا',
  'Atalanta': 'أتالانتا', 'Napoli': 'نابولي', 'Torino': 'تورينو', 'Monza': 'مونزا',
  'Cagliari': 'كالياري', 'Genoa': 'جنوى', 'Sassuolo': 'ساسولو', 'Lecce': 'ليتشي',
  'Fiorentina': 'فيورنتينا', 'Udinese': 'أودينيزي', 'Venezia': 'فينيزيا', 'Parma': 'بارما',
  'Bayer Leverkusen': 'باير ليفركوزن', 'SC Freiburg': 'فرايبورغ', 'Borussia Dortmund': 'بوروسيا دورتموند',
  'Bayern Munich': 'بايرن ميونخ', 'RB Leipzig': 'لايبزيغ', 'FC Augsburg': 'أوغسبورغ',
  'SV Elversberg': 'إلفرسبيرغ', 'Eintracht Frankfurt': 'آينتراخت فرانكفورت', 'TSG Hoffenheim': 'هوفنهايم',
  'Werder Bremen': 'فيردر بريمن', 'FC Cologne': 'كولن', 'Mainz': 'ماينز',
  'VfB Stuttgart': 'شتوتغارت', 'Hamburg SV': 'هامبورغ', 'SC Paderborn 07': 'بادربورن',
  'Schalke 04': 'شالكه', '1. FC Union Berlin': 'أونيون برلين', 'Borussia Mönchengladbach': 'بوروسيا مونشنغلادباخ',
  'Paris Saint-Germain': 'باريس سان جيرمان', 'Marseille': 'مارسيليا', 'Paris FC': 'باريس إف سي',
  'Lyon': 'ليون', 'AS Monaco': 'موناكو', 'Stade Rennais': 'رين', 'Lille': 'ليل',
  'Lorient': 'لوريان', 'Brest': 'بريست', 'Lens': 'لانس', 'Nice': 'نيس', 'Toulouse': 'تولوز',
  'Le Mans': 'لومان', 'Troyes': 'تروا', 'Strasbourg': 'ستراسبورغ', 'AJ Auxerre': 'أوكسير',
  'Angers': 'أنجيه', 'Le Havre AC': 'لوهافر',
  'FC Porto': 'بورتو', 'Benfica': 'بنفيكا', 'Sporting CP': 'سبورتينغ لشبونة', 'Santa Clara': 'سانتا كلارا',
  'Gil Vicente': 'جيل فيسنتي', 'Braga': 'براغا', 'Arouca': 'أروكا', 'Académico de Viseu': 'أكاديميكو فيزيو',
  'Alverca': 'ألفيركا', 'FC Famalicao': 'فاماليكاو', 'C.D. Nacional': 'ناسيونال', 'Moreirense': 'موريرينسي',
  'Vitória de Guimaraes': 'فيتوريا غيماريش', 'Estrela': 'إستريلا', 'Rio Ave': 'ريو أفي',
  'Casa Pia': 'كازا بيا', 'Maritimo': 'ماريتيمو', 'Estoril': 'إستوريل',
  'PSV Eindhoven': 'آيندهوفن', 'Ajax Amsterdam': 'أياكس', 'Heerenveen': 'هيرينفين', 'FC Twente': 'توينتي',
  'AZ Alkmaar': 'ألكمار', 'Feyenoord Rotterdam': 'فينورد', 'Fortuna Sittard': 'فورتونا سيتارد',
  'NEC Nijmegen': 'نيميغن', 'FC Groningen': 'غرونينغن', 'Go Ahead Eagles': 'غو أهيد إيغلز',
  'Excelsior': 'إكسلسيور', 'SC Cambuur': 'كامبور', 'FC Utrecht': 'أوتريخت', 'PEC Zwolle': 'زفوله',
  'Sparta Rotterdam': 'سبارتا روتردام', 'Telstar': 'تيلستار', 'ADO Den Haag': 'دن هاخ', 'Willem II': 'فيليم الثاني',
  'Al Hilal': 'الهلال', 'Al Nassr': 'النصر', 'Al Qadsiah': 'القادسية', 'Al Ahli': 'الأهلي',
  'Al Ittihad': 'الاتحاد', 'Al Shabab': 'الشباب', 'Neom SC': 'نيوم', 'Al Kholood': 'الخلود',
  'Al Ettifaq': 'الاتفاق', 'Al Diriyah': 'الدرعية', 'Al Khaleej': 'الخليج', 'Al Fayha': 'الفيحاء',
  'Al Faisaly': 'الفيصلي', 'Al Hazem': 'الحزم', 'Al Riyadh': 'الرياض', 'Al Taawoun': 'التعاون',
  'Al Fateh': 'الفتح', 'Abha': 'أبها',
};

const EGY_AR = {
  'Abou Qir': 'أبو قير للأسمدة', 'Al Ahly': 'الأهلي', 'Asyut Petroleum': 'بترول أسيوط',
  'Ceramica Cleopatra': 'سيراميكا كليوباترا', 'El Sharkia Enppi': 'إنبي', 'Ghazl El Mahalla': 'غزل المحلة',
  'El Gouna': 'الجونة', 'Al Ittihad': 'الاتحاد السكندري', 'Al Masry': 'المصري',
  'Modern Sport': 'مودرن سبورت', 'Al Mokawloon Al Arab': 'المقاولون العرب', 'National Bank of Egypt': 'البنك الأهلي',
  'Montakhab El Suez Petrojet': 'بتروجت', 'Pyramids': 'بيراميدز', 'El Qanah': 'القناة',
  'Smouha': 'سموحة', "Tala'ea El Gaish": 'طلائع الجيش', 'Wadi Degla': 'وادي دجلة',
  'Zamalek': 'الزمالك', 'ZED': 'زد',
};

const log = (...a) => console.log(...a);

async function getJson(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const ua = url.includes('wikipedia.org') ? WIKI_UA : UA;
      const r = await fetch(url, { headers: { 'User-Agent': ua, 'Accept': 'application/json' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (e) {
      if (i === tries - 1) throw e;
      await new Promise((res) => setTimeout(res, 2000 * (i + 1)));
    }
  }
}

async function getText(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.text();
    } catch (e) {
      if (i === tries - 1) throw e;
      await new Promise((res) => setTimeout(res, 1500 * (i + 1)));
    }
  }
}

function standingsEntries(doc) {
  const kids = doc.children || [];
  const groups = [];
  if (kids.length) {
    for (const k of kids) {
      const e = (k.standings || {}).entries || [];
      if (e.length) groups.push({ name: k.name || k.abbreviation || '', entries: e });
    }
  }
  if (!groups.length) {
    const e = ((doc.standings || {}).entries) || [];
    if (e.length) groups.push({ name: '', entries: e });
  }
  return groups;
}

function statMap(entry) {
  const out = {};
  for (const s of entry.stats || []) out[s.name] = s.value;
  return out;
}

async function buildLeagues() {
  const rows = [];
  for (const lg of LEAGUES) {
    const row = { ...lg, logo: '', season: '', name_en: '' };
    try {
      const sb = await getJson(`https://site.web.api.espn.com/apis/site/v2/sports/soccer/${lg.slug}/scoreboard`);
      const l0 = (sb.leagues || [])[0] || {};
      const logos = l0.logos || [];
      row.logo = (logos.find((x) => (x.rel || []).includes('full')) || logos[0] || {}).href || '';
      row.season = (l0.season || {}).slug || '';
      row.name_en = l0.name || '';
    } catch (e) {
      log('league meta failed', lg.slug, e.message);
    }
    rows.push(row);
  }
  return rows;
}

async function buildTables(leagues) {
  const out = {};
  for (const lg of leagues) {
    try {
      const doc = await getJson(`https://site.web.api.espn.com/apis/v2/sports/soccer/${lg.slug}/standings`);
      const groups = standingsEntries(doc);
      if (!groups.length) continue;
      out[lg.slug] = {
        updated: new Date().toISOString(),
        groups: groups.map((g) => ({
          name: g.name,
          rows: g.entries.map((e) => {
            const s = statMap(e);
            const t = e.team || {};
            return {
              rank: s.rank ?? null,
              id: t.id || '',
              name: t.displayName || t.name || '',
              name_ar: TEAM_AR[t.displayName] || '',
              abbr: t.abbreviation || '',
              logo: (t.logos || [{}])[0].href || t.logo || '',
              played: s.gamesPlayed ?? null,
              win: s.wins ?? null,
              draw: s.ties ?? null,
              loss: s.losses ?? null,
              gf: s.pointsFor ?? null,
              ga: s.pointsAgainst ?? null,
              gd: s.pointDifferential ?? null,
              pts: s.points ?? null,
              form: e.form || '',
            };
          }),
        })),
      };
    } catch (e) {
      log('table failed', lg.slug, e.message);
    }
  }
  return out;
}

function stripTags(s) {
  return (s || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ').trim();
}

function rssItems(xml) {
  const items = [];
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];
  for (const b of blocks) {
    const pick = (tag) => {
      const m = b.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
      if (!m) return '';
      return stripTags(m[1].replace(/^<!\[CDATA\[/, '').replace(/\]\]>$/, ''));
    };
    const link = stripTags((b.match(/<link>([\s\S]*?)<\/link>/i) || [])[1] || '');
    const date = pick('pubDate') || pick('dc:date');
    let img = '';
    const mt = b.match(/<media:thumbnail[^>]*url="([^"]+)"/i) || b.match(/<media:content[^>]*url="([^"]+)"/i) ||
      b.match(/<enclosure[^>]*url="([^"]+)"/i) || b.match(/<img[^>]*src="([^"]+)"/i);
    if (mt) img = mt[1];
    const desc = pick('description') || pick('content:encoded') || '';
    if (!img) {
      const inDesc = desc.match(/https?:\/\/[^\s"'<>]+\.(?:jpg|jpeg|png|webp)/i);
      if (inDesc) img = inDesc[0];
    }
    const title = pick('title');
    if (!title || !link) continue;
    items.push({ title, link, date: date ? new Date(date).toISOString() : '', image: img, summary: desc.slice(0, 220) });
  }
  return items;
}

const FOOTBALL_HINTS = ['كرة', 'مباراة', 'الدوري', 'الأهلي', 'الزمالك', 'منتخب', 'لاعب', 'انتقال', 'هدف',
  'مدرب', 'ريال', 'برشلونة', 'ليفربول', 'تشيلسي', 'أرسنال', 'بايرن', 'يوفنتوس', 'ميلان', 'دوري أبطال',
  'كأس', 'ملعب', 'صلاح', 'رونالدو', 'ميسي', 'باريس', 'مانشستر', 'مصر', 'المنتخب', 'بيراميدز',
  'الزمالك', 'إنبي', 'الإسماعيلي', 'الأفريقي', 'أفريقيا', 'هداف', 'حكم', 'إصابة'];

async function buildNews() {
  const feeds = [
    { url: 'https://arabic.sport360.com/feed', source: 'سبورت 360' },
    { url: 'https://www.skynewsarabia.com/rss/sport.xml', source: 'سكاي نيوز عربية' },
  ];
  const all = [];
  for (const f of feeds) {
    try {
      const xml = await getText(f.url);
      const items = rssItems(xml).slice(0, 40).map((x) => ({ ...x, source: f.source }));
      all.push(...items);
      log('news ok', f.source, items.length);
    } catch (e) {
      log('news failed', f.source, e.message);
    }
  }
  const seen = new Set();
  const football = [];
  for (const it of all) {
    const key = it.title.replace(/\s+/g, ' ').slice(0, 55);
    if (seen.has(key)) continue;
    seen.add(key);
    const blob = it.title + ' ' + it.summary;
    if (FOOTBALL_HINTS.some((h) => blob.includes(h))) football.push(it);
  }
  return football
    .filter((x) => x.date)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 40);
}

function parseSportsTable(wikitext) {
  const order = (wikitext.match(/\|team_order\s*=\s*([^\n|]+)/) || [])[1];
  if (!order) return null;
  const codes = order.split(',').map((c) => c.trim()).filter(Boolean);
  const names = {};
  const titles = {};
  for (const m of wikitext.matchAll(/\|name_([A-Z]{2,4})\s*=\s*\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)) {
    titles[m[1]] = m[2].trim();
    names[m[1]] = (m[3] || m[2]).trim();
  }
  const rows = [];
  for (const c of codes) {
    const num = (k) => {
      const m = wikitext.match(new RegExp('\\|' + k + '_' + c + '\\s*=\\s*(-?\\d+)'));
      return m ? Number(m[1]) : 0;
    };
    const win = num('win'), draw = num('draw'), loss = num('loss');
    const gf = num('gf'), ga = num('ga');
    rows.push({
      code: c, name: names[c] || c, title: titles[c] || '', name_ar: EGY_AR[names[c]] || '',
      played: win + draw + loss, win, draw, loss, gf, ga, gd: gf - ga, pts: win * 3 + draw, logo: '',
    });
  }
  rows.sort((a, b) => (b.pts - a.pts) || (b.gd - a.gd) || (b.gf - a.gf));
  rows.forEach((r, i) => { r.rank = i + 1; });
  return rows;
}

async function buildEgypt() {
  const api = 'https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&titles=';
  const title = encodeURIComponent('2026–27 Egyptian Premier League');
  const doc = await getJson(api + title);
  const page = Object.values(doc.query.pages)[0];
  const wikitext = page.revisions[0].slots.main['*'];
  const rows = parseSportsTable(wikitext) || [];
  const updated = (wikitext.match(/\|update\s*=\s*([^\n|]+)/) || [])[1] || '';
  const topScorer = (wikitext.match(/\|top_goalscorer\s*=\s*([^\n|]+)/) || [])[1] || '';

  for (const r of rows) {
    if (!r.title) continue;
    try {
      const u = 'https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=thumbnail&pithumbsize=160&format=json&titles=' + encodeURIComponent(r.title);
      const d = await getJson(u, 2);
      const p = Object.values(d.query.pages)[0];
      r.logo = (p.thumbnail || {}).source || '';
      await new Promise((res) => setTimeout(res, 250));
    } catch (e) { /* keep going without a crest */ }
  }

  // ESPN keeps a few Egyptian clubs (continental competitions): use their real crests when available
  const STOP = new Set(['al', 'el', 'sc', 'fc', 'club', 'sporting', 'national', 'modern']);
  for (const r of rows) {
    const q = encodeURIComponent(r.name || '');
    try {
      const s = await getJson(`https://site.web.api.espn.com/apis/search/v2?query=${q}&limit=8&type=team`, 2);
      const groups = s.results || [];
      const teams = [].concat(...groups.filter((g) => g.type === 'team').map((g) => g.contents || []));
      const want = (r.name || '').toLowerCase().split(/\s+/).filter((w) => w.length >= 4 && !STOP.has(w));
      const hit = teams.find((t) => {
        const n = (t.displayName || t.name || '').toLowerCase();
        return want.some((w) => n.includes(w));
      });
      const img = hit && (typeof hit.image === 'object' ? hit.image.default : hit.image);
      if (img && /espncdn\.com/.test(img)) r.logo = img;
      await new Promise((res) => setTimeout(res, 200));
    } catch (e) { /* keep the fallback */ }
  }

  return { updated: stripTags(updated), topScorer: stripTags(topScorer.replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, '$2')), rows };
}

async function buildScorers(leagues) {
  const out = {};
  for (const lg of leagues) {
    try {
      const doc = await getJson(`https://site.web.api.espn.com/apis/site/v2/sports/soccer/${lg.slug}/statistics`);
      const stats = doc.stats || [];
      const pick = (name) => {
        const block = stats.find((s) => s.name === name);
        if (!block) return [];
        return (block.leaders || []).slice(0, 12).map((l) => {
          const a = l.athlete || {};
          const t = a.team || {};
          return {
            id: a.id || '',
            name: a.displayName || a.shortName || '',
            pos: (a.position || {}).abbreviation || '',
            team: t.displayName || t.name || '',
            team_ar: TEAM_AR[t.displayName] || '',
            logo: (t.logos || [{}])[0].href || t.logo || '',
            value: typeof l.value === 'number' ? l.value : (String(l.displayValue || '').match(/(\d+)\s*$/) || [])[1] || l.displayValue || '',
          };
        });
      };
      out[lg.slug] = { goals: pick('goalsLeaders'), assists: pick('assistsLeaders'), updated: new Date().toISOString() };
    } catch (e) { log('scorers failed', lg.slug, e.message); }
  }
  return out;
}

async function main() {
  await fs.mkdir(OUT, { recursive: true });
  const leagues = await buildLeagues();
  await fs.writeFile(path.join(OUT, 'leagues.json'), JSON.stringify(leagues, null, 1));
  log('leagues', leagues.length);

  const tables = await buildTables(leagues);
  await fs.writeFile(path.join(OUT, 'tables.json'), JSON.stringify(tables));
  log('tables', Object.keys(tables).length);

  const teams = [];
  for (const [slug, t] of Object.entries(tables)) {
    for (const g of t.groups) for (const r of g.rows) {
      if (r.id) teams.push({ id: r.id, slug, name: r.name, name_ar: r.name_ar, logo: r.logo });
    }
  }
  await fs.writeFile(path.join(OUT, 'teams.json'), JSON.stringify(teams));
  log('teams', teams.length);

  try {
    const news = await buildNews();
    await fs.writeFile(path.join(OUT, 'news.json'), JSON.stringify(news, null, 1));
    log('news', news.length);
  } catch (e) { log('news total failure', e.message); }

  try {
    const scorers = await buildScorers(leagues);
    await fs.writeFile(path.join(OUT, 'scorers.json'), JSON.stringify(scorers));
    log('scorers leagues', Object.keys(scorers).length);
  } catch (e) { log('scorers total failure', e.message); }

  try {
    const egy = await buildEgypt();
    await fs.writeFile(path.join(OUT, 'egy.json'), JSON.stringify(egy, null, 1));
    log('egypt rows', egy.rows.length, 'updated', egy.updated);
  } catch (e) { log('egypt failed', e.message); }

  await fs.writeFile(path.join(OUT, 'built.json'), JSON.stringify({ builtAt: new Date().toISOString() }, null, 1));
}

main().catch((e) => { console.error(e); process.exit(1); });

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

const arNum = (n) => (n === null || n === undefined || n === '' ? '-' : String(n));
function dayKey(d) {
  const x = new Date(d);
  return `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}${String(x.getDate()).padStart(2, '0')}`;
}
function dayOffset(n) { const d = new Date(); d.setDate(d.getDate() + n); return d; }
function fmtTime(iso) {
  try { return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit', timeZone: TZ, hour12: true }).format(new Date(iso)); }
  catch { return ''; }
}
function fmtDay(iso) {
  try { return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ }).format(new Date(iso)); }
  catch { return ''; }
}
const MONTHS_AR = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function arDate(str) {
  if (!str) return '';
  const m = String(str).match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (m) {
    const idx = ['january','february','march','april','may','june','july','august','september','october','november','december'].indexOf(m[2].toLowerCase());
    if (idx >= 0) return m[1] + ' ' + MONTHS_AR[idx] + ' ' + m[3];
  }
  return String(str);
}
function relTime(iso) {
  if (!iso) return '';
  const diff = (Date.now() - new Date(iso)) / 60000;
  if (diff < 1) return 'الآن';
  if (diff < 60) return `من ${Math.round(diff)} دقيقة`;
  if (diff < 1440) return `من ${Math.round(diff / 60)} ساعة`;
  return `من ${Math.round(diff / 1440)} يوم`;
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
function teamAr(name) {
  const hit = S.teams.find((t) => t.name === name);
  return (hit && hit.name_ar) || name;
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
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), 14000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const v = await r.json();
    const rec = { t: now, v };
    memCache.set(url, rec);
    try { sessionStorage.setItem('ckc_' + url, JSON.stringify(rec)); } catch { }
    return v;
  } finally { clearTimeout(to); }
}
const ESPN = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
const scoreboard = (slug, date) => api(`${ESPN}/${slug}/scoreboard?dates=${date}&limit=100`, 45000);
const standingsApi = (slug) => api(`https://site.api.espn.com/apis/v2/sports/soccer/${slug}/standings`, 3e5);
const summaryApi = (slug, id) => api(`${ESPN}/${slug}/summary?event=${id}`, 6e4);

async function loadStatic() {
  const j = async (p) => { try { const r = await fetch(p + '?v=' + Math.floor(Date.now() / 6e5)); return r.ok ? r.json() : null; } catch { return null; } };
  const [lg, tb, tm, nw, eg, bd, fg] = await Promise.all([
    j('data/leagues.json'), j('data/tables.json'), j('data/teams.json'), j('data/news.json'), j('data/egy.json'), j('data/built.json'), j('data/filgoal.json'),
  ]);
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
    ? `<span class="score">${esc(m.home_score || '0')} - ${esc(m.away_score || '0')}</span>${fgStatus(m)}`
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
    <div class="league-head"><span style="font-size:15px">🇪🇬</span><span>الدوري المصري</span><span class="flag">FilGoal</span></div>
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
  const mid = live ? `${scoreTxt}<span class="pill live">${esc(m.status?.displayClock || '')}</span>`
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

async function dayMatches(dateStr, slugs) {
  const covered = slugs || S.leagues.map((l) => l.slug);
  const jobs = covered.map((slug) => scoreboard(slug, dateStr)
    .then((d) => ({ slug, events: d.events || [] }))
    .catch(() => ({ slug, events: [] })));
  const wantAll = covered.length >= S.leagues.length;
  if (wantAll) {
    jobs.push(api(`${ESPN}/all/scoreboard?dates=${dateStr}`, 45000)
      .then((d) => ({ slug: '__all', events: d.events || [] }))
      .catch(() => ({ slug: '__all', events: [] })));
  }
  const res = await Promise.all(jobs);
  const seen = new Set();
  const blocks = [];
  for (const r of res) {
    if (r.slug === '__all' || !r.events.length) continue;
    blocks.push({ slug: r.slug, league: S.leagues.find((l) => l.slug === r.slug), events: r.events });
    r.events.forEach((e) => seen.add(e.id));
  }
  const allRes = res.find((r) => r.slug === '__all');
  if (allRes) {
    const extra = new Map();
    for (const e of allRes.events) {
      if (seen.has(e.id)) continue;
      const name = e.competitions?.[0]?.altGameNote || 'دوريات تانية';
      if (!extra.has(name)) extra.set(name, []);
      extra.get(name).push(e);
    }
    for (const [name, events] of extra) {
      const lid = ((events[0]?.uid || '').match(/l:(\d+)/) || [])[1];
      blocks.push({
        slug: 'all', other: true,
        league: { slug: 'all', ar: OTHER_AR[name] || name, country: '', logo: lid ? `https://a.espncdn.com/i/leaguelogos/soccer/500/${lid}.png` : '' },
        events,
      });
    }
  }
  const order = new Map(S.leagues.map((l) => [l.slug, l.order]));
  blocks.sort((a, b) => ((order.get(a.slug) ?? 900) - (order.get(b.slug) ?? 900)) || String(a.league.ar).localeCompare(String(b.league.ar), 'ar'));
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
        <div class="hero-stat"><b id="hsLeagues">${S.leagues.length + 1}</b><span>دوري</span></div>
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
      <span class="pill live" style="margin-inline-start:auto">${esc(m.status?.displayClock || '')}</span></div>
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

/* ---------- CALENDAR ---------- */
const WEEK_AR = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
const calState = { y: new Date().getFullYear(), m: new Date().getMonth(), sel: null };
const calCounts = new Map();   // ymd -> {n, t}
const calDays = new Map();     // ymd -> blocks
const p2 = (n) => String(n).padStart(2, '0');
const ymdOf = (d) => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}`;
const dateOfYmd = (s) => new Date(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8));
const todayYmd = () => ymdOf(new Date());
const calTtl = (ymd) => (ymd < todayYmd() ? 3 * 864e5 : 12 * 6e4);

function calLoadCounts(ym) {
  try {
    const o = JSON.parse(localStorage.getItem('ck_cal_' + ym) || '{}');
    for (const k in o) if (!calCounts.has(k)) calCounts.set(k, o[k]);
  } catch { }
}
function calSaveCounts(ym) {
  const o = {};
  for (const [k, v] of calCounts) if (k.slice(0, 6) === ym) o[k] = v;
  try { localStorage.setItem('ck_cal_' + ym, JSON.stringify(o)); } catch { }
}
async function calCount(ymd) {
  const hit = calCounts.get(ymd);
  if (hit && Date.now() - hit.t < calTtl(ymd)) return hit.n;
  try {
    const d = await api(`${ESPN}/all/scoreboard?dates=${ymd}&limit=1000`, 6e4);
    const n = (d.events || []).length;
    calCounts.set(ymd, { n, t: Date.now() });
    return n;
  } catch {
    calCounts.set(ymd, { n: null, t: Date.now() });
    return null;
  }
}
function calApply(ymd) {
  const el = $(`#calGrid [data-ymd="${ymd}"]`);
  if (!el) return;
  const hit = calCounts.get(ymd);
  const c = el.querySelector('.c');
  el.classList.toggle('today', ymd === todayYmd());
  el.classList.toggle('on', ymd === calState.sel);
  if (!hit || hit.n === null || hit.n === undefined) { c.hidden = true; el.classList.remove('none', 'has'); return; }
  el.classList.toggle('has', hit.n > 0);
  el.classList.toggle('none', hit.n === 0);
  c.textContent = hit.n > 99 ? '99+' : hit.n;
  c.hidden = hit.n === 0;
}
let calRun = 0;
async function calLoadMonth() {
  const run = ++calRun;
  const ym = `${calState.y}${p2(calState.m + 1)}`;
  const dim = new Date(calState.y, calState.m + 1, 0).getDate();
  const days = [];
  for (let d = 1; d <= dim; d++) days.push(`${ym}${p2(d)}`);
  calLoadCounts(ym);
  days.forEach(calApply);
  // load nearest-to-today first so the useful days fill in fast
  const t = todayYmd();
  const q = days.slice().sort((a, b) => Math.abs(+a - +t) - Math.abs(+b - +t));
  let i = 0;
  const worker = async () => {
    while (i < q.length) {
      const ymd = q[i++];
      if (run !== calRun) return;
      const hit = calCounts.get(ymd);
      if (!hit || Date.now() - hit.t > calTtl(ymd)) await calCount(ymd);
      if (run !== calRun) return;
      calApply(ymd);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker(), worker()]);
  if (run === calRun) calSaveCounts(ym);
}
function calShift(delta) {
  const d = new Date(calState.y, calState.m + delta, 1);
  calState.y = d.getFullYear(); calState.m = d.getMonth();
  calState.sel = ymdOf(d);
  calPaint();
}
function calPaint() {
  const grid = $('#calGrid');
  if (!grid) return;
  const { y, m } = calState;
  $('#calTitle').textContent = `${MONTHS_AR[m]} ${y}`;
  const startDow = new Date(y, m, 1).getDay();
  const dim = new Date(y, m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push('<div class="cal-cell empty"></div>');
  for (let d = 1; d <= dim; d++) {
    const ymd = `${y}${p2(m + 1)}${p2(d)}`;
    cells.push(`<button class="cal-cell" data-ymd="${ymd}" aria-label="${d} ${MONTHS_AR[m]}"><b>${d}</b><i class="c" hidden></i></button>`);
  }
  grid.innerHTML = cells.join('');
  grid.querySelectorAll('[data-ymd]').forEach((b) => { b.onclick = () => calPick(b.dataset.ymd); });
  calLoadMonth();
  calDay(calState.sel || todayYmd());
}
async function calPick(ymd) {
  calState.sel = ymd;
  $$('#calGrid [data-ymd]').forEach((b) => b.classList.toggle('on', b.dataset.ymd === ymd));
  await calDay(ymd);
  const head = $('#calDayHead');
  if (head) head.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
async function calDay(ymd) {
  const out = $('#calDayOut');
  if (!out) return;
  const dt = dateOfYmd(ymd);
  const now = new Date();
  const off = Math.round((dateOfYmd(ymd) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / DAY);
  const label = fmtDay(dt.toISOString());
  out.innerHTML = `<div class="sec-head" id="calDayHead" style="margin-top:14px"><h2>${esc(label)}</h2>
      ${off === 0 ? '<span class="pill live">النهاردة</span>' : ''}</div>
    <div class="stack" id="calDayList">${skeletons(4)}</div>`;
  const list = $('#calDayList');
  let blocks = calDays.get(ymd);
  if (!blocks) {
    try { blocks = await dayMatches(ymd); } catch { blocks = []; }
    if (calDays.size > 6) calDays.delete(calDays.keys().next().value);
    calDays.set(ymd, blocks);
  }
  if (!$('#calDayList')) return;
  const order = new Map(S.leagues.map((l) => [l.slug, l.order]));
  blocks.sort((a, b) => (order.get(a.slug) ?? 99) - (order.get(b.slug) ?? 99));
  const total = blocks.reduce((n, b) => n + b.events.length, 0);
  const hasEgy = blocks.some((b) => String(b.league?.ar || '').includes('مصري'));
  const egyHtml = !hasEgy && off >= -1 && off <= 1 ? egyBlock(off) : '';
  if (!total && !egyHtml) {
    list.innerHTML = emptyBox('🗓️', 'مفيش ماتشات في اليوم ده', 'اختار يوم تاني من التقويم فوق، أو ارجع للنهاردة.');
    return;
  }
  list.innerHTML = `<div class="tiny muted" style="margin:0 2px 6px">${total} ماتش</div>` + egyHtml +
    blocks.map((b) => leagueBlock(b.slug, b.league, b.events, b.other)).join('');
}

route(/^calendar(?:\/(\d{8}))?$/, (view, m) => {
  const sel = m[1] ? dateOfYmd(m[1]) : new Date();
  calState.y = sel.getFullYear();
  calState.m = sel.getMonth();
  calState.sel = ymdOf(sel);
  view.innerHTML = `
    <div class="cal-bar">
      <button class="cal-nav" id="calPrev" aria-label="الشهر اللي فات"><svg viewBox="0 0 24 24"><path d="M9.5 5 16 12l-6.5 7"/></svg></button>
      <b id="calTitle"></b>
      <button class="cal-nav" id="calNext" aria-label="الشهر اللي جاي"><svg viewBox="0 0 24 24"><path d="M14.5 5 8 12l6.5 7"/></svg></button>
      <button class="cal-jump" id="calTodayBtn">النهاردة</button>
    </div>
    <div class="cal-week">${WEEK_AR.map((w) => `<span>${w}</span>`).join('')}</div>
    <div class="cal-grid" id="calGrid"></div>
    <div class="cal-legend"><i></i> الرقم الصغير تحت اليوم = عدد ماتشاته</div>
    <div id="calDayOut" class="stack"></div>`;
  $('#calPrev').onclick = () => calShift(-1);
  $('#calNext').onclick = () => calShift(1);
  $('#calTodayBtn').onclick = () => {
    const d = new Date();
    calState.y = d.getFullYear(); calState.m = d.getMonth(); calState.sel = todayYmd();
    calPaint();
  };
  calPaint();
});

/* ---------- TABLES ---------- */
route(/^tables$/, (view) => {
  const all = [EGY_LEAGUE, ...S.leagues];
  view.innerHTML = `<div class="sec-head" style="margin-top:4px"><h2>الجداول والمسابقات</h2></div>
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
    view.innerHTML += `<div class="sec" style="margin-top:6px"><div class="sec-head"><h2>ماتشات ${d.t}</h2><span class="tiny muted">FilGoal</span></div><div class="stack">${egyBlock(d.o)}</div></div>`;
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
      <div class="md-time">${isLive ? `<span class="pill live">${esc(statusAr(st))} ${esc(st.displayClock || '')}</span>` : esc(statusAr(st) || fmtDay(comp.date || ''))}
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
    else body.innerHTML = renderTv(tv, lg);
  };
  tabs.forEach((b) => b.onclick = () => show(b.dataset.t));
  show('events');
});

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
    const players = (k.participants || []).map((p) => p.athlete?.displayName).filter(Boolean);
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
      evs.push({ clock: (d.clock?.displayValue || ''), icon, who: (d.athletesIn || []).map((a) => a.displayName).join(' / '), what: eventAr(d.type?.text || ''), teamId: d.team?.id });
    }
  }
  if (!evs.length) return emptyBox('⏱️', 'مفيش أحداث لسه', 'أول ما الماتش يبدأ، الأهداف والكروت هتظهر هنا.');
  return `<div class="timeline">${evs.map((e) => `<div class="ev">
    <span class="min">${esc(e.clock || '')}</span>
    <span><span class="who">${esc(e.who || e.what)}</span><br><span class="what">${esc(e.what)}</span></span>
    <span class="ic">${e.icon}</span></div>`).join('')}</div>`;
}

function renderLineups(sum) {
  const rosters = sum?.rosters || [];
  if (!rosters.length) return emptyBox('👕', 'التشكيل لسه مش منزل', 'بيتنزل عادة قبل الماتش بحوالي ساعة.');
  return `<div class="lineup">${rosters.map((r) => {
    const starters = (r.roster || []).filter((p) => p.starter);
    const bench = (r.roster || []).filter((p) => !p.starter);
    const team = r.team || {};
    const pl = (p) => `<div class="pl"><span class="num">${esc(p.jersey || '')}</span><span>${esc(p.athlete?.displayName || '')}</span><span class="pos">${esc(p.position?.abbreviation || '')}</span></div>`;
    return `<div class="lineup-side">
      <h4>${crest(team)} ${esc(teamAr(team.displayName || ''))} ${r.formation ? `<span class="tiny muted">${esc(r.formation)}</span>` : ''}</h4>
      ${starters.map(pl).join('') || '<div class="tiny muted">مفيش بيانات</div>'}
      ${bench.length ? `<div class="tiny muted" style="margin:10px 0 4px">البدلاء</div>${bench.map(pl).join('')}` : ''}
    </div>`;
  }).join('')}</div>`;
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
        <div class="sl"><span>${esc(a[k] ?? '-')}</span><span class="muted">${esc(STAT_AR[k])}</span><span>${esc(b[k] ?? '-')}</span></div>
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
    <div class="sec-head"><h2>ماتشات النهاردة على التليفزيون</h2></div>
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
      <input id="q" placeholder="دوّر على فريق…" autocomplete="off"></div>
    <div class="card" id="srList"></div>`;
  const paint = (q = '') => {
    const query = q.trim();
    const list = !query ? S.teams.slice(0, 30) : S.teams.filter((t) => (t.name + ' ' + (t.name_ar || '')).toLowerCase().includes(query.toLowerCase())).slice(0, 40);
    $('#srList').innerHTML = list.length ? list.map((t) => `<a class="sr-item" href="#/team/${t.slug}/${t.id}">
      ${t.logo ? `<img src="${esc(t.logo)}" alt="" loading="lazy">` : ''}
      <div><b>${esc(t.name_ar || t.name)}</b><br><span>${esc(t.name)}</span></div></a>`).join('')
      : `<div class="empty"><b>مفيش نتايج</b><span>جرّب اسم تاني بالعربي أو بالإنجليزي.</span></div>`;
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
        <b style="font-size:18px">${esc(t.name_ar || t.name)}</b>
        <span class="tiny muted">${esc(t.name)} · ${esc(lg.ar || '')}</span>
      </div>
      <div style="margin-top:14px"><button class="btn ${isFav(t.id) ? 'primary' : ''}" id="tFav">${isFav(t.id) ? '⭐ متابع' : '⭐ تابع الفريق'}</button></div>
    </div>
    <div class="sec-head"><h2>ماتشات الفريق</h2></div>
    <div id="tMatches" class="stack">${skeletons(3)}</div>
    <div class="sec-head"><h2>قائمة اللاعبين</h2></div>
    <div id="tSquad" class="stack">${skeletons(2)}</div>
  </div>`;
  $('#tFav').onclick = () => { toggleFav({ id: t.id, displayName: t.name }, slug); go(); };
  loadSquad(slug, id);
  try {
    const d = await api(`${ESPN}/${slug}/teams/${id}/schedule`, 3e5);
    const evs = (d.events || []).slice(0, 12);
    $('#tMatches').innerHTML = evs.length ? `<div class="stack">${evs.map((e) => matchCard(e, { slug })).join('')}</div>`
      : emptyBox('📅', 'مفيش ماتشات متاحة', 'جدول الفريق مش متاح دلوقتي.');
  } catch {
    $('#tMatches').innerHTML = emptyBox('📅', 'جدول الفريق مش متاح', 'جرّب تاني بعد شوية.');
  }
});

/* ---------- SETTINGS ---------- */
route(/^settings$/, (view) => {
  const themeOn = S.theme === 'light';
  view.innerHTML = `<div class="sec-head" style="margin-top:4px"><h2>الإعدادات</h2></div>
    <div class="row"><div class="r-t"><b>الوضع الفاتح</b><span>بدّل بين الوضع الليلي والنهاري</span></div>
      <div class="switch ${themeOn ? 'on' : ''}" id="swTheme"><i></i></div></div>
    <div class="row"><div class="r-t"><b>تنبيهات الأهداف</b><span>إشعار على الموبايل لما فريقك يسجل (بيشتغل والتطبيق مفتوح)</span></div>
      <div class="switch ${S.notify ? 'on' : ''}" id="swNotify"><i></i></div></div>
    <div class="row"><div class="r-t"><b>المفضلة</b><span>${S.favs.length} فريق متابع</span></div><a class="btn" href="#/favs">افتح</a></div>
    <div class="row"><div class="r-t"><b>تحديث البيانات</b><span>امسح الكاش وحدّث النتايج والأخبار</span></div><button class="btn" id="btnClear">تحديث</button></div>
    <div class="row"><div class="r-t"><b>عن التطبيق</b><span>كوستاليكا كورة — ماتشات، نتايج، جداول وأخبار. بيانات الماتشات من ESPN، الأخبار من مصادر عربية رسمية، وجدول الدوري المصري من ويكيبيديا.</span></div></div>
    <div class="notice" style="margin-top:12px">📱 <span>التطبيق بيشتغل من المتصفح مباشرة ومن غير تسجيل دخول. إشعارات الموبايل الحقيقية (وانت بره التطبيق) بتحتاج نسخة APK.</span></div>
    <div class="tiny muted" style="text-align:center;margin-top:16px">COSTALIKA KORA · الإصدار 1.0</div>`;
  $('#swTheme').onclick = () => { S.theme = S.theme === 'light' ? 'dark' : 'light'; localStorage.setItem('ck_theme', S.theme); applyTheme(); go(); };
  $('#swNotify').onclick = async () => {
    if (!('Notification' in window)) return toast('المتصفح مش بيدعم الإشعارات');
    if (S.notify) { S.notify = false; localStorage.setItem('ck_notify', '0'); go(); return; }
    const p = await Notification.requestPermission();
    if (p === 'granted') { S.notify = true; localStorage.setItem('ck_notify', '1'); toast('التنبيهات اتفعلت ✅'); }
    else toast('لازم توافق على الإشعارات من إعدادات المتصفح');
    go();
  };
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
const arCountry = (c) => COUNTRY_AR[c] || c || '';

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
      <span style="display:grid;line-height:1.25"><b style="font-size:12.5px">${esc(r.name)}</b>
        <span class="tiny muted">${esc(r.team_ar || r.team)}${r.pos ? ' · ' + esc(r.pos) : ''}</span></span>
      <span class="pos" style="font-size:13px;font-weight:900;color:var(--accent)">${esc(String(r.value))} <span style="font-size:9.5px;color:var(--muted)">${unit}</span></span>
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
          <span class="num">${esc(a.jersey || '')}</span><span>${esc(a.displayName || '')}</span>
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
  const initials = (a.displayName || '?').split(' ').map((w) => w[0]).slice(0, 2).join('');
  view.innerHTML = `
    <a class="tiny muted" href="#/league/${slug}" style="display:inline-block;margin-bottom:10px">← ${esc(lg.ar || 'رجوع')}</a>
    <section class="md-head" style="text-align:center">
      <div class="md-team" style="justify-items:center;gap:8px">
        <span class="crest-fb" style="width:74px;height:74px;font-size:24px">${esc(initials)}</span>
        <b style="font-size:19px">${esc(a.displayName || '')}</b>
        <span class="tiny muted">${esc(arPos((a.position || {}).displayName || ''))}${a.jersey ? ' · رقم ' + esc(a.jersey) : ''}</span>
      </div>
      <div class="hero-stats" style="margin-top:16px">
        <div class="hero-stat"><b>${esc(goals)}</b><span>أهداف</span></div>
        <div class="hero-stat"><b>${esc(assists)}</b><span>صناعة</span></div>
        <div class="hero-stat"><b>${arNum(a.age)}</b><span>السن</span></div>
      </div>
      <div class="tiny muted" style="margin-top:10px">${esc(arPos(a.position?.displayName || a.position?.abbreviation || ''))}${a.citizenship ? ' · ' + esc(arCountry(a.citizenship)) : ''}${a.jersey ? ' · رقم ' + esc(a.jersey) : ''}</div>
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
          notifyGoal(`⚽ هدف في ماتش ${teamAr(fav.team?.displayName || '')}`,
            `${teamAr(fav.team?.displayName || '')} ${fav.score} - ${other?.score} ${teamAr(other?.team?.displayName || '')}`);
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
  watchScores();
}
$('#btnTheme').onclick = () => { S.theme = S.theme === 'light' ? 'dark' : 'light'; localStorage.setItem('ck_theme', S.theme); applyTheme(); };
$('#btnSearch').onclick = () => { location.hash = '#/search'; };
$('#tabbar').addEventListener('click', (e) => {
  const a = e.target.closest('a'); if (!a) return;
  if (a.dataset.tab === 'home') matchState = { day: 0, league: 'all' };
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
boot();

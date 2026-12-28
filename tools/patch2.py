import re
p = 'assets/app.js'
s = open(p, encoding='utf-8').read()

# 1) league page: add scorers tab
s = s.replace(
    """<div class="seg" id="lgSeg"><button class="on" data-t="table">الجدول</button><button data-t="fixtures">المواعيد</button><button data-t="results">النتايج</button></div>""",
    """<div class="seg" id="lgSeg"><button class="on" data-t="table">الجدول</button><button data-t="scorers">الهدافين</button><button data-t="fixtures">المواعيد</button><button data-t="results">النتايج</button></div>""",
    1)

s = s.replace(
    """    if (t === 'table') return renderTable(body, slug);""",
    """    if (t === 'table') return renderTable(body, slug);
    if (t === 'scorers') { body.innerHTML = await renderScorers(slug); return; }""",
    1)

# 2) team page: squad
s = s.replace(
    """    <div class="sec-head"><h2>ماتشات الفريق</h2></div>
    <div id="tMatches" class="stack">${skeletons(3)}</div>
  </div>`;""",
    """    <div class="sec-head"><h2>ماتشات الفريق</h2></div>
    <div id="tMatches" class="stack">${skeletons(3)}</div>
    <div class="sec-head"><h2>قائمة اللاعبين</h2></div>
    <div id="tSquad" class="stack">${skeletons(2)}</div>
  </div>`;""",
    1)

s = s.replace(
    """  $('#tFav').onclick = () => { toggleFav({ id: t.id, displayName: t.name }, slug); go(); };
  try {
    const d = await api(`${ESPN}/${slug}/teams/${id}/schedule`, 3e5);""",
    """  $('#tFav').onclick = () => { toggleFav({ id: t.id, displayName: t.name }, slug); go(); };
  loadSquad(slug, id);
  try {
    const d = await api(`${ESPN}/${slug}/teams/${id}/schedule`, 3e5);""",
    1)

block = r"""
/* ---------- SCORERS + SQUAD + PLAYER ---------- */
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
        <span class="tiny muted">${esc(r.team_ar || r.team)} · ${esc(r.pos || '')}</span></span>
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
          <span class="pos">${esc(a.citizenship || '')}${a.age ? ' · ' + arNum(a.age) : ''}</span></a>`).join('')}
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
  const initials = (a.displayName || '?').split(' ').map((w) => w[0]).slice(0, 2).join('');
  view.innerHTML = `
    <a class="tiny muted" href="#/league/${slug}" style="display:inline-block;margin-bottom:10px">← ${esc(lg.ar || 'رجوع')}</a>
    <section class="md-head" style="text-align:center">
      <div class="md-team" style="justify-items:center;gap:8px">
        <span class="crest-fb" style="width:74px;height:74px;font-size:24px">${esc(initials)}</span>
        <b style="font-size:19px">${esc(a.displayName || '')}</b>
        <span class="tiny muted">${esc((a.position || {}).displayName || '')}${a.jersey ? ' · رقم ' + esc(a.jersey) : ''}</span>
      </div>
      <div class="hero-stats" style="margin-top:16px">
        <div class="hero-stat"><b>${arNum(a.age)}</b><span>السن</span></div>
        <div class="hero-stat"><b style="font-size:14px">${esc(a.citizenship || '-')}</b><span>الجنسية</span></div>
        <div class="hero-stat"><b style="font-size:14px">${esc(a.position?.abbreviation || '-')}</b><span>المركز</span></div>
      </div>
      ${team.id ? `<div style="margin-top:14px"><a class="btn" href="#/team/${slug}/${team.id}">
        ${team.logos?.[0]?.href ? `<img src="${esc(team.logos[0].href)}" alt="" style="width:20px;height:20px;object-fit:contain">` : ''}
        ${esc(teamAr(team.displayName || ''))}</a></div>` : ''}
    </section>
    <div class="notice" style="margin-top:12px">📊 <span>إحصائيات اللاعب التفصيلية (أهداف/صناعة/كروت لكل موسم) جاية في التحديث الجاي — دلوقتي فيه بيانات الهدافين وصنّاع الأهداف لكل دوري من صفحة الدوري.</span></div>`;
});
"""

marker = "/* ---------- theme + refresh + init ---------- */"
assert marker in s
s = s.replace(marker, block + "\n" + marker, 1)

open(p, 'w', encoding='utf-8').write(s)
print('ok', s.count('renderScorers'), s.count('loadSquad'), s.count('player/'))

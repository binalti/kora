p = 'assets/app.js'
s = open(p, encoding='utf-8').read()

dicts = """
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
"""

s = s.replace("/* ---------- SCORERS + SQUAD + PLAYER ---------- */", "/* ---------- SCORERS + SQUAD + PLAYER ---------- */" + dicts, 1)

# scorers row: avoid dangling separator when position is empty
s = s.replace("""        <span class="tiny muted">${esc(r.team_ar || r.team)} · ${esc(r.pos || '')}</span></span>""",
              """        <span class="tiny muted">${esc(r.team_ar || r.team)}${r.pos ? ' · ' + esc(r.pos) : ''}</span></span>""", 1)

# player page: Arabic position + country
s = s.replace("""        <span class="tiny muted">${esc((a.position || {}).displayName || '')}${a.jersey ? ' · رقم ' + esc(a.jersey) : ''}</span>""",
              """        <span class="tiny muted">${esc(arPos((a.position || {}).displayName || ''))}${a.jersey ? ' · رقم ' + esc(a.jersey) : ''}</span>""", 1)
s = s.replace("""        <div class="hero-stat"><b style="font-size:14px">${esc(a.citizenship || '-')}</b><span>الجنسية</span></div>""",
              """        <div class="hero-stat"><b style="font-size:14px">${esc(arCountry(a.citizenship) || '-')}</b><span>الجنسية</span></div>""", 1)
s = s.replace("""        <div class="hero-stat"><b style="font-size:14px">${esc(a.position?.abbreviation || '-')}</b><span>المركز</span></div>""",
              """        <div class="hero-stat"><b style="font-size:14px">${esc(arPos(a.position?.displayName || a.position?.abbreviation || '-'))}</b><span>المركز</span></div>""", 1)

# squad rows: Arabic country
s = s.replace("""          <span class="pos">${esc(a.citizenship || '')}${a.age ? ' · ' + arNum(a.age) : ''}</span></a>`).join('')}""",
              """          <span class="pos">${esc(arCountry(a.citizenship))}${a.age ? ' · ' + arNum(a.age) : ''}</span></a>`).join('')}""", 1)

open(p, 'w', encoding='utf-8').write(s)
print('ok', s.count('arPos'), s.count('arCountry'))

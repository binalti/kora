"""FilGoal match scraper: Egyptian league fixtures, results and live scores.

The /matches page renders three day lists (yesterday / today / tomorrow) as three
<ul> groups of `li.match-header-holder` blocks. We split by group and label each
group with the matching tab date.

Runs inside the data workflow (server side, no CORS). Writes data/filgoal.json.
"""
import json
import os
import re
import urllib.request
from datetime import date

UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
BASE = 'https://www.filgoal.com'
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data', 'filgoal.json')


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Language': 'ar,en;q=0.8'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode('utf-8', 'ignore')


def clean(s):
    s = re.sub(r'<script[\s\S]*?</script>', ' ', s)
    s = re.sub(r'<[^>]+>', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


def norm(name):
    name = name.replace('\u0640', '')  # tatweel
    name = re.sub(r'[\u064B-\u0652]', '', name)  # harakat
    name = re.sub(r'\s+', ' ', name)
    return name.strip()


# FilGoal spells a few clubs long/with tatweel; show the short familiar name.
NAME_FIX = {
    'م.السـويس بتروجت': 'بتروجت',
    'م.السويس بتروجت': 'بتروجت',
    'الشرقية إنبي': 'إنبي',
}


def display_name(name):
    n = norm(name)
    return NAME_FIX.get(n, n)


def ld_events(html):
    out = []
    for b in re.findall(r'<script type="application/ld\+json">([\s\S]*?)</script>', html):
        if 'SportsEvent' not in b:
            continue
        try:
            d = json.loads(b)
        except Exception:
            continue
        for it in d.get('itemListElement') or []:
            ev = it.get('item') or {}
            if ev.get('@type') != 'SportsEvent':
                continue
            out.append({
                'home': norm((ev.get('homeTeam') or {}).get('name', '')),
                'away': norm((ev.get('awayTeam') or {}).get('name', '')),
                'start': ev.get('startDate', ''),
                'venue': ((ev.get('location') or {}).get('name') or ''),
            })
    return out


def parse_block(blk):
    mid = (re.search(r'data-match-id="(\d+)"', blk) or [None, ''])[1]
    league = clean((re.search(r'<h6>([\s\S]*?)</h6>', blk) or [None, ''])[1])
    home_score = clean((re.search(r'class="home-score"[^>]*>([\s\S]*?)</b>', blk) or [None, ''])[1])
    away_score = clean((re.search(r'class="away-score"[^>]*>([\s\S]*?)</b>', blk) or [None, ''])[1])
    status = clean((re.search(r'class="status[^"]*">([\s\S]*?)</span>', blk) or [None, ''])[1])
    kickoff = clean((re.search(r'<span class="time">([\s\S]*?)</span>\s*</span>', blk) or [None, ''])[1])
    teams = []
    for tm in re.finditer(r'<img[^>]+src="([^"]*semedia[^"]*)"[^>]*>\s*<span>([^<]*)</span>', blk):
        logo = tm.group(1)
        if logo.startswith('//'):
            logo = 'https:' + logo
        teams.append({'name': clean(tm.group(2)), 'logo': logo})
    if len(teams) < 2:
        return None
    link = (re.search(r'<a href="([^"]+)"', blk) or [None, ''])[1]
    return {
        'id': mid,
        'league': league,
        'home': teams[0]['name'], 'home_logo': teams[0]['logo'], 'home_score': home_score,
        'away': teams[1]['name'], 'away_logo': teams[1]['logo'], 'away_score': away_score,
        'status': status, 'time': kickoff,
        'url': (BASE + link) if link.startswith('/') else link,
    }


def parse_days(html):
    # day tabs, in order: yesterday, today, tomorrow (a 4th "live" tab may follow)
    tabs = re.findall(r'data-key="(\d{4}-\d{2}-\d{2})T[^"]*"[^>]*>([^<]*)<', html)
    day_dates = []
    for iso, label in tabs:
        if label.strip() in ('مباشر', 'live'):
            continue
        if iso not in day_dates:
            day_dates.append(iso)

    # split the document by <ul> groups that hold match blocks
    groups = []
    for m in re.finditer(r'<ul[^>]*>([\s\S]*?)</ul>', html):
        body = m.group(1)
        if 'match-header-holder' not in body:
            continue
        matches = []
        for bm in re.finditer(r'<li class="lslide match-header-holder"([\s\S]{0,5000}?)</li>', body):
            item = parse_block(re.sub(r'<script[\s\S]*?</script>', ' ', bm.group(0)))
            if item:
                matches.append(item)
        if matches:
            groups.append(matches)

    events = ld_events(html)
    by_pair = {}
    for e in events:
        by_pair.setdefault((e['home'], e['away']), e)

    days = {}
    for i, matches in enumerate(groups):
        iso = day_dates[i] if i < len(day_dates) else date.today().isoformat()
        for m in matches:
            ev = by_pair.get((norm(m['home']), norm(m['away'])))
            if ev:
                m['start'] = ev['start']
                if ev['venue']:
                    m['venue'] = ev['venue']
        for m in matches:
            m['home'] = display_name(m['home'])
            m['away'] = display_name(m['away'])
        days[iso] = matches
    return days


def main():
    today = date.today().isoformat()
    days = {}
    try:
        html = fetch(f'{BASE}/matches')
        days = parse_days(html)
        print('days parsed:', {k: len(v) for k, v in days.items()})
    except Exception as e:
        print('fetch failed', e)

    if not days:
        print('nothing parsed, keeping previous file')
        return

    data = {'updated': today, 'days': days}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print('wrote', OUT, sum(len(v) for v in days.values()), 'matches across', len(days), 'days')


if __name__ == '__main__':
    main()

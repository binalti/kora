"""FilGoal match scraper: Egyptian league fixtures, results and live scores.

Runs inside the data workflow (server side, no CORS). Writes data/filgoal.json.
"""
import json
import os
import re
import urllib.request
from datetime import date, timedelta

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


def parse_matches(html):
    out = []
    for m in re.finditer(r'<li class="lslide match-header-holder"([\s\S]{0,5000}?)</li>', html):
        blk = re.sub(r'<script[\s\S]*?</script>', ' ', m.group(0))
        attrs = m.group(1)
        mid = (re.search(r'data-match-id="(\d+)"', attrs) or [None, ''])[1]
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
            continue
        link = (re.search(r'<a href="([^"]+)"', blk) or [None, ''])[1]
        out.append({
            'id': mid,
            'league': league,
            'home': teams[0]['name'], 'home_logo': teams[0]['logo'], 'home_score': home_score,
            'away': teams[1]['name'], 'away_logo': teams[1]['logo'], 'away_score': away_score,
            'status': status, 'time': kickoff,
            'url': (BASE + link) if link.startswith('/') else link,
        })
    return out


def main():
    days = {}
    today = date.today()
    urls = []
    for delta in (-1, 0, 1):
        d = today + timedelta(days=delta)
        urls.append((d.isoformat(), f'{BASE}/matches/{d.isoformat()}'))
    urls.append((today.isoformat(), f'{BASE}/matches'))

    for iso, url in urls:
        try:
            html = fetch(url)
        except Exception as e:
            print('fetch failed', url, e)
            continue
        ms = parse_matches(html)
        print(url, '->', len(ms), 'matches')
        if ms:
            days.setdefault(iso, ms)

    data = {'updated': date.today().isoformat(), 'days': days}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    total = sum(len(v) for v in days.values())
    print('wrote', OUT, total, 'matches across', len(days), 'days')


if __name__ == '__main__':
    main()

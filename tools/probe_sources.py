import re
import urllib.request

UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
URLS = [
    'https://www.filgoal.com/matches',
    'https://www.filgoal.com/competitions/1',
    'https://www.yallakora.com/match-center',
    'https://www.kooora.com/?c=matches',
    'https://www.365scores.com/ar/football/egypt/premier-league/fixtures',
    'https://www.sofascore.com/api/v1/unique-tournament/45/season/0/events/last/0',
]


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Language': 'ar,en;q=0.8'})
    with urllib.request.urlopen(req, timeout=25) as r:
        return r.status, r.read().decode('utf-8', 'ignore')


def clean(html):
    t = re.sub(r'<script[\s\S]*?</script>', ' ', html)
    t = re.sub(r'<style[\s\S]*?</style>', ' ', t)
    t = re.sub(r'<[^>]+>', ' ', t)
    return re.sub(r'\s+', ' ', t)


for u in URLS:
    print('===', u)
    try:
        code, html = get(u)
        t = clean(html)
        print('code', code, 'bytes', len(html))
        print('title', (re.search(r'<title[^>]*>([\s\S]*?)</title>', html) or ['', ''])[1][:70])
        print('text', t[:200])
        print('ahly', t.count('الأهلي'), 'zamalek', t.count('الزمالك'), 'pyramids', t.count('بيراميدز'))
    except Exception as e:
        print('ERR', type(e).__name__, e)

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Egyptian Premier League table from FilGoal (real crests + current standings).

Writes data/egy.json in the shape the app expects:
  {updated, topScorer, rows:[{rank,name,name_ar,played,win,draw,loss,gf,ga,gd,pts,logo}]}

Source: https://www.filgoal.com/championships/1667/standings/<slug>
Runs in the refresh-data workflow after build-data.mjs so it overrides the
Wikipedia table (which had no crests and lagged behind).
"""
import json
import os
import re
import sys
import urllib.request
from datetime import datetime, timedelta, timezone

URL = ('https://www.filgoal.com/championships/1667/standings/'
       '%D8%A7%D9%84%D8%AF%D9%88%D8%B1%D9%8A-%D8%A7%D9%84%D9%85%D8%B5%D8%B1%D9%8A')
UA = 'Mozilla/5.0 (CostaricaKora/1.0; +https://binalti.github.io/kora/)'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'egy.json')
MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
          'August', 'September', 'October', 'November', 'December']

# FilGoal sometimes uses long/odd forms; the app shows these shorter names.
NAME_FIX = {
    'م.السـويس بتروجت': 'بتروجت',
    'م.السويس بتروجت': 'بتروجت',
    'الشرقية إنبي': 'إنبي',
    'البنك الأهلي': 'البنك الأهلي',
}


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Language': 'ar'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode('utf-8', 'replace')


def clean(s):
    s = (s or '').replace('\u0640', '').strip()
    s = re.sub(r'\s+', ' ', s)
    return s


def parse(html):
    rows = []
    blocks = html.split('<div class="fg_rw')
    for b in blocks[1:]:
        m_rank = re.search(r'class="fg_cl t1">\s*(\d+)\s*<', b)
        m_team = re.search(
            r'<a[^>]*data-tmid="(\d+)"[^>]*>\s*<img[^>]*src="([^"]+)"[^>]*/?>([^<]*)</a>', b)
        if not (m_rank and m_team):
            continue
        nums = re.findall(r'class="fg_cl t3(?: ex)?">\s*(-?\d+)\s*<', b)
        if len(nums) < 9:
            continue
        played, _home, _away, win, loss, draw, gf, ga, pts = [int(x) for x in nums[:9]]
        name = clean(NAME_FIX.get(clean(m_team.group(3)), clean(m_team.group(3))))
        logo = m_team.group(2).strip()
        if logo.startswith('//'):
            logo = 'https:' + logo
        elif logo.startswith('/'):
            logo = 'https://www.filgoal.com' + logo
        rows.append({
            'rank': int(m_rank.group(1)),
            'team_id': int(m_team.group(1)),
            'name': name,
            'name_ar': name,
            'played': played,
            'win': win,
            'draw': draw,
            'loss': loss,
            'gf': gf,
            'ga': ga,
            'gd': gf - ga,
            'pts': pts,
            'logo': logo,
        })
    return rows


def main():
    html = fetch(URL)
    rows = parse(html)
    if len(rows) < 16:
        print('filgoal standings: only %d rows parsed, keeping previous table' % len(rows))
        return 1
    # FilGoal already sorts by points; trust its order but make ranks sequential.
    rows.sort(key=lambda r: r['rank'])
    for i, r in enumerate(rows, 1):
        r['rank'] = i
    cairo = datetime.now(timezone(timedelta(hours=2)))
    payload = {
        'updated': '%d %s %d' % (cairo.day, MONTHS[cairo.month - 1], cairo.year),
        'topScorer': '',
        'source': 'FilGoal',
        'rows': rows,
    }
    path = os.path.normpath(OUT)
    old = {}
    try:
        with open(path, encoding='utf-8') as f:
            old = json.load(f)
    except Exception:
        pass
    if old.get('topScorer'):
        payload['topScorer'] = old['topScorer']
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(payload, f, ensure_ascii=False, indent=1)
    print('filgoal standings: %d teams, %d with crests, updated %s'
          % (len(rows), sum(1 for r in rows if r['logo']), payload['updated']))
    return 0


if __name__ == '__main__':
    sys.exit(main())

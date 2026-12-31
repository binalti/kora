// COSTALIKA KORA — calendar index builder
// Builds data/cal.json: how many matches each day has, for a rolling window.
// One request per day to ESPN's "all competitions" scoreboard, so the calendar
// can paint a whole month instantly instead of firing 30 requests from the phone.
// Runs from the data workflow (daily) and locally before a deploy.

import fs from 'node:fs/promises';
import path from 'node:path';

const OUT = path.resolve(process.cwd(), 'data');
const API = 'https://site.web.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard';
const UA = 'Mozilla/5.0 (Linux; Android 14; realme C85) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';

const BACK = Number(process.env.CAL_BACK || 90);
const AHEAD = Number(process.env.CAL_AHEAD || 240);
const CONC = 6;

// ESPN league ids the app tracks (slug ↔ id), filled in below
const LEAGUE_NAMES = {};   // league id → display name, collected while scanning

const p2 = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}`;
const log = (...a) => console.log(...a);

async function getJson(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (e) {
      if (i === tries - 1) throw e;
      await new Promise((res) => setTimeout(res, 1200 * (i + 1)));
    }
  }
}

function dayList() {
  const out = [];
  const base = new Date();
  base.setHours(12, 0, 0, 0);
  for (let i = -BACK; i <= AHEAD; i++) {
    const d = new Date(base);
    d.setDate(d.getDate() + i);
    out.push(ymd(d));
  }
  return out;
}

async function dayCount(date) {
  const doc = await getJson(`${API}?dates=${date}&limit=1000`);
  const events = doc.events || [];
  // count leagues too — cheap, and lets the app show "٣ ماتشات في الدوري الإنجليزي"
  const leagues = {};
  for (const e of events) {
    const lid = ((e.uid || '').match(/~l:(\d+)~/) || [])[1];
    if (!lid) continue;
    leagues[lid] = (leagues[lid] || 0) + 1;
    if (!LEAGUE_NAMES[lid]) LEAGUE_NAMES[lid] = e.competitions?.[0]?.altGameNote || '';
  }
  return { n: events.length, l: leagues };
}

async function main() {
  const days = dayList();
  const out = {};
  let i = 0;
  let failed = 0;
  async function worker() {
    while (i < days.length) {
      const date = days[i++];
      try {
        const c = await dayCount(date);
        if (c.n) out[date] = c;
      } catch (e) {
        failed++;
        log('day failed', date, e.message);
      }
    }
  }
  await Promise.all(Array.from({ length: CONC }, worker));
  const keys = Object.keys(out).sort();
  const payload = {
    builtAt: new Date().toISOString(),
    names: LEAGUE_NAMES,
    from: days[0],
    to: days[days.length - 1],
    failed,
    days: out,
  };
  await fs.mkdir(OUT, { recursive: true });
  await fs.writeFile(path.join(OUT, 'cal.json'), JSON.stringify(payload));
  const total = Object.values(out).reduce((n, d) => n + d.n, 0);
  log(`cal.json: ${keys.length}/${days.length} days with matches, ${total} matches, failed ${failed}`);
  log(`window ${payload.from} → ${payload.to}, size ${(JSON.stringify(payload).length / 1024).toFixed(1)} KB`);
}

main().catch((e) => { console.error(e); process.exit(1); });

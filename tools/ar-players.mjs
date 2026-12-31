// COSTALIKA KORA — Arabic player names
// Pulls every player name from the tracked leagues (ESPN rosters), then asks
// Arabic Wikipedia for the Arabic title of each name. Names without an Arabic
// article are left for the app's transliteration fallback.
// Writes data/ar-players.json  { builtAt, players: { "Mohamed Salah": "محمد صلاح" } }

import fs from 'node:fs/promises';
import path from 'node:path';

const OUT = path.resolve(process.cwd(), 'data');
const ESPN = 'https://site.web.api.espn.com/apis/site/v2/sports/soccer';
const UA = 'CostaricaKora/1.0 (https://binalti.github.io/kora/)';
const LEAGUES = (process.env.AR_LEAGUES || 'eng.1,esp.1,ita.1,ger.1,fra.1,ksa.1,por.1,ned.1').split(',');

const getJson = async (url, tries = 3) => {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (e) {
      if (i === tries - 1) return null;
      await new Promise((res) => setTimeout(res, 800 * (i + 1)));
    }
  }
};

async function collectNames() {
  const names = new Set();
  for (const slug of LEAGUES) {
    const teams = await getJson(`${ESPN}/${slug}/teams`);
    const list = teams?.sports?.[0]?.leagues?.[0]?.teams || [];
    for (const t of list) {
      const id = t.team?.id;
      if (!id) continue;
      const ros = await getJson(`${ESPN}/${slug}/teams/${id}/roster`);
      for (const a of ros?.athletes || []) if (a.displayName) names.add(a.displayName);
    }
    console.log(slug, 'teams', list.length, 'names so far', names.size);
  }
  return [...names];
}

async function wikiTitles(batch) {
  const url = `https://ar.wikipedia.org/w/api.php?action=query&format=json&redirects=1&titles=${encodeURIComponent(batch.join('|'))}`;
  const doc = await getJson(url);
  const out = {};
  const pages = doc?.query?.pages || {};
  const norm = new Map();
  for (const n of doc?.query?.normalized || []) norm.set(n.to, n.from);
  const redir = new Map();
  for (const r of doc?.query?.redirects || []) redir.set(r.to, r.from);
  for (const p of Object.values(pages)) {
    const title = p.title || '';
    if (!title || /^[A-Za-z0-9 .,'\-()]+$/.test(title)) continue; // still latin → no Arabic article
    const original = norm.get(redir.get(title) || title) || redir.get(title) || title;
    out[original] = title;
  }
  return out;
}

async function main() {
  const names = await collectNames();
  console.log('total names', names.length);
  const players = {};
  const B = 50;
  for (let i = 0; i < names.length; i += B) {
    const batch = names.slice(i, i + B);
    const hit = await wikiTitles(batch);
    Object.assign(players, hit);
    if (i % 250 === 0) console.log('wiki', i, '/', names.length, 'hits', Object.keys(players).length);
    await new Promise((r) => setTimeout(r, 250));
  }
  let prev = {}; try { prev = JSON.parse(await fs.readFile(path.join(OUT, 'ar-players.json'), 'utf8')).players || {}; } catch {} const merged = { ...prev, ...players }; const payload = { builtAt: new Date().toISOString(), players: merged }; console.log('merged total', Object.keys(merged).length);
  await fs.mkdir(OUT, { recursive: true });
  await fs.writeFile(path.join(OUT, 'ar-players.json'), JSON.stringify(payload));
  console.log('ar-players.json:', Object.keys(players).length, 'names');
}

main().catch((e) => { console.error(e); process.exit(1); });

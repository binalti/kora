// COSTALIKA KORA — Arabic player names, pass 2
// Uses English Wikipedia -> Arabic langlinks (authentic Arabic article titles)
// for every player name that pass 1 (ar.wikipedia exact title) could not resolve.
// Writes back into data/ar-players.json without dropping existing entries.

import fs from 'node:fs/promises';

const UA = 'CostaricaKora/1.0 (https://binalti.github.io/kora/)';
const HAS_AR = /[\u0600-\u06FF]/;
const LATIN = /[A-Za-z]/;

const getJson = async (url, tries = 3) => {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (e) {
      if (i === tries - 1) return null;
      await new Promise((res) => setTimeout(res, 700 * (i + 1)));
    }
  }
};

const chunk = (arr, n) => {
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
};

// English title -> Arabic title, batched through prop=langlinks
async function langlinksBatch(titles) {
  const url = 'https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=langlinks&lllang=ar&lllimit=500&titles=' +
    encodeURIComponent(titles.join('|'));
  const doc = await getJson(url);
  if (!doc || !doc.query) return {};
  const norm = new Map();
  for (const n of doc.query.normalized || []) norm.set(n.to, n.from);
  const redir = new Map();
  for (const r of doc.query.redirects || []) redir.set(r.to, r.from);
  const back = (title) => {
    let t = title;
    const seen = new Set();
    while (redir.has(t) && !seen.has(t)) { seen.add(t); t = redir.get(t); }
    let o = t;
    const seen2 = new Set();
    while (norm.has(o) && !seen2.has(o)) { seen2.add(o); o = norm.get(o); }
    return o;
  };
  const out = {};
  for (const p of Object.values(doc.query.pages || {})) {
    const ll = p.langlinks && p.langlinks[0] && p.langlinks[0]['*'];
    if (!ll || !HAS_AR.test(ll) || LATIN.test(ll)) continue;
    out[back(p.title)] = ll;
  }
  return out;
}

// For names whose exact English title does not exist: search enwiki, then take the top football hit
async function searchTitle(name) {
  const url = 'https://en.wikipedia.org/w/api.php?action=query&format=json&list=search&srlimit=3&srsearch=' +
    encodeURIComponent(`"${name}" footballer`);
  const doc = await getJson(url);
  const hits = doc?.query?.search || [];
  return hits.length ? hits[0].title : null;
}

const CACHE = 'tools/ar-names2-cache.json';

const main = async () => {
  const started = Date.now();
  const BUDGET_MS = Number(process.env.BUDGET_MS || 85000);
  const namesDoc = JSON.parse(await fs.readFile('data/player-names.json', 'utf8'));
  const names = namesDoc.names || [];
  let arDoc = { players: {} };
  try { arDoc = JSON.parse(await fs.readFile('data/ar-players.json', 'utf8')); } catch { }
  const players = arDoc.players || {};
  const before = Object.keys(players).length;
  const save = async () => {
    await fs.writeFile('data/ar-players.json', JSON.stringify({ builtAt: new Date().toISOString(), players }));
    await fs.writeFile(CACHE, JSON.stringify(cache));
  };
  let cache = { titles: {} };
  try { cache = JSON.parse(await fs.readFile(CACHE, 'utf8')); } catch { }
  if (!cache.titles) cache.titles = {};

  const missing = names.filter((n) => !players[n]);
  console.log('names', names.length, 'have', before, 'missing', missing.length);

  // pass A: exact English title (only when there are many missing)
  if (missing.length > 400 && !process.env.SKIP_A) {
    let found = 0;
    const batches = chunk(missing, 45);
    for (let i = 0; i < batches.length; i++) {
      const got = await langlinksBatch(batches[i]);
      for (const [k, v] of Object.entries(got)) if (!players[k]) { players[k] = v; found++; }
      if (Date.now() - started > BUDGET_MS) break;
    }
    await save();
    console.log('pass A added', found, 'total', Object.keys(players).length);
    return;
  }

  // pass B: search enwiki for the rest, in time-budgeted chunks
  const still = names.filter((n) => !players[n]);
  const todo = still.filter((n) => !(n in cache.titles));
  console.log('pass B candidates', still.length, 'uncached', todo.length);
  let searched = 0;
  for (const name of todo) {
    if (Date.now() - started > BUDGET_MS * 0.6) break;
    const t = await searchTitle(name);
    cache.titles[name] = t || '';
    searched++;
  }
  console.log('searched', searched, 'remaining uncached', still.filter((n) => !(n in cache.titles)).length);
  const pending = still.filter((n) => cache.titles[n]);
  let added = 0;
  for (let i = 0; i < pending.length; i += 45) {
    if (Date.now() - started > BUDGET_MS) break;
    const part = pending.slice(i, i + 45);
    const got = await langlinksBatch(part.map((n) => cache.titles[n]));
    for (const name of part) {
      const v = got[cache.titles[name]];
      if (v && !players[name]) { players[name] = v; added++; }
    }
    if (i % 450 === 0) console.log('B', i, '/', pending.length, 'added', added);
  }
  await save();
  const left = names.filter((n) => !players[n] && !(n in cache.titles)).length;
  console.log('pass B added', added, 'total', Object.keys(players).length, 'uncached left', left);
};

main().catch((e) => { console.error(e); process.exit(1); });

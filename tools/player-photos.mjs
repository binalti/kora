// COSTALIKA KORA — free player photos from Wikipedia / Wikimedia Commons (CC licensed)
// For every player name we know, ask Wikipedia for the page lead image, download a small
// thumbnail into assets/players/ and write data/player-photos.json { name: "assets/players/x.jpg" }
// Resumable: skips names already resolved.

import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'assets/players');
const INDEX = path.join(ROOT, 'data/player-photos.json');
const UA = 'CostaricaKora/1.0 (https://binalti.github.io/kora/; contact lpclqt@mail.instinct.com)';
const WIKIS = ['en.wikipedia.org', 'ar.wikipedia.org'];
const SIZE = 160;

const loadIndex = async () => {
  try { return JSON.parse(await fs.readFile(INDEX, 'utf8')); } catch { return { builtAt: '', photos: {}, misses: {} }; }
};
const slug = (name) => name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

async function j(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

async function pageImages(wiki, names) {
  const url = `https://${wiki}/w/api.php?action=query&format=json&prop=pageimages&piprop=thumbnail&pithumbsize=${SIZE}`
    + `&redirects=1&titles=${encodeURIComponent(names.join('|'))}`;
  const doc = await j(url);
  const norm = new Map((doc.query?.normalized || []).map((n) => [n.to, n.from]));
  const redir = new Map((doc.query?.redirects || []).map((r) => [r.to, r.from]));
  const out = {};
  for (const p of Object.values(doc.query?.pages || {})) {
    const src = p.thumbnail?.source;
    if (!src) continue;
    const back = norm.get(redir.get(p.title) || p.title) || redir.get(p.title) || p.title;
    out[back] = src;
  }
  return out;
}

async function download(src, file) {
  const r = await fetch(src, { headers: { 'User-Agent': UA } });
  if (!r.ok) return false;
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 800) return false;
  await fs.writeFile(file, buf);
  return true;
}

async function main() {
  const names = JSON.parse(await fs.readFile(path.join(ROOT, 'data/player-names.json'), 'utf8')).names;
  const idx = await loadIndex();
  await fs.mkdir(OUT_DIR, { recursive: true });
  const todo = names.filter((n) => !idx.photos[n] && !idx.misses[n]);
  console.log('names', names.length, 'todo', todo.length, 'have', Object.keys(idx.photos).length);
  const B = 50;
  let added = 0;
  for (let i = 0; i < todo.length; i += B) {
    const batch = todo.slice(i, i + B);
    let found = {};
    for (const wiki of WIKIS) {
      try { found = { ...found, ...(await pageImages(wiki, batch.filter((n) => !found[n]))) }; } catch { }
      if (Object.keys(found).length >= batch.length) break;
    }
    for (const n of batch) {
      const src = found[n];
      if (!src) { idx.misses[n] = 1; continue; }
      const file = path.join(OUT_DIR, slug(n) + '.jpg');
      try {
        if (await download(src, file)) {
          idx.photos[n] = 'assets/players/' + slug(n) + '.jpg';
          added++;
        } else idx.misses[n] = 1;
      } catch { idx.misses[n] = 1; }
    }
    if (i % 250 === 0) {
      idx.builtAt = new Date().toISOString();
      await fs.writeFile(INDEX, JSON.stringify(idx));
      console.log('progress', i, 'photos', Object.keys(idx.photos).length);
    }
    await new Promise((r) => setTimeout(r, 120));
  }
  idx.builtAt = new Date().toISOString();
  await fs.writeFile(INDEX, JSON.stringify(idx));
  console.log('done. photos', Object.keys(idx.photos).length, 'added', added, 'misses', Object.keys(idx.misses).length);
}

main().catch((e) => { console.error(e); process.exit(1); });

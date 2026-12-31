// Collect every player name from the tracked leagues' rosters → data/player-names.json
import fs from 'node:fs/promises';
import path from 'node:path';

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
      await new Promise((res) => setTimeout(res, 700 * (i + 1)));
    }
  }
};

const names = new Set();
for (const slug of LEAGUES) {
  const teams = await getJson(`${ESPN}/${slug}/teams`);
  for (const t of teams?.sports?.[0]?.leagues?.[0]?.teams || []) {
    const id = t.team?.id;
    if (!id) continue;
    const ros = await getJson(`${ESPN}/${slug}/teams/${id}/roster`);
    for (const a of ros?.athletes || []) if (a.displayName) names.add(a.displayName);
  }
  console.log(slug, names.size);
}
await fs.writeFile(path.resolve('data/player-names.json'), JSON.stringify({ names: [...names] }));
console.log('total', names.size);

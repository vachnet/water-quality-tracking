// Writes src/data/water-now.json (river levels and heavy rain, last 24 h) from ThaiWater at build time.
// If ThaiWater does not answer the site still builds and says the data is unavailable.
import { mkdirSync, writeFileSync } from 'node:fs';
import { waterNow } from './open-data.mjs';

const API = 'https://api-v3.thaiwater.net/api/v1/thaiwater30/public/';
const get = async (path) => {
  const res = await fetch(API + path, { signal: AbortSignal.timeout(45_000) });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
};
let out = { fetchedAt: null, levels: [], rain: [] };
try {
  const [l, r] = await Promise.all([get('waterlevel_load'), get('rain_24h')]);
  const now = waterNow(l.waterlevel_data.data, r.data);
  if (!now.levels.length) throw new Error('no fresh river levels');
  out = { fetchedAt: new Date().toISOString(), ...now };
} catch (e) {
  console.warn(`water-now.json: ThaiWater unavailable (${e.message})`);
}
mkdirSync(new URL('../src/data/', import.meta.url), { recursive: true });
writeFileSync(new URL('../src/data/water-now.json', import.meta.url), JSON.stringify(out));
console.log(`water-now.json: ${out.levels.length} river stations, ${out.rain.length} heavy-rain stations`);

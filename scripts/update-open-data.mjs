// Refreshes data/open/*.json from the Department of Health open data (slow-moving, so the files are committed).
// A feed that fails or suddenly shrinks keeps its committed file.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { passRates, tapRegister, villageWater } from './open-data.mjs';

const GAS = 'https://script.google.com/macros/s/';
const FEEDS = [
  { file: 'tap-register.json', url: `${GAS}AKfycbxkFGlD653Makz4ivwZ4asaJ-JrqvL0dQ7-Soh76On30yGFCRA7y2e149baS8KIYpBi/exec`, parse: (t) => tapRegister(JSON.parse(t)) },
  { file: 'village-water.json', url: `${GAS}AKfycby7kk1TGg7JbjAwL1t-_P89FmdH4WTHxKRmLbi9Px4MbGZCQ9uCJ7sIOK19wXFy2yog/exec`, parse: (t) => villageWater(JSON.parse(t)) },
  { file: 'pass-rates.json', url: 'https://datacatalog.anamai.moph.go.th/dataset/16153c38-af04-4384-93be-b9e32f886c19/resource/e9bdf262-c058-43d9-a9ed-4de740fc91c7/download/conclusion-of-drinking-water-analysis-1.csv', parse: passRates },
];
const size = (d) => (Array.isArray(d) ? d.length : Object.keys(d.provinces).length);

await Promise.all(FEEDS.map(async ({ file, url, parse }) => {
  const out = new URL(`../data/open/${file}`, import.meta.url);
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = parse(await res.text());
    const before = existsSync(out) ? size(JSON.parse(readFileSync(out, 'utf8'))) : 0;
    if (!size(data) || size(data) < before * 0.8) throw new Error(`only ${size(data)} rows, had ${before}`);
    writeFileSync(out, Array.isArray(data) ? `[\n${data.map((r) => JSON.stringify(r)).join(',\n')}\n]\n` : `${JSON.stringify(data, null, 1)}\n`);
    console.log(`${file}: ${size(data)} rows`);
  } catch (e) {
    console.warn(`${file}: kept the committed copy (${e.message})`);
  }
}));

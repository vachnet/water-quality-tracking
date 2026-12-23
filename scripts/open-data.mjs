// Pure helpers for the open-data feeds (tested in open-data.test.mjs).
import { readFileSync } from 'node:fs';

export const PROVINCES = JSON.parse(readFileSync(new URL('../data/provinces.json', import.meta.url), 'utf8'));
const ALIAS = { เพชรบูณ์: 'เพชรบูรณ์', สุราษฏร์ธานี: 'สุราษฎร์ธานี' }; // typos in the Department of Health file
const BY_NAME = new Map(PROVINCES.map((p) => [p.name, p]));
export const provinceOf = (name) => {
  const n = String(name ?? '').trim();
  return BY_NAME.get(ALIAS[n] ?? n);
};

/** Fix invisible characters, legacy tone-mark glyphs and doubled vowels in hand-typed Thai names. */
export const cleanThai = (s) =>
  String(s ?? '')
    .replace(/[\u200b-\u200d\ufeff]/g, '')
    .replace(/\uf70a([\u0e38\u0e39])/g, '$1\u0e48')
    .replace(/\uf70a/g, '\u0e48')
    .replace(/[\ue000-\uf8ff]/g, '')
    .replace(/([\u0e31\u0e34-\u0e3a\u0e47-\u0e4e])\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

/** "10/9/2026" (or Buddhist year 2569) -> "2026-09-10" */
export function isoDate(dmy) {
  const m = String(dmy ?? '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const y = +m[3] > 2400 ? +m[3] - 543 : +m[3];
  return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}

export const km = (a, b) => 111.2 * Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos((a.lat * Math.PI) / 180));

const median = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const areaKey = (x) => `${x.geocode?.province_code}-${x.geocode?.amphoe_code}`;
const pos = (x) => ({ lat: +x.station.tele_station_lat, lng: +x.station.tele_station_long });

/** ThaiWater rows -> compact lists. Stations whose coordinates sit in another
 *  province are dropped, as are river stations whose riverbed is recorded above the bank: their percentages are wrong. */
export function waterNow(levelRows, rainRows, now = Date.now()) {
  const areas = new Map();
  for (const x of [...levelRows, ...rainRows]) {
    const p = pos(x);
    if (p.lat && p.lng) areas.set(areaKey(x), [...(areas.get(areaKey(x)) ?? []), p]);
  }
  const place = (x, prov) => {
    const p = pos(x);
    if (!p.lat || !p.lng || km(p, prov) > 200) return null;
    const peers = areas.get(areaKey(x));
    if (peers.length >= 3 && km(p, { lat: median(peers.map((q) => q.lat)), lng: median(peers.map((q) => q.lng)) }) > 60) return null;
    return { lat: +p.lat.toFixed(3), lng: +p.lng.toFixed(3) };
  };
  const at = (s) => `${s.replace(' ', 'T')}:00+07:00`;
  const fresh = (iso) => now - Date.parse(iso) < 24 * 3600e3 && Date.parse(iso) - now < 3600e3;
  const row = (x, time) => {
    const prov = provinceOf(x.geocode?.province_name?.th); // rows from Myanmar have no match and are skipped
    if (!prov || !time) return null;
    const iso = at(time);
    const spot = place(x, prov);
    if (!fresh(iso) || !spot) return null;
    return {
      p: prov.slug, name: cleanThai(x.station.tele_station_name?.th),
      amphoe: [x.geocode.amphoe_name?.th ?? '', (x.geocode.amphoe_name?.en ?? '').replace(/ District$/, '')], at: iso, ...spot,
    };
  };
  const bankOk = ({ ground_level: g, min_bank: b }) => g != null && b != null && +g < +b;
  const levels = levelRows.flatMap((x) => {
    const r = x.situation_level >= 1 && x.situation_level <= 5 && bankOk(x.station) ? row(x, x.waterlevel_datetime) : null;
    return r ? [{ ...r, river: cleanThai(x.river_name), level: x.situation_level, pct: Math.max(0, Math.round(+x.storage_percent)) }] : [];
  });
  const rain = rainRows.flatMap((x) => {
    const r = x.rain_24h > 35 && x.rain_24h < 1000 ? row(x, x.rainfall_datetime) : null; // over 35 mm in 24 h = heavy rain
    return r ? [{ ...r, mm: Math.round(x.rain_24h) }] : [];
  });
  return { levels: levels.sort((a, b) => b.level - a.level || b.pct - a.pct), rain: rain.sort((a, b) => b.mm - a.mm) };
}

export function tapRegister(rows) {
  return rows.flatMap((x) => {
    const prov = provinceOf(x.province), from = isoDate(x.approveDate), to = isoDate(x.expireDate);
    return prov && from && to ? [{ p: prov.slug, name: cleanThai(x.prapaname), from, to }] : [];
  }).sort((a, b) => a.p.localeCompare(b.p) || a.name.localeCompare(b.name, 'th') || a.from.localeCompare(b.from));
}

/** Some sampling points name a householder or a house number. Keep only the village number ("ม.7") for those. */
export function publicPlace(s) {
  const t = cleanThai(s).replace(/\s*\(จุดบ้าน[^)]*\)/, '');
  if (!/นาย|นาง|น\.ส\.|คุณ|ผช\.|ป้า|ลุง|กำนัน|ผู้ใหญ่|เลขที่|\d+\/\d+|ที่ดิน|^\d+\.\s*บ้าน|^\d+\s*ม\./.test(t)) return t;
  const moo = t.match(/(?:ม\.|หมู่(?:ที่)?)\s*(\d{1,2})(?!\d)/);
  return moo ? `ม.${moo[1]}` : t.match(/\((บ้าน[^)]+)\)$/)?.[1] ?? '';
}

const PASS = { ผ่านมาตรฐาน: 1, ไม่ผ่านมาตรฐาน: 0 };
/** Village tap samples only (vending machines, filters and PWA taps are left out). Verdicts are the department's own. */
export function villageWater(rows) {
  return rows.flatMap((x) => {
    const prov = provinceOf(x.province);
    if (!prov || !/ประปาหมู่บ้าน|ประปาผิวดิน/.test(cleanThai(x.type))) return [];
    const v = (k) => String(x[k] ?? '').trim();
    return [{
      y: +x.year, p: prov.slug, place: publicPlace(x.sampling), sub: cleanThai(x.subdistrict), dist: cleanThai(x.district),
      as: v('as'), pb: v('pb'), mn: v('mn'), f: v('f'), fe: v('fe'),
      phys: PASS[v('physical')] ?? null, chem: PASS[v('chemical')] ?? null, bact: PASS[v('bacteria')] ?? null,
    }];
  }).sort((a, b) => b.y - a.y || a.p.localeCompare(b.p) || a.dist.localeCompare(b.dist, 'th') || a.sub.localeCompare(b.sub, 'th') || a.place.localeCompare(b.place, 'th'));
}

/** Latest-year pass counts per province. Rows whose parts do not add up are dropped. */
export function passRates(csv) {
  const [head, ...lines] = csv.replace(/^\ufeff/, '').trim().split(/\r?\n/).map((l) => l.split(','));
  const col = (n) => head.indexOf(n);
  const rows = lines.map((l) => ({ prov: provinceOf(l[col('area_name')]), y: +l[col('Year')], n: +l[col('Total')], ok: +l[col('Qualified')], bad: +l[col('Not_Qualified')] }));
  const y = Math.max(...rows.map((r) => r.y));
  return { year: y, provinces: Object.fromEntries(rows.filter((r) => r.prov && r.y === y && r.n > 0 && r.ok + r.bad === r.n).map((r) => [r.prov.slug, [r.ok, r.n]])) };
}

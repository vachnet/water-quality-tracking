// One small file for the "My area" page. The visitor's position never leaves the browser.
import { PROVINCES } from '../../lib/provinces';
import { reportsByProvince } from '../../lib/data';
import { latest, levelOf } from '../../lib/toxic';
import { passFor, tapByProvince, villageByProvince, waterNow } from '../../lib/safety';

const RANK = { confirmed: 0, watch: 1, ok: 2 };
// One entry per water station: its worst level in that station's newest round.
const stations = new Map<string, { p: string; station: string; river: string; place: string; lat: number; lng: number; level: keyof typeof RANK; from: string; to: string }>();
for (const m of latest().filter((x) => x.matrix === 'water')) {
  const cur = stations.get(m.station), level = levelOf(m);
  if (cur && (cur.from > m.sampledFrom || (cur.from === m.sampledFrom && RANK[cur.level] <= RANK[level]))) continue;
  stations.set(m.station, { p: m.province, station: m.station, river: m.river, place: m.place, lat: m.lat, lng: m.lng, level, from: m.sampledFrom, to: m.sampledTo });
}
const provinces = Object.fromEntries(PROVINCES.map((p) => [p.slug, {
  tap: tapByProvince(p.slug).length,
  pass: passFor(p.slug),
  village: villageByProvince(p.slug).length,
  news: reportsByProvince(p.slug).filter((r) => r.source === 'news').length,
  community: reportsByProvince(p.slug).filter((r) => r.source === 'community').length,
}]));
export const GET = () => new Response(JSON.stringify({ ...waterNow, toxic: [...stations.values()], provinces }), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });

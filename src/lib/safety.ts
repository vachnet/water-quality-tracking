// Safety tools: who to call, certified tap water, village lab results, river levels.
import tapRaw from '../../data/open/tap-register.json';
import passRaw from '../../data/open/pass-rates.json';
import villageRaw from '../../data/open/village-water.json';
import nowRaw from '../data/water-now.json';
import type { Lang } from './i18n';

export interface Office { no: number; seat: [string, string]; phone: string; tel: string; site: string; provinces: string[] }
const office = (no: number, th: string, en: string, phone: string, tel: string, provinces: string): Office => ({
  no, seat: [th, en], phone, tel, site: `https://epo${String(no).padStart(2, '0')}.pcd.go.th/`, provinces: provinces.split(' '),
});
/** Regional pollution offices. Provinces: https://epo06.pcd.go.th/th/about, phones: each office's own site (checked 23 Dec 2026). */
export const OFFICES: Office[] = [
  office(1, 'เชียงใหม่', 'Chiang Mai', '053-218-032 ถึง 4', '053218032', 'chiang-mai chiang-rai mae-hong-son lamphun'),
  office(2, 'ลำปาง', 'Lampang', '054-227-201', '054227201', 'lampang phayao phrae nan'),
  office(3, 'พิษณุโลก', 'Phitsanulok', '055-313-146', '055313146', 'phitsanulok tak uttaradit sukhothai phetchabun'),
  office(4, 'นครสวรรค์', 'Nakhon Sawan', '056-383-565', '056383565', 'nakhon-sawan kamphaeng-phet uthai-thani phichit'),
  office(5, 'นครปฐม', 'Nakhon Pathom', '034-262-339', '034262339', 'nakhon-pathom chainat suphan-buri samut-sakhon'),
  office(6, 'นนทบุรี', 'Nonthaburi', '02-968-8065', '029688065', 'nonthaburi sing-buri ang-thong ayutthaya pathum-thani'),
  office(7, 'สระบุรี', 'Saraburi', '036-266-202', '036266202', 'saraburi lopburi nakhon-nayok prachinburi sa-kaeo'),
  office(8, 'ราชบุรี', 'Ratchaburi', '032-327-603', '032327603', 'ratchaburi samut-songkhram kanchanaburi phetchaburi prachuap-khiri-khan'),
  office(9, 'อุดรธานี', 'Udon Thani', '042-292-818', '042292818', 'udon-thani loei nong-khai bueng-kan sakon-nakhon nakhon-phanom'),
  office(10, 'ขอนแก่น', 'Khon Kaen', '043-246-772', '043246772', 'khon-kaen maha-sarakham kalasin roi-et nong-bua-lamphu'),
  office(11, 'นครราชสีมา', 'Nakhon Ratchasima', '044-242-818', '044242818', 'nakhon-ratchasima buriram surin chaiyaphum'),
  office(12, 'อุบลราชธานี', 'Ubon Ratchathani', '045-210-371', '045210371', 'ubon-ratchathani si-sa-ket yasothon amnat-charoen mukdahan'),
  office(13, 'ชลบุรี', 'Chon Buri', '038-282-381', '038282381', 'chonburi chachoengsao rayong chanthaburi trat samut-prakan'),
  office(14, 'สุราษฎร์ธานี', 'Surat Thani', '077-272-789', '077272789', 'surat-thani chumphon phatthalung nakhon-si-thammarat'),
  office(15, 'ภูเก็ต', 'Phuket', '', '', 'phuket phang-nga krabi trang ranong'), // its site lists no phone
  office(16, 'สงขลา', 'Songkhla', '074-311-882', '074311882', 'songkhla satun pattani yala narathiwat'),
];
/** Bangkok has no regional office. */
export const officeFor = (slug: string) => OFFICES.find((o) => o.provinces.includes(slug));

export interface TapPlant { p: string; name: string; from: string; to: string }
const today = new Date().toISOString().slice(0, 10);
export const tapPlants = (tapRaw as TapPlant[]).filter((x) => x.to >= today);
export const tapByProvince = (slug: string) => tapPlants.filter((x) => x.p === slug);
export const tapProvinces = new Set(tapPlants.map((x) => x.p)).size;

const rates = passRaw.provinces as Record<string, number[]>;
export const passYear: number = passRaw.year;
export const passFor = (slug: string): { ok: number; n: number } | undefined => (rates[slug] ? { ok: rates[slug][0], n: rates[slug][1] } : undefined);
export const passAll = Object.values(rates).reduce((a, [ok, n]) => ({ ok: a.ok + ok, n: a.n + n }), { ok: 0, n: 0 });

type Verdict = 0 | 1 | null;
export interface VillageSample { y: number; p: string; place: string; sub: string; dist: string; as: string; pb: string; mn: string; f: string; fe: string; phys: Verdict; chem: Verdict; bact: Verdict }
export const village = villageRaw as VillageSample[];
export const villageByProvince = (slug: string) => village.filter((x) => x.p === slug);
export const villageProvinces = [...new Set(village.map((x) => x.p))];

/** Village and well results reported by news only. Each value was read in the linked article. */
export const VILLAGE_NEWS = [
  { province: 'chiang-rai', place: ['บ้านแก่นเหนือ หมู่ 3 ต.ห้วยซ้อ อ.เชียงของ', 'Ban Kaen Nuea, Moo 3, Huai So, Chiang Khong'], kind: ['ประปาชุมชนจากน้ำบาดาล', 'Community tap water from a borehole'], arsenic: 0.415, when: '2026-06-16', url: 'https://www.thairath.co.th/news/local/2972570', src: 'ไทยรัฐ', date: '2026-11-15' },
  { province: 'chiang-rai', place: ['โรงเรียนแห่งหนึ่ง (แจ้งผลโดย รพ.สต.บ้านพนาสวรรค์)', 'A school (reported by Ban Phana Sawan health centre)'], kind: ['น้ำประปาของโรงเรียน', 'School tap water'], arsenic: 0.025, when: '2026-11-30', url: 'https://today.line.me/th/v3/article/2DJ60Vj', src: 'LINE TODAY', date: '2026-12-05' },
] as const;

export interface RiverNow { p: string; name: string; amphoe: [string, string]; at: string; lat: number; lng: number; river: string; level: 1 | 2 | 3 | 4 | 5; pct: number }
export interface RainNow { p: string; name: string; amphoe: [string, string]; at: string; lat: number; lng: number; mm: number }
export const waterNow = nowRaw as unknown as { fetchedAt: string | null; levels: RiverNow[]; rain: RainNow[] };

export const DATASETS = {
  tap: 'https://data.go.th/dataset/0908_prapaanamai',
  pass: 'https://data.go.th/dataset/drinkingwater',
  village: 'https://data.go.th/dataset/water17',
  limits: 'https://foodsan.anamai.moph.go.th/web-upload/migrated/files/foodsan/n423_debdf0c30cb6f057d9e8a6b97663c1bb_2.%E0%B9%80%E0%B8%81%E0%B8%93%E0%B8%91%E0%B9%8C%E0%B9%80%E0%B8%AA%E0%B8%99%E0%B8%AD%E0%B9%81%E0%B8%99%E0%B8%B0%E0%B8%84%E0%B8%B8%E0%B8%93%E0%B8%A0%E0%B8%B2%E0%B8%9E%E0%B8%99%E0%B9%89%E0%B8%B3%E0%B8%9A%E0%B8%A3%E0%B8%B4%E0%B9%82%E0%B8%A0%E0%B8%84%E0%B9%80%E0%B8%9E%E0%B8%B7%E0%B9%88%E0%B8%AD%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B9%80%E0%B8%9D%E0%B9%89%E0%B8%B2%E0%B8%A3%E0%B8%B0%E0%B8%A7%E0%B8%B1%E0%B8%87.pdf',
  river: 'https://www.thaiwater.net/',
} as const;
export const pick = (pair: readonly [string, string], lang: Lang) => pair[lang === 'en' ? 1 : 0];

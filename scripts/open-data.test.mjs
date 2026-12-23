import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanThai, isoDate, passRates, publicPlace, tapRegister, villageWater, waterNow } from './open-data.mjs';
import { arsenicLevel, parseResult } from '../src/lib/arsenic.ts';

test('arsenic levels follow the Department of Health limits', () => {
  assert.deepEqual([0, 0.01, 0.011, 0.099, 0.0995, 0.1, 0.499, 0.5, 2].map(arsenicLevel), [1, 1, 2, 2, 2, 3, 3, 4, 4]);
  assert.equal(parseResult('415', 'ug'), 0.415);
  assert.equal(parseResult(' <0.001', 'mg'), 0.001);
  for (const bad of ['', '-1', 'ND', '1e3', '0.1.2']) assert.equal(parseResult(bad, 'mg'), null);
});
test('Thai text and dates', () => {
  assert.equal(cleanThai('หม\uf70aู\u200b 12 '), 'หมู่ 12');
  assert.equal(cleanThai('ต้้นท่อ'), 'ต้นท่อ');
  assert.equal(isoDate('10/9/2569'), '2026-09-10');
  assert.equal(isoDate('16/6/2025'), '2025-06-16');
  assert.equal(isoDate('-'), null);
});
test('householder names and house numbers are never published', () => {
  assert.equal(publicPlace('168/1 ม.2 นายก ข'), 'ม.2');
  assert.equal(publicPlace('บริเวณบ้านนายก ข'), '');
  assert.equal(publicPlace('3.บ้านป้าก (บ้านไผ่)'), 'บ้านไผ่');
  assert.equal(publicPlace('63 ม.5'), 'ม.5');
  assert.equal(publicPlace('ประปา ม.1 บ้านสระมะเขือ'), 'ประปา ม.1 บ้านสระมะเขือ');
});
test('open data rows', () => {
  assert.equal(tapRegister([{ province: 'เชียงราย', prapaname: 'x', approveDate: '1/1/2026', expireDate: '1/1/2029' }, { province: '?', approveDate: '1/1/2026', expireDate: '1/1/2029' }]).length, 1);
  assert.deepEqual(villageWater([{ year: '2569', province: 'ระยอง', type: 'ตู้น้ำดื่มหยอดเหรียญ' }]), []);
  assert.deepEqual(passRates('No.,Health_Region,area_name,Year,Total,Qualified,Not_Qualified\r\n1,2,เพชรบูณ์,2568,10,4,6\r\n2,2,ตาก,2568,58,67,125\r\n3,1,น่าน,2567,1,1,0\r\n'), { year: 2568, provinces: { phetchabun: [4, 10] } });
});
test('ThaiWater rows: stale, foreign, misplaced and upside-down stations', () => {
  const now = Date.parse('2026-12-23T19:00:00+07:00');
  const st = (over = {}) => ({ waterlevel_datetime: '2026-12-23 18:00', situation_level: 4, storage_percent: '82.6', river_name: 'น้ำแม่จัน', geocode: { province_code: '57', amphoe_code: '07', province_name: { th: 'เชียงราย' }, amphoe_name: { th: 'แม่จัน', en: 'Mae Chan District' } }, station: { ground_level: 380, min_bank: 390, tele_station_name: { th: 'ก' }, tele_station_lat: 20.1, tele_station_long: 99.8 }, ...over });
  const { levels } = waterNow([st(), st({ waterlevel_datetime: '2026-12-20 18:00' }), st({ situation_level: null }), st({ geocode: { province_name: { th: 'สาธารณรัฐแห่งสหภาพเมียนมา' } } }), st({ station: { ground_level: 380, min_bank: 390, tele_station_name: { th: 'ข' }, tele_station_lat: 16.4, tele_station_long: 101.1 } }), st({ station: { ground_level: 2.94, min_bank: 1.15, tele_station_name: { th: 'ค' }, tele_station_lat: 20.1, tele_station_long: 99.8 } })], [], now);
  assert.deepEqual(levels.map((x) => [x.name, x.lat]), [['ก', 20.1]]);
});

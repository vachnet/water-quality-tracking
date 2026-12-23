// Strings shared by the river-level cards on the server and in the browser. Classes are ThaiWater's own (share of bank height).
import type { Lang } from './i18n';
export const LEVEL_LABEL: Record<Lang, Record<number, string>> = {
  th: { 1: '▽ น้ำน้อยวิกฤต', 2: '▽ น้ำน้อย', 3: '● ปกติ', 4: '▲ น้ำมาก', 5: '▲▲ ล้นตลิ่ง' },
  en: { 1: '▽ Critically low', 2: '▽ Low', 3: '● Normal', 4: '▲ High', 5: '▲▲ Over the bank' },
};
export const nowCopy = {
  th: {
    h: 'ระดับแม่น้ำและฝนล่าสุด', none: 'ไม่มีสถานีวัดที่ส่งข้อมูลใน 24 ชั่วโมงที่ผ่านมา ดูที่', down: 'ดึงข้อมูลระดับน้ำไม่สำเร็จในรอบนี้ ดูที่',
    stale: 'ข้อมูลนี้เก่ากว่า 6 ชั่วโมง อย่าใช้ตัดสินใจเรื่องน้ำท่วม',
    highN: (n: number) => `น้ำมากหรือล้นตลิ่ง ${n} สถานี`, rainN: (mm: number) => `ฝนตกหนักสูงสุด ${mm} มม. ใน 24 ชม.`,
    advice: 'น้ำหลากมักขุ่นและพัดสิ่งปนเปื้อนมาด้วย งดใช้น้ำจากแม่น้ำดื่มหรือทำอาหาร และสำรองน้ำสะอาดไว้ ข้อมูลนี้ไม่ได้บอกว่ามีสารพิษในน้ำ',
    bank: (n: number) => `${n}% ของความสูงตลิ่ง`, more: (a: number, b: number) => `แสดง ${a} จาก ${b} สถานี`, src: 'ที่มา: คลังข้อมูลน้ำแห่งชาติ',
  },
  en: {
    h: 'Latest river level and rain', none: 'No station here has sent data in the past 24 hours. See', down: 'River level data could not be loaded this time. See',
    stale: 'This data is more than 6 hours old. Do not use it for flood decisions.',
    highN: (n: number) => `${n} ${n === 1 ? 'station' : 'stations'} high or over the bank`, rainN: (mm: number) => `Heavy rain, up to ${mm} mm in 24 hours`,
    advice: 'Flood water is often muddy and can carry contamination. Do not drink or cook with river water, and store some clean water. This data does not show whether the water is toxic.',
    bank: (n: number) => `${n}% of bank height`, more: (a: number, b: number) => `Showing ${a} of ${b} stations.`, src: 'Source: National Hydroinformatics Data Center,',
  },
} as const;

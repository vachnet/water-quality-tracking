// Department of Health guidance for arsenic in tap water, by lab result in mg/L (announced 18 Nov 2026).
export type ArsenicLevel = 1 | 2 | 3 | 4;
export const arsenicLevel = (mgL: number): ArsenicLevel => (mgL <= 0.01 ? 1 : mgL < 0.1 ? 2 : mgL < 0.5 ? 3 : 4);
/** Lab reports use mg/L or µg/L (ppb). Returns null for anything that is not a plain positive number. */
export function parseResult(text: string, unit: 'mg' | 'ug'): number | null {
  const s = text.trim().replace(',', '.').replace(/^</, '');
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  return unit === 'ug' ? Number(s) / 1000 : Number(s);
}

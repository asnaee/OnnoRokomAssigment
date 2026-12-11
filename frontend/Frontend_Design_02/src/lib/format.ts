export const taka = (n: number): string => `৳ ${n.toLocaleString('en-US')}`;

export function parseWhole(s: string): number | null {
  const t = s.trim();
  if (!/^\d{1,12}$/.test(t)) return null;
  const num = Number(t);
  return isNaN(num) ? null : num;
}

export const taka = (n: number): string => `৳ ${n.toLocaleString('en-US')}`;

/** শুধু পূর্ণ সংখ্যা (০ বা তার বেশি) হলে number, নইলে null */
export function parseWhole(s: string): number | null {
  const t = s.trim();
  if (!/^\d{1,12}$/.test(t)) return null;
  return Number(t);
}

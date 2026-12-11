const OFFSET_MS = 6 * 60 * 60 * 1000;
const p2 = (n: number) => String(n).padStart(2, '0');

function shift(d: Date): Date {
  return new Date(d.getTime() + OFFSET_MS);
}

export function fmtDhaka(iso: string): string {
  const t = new Date(iso);
  if (isNaN(t.getTime())) return '—';
  const d = shift(t);
  return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())} ${p2(
    d.getUTCHours()
  )}:${p2(d.getUTCMinutes())}`;
}

export function dhakaNowInput(): string {
  const d = shift(new Date());
  return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}T${p2(
    d.getUTCHours()
  )}:${p2(d.getUTCMinutes())}`;
}

export function dhakaToday(): string {
  return dhakaNowInput().slice(0, 10);
}

export function toApiTime(v: string): string | undefined {
  const t = v.trim();
  if (!t) return undefined;
  return t.length === 16 ? `${t}:00` : t;
}

// বাংলাদেশে DST নেই, তাই fixed +06:00। Browser-এর timezone যাই হোক, সবসময় ঢাকার সময় দেখায়।
const OFFSET_MS = 6 * 60 * 60 * 1000;
const p2 = (n: number) => String(n).padStart(2, '0');

function shift(d: Date): Date {
  return new Date(d.getTime() + OFFSET_MS);
}

/** API-র UTC সময় → "2026-12-10 16:30" (ঢাকা) */
export function fmtDhaka(iso: string): string {
  const t = new Date(iso);
  if (isNaN(t.getTime())) return '—';
  const d = shift(t);
  return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`;
}

/** এখন ঢাকায় কটা বাজে, "YYYY-MM-DDTHH:mm" আকারে */
export function dhakaNowInput(): string {
  const d = shift(new Date());
  return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}T${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`;
}

/** আজকের তারিখ (ঢাকা), "YYYY-MM-DD" */
export function dhakaToday(): string {
  return dhakaNowInput().slice(0, 10);
}

/** datetime-local-এর মান → API-তে পাঠানোর মান (offset ছাড়া = API ঢাকা সময় ধরে) */
export function toApiTime(v: string): string | undefined {
  const t = v.trim();
  if (!t) return undefined;
  return t.length === 16 ? `${t}:00` : t;
}

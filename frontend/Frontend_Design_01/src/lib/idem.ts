import { useMemo, useRef } from 'react';

function newKey(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `k-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Idempotency-Key ব্যবস্থাপনা।
 * একই অনুরোধ (একই sig) আবার পাঠালে একই key যায়, তাই network ব্যর্থ হয়ে retry করলেও দ্বিতীয় payment হয় না।
 * অনুরোধের বিষয়বস্তু বদলালে নতুন key। সফল হলে reset()।
 */
export function useIdemKey() {
  const ref = useRef<{ sig: string; key: string } | null>(null);
  return useMemo(
    () => ({
      get(sig: string): string {
        if (!ref.current || ref.current.sig !== sig) ref.current = { sig, key: newKey() };
        return ref.current.key;
      },
      reset() {
        ref.current = null;
      },
    }),
    [],
  );
}

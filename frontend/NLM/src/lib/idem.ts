import { useMemo, useRef } from 'react';

function newKey(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c && typeof c.randomUUID === 'function') {
    return c.randomUUID();
  }
  return `k-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function useIdemKey() {
  const ref = useRef<{ sig: string; key: string } | null>(null);

  return useMemo(
    () => ({
      get(sig: string): string {
        if (!ref.current || ref.current.sig !== sig) {
          ref.current = { sig, key: newKey() };
        }
        return ref.current.key;
      },
      reset() {
        ref.current = null;
      },
    }),
    []
  );
}

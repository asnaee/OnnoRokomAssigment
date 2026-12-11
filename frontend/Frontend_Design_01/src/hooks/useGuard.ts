import { useCallback, useRef, useState } from 'react';

/** দ্রুত দুইবার চাপলেও কাজটা একবারই চলে (ref দিয়ে সঙ্গে সঙ্গে আটকায়, state দিয়ে বোতাম disable করে) */
export function useGuard() {
  const flag = useRef(false);
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (fn: () => Promise<void>) => {
    if (flag.current) return;
    flag.current = true;
    setBusy(true);
    try {
      await fn();
    } finally {
      flag.current = false;
      setBusy(false);
    }
  }, []);
  return { busy, run };
}

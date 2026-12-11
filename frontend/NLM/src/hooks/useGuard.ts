import { useCallback, useRef, useState } from 'react';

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

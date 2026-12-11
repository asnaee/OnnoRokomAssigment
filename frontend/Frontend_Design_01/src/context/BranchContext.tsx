import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { listBranches } from '../api/endpoints';
import type { Branch } from '../api/types';
import { useLoad } from '../hooks/useLoad';

const KEY = 'selectedBranchId';

interface BranchCtx {
  branches: Branch[];
  branch: Branch | null;
  setBranchId: (id: string) => void;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

const Ctx = createContext<BranchCtx | null>(null);

function readSaved(): string {
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

export function BranchProvider({ children }: { children: ReactNode }) {
  const { data, error, loading, reload } = useLoad(() => listBranches(), []);
  const [selectedId, setSelectedId] = useState<string>(readSaved());

  const setBranchId = useCallback((id: string) => {
    setSelectedId(id);
    try {
      localStorage.setItem(KEY, id);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo<BranchCtx>(() => {
    const branches = data ?? [];
    const branch = branches.find((b) => b.id === selectedId) ?? branches[0] ?? null;
    return { branches, branch, setBranchId, loading, error, reload };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, selectedId, loading, error, setBranchId]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBranch(): BranchCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useBranch must be used inside BranchProvider');
  return v;
}

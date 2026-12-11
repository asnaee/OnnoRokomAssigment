import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "./api";

const Ctx = createContext(null);

function readStored() {
  try {
    return localStorage.getItem("branchId") || "";
  } catch {
    return "";
  }
}

export function BranchProvider({ children }) {
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(readStored);

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await api.branches();
      setBranches(list);
      setSelectedId((prev) => (list.some((b) => b.id === prev) ? prev : list[0]?.id ?? ""));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    try {
      localStorage.setItem("branchId", selectedId);
    } catch {
      /* ignore */
    }
  }, [selectedId]);

  const branch = branches.find((b) => b.id === selectedId) || null;

  return (
    <Ctx.Provider value={{ branches, branch, selectedId, setSelectedId, loading, error, reload }}>
      {children}
    </Ctx.Provider>
  );
}

export function useBranch() {
  return useContext(Ctx);
}

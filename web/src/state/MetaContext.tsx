import {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import type { MetaResponse } from "@shared/types";
import { useAsyncData } from "../hooks/useAsyncData";
import { api } from "../lib/api";

interface MetaContextValue {
  meta: MetaResponse | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

const MetaContext = createContext<MetaContextValue | null>(null);

export function MetaProvider({ children }: { children: ReactNode }) {
  const { data, loading, error, reload } = useAsyncData(
    (signal) => api.getMeta(signal),
    [],
  );
  const value = useMemo(
    () => ({ meta: data, loading, error, reload }),
    [data, loading, error, reload],
  );
  return <MetaContext.Provider value={value}>{children}</MetaContext.Provider>;
}

export function useMeta(): MetaContextValue {
  const context = useContext(MetaContext);
  if (!context) throw new Error("useMeta 必须在 MetaProvider 内使用。");
  return context;
}

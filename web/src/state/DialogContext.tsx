import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { useSearchParams } from "react-router-dom";

interface DialogContextValue {
  poemId: string | null;
  poetId: string | null;
  openPoem: (poemId: string) => void;
  openPoet: (poetId: string) => void;
  closeDialog: () => void;
}

const DialogContext = createContext<DialogContextValue | null>(null);

export function DialogProvider({ children }: { children: ReactNode }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const poemId = searchParams.get("poem");
  // 诗人小传使用 author 参数，避免与诗库的诗人筛选 ?poet= 冲突。
  const poetId = searchParams.get("author");

  const openPoem = useCallback(
    (nextPoemId: string) => {
      const replace = Boolean(poemId || poetId);
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          next.delete("author");
          next.set("poem", nextPoemId);
          return next;
        },
        { replace },
      );
    },
    [poemId, poetId, setSearchParams],
  );

  const openPoet = useCallback(
    (nextPoetId: string) => {
      const replace = Boolean(poemId || poetId);
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          next.delete("poem");
          next.set("author", nextPoetId);
          return next;
        },
        { replace },
      );
    },
    [poemId, poetId, setSearchParams],
  );

  const closeDialog = useCallback(() => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete("poem");
        next.delete("author");
        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  const value = useMemo(
    () => ({ poemId, poetId, openPoem, openPoet, closeDialog }),
    [poemId, poetId, openPoem, openPoet, closeDialog],
  );

  return (
    <DialogContext.Provider value={value}>{children}</DialogContext.Provider>
  );
}

export function useDialog(): DialogContextValue {
  const context = useContext(DialogContext);
  if (!context) throw new Error("useDialog 必须在 DialogProvider 内使用。");
  return context;
}

import { useCallback, useEffect, useState, type DependencyList } from "react";
import { getErrorMessage } from "../lib/api";

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

/**
 * 轻量请求封装：自动取消过期请求、保留上次数据并支持重试。
 * loader 通常在调用处内联；数据变化由 deps 显式声明。
 */
export function useAsyncData<T>(
  loader: (signal: AbortSignal) => Promise<T>,
  deps: DependencyList,
) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    setState((previous) => ({
      ...previous,
      loading: true,
      error: null,
    }));
    loader(controller.signal).then(
      (data) => {
        if (controller.signal.aborted) return;
        setState({ data, loading: false, error: null });
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        setState((previous) => ({
          ...previous,
          loading: false,
          error: getErrorMessage(error),
        }));
      },
    );
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  return { ...state, reload };
}

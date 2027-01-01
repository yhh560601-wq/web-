import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { FavoritePoem, FavoritesResponse, PoemSummary } from "@shared/types";
import { api, getErrorMessage } from "../lib/api";
import { getDeviceId } from "../lib/device";
import { useToast } from "./ToastContext";

interface FavoritesContextValue {
  items: FavoritePoem[];
  favoriteIds: ReadonlySet<string>;
  pendingIds: ReadonlySet<string>;
  ready: boolean;
  loading: boolean;
  error: string | null;
  isFavorite: (poemId: string) => boolean;
  toggleFavorite: (poemId: string, summary?: PoemSummary) => Promise<void>;
  refresh: () => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [deviceId] = useState(() => getDeviceId());
  const { showToast } = useToast();
  const [items, setItems] = useState<FavoritePoem[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<ReadonlySet<string>>(
    () => new Set<string>(),
  );
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(
    () => new Set<string>(),
  );
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const itemsRef = useRef<FavoritePoem[]>([]);
  const idsRef = useRef<Set<string>>(new Set<string>());
  const pendingRef = useRef<Set<string>>(new Set<string>());
  const readyRef = useRef(false);

  const applyItems = useCallback((nextItems: FavoritePoem[]) => {
    itemsRef.current = nextItems;
    setItems(nextItems);
    const nextIds = new Set(nextItems.map((item) => item.id));
    idsRef.current = nextIds;
    setFavoriteIds(nextIds);
  }, []);

  const applyResponse = useCallback(
    (payload: FavoritesResponse) => applyItems(payload.items),
    [applyItems],
  );

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    api
      .getFavorites(deviceId, controller.signal)
      .then((payload) => {
        if (controller.signal.aborted) return;
        applyResponse(payload);
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        if (requestError instanceof DOMException && requestError.name === "AbortError") {
          return;
        }
        setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (controller.signal.aborted) return;
        readyRef.current = true;
        setReady(true);
        setLoading(false);
      });
    return () => controller.abort();
  }, [applyResponse, deviceId]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await api.getFavorites(deviceId);
      applyResponse(payload);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [applyResponse, deviceId]);

  const toggleFavorite = useCallback(
    async (poemId: string, summary?: PoemSummary) => {
      if (!readyRef.current || pendingRef.current.has(poemId)) return;
      const wasFavorite = idsRef.current.has(poemId);

      pendingRef.current.add(poemId);
      setPendingIds(new Set(pendingRef.current));

      const optimisticIds = new Set(idsRef.current);
      if (wasFavorite) optimisticIds.delete(poemId);
      else optimisticIds.add(poemId);
      idsRef.current = optimisticIds;
      setFavoriteIds(optimisticIds);

      let removedItem: FavoritePoem | undefined;
      if (wasFavorite) {
        removedItem = itemsRef.current.find((item) => item.id === poemId);
        const remaining = itemsRef.current.filter((item) => item.id !== poemId);
        itemsRef.current = remaining;
        setItems(remaining);
      }

      try {
        const mutation = wasFavorite
          ? await api.removeFavorite(deviceId, poemId)
          : await api.addFavorite(deviceId, poemId);
        setError(null);
        showToast(
          wasFavorite ? "已从诗笺中移除" : "已收入我的诗笺",
          wasFavorite ? "default" : "success",
        );

        // 用服务端结果校准一次；若同步失败，则保留本地已确认的乐观状态。
        try {
          const latest = await api.getFavorites(deviceId);
          applyResponse(latest);
        } catch {
          if (!wasFavorite && summary) {
            const optimisticItem: FavoritePoem = {
              ...summary,
              savedAt: mutation.savedAt ?? new Date().toISOString(),
            };
            const nextItems = [
              optimisticItem,
              ...itemsRef.current.filter((item) => item.id !== poemId),
            ];
            itemsRef.current = nextItems;
            setItems(nextItems);
          }
        }
      } catch (mutationError) {
        const revertedIds = new Set(idsRef.current);
        if (wasFavorite) revertedIds.add(poemId);
        else revertedIds.delete(poemId);
        idsRef.current = revertedIds;
        setFavoriteIds(revertedIds);
        if (
          removedItem &&
          !itemsRef.current.some((item) => item.id === poemId)
        ) {
          const restored = [removedItem, ...itemsRef.current].sort((left, right) =>
            right.savedAt.localeCompare(left.savedAt),
          );
          itemsRef.current = restored;
          setItems(restored);
        }
        showToast(getErrorMessage(mutationError), "error");
      } finally {
        pendingRef.current.delete(poemId);
        setPendingIds(new Set(pendingRef.current));
      }
    },
    [applyResponse, deviceId, showToast],
  );

  const isFavorite = useCallback(
    (poemId: string) => favoriteIds.has(poemId),
    [favoriteIds],
  );

  const value = useMemo<FavoritesContextValue>(
    () => ({
      items,
      favoriteIds,
      pendingIds,
      ready,
      loading,
      error,
      isFavorite,
      toggleFavorite,
      refresh,
    }),
    [
      items,
      favoriteIds,
      pendingIds,
      ready,
      loading,
      error,
      isFavorite,
      toggleFavorite,
      refresh,
    ],
  );

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextValue {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error("useFavorites 必须在 FavoritesProvider 内使用。");
  }
  return context;
}

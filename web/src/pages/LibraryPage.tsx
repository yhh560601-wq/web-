import {
  ArrowRight,
  LoaderCircle,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import type { PoemSummary } from "@shared/types";
import { PoemCard } from "../components/PoemCard";
import { PoemCardSkeleton } from "../components/Skeletons";
import { InlineError, StatePanel } from "../components/StatePanel";
import { useAsyncData } from "../hooks/useAsyncData";
import { api, getErrorMessage } from "../lib/api";
import { cn, themeLabel } from "../lib/format";
import { useMeta } from "../state/MetaContext";

const PAGE_SIZE = 24;

function FilterChipSkeletons() {
  return (
    <div className="filter-chips" aria-hidden="true">
      {[36, 42, 38, 46, 52, 40, 50].map((width, index) => (
        <span
          key={index}
          className="skeleton sk-pill"
          style={{ width, height: 32 }}
        />
      ))}
    </div>
  );
}

export function LibraryPage() {
  const navigate = useNavigate();
  const { meta, error: metaError, reload: reloadMeta } = useMeta();
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get("q") ?? "";
  const dynasty = searchParams.get("dynasty") ?? "";
  const theme = searchParams.get("theme") ?? "";
  const poet = searchParams.get("poet") ?? "";
  const poetDetailQuery = useAsyncData(
    (signal) => (poet ? api.getPoet(poet, signal) : Promise.resolve(null)),
    [poet],
  );
  const hasFilters = Boolean(q || dynasty || theme || poet);
  const queryKey = JSON.stringify([q, dynasty, theme, poet]);

  const [draft, setDraft] = useState(q);
  const [items, setItems] = useState<PoemSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const queryKeyRef = useRef(queryKey);
  queryKeyRef.current = queryKey;

  useEffect(() => {
    setDraft(q);
  }, [q]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setLoadMoreError(null);
    setItems([]);
    setTotal(0);
    setPage(1);
    setHasMore(false);

    api
      .getPoems(
        { q, dynasty, theme, poet, page: 1, limit: PAGE_SIZE },
        controller.signal,
      )
      .then((response) => {
        if (controller.signal.aborted) return;
        setItems(response.items);
        setTotal(response.total);
        setPage(response.page);
        setHasMore(response.hasMore);
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        if (requestError instanceof DOMException && requestError.name === "AbortError") {
          return;
        }
        setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [q, dynasty, theme, poet, reloadKey]);

  const updateParams = (patch: Record<string, string | null>) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete("poem");
        next.delete("author");
        for (const [key, value] of Object.entries(patch)) {
          if (value && value.trim()) next.set(key, value.trim());
          else next.delete(key);
        }
        return next;
      },
      { replace: true },
    );
  };

  const clearAll = () => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete("poem");
        next.delete("author");
        next.delete("q");
        next.delete("dynasty");
        next.delete("theme");
        next.delete("poet");
        return next;
      },
      { replace: true },
    );
    setDraft("");
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = draft.trim();
    updateParams({ q: trimmed || null });
    inputRef.current?.blur();
  };

  const handleClearDraft = () => {
    setDraft("");
    if (q) updateParams({ q: null });
    inputRef.current?.focus();
  };

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    const keyAtStart = queryKey;
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const response = await api.getPoems({
        q,
        dynasty,
        theme,
        poet,
        page: page + 1,
        limit: PAGE_SIZE,
      });
      if (queryKeyRef.current !== keyAtStart) return;
      setItems((previous) => {
        const seen = new Set(previous.map((item) => item.id));
        return [
          ...previous,
          ...response.items.filter((item) => !seen.has(item.id)),
        ];
      });
      setTotal(response.total);
      setPage(response.page);
      setHasMore(response.hasMore);
    } catch (requestError) {
      if (queryKeyRef.current !== keyAtStart) return;
      setLoadMoreError(getErrorMessage(requestError));
    } finally {
      setLoadingMore(false);
    }
  };

  const metaErrorState = metaError && !meta;
  const dynasties = meta?.dynasties ?? [];
  const themes = meta?.themes ?? [];
  const poetName = poetDetailQuery.data?.poet.name ?? poet;

  const emptyDescription = q
    ? `诗库中没有与“${q}”相符的诗篇。试试更短的关键词，例如“明月”“春风”。`
    : "这个筛选组合下暂时没有诗篇，换一种心境看看。";

  return (
    <div className="page-container library-page">
      <header className="page-hero">
        <span className="page-hero-watermark" aria-hidden="true">
          诗
        </span>
        <div className="page-hero-copy">
          <p className="page-hero-eyebrow">诗 库</p>
          <h1>万卷诗心，慢慢翻</h1>
          <p className="page-hero-desc">
            从 {meta ? meta.stats.poems : "两千余"} 首诗词出发，按朝代、心境或一句记得的诗，找到此刻想读的那一首。
          </p>
        </div>
        <div className="page-hero-stats" aria-label="诗库统计">
          <div className="page-hero-stat">
            <strong>{meta ? meta.stats.poems : "—"}</strong>
            <span>首经典</span>
          </div>
          <div className="page-hero-stat">
            <strong>{meta ? meta.stats.poets : "—"}</strong>
            <span>位诗人</span>
          </div>
          <div className="page-hero-stat">
            <strong>{meta ? meta.stats.dynasties : "—"}</strong>
            <span>个时代</span>
          </div>
          <div className="page-hero-stat">
            <strong>{meta ? meta.stats.themes : "—"}</strong>
            <span>种心境</span>
          </div>
        </div>
      </header>

      <section className="library-toolbar" aria-label="筛选诗篇">
        <form className="library-search-row" role="search" onSubmit={handleSearchSubmit}>
          <label className="library-search">
            <Search size={18} aria-hidden="true" />
            <span className="sr-only">在诗库中搜索</span>
            <input
              ref={inputRef}
              type="search"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="搜诗题、诗句、诗人或心境…"
              autoComplete="off"
              spellCheck={false}
            />
            {draft ? (
              <button
                type="button"
                className="library-search-clear"
                onClick={handleClearDraft}
                aria-label="清空诗库搜索"
              >
                <X size={15} aria-hidden="true" />
              </button>
            ) : null}
          </label>
          <button type="submit" className="btn btn-primary library-search-btn">
            <Search size={16} aria-hidden="true" />
            搜索
          </button>
        </form>

        {metaErrorState ? (
          <InlineError
            message={`筛选项暂时没有加载出来：${metaError}`}
            onRetry={reloadMeta}
          />
        ) : (
          <>
            <div className="filter-row">
              <span className="filter-label">
                <SlidersHorizontal size={13} aria-hidden="true" />
                朝代
              </span>
              {meta ? (
                <div className="filter-chips" role="group" aria-label="按朝代筛选">
                  <button
                    type="button"
                    className={cn("filter-chip", !dynasty && "is-active")}
                    aria-pressed={!dynasty}
                    onClick={() => updateParams({ dynasty: null })}
                  >
                    全部
                    <span className="chip-count">{meta.stats.poems}</span>
                  </button>
                  {dynasties.map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      className={cn("filter-chip", dynasty === item.name && "is-active")}
                      aria-pressed={dynasty === item.name}
                      onClick={() =>
                        updateParams({
                          dynasty: dynasty === item.name ? null : item.name,
                        })
                      }
                    >
                      {item.name}
                      <span className="chip-count">{item.count}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <FilterChipSkeletons />
              )}
            </div>

            <div className="filter-row">
              <span className="filter-label">
                <SlidersHorizontal size={13} aria-hidden="true" />
                心境
              </span>
              {meta ? (
                <div className="filter-chips" role="group" aria-label="按心境筛选">
                  <button
                    type="button"
                    className={cn("filter-chip", !theme && "is-active")}
                    aria-pressed={!theme}
                    onClick={() => updateParams({ theme: null })}
                  >
                    全部
                  </button>
                  {themes.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={cn("filter-chip", theme === item.id && "is-active")}
                      aria-pressed={theme === item.id}
                      onClick={() =>
                        updateParams({ theme: theme === item.id ? null : item.id })
                      }
                    >
                      {themeLabel(item.id)}
                      <span className="chip-count">{item.count}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <FilterChipSkeletons />
              )}
            </div>
          </>
        )}
      </section>

      <div className="library-summary">
        <p className="library-result" aria-live="polite">
          {loading ? (
            "正在翻检诗卷…"
          ) : error ? (
            "诗卷暂时没有展开"
          ) : (
            <>
              为你找到 <strong>{total}</strong> 首
              {hasFilters ? "相符的诗篇" : "经典诗篇"}
              {q ? (
                <>
                  ，关键词「<em>{q}</em>」
                </>
              ) : null}
            </>
          )}
        </p>
        {hasFilters ? (
          <div className="active-filters" aria-label="当前筛选条件">
            {q ? (
              <span className="active-filter">
                关键词：{q}
                <button
                  type="button"
                  aria-label={`移除关键词筛选：${q}`}
                  onClick={() => updateParams({ q: null })}
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </span>
            ) : null}
            {dynasty ? (
              <span className="active-filter">
                朝代：{dynasty}
                <button
                  type="button"
                  aria-label={`移除朝代筛选：${dynasty}`}
                  onClick={() => updateParams({ dynasty: null })}
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </span>
            ) : null}
            {theme ? (
              <span className="active-filter">
                心境：{themeLabel(theme)}
                <button
                  type="button"
                  aria-label={`移除心境筛选：${themeLabel(theme)}`}
                  onClick={() => updateParams({ theme: null })}
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </span>
            ) : null}
            {poet ? (
              <span className="active-filter">
                诗人：{poetName}
                <button
                  type="button"
                  aria-label={`移除诗人筛选：${poetName}`}
                  onClick={() => updateParams({ poet: null })}
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </span>
            ) : null}
            <button type="button" className="clear-all" onClick={clearAll}>
              清除全部
            </button>
          </div>
        ) : null}
      </div>

      {loading ? (
        <div className="poem-grid" aria-busy="true" aria-label="正在加载诗篇">
          {Array.from({ length: 6 }, (_, index) => (
            <PoemCardSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <StatePanel
          glyph="卷"
          title="诗卷暂时没有展开"
          description={error}
          actionLabel="重新翻检"
          onAction={() => setReloadKey((value) => value + 1)}
          tone="error"
          compact
        />
      ) : items.length === 0 ? (
        <StatePanel
          glyph="寻"
          title="没有找到相符的诗篇"
          description={emptyDescription}
          actionLabel={hasFilters ? "清空筛选" : undefined}
          onAction={hasFilters ? clearAll : undefined}
          secondaryLabel="去诗人页逛逛"
          onSecondary={() => navigate("/poets")}
        />
      ) : (
        <>
          <div className="poem-grid">
            {items.map((item, index) => (
              <PoemCard key={item.id} poem={item} index={index} />
            ))}
          </div>
          <div className="load-more">
            <p className="load-more-info">
              已展开 {items.length} / {total} 首
            </p>
            {hasMore ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void loadMore()}
                disabled={loadingMore}
              >
                {loadingMore ? (
                  <LoaderCircle size={16} className="spin" aria-hidden="true" />
                ) : null}
                {loadingMore ? "正在翻页…" : "再读一些"}
              </button>
            ) : (
              <span className="load-more-end">
                已读完这一卷
                <ArrowRight size={14} aria-hidden="true" />
              </span>
            )}
            {loadMoreError ? (
              <InlineError
                message={`下一页没有翻出来：${loadMoreError}`}
                onRetry={() => void loadMore()}
                actionLabel="再试一次"
              />
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

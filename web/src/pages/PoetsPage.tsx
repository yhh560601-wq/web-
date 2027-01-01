import { ArrowRight, ArrowUpRight, LoaderCircle, Search, X } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import type { PoetSummary } from "@shared/types";
import { PoetCardSkeleton } from "../components/Skeletons";
import { InlineError, StatePanel } from "../components/StatePanel";
import { api, getErrorMessage } from "../lib/api";
import { useDialog } from "../state/DialogContext";
import { useMeta } from "../state/MetaContext";

const PAGE_SIZE = 24;

function PoetCard({ poet, index }: { poet: PoetSummary; index: number }) {
  const { openPoet } = useDialog();
  return (
    <article className="poet-card" data-tone={index % 6}>
      <button
        type="button"
        className="poet-card-open"
        onClick={() => openPoet(poet.id)}
        aria-label={`认识诗人${poet.name}，${poet.dynasty}${
          poet.title ? `，${poet.title}` : ""
        }，收录 ${poet.poemCount} 首诗`}
      />
      <div className="poet-card-head">
        <span className="poet-monogram" aria-hidden="true">
          {poet.name.slice(0, 1)}
        </span>
        <div className="poet-card-id">
          <p className="poet-era">
            {poet.dynasty}
            {poet.title ? ` · ${poet.title}` : ""}
          </p>
          <h2 className="poet-name">{poet.name}</h2>
        </div>
        <ArrowUpRight className="poet-card-arrow" size={19} aria-hidden="true" />
      </div>
      <blockquote className="poet-card-quote">“{poet.quote}”</blockquote>
      <p className="poet-card-bio">{poet.bio}</p>
      <footer className="poet-card-footer">
        <span className="poet-card-count">收录 {poet.poemCount} 首</span>
        <span className="poet-card-more" aria-hidden="true">
          读其诗
          <ArrowRight size={14} />
        </span>
      </footer>
    </article>
  );
}

export function PoetsPage() {
  const { meta } = useMeta();
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [poets, setPoets] = useState<PoetSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [all, setAll] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const queryRef = useRef(query);
  queryRef.current = query;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setLoadMoreError(null);
    setPoets([]);
    setTotal(0);
    setPage(1);
    setHasMore(false);
    api
      .getPoets(
        { q: query || undefined, page: 1, limit: PAGE_SIZE },
        controller.signal,
      )
      .then((response) => {
        if (controller.signal.aborted) return;
        setPoets(response.items);
        setTotal(response.total);
        setAll(response.all);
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
  }, [query, reloadKey]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setQuery(draft.trim());
    inputRef.current?.blur();
  };

  const clearSearch = () => {
    setDraft("");
    setQuery("");
    inputRef.current?.focus();
  };

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    const queryAtStart = query;
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const response = await api.getPoets({
        q: query || undefined,
        page: page + 1,
        limit: PAGE_SIZE,
      });
      if (queryRef.current !== queryAtStart) return;
      setPoets((previous) => {
        const seen = new Set(previous.map((poet) => poet.id));
        return [
          ...previous,
          ...response.items.filter((poet) => !seen.has(poet.id)),
        ];
      });
      setTotal(response.total);
      setAll(response.all);
      setPage(response.page);
      setHasMore(response.hasMore);
    } catch (requestError) {
      if (queryRef.current !== queryAtStart) return;
      setLoadMoreError(getErrorMessage(requestError));
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="page-container poets-page">
      <header className="page-hero">
        <span className="page-hero-watermark" aria-hidden="true">
          人
        </span>
        <div className="page-hero-copy">
          <p className="page-hero-eyebrow">诗 人</p>
          <h1>千年诗心，各成星河</h1>
          <p className="page-hero-desc">
            他们写下山河、离别与心事，也在字里行间留下了自己。选一位诗人，读其诗，亦读其人。
          </p>
        </div>
        <div className="page-hero-stats" aria-label="诗人统计">
          <div className="page-hero-stat">
            <strong>{meta ? meta.stats.poets : "—"}</strong>
            <span>位诗人</span>
          </div>
          <div className="page-hero-stat">
            <strong>{meta ? meta.stats.dynasties : "—"}</strong>
            <span>个时代</span>
          </div>
          <div className="page-hero-stat">
            <strong>{meta ? meta.stats.poems : "—"}</strong>
            <span>首诗词</span>
          </div>
        </div>
      </header>

      <section className="poets-toolbar" aria-label="搜索诗人">
        <form className="poets-search-row" role="search" onSubmit={submitSearch}>
          <label className="poets-search">
            <Search size={18} aria-hidden="true" />
            <span className="sr-only">在诗人中搜索</span>
            <input
              ref={inputRef}
              type="search"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="搜诗人姓名、朝代或称号…"
              autoComplete="off"
              spellCheck={false}
            />
            {draft ? (
              <button
                type="button"
                className="library-search-clear"
                onClick={clearSearch}
                aria-label="清空诗人搜索"
              >
                <X size={15} aria-hidden="true" />
              </button>
            ) : null}
          </label>
          <button type="submit" className="btn btn-primary poets-search-btn">
            <Search size={16} aria-hidden="true" />
            搜索
          </button>
        </form>
        <p className="poets-toolbar-count" aria-live="polite">
          {query
            ? `在 ${all} 位诗人中，找到 ${total} 位与「${query}」相关的诗人`
            : `共 ${all || "—"} 位诗人，循着名字与诗句慢慢结识。`}
        </p>
      </section>

      {loading ? (
        <div className="poet-grid" aria-busy="true" aria-label="正在加载诗人">
          {Array.from({ length: 6 }, (_, index) => (
            <PoetCardSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <StatePanel
          glyph="人"
          title="诗人小传暂时没有展开"
          description={error}
          actionLabel="重新翻检"
          onAction={() => setReloadKey((value) => value + 1)}
          tone="error"
          compact
        />
      ) : poets.length === 0 ? (
        <StatePanel
          glyph="寻"
          title="没有找到这位诗人"
          description={`诗人名录中没有与“${query}”相符的姓名、朝代或称号。试试只输入姓氏或朝代。`}
          actionLabel="清空搜索"
          onAction={clearSearch}
        />
      ) : (
        <>
          <div className="poet-grid" aria-label="诗人列表">
            {poets.map((poet, index) => (
              <PoetCard key={poet.id} poet={poet} index={index} />
            ))}
          </div>
          <div className="load-more">
            <p className="load-more-info">
              已展示 {poets.length} / {total} 位诗人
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
                {loadingMore ? "正在翻阅名录…" : "结识更多诗人"}
              </button>
            ) : (
              <span className="load-more-end">已读完这一卷</span>
            )}
            {loadMoreError ? (
              <InlineError
                message={`更多诗人暂时没有取到：${loadMoreError}`}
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

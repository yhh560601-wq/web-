import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  ChevronRight,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import type { PoetSummary } from "@shared/types";
import { LandscapeArt } from "../components/LandscapeArt";
import { PoemCard } from "../components/PoemCard";
import { SectionHeading } from "../components/SectionHeading";
import { HomePoetSkeleton, PoemCardSkeleton, ThemeTileSkeleton } from "../components/Skeletons";
import { InlineError, StatePanel } from "../components/StatePanel";
import { ThemeIcon } from "../components/ThemeIcon";
import { PhraseText, TitleText } from "../components/VerseText";
import { useAsyncData } from "../hooks/useAsyncData";
import { api } from "../lib/api";
import { cn, formatDateLabel, splitVerseColumns, themeLabel } from "../lib/format";
import { useDialog } from "../state/DialogContext";
import { useFavorites } from "../state/FavoritesContext";
import { useMeta } from "../state/MetaContext";

function HomePoetCard({ poet }: { poet: PoetSummary }) {
  const { openPoet } = useDialog();
  return (
    <article className="home-poet">
      <button
        type="button"
        className="home-poet-open"
        onClick={() => openPoet(poet.id)}
        aria-label={`认识诗人${poet.name}，${poet.dynasty}${
          poet.title ? `，${poet.title}` : ""
        }`}
      />
      <div className="home-poet-top">
        <span className="home-poet-seal" aria-hidden="true">
          {poet.name.slice(0, 1)}
        </span>
        <div>
          <p className="home-poet-dynasty">
            {poet.dynasty}
            {poet.title ? ` · ${poet.title}` : ""}
          </p>
          <h3 className="home-poet-name">{poet.name}</h3>
        </div>
        <ArrowUpRight className="home-poet-arrow" size={18} aria-hidden="true" />
      </div>
      <p className="home-poet-quote">
        <PhraseText text={`“${poet.quote}”`} />
      </p>
      <span className="home-poet-more">
        存诗 {poet.poemCount} 首<span className="more-long"> · 细读其人</span>
        <ChevronRight size={13} aria-hidden="true" />
      </span>
    </article>
  );
}

function HeroSkeleton() {
  return (
    <section className="hero-panel hero-panel--skeleton" aria-busy="true" aria-label="正在展开今日诗笺">
      <div className="hero-copy">
        <span className="skeleton sk-pill sk-w-24" />
        <span className="skeleton hero-sk-title" />
        <span className="skeleton sk-line sk-w-30 sk-gap-top" />
        <div className="hero-sk-blurb">
          <span className="skeleton sk-line sk-w-80" />
          <span className="skeleton sk-line sk-w-65" />
        </div>
        <div className="hero-sk-actions">
          <span className="skeleton hero-sk-button" />
          <span className="skeleton hero-sk-button sk-w-20" />
          <span className="skeleton sk-circle sk-circle-lg" />
        </div>
      </div>
      <div className="hero-art hero-art--skeleton" aria-hidden="true">
        <span className="skeleton hero-sk-art" />
      </div>
    </section>
  );
}

export function HomePage() {
  const { meta, loading: metaLoading, error: metaError, reload: reloadMeta } = useMeta();
  const { openPoem } = useDialog();
  const { isFavorite, toggleFavorite, pendingIds, ready } = useFavorites();
  const [shift, setShift] = useState(0);

  const dailyQuery = useAsyncData(
    (signal) => api.getDaily({ offset: shift }, signal),
    [shift],
  );
  const featuredQuery = useAsyncData(
    (signal) => api.getPoems({ featured: true, limit: 6 }, signal),
    [],
  );
  const poetsQuery = useAsyncData(
    (signal) => api.getPoets({ featured: true, limit: 4 }, signal),
    [],
  );

  const daily = dailyQuery.data;
  const poem = daily?.poem ?? null;
  const dateLabel = daily ? formatDateLabel(daily.date) : formatDateLabel(
    new Date().toISOString().slice(0, 10),
  );
  const verseParts = poem
    ? splitVerseColumns(poem.heroVerse ?? poem.famousLine)
    : [];
  const favorite = poem ? isFavorite(poem.id) : false;
  const favoritePending = poem ? pendingIds.has(poem.id) : false;

  const featuredThemes = meta?.themes.filter((theme) => theme.featured) ?? [];
  const featuredPoets = (poetsQuery.data?.items ?? []).slice(0, 4);

  return (
    <div className="page-container home-page">
      {!poem && dailyQuery.loading ? <HeroSkeleton /> : null}

      {!poem && dailyQuery.error ? (
        <div className="hero-error-wrap">
          <StatePanel
            glyph="卷"
            title="今日的诗笺没能送达"
            description={dailyQuery.error}
            actionLabel="重新展开"
            onAction={dailyQuery.reload}
            tone="error"
          />
        </div>
      ) : null}

      {poem && daily ? (
        <>
          <p className="sr-only" aria-live="polite">
            今日推荐：{poem.title}，{poem.author}
          </p>
          <section
            className={cn("hero-panel", dailyQuery.loading && "is-loading")}
            aria-labelledby="hero-title"
            aria-busy={dailyQuery.loading}
          >
            <div className="hero-copy">
              <div className="hero-copy-inner" key={poem.id}>
                <p className="hero-eyebrow">
                  <span className="hero-eyebrow-mark" aria-hidden="true" />
                  <span>每日一诗</span>
                  <span className="hero-date">{dateLabel}</span>
                </p>
                <h1
                  id="hero-title"
                  className={cn("hero-title", poem.title.length > 6 && "is-long")}
                >
                  <TitleText title={poem.title} />
                </h1>
                <p className="hero-byline">
                  <span>{poem.dynasty}</span>
                  <i aria-hidden="true" />
                  <span>{poem.author}</span>
                  <i aria-hidden="true" />
                  <span>{poem.genre}</span>
                </p>
                {poem.blurb ? <p className="hero-blurb">{poem.blurb}</p> : null}
                <div className="hero-tags" aria-label="诗篇主题">
                  {poem.themes.map((theme) => (
                    <Link
                      key={theme}
                      className="hero-tag"
                      to={`/library?theme=${encodeURIComponent(theme)}`}
                    >
                      {themeLabel(theme)}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="hero-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() => openPoem(poem.id)}
                >
                  细读全诗
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost hero-next"
                  onClick={() => setShift((value) => value + 1)}
                  disabled={dailyQuery.loading}
                >
                  <RefreshCw
                    size={15}
                    className={cn(dailyQuery.loading && "spin")}
                    aria-hidden="true"
                  />
                  换一首
                </button>
                <button
                  type="button"
                  className={cn("icon-btn hero-save", favorite && "is-active")}
                  onClick={() => void toggleFavorite(poem.id, poem)}
                  aria-label={
                    favorite
                      ? `将《${poem.title}》移出我的诗笺`
                      : `将《${poem.title}》收入我的诗笺`
                  }
                  aria-pressed={favorite}
                  title={favorite ? "已收入我的诗笺" : "收入我的诗笺"}
                  disabled={!ready || favoritePending}
                >
                  {favoritePending ? (
                    <LoaderCircle size={19} className="spin" aria-hidden="true" />
                  ) : favorite ? (
                    <BookmarkCheck size={20} aria-hidden="true" />
                  ) : (
                    <Bookmark size={20} aria-hidden="true" />
                  )}
                </button>
              </div>
              {dailyQuery.error ? (
                <p className="hero-inline-error" role="status">
                  未能取到下一首，请再试一次。
                </p>
              ) : null}
            </div>

            <div
              className={cn("hero-art", `scene-${poem.scene ?? "mountain"}`)}
              role="img"
              aria-label={`水墨${poem.scene === "frontier" ? "边塞" : poem.scene === "water" ? "江月" : "山水"}图，题诗：${
                poem.heroVerse ?? poem.famousLine
              }`}
            >
              <LandscapeArt scene={poem.scene ?? "mountain"} />
              <div className="hero-verse" aria-hidden="true">
                {verseParts.map((part, index) => (
                  <span key={`${poem.id}-${index}`}>{part}</span>
                ))}
              </div>
              <div className="art-signature" aria-hidden="true">
                <span className="art-seal">
                  <span>诗</span>
                  <span>笺</span>
                </span>
                <span className="art-note">诗中有画</span>
              </div>
            </div>
          </section>
        </>
      ) : null}

      <section className="section-block" aria-labelledby="themes-heading">
        <SectionHeading
          id="themes-heading"
          eyebrow="循心而读"
          title="此刻，想读怎样的诗？"
          description="十二种心境，十二扇门。选一扇推开，遇见与你此刻相合的诗句。"
          action={
            <Link className="text-link" to="/library">
              在诗库中按心境筛选
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          }
        />
        {metaError && !meta ? (
          <InlineError message={`主题暂时没有展开：${metaError}`} onRetry={reloadMeta} />
        ) : (
          <div className="theme-grid" aria-busy={metaLoading && !meta}>
            {featuredThemes.length > 0
              ? featuredThemes.map((theme) => (
                  <Link
                    key={theme.id}
                    to={`/library?theme=${encodeURIComponent(theme.id)}`}
                    className="theme-tile"
                    data-icon={theme.icon}
                    aria-label={`${theme.label}：${theme.description}，共 ${theme.count} 首`}
                  >
                    <div className="theme-tile-top">
                      <span className="theme-tile-icon" aria-hidden="true">
                        <ThemeIcon name={theme.icon} size={20} />
                      </span>
                      <span className="theme-count">{theme.count} 首</span>
                    </div>
                    <h3>{theme.label}</h3>
                    <p>{theme.description}</p>
                    <ArrowUpRight
                      className="theme-tile-arrow"
                      size={17}
                      aria-hidden="true"
                    />
                  </Link>
                ))
              : Array.from({ length: 8 }, (_, index) => (
                  <ThemeTileSkeleton key={index} />
                ))}
          </div>
        )}
      </section>

      <section className="section-block" aria-labelledby="featured-heading">
        <SectionHeading
          id="featured-heading"
          eyebrow="编者精选"
          title="诗海拾贝"
          description="六首值得慢读的经典，从唐音到宋调，从山水到人间。"
          action={
            <Link className="text-link" to="/library">
              探索全部 {meta?.stats.poems ?? ""} 首
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          }
        />
        {featuredQuery.error && !featuredQuery.data ? (
          <StatePanel
            glyph="拾"
            title="精选诗篇暂时没有取到"
            description={featuredQuery.error}
            actionLabel="重新翻检"
            onAction={featuredQuery.reload}
            tone="error"
            compact
          />
        ) : (
          <div
            className="poem-grid"
            aria-busy={featuredQuery.loading && !featuredQuery.data}
          >
            {featuredQuery.data
              ? featuredQuery.data.items.map((item, index) => (
                  <PoemCard key={item.id} poem={item} index={index} />
                ))
              : Array.from({ length: 6 }, (_, index) => (
                  <PoemCardSkeleton key={index} />
                ))}
          </div>
        )}
      </section>

      <section className="poets-band" aria-labelledby="home-poets-heading">
        <div className="poets-band-head">
          <div>
            <p className="poets-band-eyebrow">与诗人相逢</p>
            <h2 id="home-poets-heading" className="poets-band-title">
              隔千年，与他们对坐
            </h2>
            <p className="poets-band-desc">读其诗，亦如见其人。</p>
          </div>
          <Link className="text-link band-link" to="/poets">
            结识全部诗人
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        {poetsQuery.error && !poetsQuery.data ? (
          <div className="band-state" role="alert">
            <span>诗人小传暂时未能展开。</span>
            <button type="button" className="band-retry" onClick={poetsQuery.reload}>
              再试一次
            </button>
          </div>
        ) : (
          <div
            className="home-poets-grid"
            aria-busy={poetsQuery.loading && !poetsQuery.data}
          >
            {featuredPoets.length > 0
              ? featuredPoets.map((poet) => (
                  <HomePoetCard key={poet.id} poet={poet} />
                ))
              : Array.from({ length: 4 }, (_, index) => (
                  <HomePoetSkeleton key={index} />
                ))}
          </div>
        )}
      </section>
    </div>
  );
}

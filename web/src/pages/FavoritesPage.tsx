import { ArrowRight, Bookmark } from "lucide-react";
import { Link } from "react-router-dom";
import { PoemCard } from "../components/PoemCard";
import { PoemCardSkeleton } from "../components/Skeletons";
import { InlineError, StatePanel } from "../components/StatePanel";
import { useFavorites } from "../state/FavoritesContext";

export function FavoritesPage() {
  const { items, loading, error, refresh, ready } = useFavorites();
  const showSkeleton = loading && !ready;
  const showError = Boolean(error) && items.length === 0 && !loading;

  return (
    <div className="page-container favorites-page">
      <header className="page-hero favorites-hero">
        <span className="page-hero-watermark" aria-hidden="true">
          笺
        </span>
        <div className="page-hero-copy">
          <p className="page-hero-eyebrow">我 的 诗 笺</p>
          <h1>把心动的句子，留在这一页</h1>
          <p className="page-hero-desc">
            收藏不为占有，只为在某个时刻，还能与它重逢。这里的诗篇，安静地等你回来。
          </p>
        </div>
        <div className="favorites-hero-card" aria-hidden="true">
          <span className="favorites-paper favorites-paper-back" />
          <span className="favorites-paper favorites-paper-mid" />
          <span className="favorites-paper favorites-paper-front">
            <Bookmark size={26} strokeWidth={1.3} />
            <span>一页诗</span>
          </span>
        </div>
      </header>

      {!showSkeleton && items.length > 0 ? (
        <div className="favorites-summary">
          <p>
            已收录 <strong>{items.length}</strong> 首诗
          </p>
          <span>收藏保存在当前浏览器专属的诗笺中，无需登录。</span>
        </div>
      ) : null}

      {error ? (
        <div className="favorites-error-wrap">
          <InlineError
            message={
              items.length > 0
                ? `收藏同步有些延迟：${error}`
                : `收藏暂时没有取回来：${error}`
            }
            onRetry={() => void refresh()}
            actionLabel="重新读取"
          />
        </div>
      ) : null}

      {showSkeleton ? (
        <div className="poem-grid" aria-busy="true" aria-label="正在整理你的诗笺">
          {Array.from({ length: 3 }, (_, index) => (
            <PoemCardSkeleton key={index} />
          ))}
        </div>
      ) : showError ? (
        <StatePanel
          glyph="笺"
          title="私人诗笺暂时没有打开"
          description={error ?? "请确认诗笺服务正在运行。"}
          actionLabel="重新读取"
          onAction={() => void refresh()}
          tone="error"
        />
      ) : items.length === 0 ? (
        <div className="empty-favorites">
          <div className="empty-favorites-art" aria-hidden="true">
            <span className="empty-paper empty-paper-back" />
            <span className="empty-paper empty-paper-front">
              <span className="empty-glyph">待拾</span>
              <span className="empty-seal">诗笺</span>
            </span>
            <span className="empty-branch empty-branch-one" />
            <span className="empty-branch empty-branch-two" />
          </div>
          <div className="empty-favorites-copy">
            <p className="section-eyebrow">此页尚白</p>
            <h2>还没有拾起一片诗意</h2>
            <p>
              读到心动的句子时，轻轻点一下书签。它会留在这里，等你在某个安静的午后重新翻开。
            </p>
            <Link className="btn btn-primary btn-lg" to="/library">
              去诗海拾句
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="poem-grid" aria-label="我已收藏的诗篇">
          {items.map((item, index) => (
            <PoemCard key={item.id} poem={item} index={index} />
          ))}
        </div>
      )}
    </div>
  );
}

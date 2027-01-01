import { ArrowLeft, Library } from "lucide-react";
import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="page-container not-found-page">
      <div className="not-found-inner">
        <span className="not-found-glyph" aria-hidden="true">
          迷
        </span>
        <p className="section-eyebrow">四百零四 · 误入歧路</p>
        <h1>这条小径，没有通向一首诗</h1>
        <p className="not-found-desc">
          页面似乎走失了。不妨回到诗库，换一条路，也许会遇到另一句喜欢的诗。
        </p>
        <div className="not-found-actions">
          <Link className="btn btn-primary btn-lg" to="/library">
            <Library size={17} aria-hidden="true" />
            回到诗库
          </Link>
          <Link className="btn btn-ghost" to="/">
            <ArrowLeft size={16} aria-hidden="true" />
            回到首页
          </Link>
        </div>
      </div>
    </div>
  );
}

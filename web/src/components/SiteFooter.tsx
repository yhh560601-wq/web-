import { Link } from "react-router-dom";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-brand">
          <span className="seal footer-seal" aria-hidden="true">
            诗
          </span>
          <div>
            <p className="footer-name">诗笺</p>
            <p className="footer-motto">以诗为笺，寄意千年。</p>
          </div>
        </div>
        <nav className="footer-nav" aria-label="页脚导航">
          <Link to="/">首页</Link>
          <Link to="/library">诗库</Link>
          <Link to="/poets">诗人</Link>
          <Link to="/favorites">我的诗笺</Link>
        </nav>
        <p className="footer-meta">古典诗词 · 公开领域文本 · 仅作阅读与欣赏</p>
      </div>
    </footer>
  );
}

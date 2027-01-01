import { Link } from "react-router-dom";
import { getSeasonLabel } from "../lib/format";
import { SearchBox } from "./SearchBox";
import { ThemeToggle } from "./ThemeToggle";

export function TopBar() {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link to="/" className="mobile-brand" aria-label="诗笺 · 返回首页">
          <span className="seal" aria-hidden="true">
            诗
          </span>
          <span>诗笺</span>
        </Link>
        <div className="topbar-context">
          <p className="topbar-season">{getSeasonLabel()}</p>
          <p className="topbar-note">在千年诗句里，遇见此刻的自己</p>
        </div>
        <SearchBox />
        <ThemeToggle />
      </div>
    </header>
  );
}

import {
  Bookmark,
  Home,
  Library,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useFavorites } from "../state/FavoritesContext";

interface PrimaryNavItem {
  to: string;
  label: string;
  mobileLabel: string;
  icon: LucideIcon;
  end: boolean;
  showCount?: boolean;
}

export const primaryNav: readonly PrimaryNavItem[] = [
  { to: "/", label: "首页", mobileLabel: "首页", icon: Home, end: true },
  { to: "/library", label: "诗库", mobileLabel: "诗库", icon: Library, end: false },
  { to: "/poets", label: "诗人", mobileLabel: "诗人", icon: UsersRound, end: false },
  {
    to: "/favorites",
    label: "我的诗笺",
    mobileLabel: "诗笺",
    icon: Bookmark,
    end: false,
    showCount: true,
  },
];

export function SideRail() {
  const { items } = useFavorites();
  return (
    <aside className="side-rail" aria-label="主导航">
      <NavLink to="/" className="rail-brand" aria-label="诗笺 · 返回首页">
        <span className="seal" aria-hidden="true">
          诗
        </span>
        <span className="rail-word" aria-hidden="true">
          诗笺
        </span>
      </NavLink>

      <nav className="rail-nav" aria-label="页面导航">
        {primaryNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `rail-link${isActive ? " is-active" : ""}`
              }
              aria-label={
                item.showCount && items.length > 0
                  ? `${item.label}，已收藏 ${items.length} 首`
                  : item.label
              }
            >
              <span className="rail-icon-wrap">
                <Icon size={21} strokeWidth={1.65} aria-hidden="true" />
                {"showCount" in item && item.showCount && items.length > 0 ? (
                  <span className="rail-badge" aria-hidden="true">
                    {items.length > 99 ? "99+" : items.length}
                  </span>
                ) : null}
              </span>
              <span className="rail-link-label">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="rail-foot">
        <span className="rail-quote" aria-hidden="true">
          <span>闲读</span>
          <span>一卷诗</span>
        </span>
      </div>
    </aside>
  );
}

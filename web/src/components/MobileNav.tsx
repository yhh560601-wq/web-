import { NavLink } from "react-router-dom";
import { useFavorites } from "../state/FavoritesContext";
import { primaryNav } from "./SideRail";

export function MobileNav() {
  const { items } = useFavorites();
  return (
    <nav className="mobile-nav" aria-label="移动端主导航">
      {primaryNav.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `mobile-link${isActive ? " is-active" : ""}`
            }
            aria-label={
              item.showCount && items.length > 0
                ? `${item.label}，已收藏 ${items.length} 首`
                : item.label
            }
          >
            <span className="mobile-icon-wrap">
              <Icon size={20} strokeWidth={1.7} aria-hidden="true" />
              {"showCount" in item && item.showCount && items.length > 0 ? (
                <span className="mobile-badge" aria-hidden="true">
                  {items.length > 9 ? "9+" : items.length}
                </span>
              ) : null}
            </span>
            <span>{item.mobileLabel}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

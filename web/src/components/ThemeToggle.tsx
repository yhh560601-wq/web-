import { Moon, Sun } from "lucide-react";
import { useTheme } from "../state/ThemeContext";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const label = isDark ? "切换至日间纸色" : "切换至夜读模式";
  return (
    <button
      type="button"
      className="icon-btn theme-toggle"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
    >
      {isDark ? (
        <Sun size={18} strokeWidth={1.7} aria-hidden="true" />
      ) : (
        <Moon size={18} strokeWidth={1.7} aria-hidden="true" />
      )}
    </button>
  );
}

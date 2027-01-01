import type { Poem, PoemSummary } from "@shared/types";

export function cn(
  ...parts: Array<string | false | null | undefined>
): string {
  return parts.filter(Boolean).join(" ");
}

export function formatDateLabel(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);
  if (!year || !month || !day) return dateString;
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekdays = [
    "星期日",
    "星期一",
    "星期二",
    "星期三",
    "星期四",
    "星期五",
    "星期六",
  ];
  return `${month}月${day}日 · ${weekdays[date.getUTCDay()]}`;
}

export function formatFullDate(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);
  if (!year || !month || !day) return dateString;
  return `${year}年${month}月${day}日`;
}

export function getSeasonLabel(now = new Date()): string {
  const month = now.getMonth() + 1;
  if (month === 12 || month <= 2) return "岁暮 · 围炉读诗";
  if (month <= 5) return "春和 · 花下读诗";
  if (month <= 8) return "夏长 · 听雨读诗";
  return "秋深 · 对月读诗";
}

/**
 * 把一句诗按标点拆成若干列，供首页竖排题诗使用。
 * “明月松间照，清泉石上流。” → [“明月松间照，”, “清泉石上流。”]
 */
export function splitVerseColumns(verse: string): string[] {
  const matches = verse.match(/[^，。？！；]+[，。？！；]?/g);
  if (!matches) return [verse];
  return matches.map((part) => part.trim()).filter(Boolean);
}

const themeLabels: Record<string, string> = {
  思乡: "思乡怀人",
};

export function themeLabel(themeId: string): string {
  return themeLabels[themeId] ?? themeId;
}

export function toPoemSummary(poem: Poem): PoemSummary {
  const { lines, translation, notes, appreciation, ...rest } = poem;
  void translation;
  void notes;
  void appreciation;
  return {
    ...rest,
    excerpt: lines.slice(0, 4),
    lineCount: lines.length,
  };
}

export function hashString(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 继续尝试传统复制方式。
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.left = "-1000px";
    document.body.appendChild(area);
    area.select();
    const succeeded = document.execCommand("copy");
    document.body.removeChild(area);
    return succeeded;
  } catch {
    return false;
  }
}

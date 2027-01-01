import type {
  DailyResponse,
  DynastySummary,
  MetaResponse,
  Poem,
  PoemDetailResponse,
  PoemListResponse,
  PoemSummary,
  Poet,
  PoetDetailResponse,
  PoetListResponse,
  PoetSummary,
  SuggestionsResponse,
  ThemeDefinition,
  ThemeSummary,
} from "../../../shared/types.js";
import { poets as poetData } from "../data/poets.js";
import {
  assertPoemDataValid,
  poems as poemData,
} from "../data/poems/index.js";
import {
  extraPoems,
  extraPoets,
} from "../data/extra/corpus.generated.js";
import {
  dynastyOrder,
  hotTerms,
  themeCatalog as themeData,
} from "../data/themes.js";

export interface PoemQuery {
  q?: string;
  dynasty?: string;
  theme?: string;
  poet?: string;
  featured?: boolean;
  page?: number;
  limit?: number;
}

export interface PoetQuery {
  featured?: boolean;
  limit?: number;
  page?: number;
  q?: string;
}

const normalize = (value: string): string =>
  value.normalize("NFKC").toLowerCase().replace(/\s+/g, "");

export function isValidDateString(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2100) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function todayInShanghai(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const pick = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${pick("year")}-${pick("month")}-${pick("day")}`;
}

function dateHash(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export class PoetryRepository {
  readonly poems: Poem[];
  readonly poets: Poet[];
  readonly themes: ThemeDefinition[];
  private readonly poemById: Map<string, Poem>;
  private readonly poetById: Map<string, Poet>;
  private readonly themeIds: Set<string>;
  private readonly dailyPoems: Poem[];
  private readonly searchTexts: Map<string, string>;

  constructor(
    poems: Poem[] = [...poemData, ...extraPoems],
    poets: Poet[] = [...poetData, ...extraPoets],
    themes: ThemeDefinition[] = themeData,
  ) {
    this.poems = poems;
    this.poets = poets;
    this.themes = themes;
    this.poemById = new Map(poems.map((poem) => [poem.id, poem]));
    this.poetById = new Map(poets.map((poet) => [poet.id, poet]));
    this.themeIds = new Set(themes.map((theme) => theme.id));
    this.dailyPoems = poems.filter((poem) => poem.daily);
    this.validate();
    this.searchTexts = new Map(
      poems.map((poem) => [poem.id, this.buildSearchableText(poem)]),
    );
  }

  private validate(): void {
    assertPoemDataValid();
    if (this.poemById.size !== this.poems.length) {
      throw new Error("诗词 ID 必须唯一。");
    }
    if (this.poetById.size !== this.poets.length) {
      throw new Error("诗人 ID 必须唯一。");
    }
    if (this.themeIds.size !== this.themes.length) {
      throw new Error("主题 ID 必须唯一。");
    }
    for (const poem of this.poems) {
      const poet = this.poetById.get(poem.authorId);
      if (!poet) throw new Error(`《${poem.title}》的作者不存在：${poem.authorId}`);
      if (poet.name !== poem.author) {
        throw new Error(`《${poem.title}》作者名与诗人资料不一致。`);
      }
      for (const theme of poem.themes) {
        if (!this.themeIds.has(theme)) {
          throw new Error(`《${poem.title}》使用了未登记的主题：${theme}`);
        }
      }
      if (poem.lines.length === 0) throw new Error(`《${poem.title}》正文为空。`);
      if (!poem.famousLine) {
        throw new Error(`《${poem.title}》缺少名句。`);
      }
      if (poem.daily && (!poem.scene || !poem.blurb)) {
        throw new Error(`每日一诗《${poem.title}》缺少配图场景或推荐语。`);
      }
    }
    if (this.dailyPoems.length === 0) {
      throw new Error("每日一诗候选列表不能为空。");
    }
  }

  toSummary(poem: Poem): PoemSummary {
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

  private buildSearchableText(poem: Poem): string {
    return normalize(
      [
        poem.title,
        poem.author,
        poem.dynasty,
        poem.genre,
        poem.themes.join(" "),
        poem.lines.join(" "),
        poem.famousLine,
        poem.blurb ?? "",
        poem.preface ?? "",
        (poem.translation ?? []).join(" "),
        (poem.notes ?? [])
          .map((note) => `${note.term} ${note.meaning}`)
          .join(" "),
        (poem.appreciation ?? []).join(" "),
      ].join(" "),
    );
  }

  private searchableText(poem: Poem): string {
    return this.searchTexts.get(poem.id) ?? this.buildSearchableText(poem);
  }

  listPoems(query: PoemQuery = {}): PoemListResponse {
    const page = Math.max(1, Math.trunc(query.page ?? 1));
    const limit = Math.min(50, Math.max(1, Math.trunc(query.limit ?? 12)));
    const keyword = normalize(query.q ?? "");
    const dynasty = query.dynasty?.trim();
    const theme = query.theme?.trim();
    const poet = query.poet?.trim();

    const filtered = this.poems.filter((poem) => {
      if (dynasty && poem.dynasty !== dynasty) return false;
      if (theme && !poem.themes.includes(theme)) return false;
      if (poet && poem.authorId !== poet) return false;
      if (typeof query.featured === "boolean" && poem.featured !== query.featured) {
        return false;
      }
      if (keyword && !this.searchableText(poem).includes(keyword)) return false;
      return true;
    });

    const total = filtered.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const items = filtered
      .slice(start, start + limit)
      .map((poem) => this.toSummary(poem));

    return {
      items,
      total,
      page,
      limit,
      totalPages,
      hasMore: page < totalPages,
    };
  }

  getPoem(id: string): PoemDetailResponse | undefined {
    const poem = this.poemById.get(id);
    return poem ? { poem } : undefined;
  }

  private toPoetSummary(poet: Poet): PoetSummary {
    const poetPoems = this.poems.filter((poem) => poem.authorId === poet.id);
    return {
      ...poet,
      poemCount: poetPoems.length,
      famousLine: poet.quote,
    };
  }

  listPoets(query: PoetQuery = {}): PoetListResponse {
    let filtered =
      typeof query.featured === "boolean"
        ? this.poets.filter((poet) => poet.featured === query.featured)
        : this.poets;
    const keyword = normalize(query.q ?? "");
    if (keyword) {
      filtered = filtered.filter((poet) =>
        normalize(
          [poet.name, poet.dynasty, poet.title ?? "", poet.bio, poet.quote].join(" "),
        ).includes(keyword),
      );
    }
    const page = Math.max(1, Math.trunc(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Math.trunc(query.limit ?? 24)));
    const total = filtered.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const start = (page - 1) * limit;
    return {
      items: filtered
        .slice(start, start + limit)
        .map((poet) => this.toPoetSummary(poet)),
      total,
      all: this.poets.length,
      page,
      limit,
      totalPages,
      hasMore: page < totalPages,
    };
  }

  getPoet(id: string): PoetDetailResponse | undefined {
    const poet = this.poetById.get(id);
    if (!poet) return undefined;
    return {
      poet: this.toPoetSummary(poet),
      poems: this.poems
        .filter((poem) => poem.authorId === poet.id)
        .map((poem) => this.toSummary(poem)),
    };
  }

  getMeta(): MetaResponse {
    const dynastyCounts = new Map<string, number>();
    for (const poem of this.poems) {
      dynastyCounts.set(poem.dynasty, (dynastyCounts.get(poem.dynasty) ?? 0) + 1);
    }
    const dynasties: DynastySummary[] = dynastyOrder
      .filter((name) => dynastyCounts.has(name))
      .map((name) => ({ name, count: dynastyCounts.get(name) ?? 0 }));

    const themes: ThemeSummary[] = this.themes.map((theme) => ({
      ...theme,
      count: this.poems.filter((poem) => poem.themes.includes(theme.id)).length,
    }));

    return {
      stats: {
        poems: this.poems.length,
        poets: this.poets.length,
        dynasties: dynasties.length,
        themes: this.themes.length,
        daily: this.dailyPoems.length,
        annotated: this.poems.filter(
          (poem) =>
            (poem.translation?.length ?? 0) +
              (poem.notes?.length ?? 0) +
              (poem.appreciation?.length ?? 0) >
            0,
        ).length,
      },
      dynasties,
      themes,
      hotTerms,
    };
  }

  getSuggestions(rawQuery: string, limit = 6): SuggestionsResponse {
    const query = rawQuery.trim();
    const normalizedQuery = normalize(query);
    if (!normalizedQuery) {
      return { query, poems: [], poets: [] };
    }
    const max = Math.min(8, Math.max(1, Math.trunc(limit)));

    const scoredPoems = this.poems
      .map((poem) => {
        const title = normalize(poem.title);
        const author = normalize(poem.author);
        const famous = normalize(poem.famousLine);
        let score = -1;
        if (title === normalizedQuery) score = 0;
        else if (title.startsWith(normalizedQuery)) score = 1;
        else if (title.includes(normalizedQuery)) score = 2;
        else if (author === normalizedQuery) score = 3;
        else if (author.includes(normalizedQuery)) score = 4;
        else if (famous.includes(normalizedQuery)) score = 5;
        else if (this.searchableText(poem).includes(normalizedQuery)) score = 6;
        return { poem, score };
      })
      .filter((entry) => entry.score >= 0)
      .sort((left, right) => left.score - right.score);

    const matchedPoets = this.poets
      .filter((poet) => {
        const name = normalize(poet.name);
        return (
          name.includes(normalizedQuery) ||
          normalize(poet.title ?? "").includes(normalizedQuery)
        );
      })
      .slice(0, 4);

    return {
      query,
      poems: scoredPoems.slice(0, max).map(({ poem }) => ({
        id: poem.id,
        title: poem.title,
        author: poem.author,
        dynasty: poem.dynasty,
        famousLine: poem.famousLine,
      })),
      poets: matchedPoets.map((poet) => ({
        id: poet.id,
        name: poet.name,
        dynasty: poet.dynasty,
        ...(poet.title ? { title: poet.title } : {}),
      })),
    };
  }

  getDaily(date: string, offset = 0): DailyResponse {
    if (!isValidDateString(date)) {
      throw new RangeError("日期格式应为 YYYY-MM-DD，且必须是真实存在的日期。");
    }
    const total = this.dailyPoems.length;
    const baseIndex = dateHash(date) % total;
    const index = (((baseIndex + Math.trunc(offset)) % total) + total) % total;
    const poem = this.dailyPoems[index];
    if (!poem) {
      throw new Error("无法选取每日一诗。");
    }
    return {
      date,
      index,
      total,
      poem: this.toSummary(poem),
    };
  }
}

export function createRepository(): PoetryRepository {
  return new PoetryRepository();
}

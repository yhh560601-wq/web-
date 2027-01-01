export type Scene = "mountain" | "water" | "frontier";

export interface PoemNote {
  term: string;
  meaning: string;
}

export interface ThemeDefinition {
  id: string;
  label: string;
  description: string;
  icon: string;
  featured: boolean;
}

export interface ThemeSummary extends ThemeDefinition {
  count: number;
}

export interface DynastySummary {
  name: string;
  count: number;
}

export interface Poet {
  id: string;
  name: string;
  dynasty: string;
  /** 例如“诗仙”“易安居士”，可为空 */
  title?: string;
  bio: string;
  quote: string;
  featured: boolean;
}

export interface Poem {
  id: string;
  title: string;
  author: string;
  authorId: string;
  dynasty: string;
  genre: string;
  themes: string[];
  lines: string[];
  preface?: string;
  source?: string;
  /** 以下三项为精编诗篇的阅读辅助；扩展诗库中的原文篇目可能没有译文 / 赏析。 */
  translation?: string[];
  notes?: PoemNote[];
  appreciation?: string[];
  /** 名句，带标点 */
  famousLine: string;
  /** 编辑推荐语，一句话；扩展诗库中的原文篇目可省略 */
  blurb?: string;
  /** 首页主视觉使用的诗句，默认取 famousLine */
  heroVerse?: string;
  featured: boolean;
  daily: boolean;
  scene?: Scene;
}

export type PoemSummary = Omit<
  Poem,
  "lines" | "translation" | "notes" | "appreciation"
> & {
  excerpt: string[];
  lineCount: number;
};

export interface PoemDetailResponse {
  poem: Poem;
}

export interface PoemListResponse {
  items: PoemSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PoetSummary extends Poet {
  poemCount: number;
  famousLine: string;
}

export interface PoetListResponse {
  items: PoetSummary[];
  total: number;
  all: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PoetDetailResponse {
  poet: PoetSummary;
  poems: PoemSummary[];
}

export interface DailyResponse {
  date: string;
  index: number;
  total: number;
  poem: PoemSummary;
}

export interface SuggestionPoem {
  id: string;
  title: string;
  author: string;
  dynasty: string;
  famousLine: string;
}

export interface SuggestionPoet {
  id: string;
  name: string;
  dynasty: string;
  title?: string;
}

export interface SuggestionsResponse {
  query: string;
  poems: SuggestionPoem[];
  poets: SuggestionPoet[];
}

export interface MetaResponse {
  stats: {
    poems: number;
    poets: number;
    dynasties: number;
    themes: number;
    daily: number;
    annotated: number;
  };
  dynasties: DynastySummary[];
  themes: ThemeSummary[];
  hotTerms: string[];
}

export interface FavoritePoem extends PoemSummary {
  savedAt: string;
}

export interface FavoritesResponse {
  items: FavoritePoem[];
  total: number;
}

export interface FavoriteMutationResponse {
  poemId: string;
  favorite: boolean;
  savedAt?: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
  };
}

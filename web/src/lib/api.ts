import type {
  DailyResponse,
  FavoriteMutationResponse,
  FavoritesResponse,
  MetaResponse,
  PoemDetailResponse,
  PoemListResponse,
  PoetDetailResponse,
  PoetListResponse,
  SuggestionsResponse,
} from "@shared/types";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, code = "REQUEST_FAILED", status = 0) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

export interface PoemListParams {
  q?: string;
  dynasty?: string;
  theme?: string;
  poet?: string;
  featured?: boolean;
  page?: number;
  limit?: number;
}

export interface DailyParams {
  date?: string;
  offset?: number;
}

export interface PoetListParams {
  featured?: boolean;
  q?: string;
  page?: number;
  limit?: number;
}

type QueryValue = string | number | boolean | undefined | null;

function buildQuery(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const serialized = search.toString();
  return serialized ? `?${serialized}` : "";
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  signal?: AbortSignal,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers ?? {}),
      },
      signal: signal ?? options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError("连接不上诗笺服务，请确认后端已经启动。", "NETWORK_ERROR");
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const body = payload as
      | { error?: { code?: string; message?: string } }
      | null;
    throw new ApiError(
      body?.error?.message ?? "请求没有成功，请稍后重试。",
      body?.error?.code ?? "REQUEST_FAILED",
      response.status,
    );
  }
  return payload as T;
}

function deviceHeaders(deviceId: string): HeadersInit {
  return { "X-Device-Id": deviceId };
}

export const api = {
  getMeta(signal?: AbortSignal): Promise<MetaResponse> {
    return request<MetaResponse>("/meta", {}, signal);
  },

  getPoems(
    params: PoemListParams = {},
    signal?: AbortSignal,
  ): Promise<PoemListResponse> {
    return request<PoemListResponse>(
      `/poems${buildQuery({ ...params })}`,
      {},
      signal,
    );
  },

  getPoem(id: string, signal?: AbortSignal): Promise<PoemDetailResponse> {
    return request<PoemDetailResponse>(
      `/poems/${encodeURIComponent(id)}`,
      {},
      signal,
    );
  },

  getPoets(
    params: PoetListParams = {},
    signal?: AbortSignal,
  ): Promise<PoetListResponse> {
    return request<PoetListResponse>(
      `/poets${buildQuery({ ...params })}`,
      {},
      signal,
    );
  },

  getPoet(id: string, signal?: AbortSignal): Promise<PoetDetailResponse> {
    return request<PoetDetailResponse>(
      `/poets/${encodeURIComponent(id)}`,
      {},
      signal,
    );
  },

  getDaily(
    params: DailyParams = {},
    signal?: AbortSignal,
  ): Promise<DailyResponse> {
    return request<DailyResponse>(
      `/daily${buildQuery({ ...params })}`,
      {},
      signal,
    );
  },

  getSuggestions(q: string, signal?: AbortSignal): Promise<SuggestionsResponse> {
    return request<SuggestionsResponse>(
      `/search/suggestions${buildQuery({ q, limit: 6 })}`,
      {},
      signal,
    );
  },

  getFavorites(deviceId: string, signal?: AbortSignal): Promise<FavoritesResponse> {
    return request<FavoritesResponse>(
      "/favorites",
      { headers: deviceHeaders(deviceId) },
      signal,
    );
  },

  addFavorite(
    deviceId: string,
    poemId: string,
  ): Promise<FavoriteMutationResponse> {
    return request<FavoriteMutationResponse>(
      `/favorites/${encodeURIComponent(poemId)}`,
      { method: "PUT", headers: deviceHeaders(deviceId) },
    );
  },

  removeFavorite(
    deviceId: string,
    poemId: string,
  ): Promise<FavoriteMutationResponse> {
    return request<FavoriteMutationResponse>(
      `/favorites/${encodeURIComponent(poemId)}`,
      { method: "DELETE", headers: deviceHeaders(deviceId) },
    );
  },
};

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "发生了意外，请稍后再试。";
}

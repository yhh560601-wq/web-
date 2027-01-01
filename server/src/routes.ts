import type { FastifyInstance, FastifyRequest } from "fastify";
import type {
  ApiErrorBody,
  FavoriteMutationResponse,
  FavoritesResponse,
  MetaResponse,
  PoemDetailResponse,
  PoemListResponse,
  PoetDetailResponse,
  PoetListResponse,
  SuggestionsResponse,
} from "../../shared/types.js";
import type { FavoritesStore } from "./lib/favorites-store.js";
import { HttpError } from "./lib/http-error.js";
import {
  isValidDateString,
  todayInShanghai,
  type PoemQuery,
  type PoetQuery,
  type PoetryRepository,
} from "./lib/poetry-repository.js";

interface IdParams {
  id: string;
}

interface FavoriteParams {
  poemId: string;
}

interface DailyQuery {
  date?: string;
  offset?: number;
}

interface SuggestionQuery {
  q: string;
  limit?: number;
}

const idParamsSchema = {
  type: "object",
  required: ["id"],
  additionalProperties: false,
  properties: {
    id: { type: "string", minLength: 1, maxLength: 100 },
  },
} as const;

const favoriteParamsSchema = {
  type: "object",
  required: ["poemId"],
  additionalProperties: false,
  properties: {
    poemId: { type: "string", minLength: 1, maxLength: 100 },
  },
} as const;

const poemListQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    q: { type: "string", maxLength: 80 },
    dynasty: { type: "string", maxLength: 20 },
    theme: { type: "string", maxLength: 20 },
    poet: { type: "string", maxLength: 80 },
    featured: { type: "boolean" },
    page: { type: "integer", minimum: 1, maximum: 100000, default: 1 },
    limit: { type: "integer", minimum: 1, maximum: 50, default: 12 },
  },
} as const;

const poetListQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    featured: { type: "boolean" },
    q: { type: "string", maxLength: 80 },
    page: { type: "integer", minimum: 1, maximum: 1000, default: 1 },
    limit: { type: "integer", minimum: 1, maximum: 100, default: 24 },
  },
} as const;

const dailyQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    date: { type: "string", maxLength: 10 },
    offset: { type: "integer", minimum: -1000, maximum: 1000, default: 0 },
  },
} as const;

const suggestionsQuerySchema = {
  type: "object",
  required: ["q"],
  additionalProperties: false,
  properties: {
    q: { type: "string", minLength: 1, maxLength: 80 },
    limit: { type: "integer", minimum: 1, maximum: 8, default: 6 },
  },
} as const;

const DEVICE_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

function readDeviceId(request: FastifyRequest): string {
  const raw = request.headers["x-device-id"];
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== "string" || !DEVICE_ID_PATTERN.test(value)) {
    throw new HttpError(
      400,
      "INVALID_DEVICE_ID",
      "缺少有效的 X-Device-Id 请求头。收藏功能需要浏览器提供的设备标识。",
    );
  }
  return value;
}

export function registerApiRoutes(
  app: FastifyInstance,
  repository: PoetryRepository,
  favorites: FavoritesStore,
): void {
  app.get("/health", async () => ({
    status: "ok",
    service: "shijian-api",
    timestamp: new Date().toISOString(),
  }));

  app.get("/meta", async (): Promise<MetaResponse> => repository.getMeta());

  app.get<{ Querystring: PoemQuery }>(
    "/poems",
    { schema: { querystring: poemListQuerySchema } },
    async (request): Promise<PoemListResponse> => repository.listPoems(request.query),
  );

  app.get<{ Params: IdParams }>(
    "/poems/:id",
    { schema: { params: idParamsSchema } },
    async (request): Promise<PoemDetailResponse> => {
      const result = repository.getPoem(request.params.id);
      if (!result) {
        throw new HttpError(404, "POEM_NOT_FOUND", "诗库中没有找到这首诗。");
      }
      return result;
    },
  );

  app.get<{ Querystring: PoetQuery }>(
    "/poets",
    { schema: { querystring: poetListQuerySchema } },
    async (request): Promise<PoetListResponse> => repository.listPoets(request.query),
  );

  app.get<{ Params: IdParams }>(
    "/poets/:id",
    { schema: { params: idParamsSchema } },
    async (request): Promise<PoetDetailResponse> => {
      const result = repository.getPoet(request.params.id);
      if (!result) {
        throw new HttpError(404, "POET_NOT_FOUND", "没有找到这位诗人的资料。");
      }
      return result;
    },
  );

  app.get<{ Querystring: DailyQuery }>(
    "/daily",
    { schema: { querystring: dailyQuerySchema } },
    async (request) => {
      const date = request.query.date ?? todayInShanghai();
      if (!isValidDateString(date)) {
        throw new HttpError(
          400,
          "INVALID_DATE",
          "日期参数应为 YYYY-MM-DD 格式的真实日期。",
        );
      }
      return repository.getDaily(date, request.query.offset ?? 0);
    },
  );

  app.get<{ Querystring: SuggestionQuery }>(
    "/search/suggestions",
    { schema: { querystring: suggestionsQuerySchema } },
    async (request): Promise<SuggestionsResponse> =>
      repository.getSuggestions(request.query.q, request.query.limit ?? 6),
  );

  app.get("/favorites", async (request): Promise<FavoritesResponse> => {
    const deviceId = readDeviceId(request);
    const records = await favorites.list(deviceId);
    const items = records.flatMap((record) => {
      const result = repository.getPoem(record.poemId);
      if (!result) return [];
      return [{ ...repository.toSummary(result.poem), savedAt: record.savedAt }];
    });
    return { items, total: items.length };
  });

  app.put<{ Params: FavoriteParams }>(
    "/favorites/:poemId",
    { schema: { params: favoriteParamsSchema } },
    async (request, reply): Promise<FavoriteMutationResponse> => {
      const deviceId = readDeviceId(request);
      const { poemId } = request.params;
      if (!repository.getPoem(poemId)) {
        throw new HttpError(404, "POEM_NOT_FOUND", "诗库中没有找到这首诗。");
      }
      const result = await favorites.add(deviceId, poemId);
      void reply.code(result.created ? 201 : 200);
      return { poemId, favorite: true, savedAt: result.savedAt };
    },
  );

  app.delete<{ Params: FavoriteParams }>(
    "/favorites/:poemId",
    { schema: { params: favoriteParamsSchema } },
    async (request): Promise<FavoriteMutationResponse> => {
      const deviceId = readDeviceId(request);
      const { poemId } = request.params;
      if (!repository.getPoem(poemId)) {
        throw new HttpError(404, "POEM_NOT_FOUND", "诗库中没有找到这首诗。");
      }
      await favorites.remove(deviceId, poemId);
      return { poemId, favorite: false };
    },
  );
}

export function apiNotFoundBody(): ApiErrorBody {
  return {
    error: {
      code: "API_NOT_FOUND",
      message: "请求的接口不存在。",
    },
  };
}

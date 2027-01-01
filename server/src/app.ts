import { existsSync } from "node:fs";
import { resolve } from "node:path";
import fastifyStatic from "@fastify/static";
import Fastify, {
  type FastifyError,
  type FastifyInstance,
  type FastifyServerOptions,
} from "fastify";
import type { ApiErrorBody } from "../../shared/types.js";
import { FavoritesStore } from "./lib/favorites-store.js";
import { HttpError } from "./lib/http-error.js";
import {
  createRepository,
  type PoetryRepository,
} from "./lib/poetry-repository.js";
import { apiNotFoundBody, registerApiRoutes } from "./routes.js";

export interface BuildAppOptions {
  logger?: FastifyServerOptions["logger"];
  favoritesFile?: string;
  favoritesStore?: FavoritesStore;
  repository?: PoetryRepository;
  /** 构建后的前端目录；设为 false 时只提供 API。 */
  webDistPath?: string | false;
}

function errorBody(code: string, message: string): ApiErrorBody {
  return { error: { code, message } };
}

export async function buildApp(
  options: BuildAppOptions = {},
): Promise<FastifyInstance> {
  const app = Fastify({
    logger: options.logger ?? false,
  });

  const repository = options.repository ?? createRepository();
  const favoritesFile =
    options.favoritesFile ??
    resolve(
      process.cwd(),
      process.env.FAVORITES_FILE ?? "data/favorites.json",
    );
  const favorites = options.favoritesStore ?? new FavoritesStore(favoritesFile);
  await favorites.init();

  app.addHook("onSend", async (_request, reply, payload) => {
    reply.header("X-Content-Type-Options", "nosniff");
    reply.header("X-Frame-Options", "SAMEORIGIN");
    reply.header("Referrer-Policy", "strict-origin-when-cross-origin");
    return payload;
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof HttpError) {
      return reply
        .code(error.statusCode)
        .send(errorBody(error.code, error.message));
    }
    const fastifyError = error as FastifyError;
    if (fastifyError.validation) {
      return reply
        .code(400)
        .send(errorBody("VALIDATION_ERROR", "请求参数不正确，请检查后重试。"));
    }
    const status =
      typeof fastifyError.statusCode === "number" ? fastifyError.statusCode : 500;
    if (status >= 500) {
      request.log.error({ err: error }, "请求处理失败");
      return reply
        .code(500)
        .send(errorBody("INTERNAL_ERROR", "服务器暂时无法处理请求，请稍后再试。"));
    }
    return reply
      .code(status)
      .send(errorBody("BAD_REQUEST", "请求无法处理，请检查后重试。"));
  });

  await app.register(
    async (api) => {
      api.setNotFoundHandler((_request, reply) => {
        void reply.code(404).send(apiNotFoundBody());
      });
      registerApiRoutes(api, repository, favorites);
    },
    { prefix: "/api" },
  );

  if (options.webDistPath) {
    const webRoot = resolve(options.webDistPath);
    if (!existsSync(resolve(webRoot, "index.html"))) {
      throw new Error(
        `未找到前端构建产物 ${resolve(webRoot, "index.html")}，请先运行 pnpm build。`,
      );
    }
    await app.register(fastifyStatic, {
      root: webRoot,
      prefix: "/",
      wildcard: false,
      cacheControl: false,
    });

    app.setNotFoundHandler((request, reply) => {
      if (request.url === "/api" || request.url.startsWith("/api/")) {
        return reply.code(404).send(apiNotFoundBody());
      }
      const acceptsHtml = (request.headers.accept ?? "").includes("text/html");
      if (request.method === "GET" && acceptsHtml) {
        return reply
          .type("text/html; charset=utf-8")
          .sendFile("index.html");
      }
      return reply
        .code(404)
        .send(errorBody("NOT_FOUND", "未找到请求的资源。"));
    });
  } else {
    app.get("/", async () => ({
      service: "诗笺 API",
      message: "前端开发服务由 Vite 提供。接口健康检查：/api/health",
    }));
    app.setNotFoundHandler((_request, reply) => {
      void reply.code(404).send(errorBody("NOT_FOUND", "未找到请求的资源。"));
    });
  }

  return app;
}

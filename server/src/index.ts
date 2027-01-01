import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { buildApp } from "./app.js";

try {
  process.loadEnvFile();
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
    console.warn("读取 .env 失败，将使用系统环境变量。", error);
  }
}

const port = Number.parseInt(process.env.PORT ?? "3001", 10);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("环境变量 PORT 必须是 1 到 65535 之间的整数。");
}
const host = process.env.HOST ?? "127.0.0.1";
const favoritesFile = resolve(
  process.cwd(),
  process.env.FAVORITES_FILE ?? "data/favorites.json",
);
const configuredWebDist = resolve(
  process.cwd(),
  process.env.WEB_DIST ?? "dist/web",
);
const hasWebBuild = existsSync(resolve(configuredWebDist, "index.html"));

const app = await buildApp({
  logger: { level: process.env.LOG_LEVEL ?? "info" },
  favoritesFile,
  webDistPath: hasWebBuild ? configuredWebDist : false,
});

try {
  await app.listen({ port, host });
} catch (error) {
  app.log.error(error, "诗笺启动失败");
  process.exitCode = 1;
  await app.close();
  throw error;
}

const browseHost =
  host === "0.0.0.0" || host === "::" ? "localhost" : host;
console.log(
  `\n诗笺已启动 → http://${browseHost}:${port}${
    hasWebBuild ? "" : " （当前仅提供 API；请运行 pnpm dev:web 查看界面）"
  }\n`,
);

const shutdown = async (signal: string): Promise<void> => {
  app.log.info({ signal }, "正在关闭诗笺服务");
  await app.close();
  process.exit(0);
};
process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));

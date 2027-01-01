#!/usr/bin/env node
/**
 * 诗笺一键启动器。
 *
 * Windows：双击根目录的「启动诗笺.cmd」。
 * 其他平台：node scripts/launch.mjs
 *
 * 行为：
 *   1. 如果已有一个诗笺服务在本机运行，直接打开它；
 *   2. 否则按需安装依赖、构建前后端；
 *   3. 启动生产服务，健康检查通过后打开浏览器。
 *
 * 可用环境变量：
 *   PORT=3001              首选端口（被占用时会向后寻找空闲端口）
 *   SHIJIAN_FORCE_BUILD=1  忽略缓存，强制重新构建
 *   SHIJIAN_NO_BROWSER=1   不自动打开浏览器（测试或服务器环境）
 */

import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { createConnection } from "node:net";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const IS_WIN = process.platform === "win32";
const NO_BROWSER = process.env.SHIJIAN_NO_BROWSER === "1";
const FORCE_BUILD = process.env.SHIJIAN_FORCE_BUILD === "1";
const NODE = process.execPath;
// Node 的目录可能不在系统 PATH 里（例如便携运行时）。把它注入当前进程与子进程，
// 这样 pnpm / npm 执行的构建脚本里的 `node`、`tsc` 等命令也能找到它。
const PATH_KEY = Object.keys(process.env).find((key) => key.toUpperCase() === "PATH") ?? "PATH";
const PATH_DELIMITER = IS_WIN ? ";" : ":";
const NODE_DIR = dirname(NODE);
const currentPath = process.env[PATH_KEY] ?? "";
const pathParts = currentPath.split(PATH_DELIMITER).filter(Boolean);
if (!pathParts.some((entry) => resolve(entry).toLowerCase() === resolve(NODE_DIR).toLowerCase())) {
  process.env[PATH_KEY] = [NODE_DIR, ...pathParts].join(PATH_DELIMITER);
}
const LOCAL_PNPM = join(
  homedir(),
  ".dsh",
  "dsh-runtimes",
  "dsh-primary-runtime",
  "dependencies",
  "pnpm",
  "bin",
  "pnpm.mjs",
);
const SERVER_ENTRY = join(ROOT, "dist", "server", "src", "index.js");
const WEB_ENTRY = join(ROOT, "dist", "web", "index.html");

function parsePort(value, fallback) {
  const port = Number.parseInt(value ?? "", 10);
  return Number.isInteger(port) && port >= 1 && port <= 65535 ? port : fallback;
}

const START_PORT = parsePort(process.env.PORT, 3001);

function say(message) {
  console.log(`\n[诗笺] ${message}`);
}

function fail(message) {
  console.error(`\n[诗笺] ${message}`);
  process.exit(1);
}

function checkNodeVersion() {
  const [major, minor] = process.versions.node.split(".").map(Number);
  if (major < 20 || (major === 20 && minor < 19)) {
    fail(`需要 Node.js 20.19 或更新版本，当前为 ${process.versions.node}。`);
  }
}

function probe(command) {
  const result = spawnSync(command, {
    cwd: ROOT,
    stdio: "ignore",
    shell: true,
    env: process.env,
  });
  return result.status === 0;
}

function shellRunner(commandPrefix) {
  return (args) => {
    const result = spawnSync(`${commandPrefix} ${args.join(" ")}`, {
      cwd: ROOT,
      stdio: "inherit",
      shell: true,
      env: process.env,
    });
    return result.status ?? 1;
  };
}

function nodeRunner(script, args) {
  const result = spawnSync(NODE, [script, ...args], {
    cwd: ROOT,
    stdio: "inherit",
    env: process.env,
  });
  return result.status ?? 1;
}

function findPackageManager() {
  if (probe("pnpm --version")) {
    return { label: "pnpm", run: shellRunner("pnpm"), npm: false };
  }
  if (existsSync(LOCAL_PNPM) && probe(`"${NODE}" "${LOCAL_PNPM}" --version`)) {
    return {
      label: "pnpm（本地运行时）",
      run: (args) => nodeRunner(LOCAL_PNPM, args),
      npm: false,
    };
  }
  if (probe("corepack --version") && probe("corepack pnpm --version")) {
    return { label: "pnpm（corepack）", run: shellRunner("corepack pnpm"), npm: false };
  }
  if (probe("npm --version")) {
    return { label: "npm", run: shellRunner("npm"), npm: true };
  }
  return null;
}

function latestMtime(path) {
  let latest = 0;
  let info;
  try {
    info = statSync(path);
  } catch {
    return latest;
  }
  latest = info.mtimeMs;
  if (info.isDirectory()) {
    for (const entry of readdirSync(path)) {
      latest = Math.max(latest, latestMtime(join(path, entry)));
    }
  }
  return latest;
}

function isBuildStale() {
  if (!existsSync(SERVER_ENTRY) || !existsSync(WEB_ENTRY)) return true;
  if (FORCE_BUILD) return true;
  const outputTime = Math.min(statSync(SERVER_ENTRY).mtimeMs, statSync(WEB_ENTRY).mtimeMs);
  const inputs = [
    "package.json",
    "tsconfig.server.json",
    "tsconfig.web.json",
    "web/index.html",
    "web/vite.config.ts",
    "scripts/clean.mjs",
    "server/src",
    "shared",
    "web/src",
  ].map((item) => join(ROOT, item));
  return inputs.some((item) => latestMtime(item) > outputTime);
}

function hasDependencies() {
  return ["fastify", "vite", "tsx", "typescript"].every((name) =>
    existsSync(join(ROOT, "node_modules", name)),
  );
}

async function isPortFree(port) {
  return new Promise((resolvePort) => {
    const socket = createConnection({ host: "127.0.0.1", port });
    const done = (free) => {
      socket.destroy();
      resolvePort(free);
    };
    socket.setTimeout(450);
    socket.once("connect", () => done(false));
    socket.once("timeout", () => done(false));
    socket.once("error", (error) => {
      done(error.code === "ECONNREFUSED" || error.code === "EADDRNOTAVAIL");
    });
  });
}

async function readHealth(port) {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/health`, {
      signal: AbortSignal.timeout(700),
    });
    if (!response.ok) return null;
    const body = await response.json();
    return body?.service === "shijian-api" && body?.status === "ok" ? body : null;
  } catch {
    return null;
  }
}

async function findRunningInstance() {
  for (let offset = 0; offset < 12; offset += 1) {
    const port = START_PORT + offset;
    if (port > 65535) break;
    if (await readHealth(port)) return port;
  }
  return null;
}

async function chooseFreePort() {
  for (let offset = 0; offset < 20; offset += 1) {
    const port = START_PORT + offset;
    if (port > 65535) break;
    if (await isPortFree(port)) return port;
  }
  return null;
}

function openBrowser(url) {
  if (NO_BROWSER) return;
  try {
    let child;
    if (IS_WIN) {
      child = spawn("cmd.exe", ["/d", "/c", "start", "", url], {
        detached: true,
        stdio: "ignore",
        windowsHide: true,
      });
    } else if (process.platform === "darwin") {
      child = spawn("open", [url], { detached: true, stdio: "ignore" });
    } else {
      child = spawn("xdg-open", [url], { detached: true, stdio: "ignore" });
    }
    child.once("error", () => {
      console.log(`如需手动打开，请访问：${url}`);
    });
    child.unref();
  } catch {
    console.log(`如需手动打开，请访问：${url}`);
  }
}

async function main() {
  checkNodeVersion();
  console.log("诗笺 · 古诗词阅读 Web 应用");

  const runningPort = await findRunningInstance();
  if (runningPort) {
    const url = `http://127.0.0.1:${runningPort}`;
    say(`诗笺已经在运行：${url}`);
    openBrowser(url);
    return;
  }

  let packageManager = null;
  const getPackageManager = () => {
    if (!packageManager) {
      packageManager = findPackageManager();
      if (!packageManager) {
        fail(
          "找不到 pnpm / npm。请先安装 Node.js（自带 npm），或在项目目录执行 npm install -g pnpm 后重试。",
        );
      }
    }
    return packageManager;
  };

  if (!hasDependencies()) {
    const pm = getPackageManager();
    say(`首次启动：正在通过 ${pm.label} 安装依赖（需要网络，请稍候）…`);
    const installArgs = pm.npm
      ? ["install", "--no-package-lock", "--no-audit", "--no-fund"]
      : ["install", "--frozen-lockfile"];
    if (pm.run(installArgs) !== 0 || !hasDependencies()) {
      fail("依赖安装失败。请检查网络后重试，或在项目目录手动执行安装命令。");
    }
  }

  if (isBuildStale()) {
    const pm = getPackageManager();
    say("正在构建前后端（首次启动约需几秒）…");
    const buildArgs = pm.npm ? ["run", "build"] : ["build"];
    if (pm.run(buildArgs) !== 0 || !existsSync(SERVER_ENTRY) || !existsSync(WEB_ENTRY)) {
      fail("构建失败。请查看上面的日志，或手动执行 pnpm build 排查问题。");
    }
  }

  const port = await chooseFreePort();
  if (!port) {
    fail(`端口 ${START_PORT} 起的 20 个端口都被占用，请设置 PORT 环境变量后重试。`);
  }

  say("正在启动服务…");
  const server = spawn(NODE, [SERVER_ENTRY], {
    cwd: ROOT,
    stdio: "inherit",
    env: { ...process.env, PORT: String(port) },
  });
  let spawnError = null;
  server.once("error", (error) => {
    spawnError = error;
  });

  let ready = false;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (spawnError) break;
    if (server.exitCode !== null) break;
    if (await readHealth(port)) {
      ready = true;
      break;
    }
    await sleep(250);
  }

  if (!ready) {
    if (server.exitCode === null) server.kill();
    fail(
      spawnError
        ? `无法启动服务：${spawnError.message}`
        : "服务没有在预期时间内就绪，请查看上面的日志。",
    );
  }

  const url = `http://127.0.0.1:${port}`;
  say(`诗笺已启动：${url}`);
  console.log("  浏览器会自动打开；关闭本窗口或按 Ctrl+C 可停止服务。\n");
  openBrowser(url);

  await new Promise((resolveExit) => {
    server.once("exit", (code, signal) => {
      resolveExit({ code, signal });
    });
  }).then(({ code, signal }) => {
    if (signal) process.exitCode = 1;
    else process.exitCode = code ?? 0;
  });
}

await main();

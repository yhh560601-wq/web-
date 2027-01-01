import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../server/src/app.ts";
import { extraPoems, extraPoets } from "../server/src/data/extra/corpus.generated.ts";
import { poems } from "../server/src/data/poems/index.ts";
import { todayInShanghai } from "../server/src/lib/poetry-repository.ts";

let tempDir = "";
let favoritesFile = "";

async function makeApp(
  options: { webDistPath?: string | false } = {},
): Promise<FastifyInstance> {
  const app = await buildApp({
    favoritesFile,
    webDistPath: options.webDistPath ?? false,
  });
  await app.ready();
  return app;
}

const deviceA = "device-test-aaaaaaaa";
const deviceB = "device-test-bbbbbbbb";

async function fetchAllPages(
  app: FastifyInstance,
  baseUrl: string,
  limit = 50,
): Promise<Array<Record<string, unknown>>> {
  const items: Array<Record<string, unknown>> = [];
  let page = 1;
  while (true) {
    const separator = baseUrl.includes("?") ? "&" : "?";
    const response = await app.inject({
      method: "GET",
      url: `${baseUrl}${separator}limit=${limit}&page=${page}`,
    });
    assert.equal(response.statusCode, 200);
    const body = response.json();
    items.push(...body.items);
    if (!body.hasMore) break;
    page += 1;
  }
  return items;
}

describe("诗笺 API", () => {
  before(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "shijian-test-"));
    favoritesFile = join(tempDir, "favorites.json");
  });

  after(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it("健康检查与元数据统计正确", async () => {
    const app = await makeApp();
    try {
      const health = await app.inject({ method: "GET", url: "/api/health" });
      assert.equal(health.statusCode, 200);
      assert.equal(health.json().status, "ok");
      assert.equal(health.json().service, "shijian-api");

      const metaResponse = await app.inject({ method: "GET", url: "/api/meta" });
      assert.equal(metaResponse.statusCode, 200);
      const meta = metaResponse.json();
      assert.deepEqual(meta.stats, {
        poems: 2020,
        poets: 277,
        dynasties: 9,
        themes: 12,
        daily: 26,
        annotated: 552,
      });
      assert.equal(
        meta.dynasties.reduce(
          (sum: number, item: { count: number }) => sum + item.count,
          0,
        ),
        2020,
      );
      assert.equal(meta.themes.length, 12);
      assert.equal(meta.themes.find((theme: { id: string }) => theme.id === "山水").count, 297);
      assert.equal(meta.themes.find((theme: { id: string }) => theme.id === "爱情").count, 391);
      assert.equal(meta.themes.filter((theme: { featured: boolean }) => theme.featured).length, 8);
      assert.equal(meta.dynasties.find((item: { name: string }) => item.name === "明").count, 2);
      assert.ok(meta.hotTerms.includes("明月"));
    } finally {
      await app.close();
    }
  });

  it("目录数据自洽：名句与主视觉题诗均取自正文，每日一诗按上海时区计算日期", () => {
    assert.equal(poems.length, 44);
    assert.equal(extraPoems.length, 1976);
    assert.equal(extraPoets.length, 251);
    assert.equal(poems.length + extraPoems.length, 2020);
    assert.equal(new Set(poems.map((poem) => poem.id)).size, 44);
    assert.equal(new Set(poems.map((poem) => poem.title)).size, 44);
    const onlyText = (value: string): string => value.replace(/[，。？！；、\s]/g, "");
    for (const poem of poems) {
      const body = poem.lines.join("");
      assert.ok(
        onlyText(body).includes(onlyText(poem.famousLine)),
        `《${poem.title}》的名句不在正文中：${poem.famousLine}`,
      );
      if (poem.heroVerse) {
        assert.ok(
          onlyText(body).includes(onlyText(poem.heroVerse)),
          `《${poem.title}》的主视觉题诗不在正文中：${poem.heroVerse}`,
        );
      }
    }
    for (const poem of extraPoems) {
      assert.ok(poem.famousLine && poem.lines.length > 0);
      assert.equal(poem.featured, false);
      assert.equal(poem.daily, false);
      assert.ok(poem.themes.length > 0);
    }
    assert.equal(new Set([...poems, ...extraPoems].map((poem) => poem.id)).size, 2020);
    assert.equal(
      todayInShanghai(new Date("2026-12-22T15:59:59.000Z")),
      "2026-12-22",
    );
    assert.equal(
      todayInShanghai(new Date("2026-12-22T16:00:00.000Z")),
      "2026-12-23",
    );
  });

  it("诗库列表支持分页、朝代、主题与关键字组合筛选", async () => {
    const app = await makeApp();
    try {
      const first = await app.inject({ method: "GET", url: "/api/poems" });
      assert.equal(first.statusCode, 200);
      const page1 = first.json();
      assert.equal(page1.total, 2020);
      assert.equal(page1.items.length, 12);
      assert.equal(page1.page, 1);
      assert.equal(page1.totalPages, 169);
      assert.equal(page1.hasMore, true);
      assert.equal(page1.items[0].title, "山居秋暝");
      assert.equal(page1.items[0].excerpt.length, 4);
      assert.equal(page1.items[0].lines, undefined);
      assert.equal(page1.items[0].translation, undefined);

      const last = await app.inject({ method: "GET", url: "/api/poems?page=169" });
      assert.equal(last.statusCode, 200);
      assert.equal(last.json().items.length, 4);
      assert.equal(last.json().hasMore, false);

      const tang = await app.inject({ method: "GET", url: "/api/poems?dynasty=唐&limit=50" });
      assert.equal(tang.json().total, 639);

      const frontier = await fetchAllPages(app, "/api/poems?theme=边塞");
      assert.equal(frontier.length, 51);
      assert.ok(frontier.every((poem) => (poem.themes as string[]).includes("边塞")));
      assert.ok(
        frontier.some((poem) => poem.id === "wang-wei-shi-zhi-sai-shang") &&
          frontier.some((poem) => poem.id === "wang-changling-chu-sai"),
      );

      const poet = await app.inject({
        method: "GET",
        url: "/api/poems?poet=wang-wei&limit=50",
      });
      assert.equal(poet.json().total, 32);
      assert.equal(poet.json().items.length, 32);
      assert.ok(
        poet.json().items.every((poem: { authorId: string }) => poem.authorId === "wang-wei"),
      );
      assert.ok(poet.json().items.some((poem: { id: string }) => poem.id === "wang-wei-shan-ju-qiu-ming"));

      const combined = await fetchAllPages(app, "/api/poems?dynasty=唐&theme=哲理");
      assert.ok(combined.length > 3);
      assert.ok(
        combined.every(
          (poem) =>
            poem.dynasty === "唐" && (poem.themes as string[]).includes("哲理"),
        ),
      );
      assert.ok(
        combined.some((poem) => poem.id === "li-bai-xing-lu-nan") &&
          combined.some((poem) => poem.id === "wang-zhihuan-deng-guan-que-lou") &&
          combined.some((poem) => poem.id === "du-fu-wang-yue"),
      );

      const keyword = await app.inject({
        method: "GET",
        url: `/api/poems?q=${encodeURIComponent("明月")}&limit=50`,
      });
      assert.equal(keyword.statusCode, 200);
      assert.ok(keyword.json().total >= 10);
      assert.ok(keyword.json().items.some((poem: { id: string }) => poem.id === "su-shi-shui-diao-ge-tou"));
      assert.ok(keyword.json().items.some((poem: { id: string }) => poem.id === "li-bai-jing-ye-si"));

      // 查询中的空白会被忽略
      const spaced = await app.inject({
        method: "GET",
        url: `/api/poems?q=${encodeURIComponent("王 维")}`,
      });
      const unspaced = await app.inject({
        method: "GET",
        url: `/api/poems?q=${encodeURIComponent("王维")}&limit=1`,
      });
      assert.equal(spaced.json().total, unspaced.json().total);
      assert.ok(spaced.json().total > 3);

      const none = await app.inject({
        method: "GET",
        url: `/api/poems?q=${encodeURIComponent("不存在的诗句xyz")}`,
      });
      assert.equal(none.json().total, 0);
      assert.deepEqual(none.json().items, []);
      assert.equal(none.json().totalPages, 0);
      assert.equal(none.json().hasMore, false);

      const invalid = await app.inject({ method: "GET", url: "/api/poems?limit=100" });
      assert.equal(invalid.statusCode, 400);
      assert.equal(invalid.json().error.code, "VALIDATION_ERROR");
    } finally {
      await app.close();
    }
  });

  it("单篇详情返回译文、注释与赏析，未知篇目返回 404", async () => {
    const app = await makeApp();
    try {
      const response = await app.inject({
        method: "GET",
        url: "/api/poems/wang-wei-shan-ju-qiu-ming",
      });
      assert.equal(response.statusCode, 200);
      const { poem } = response.json();
      assert.equal(poem.title, "山居秋暝");
      assert.equal(poem.lines.length, 4);
      assert.equal(poem.translation.length, 2);
      assert.ok(poem.notes.length >= 4);
      assert.ok(poem.appreciation.length >= 2);
      assert.ok(poem.famousLine.includes("明月松间照"));

      const rawSearch = await app.inject({
        method: "GET",
        url: `/api/poems?q=${encodeURIComponent("小山重叠金明灭")}&limit=5`,
      });
      assert.ok(rawSearch.json().total >= 1);
      const rawId = rawSearch.json().items[0].id;
      const rawDetail = await app.inject({ method: "GET", url: `/api/poems/${rawId}` });
      assert.equal(rawDetail.statusCode, 200);
      assert.equal(rawDetail.json().poem.translation, undefined);
      assert.ok(rawDetail.json().poem.notes.length > 0);
      assert.equal(rawDetail.json().poem.author, "温庭筠");

      const pureRawSearch = await app.inject({
        method: "GET",
        url: `/api/poems?q=${encodeURIComponent("四块玉·别情")}&limit=5`,
      });
      const pureRawId = pureRawSearch.json().items[0].id;
      const pureRaw = await app.inject({ method: "GET", url: `/api/poems/${pureRawId}` });
      assert.equal(pureRaw.json().poem.translation, undefined);
      assert.equal(pureRaw.json().poem.notes, undefined);
      assert.ok((pureRaw.json().poem.themes as string[]).includes("送别"));
      assert.equal(pureRaw.json().poem.dynasty, "元");

      const missing = await app.inject({
        method: "GET",
        url: "/api/poems/no-such-poem",
      });
      assert.equal(missing.statusCode, 404);
      assert.equal(missing.json().error.code, "POEM_NOT_FOUND");

      const unknownApi = await app.inject({ method: "GET", url: "/api/nothing" });
      assert.equal(unknownApi.statusCode, 404);
      assert.equal(unknownApi.json().error.code, "API_NOT_FOUND");
    } finally {
      await app.close();
    }
  });

  it("诗人列表、推荐诗人及诗人详情可用", async () => {
    const app = await makeApp();
    try {
      const all = await app.inject({ method: "GET", url: "/api/poets" });
      assert.equal(all.statusCode, 200);
      assert.equal(all.json().total, 277);
      assert.equal(all.json().all, 277);
      assert.equal(all.json().items.length, 24);
      assert.equal(all.json().page, 1);
      assert.equal(all.json().limit, 24);
      assert.equal(all.json().totalPages, 12);
      assert.equal(all.json().hasMore, true);
      const everyPoet = await fetchAllPages(app, "/api/poets", 100);
      assert.equal(everyPoet.length, 277);
      assert.equal(
        everyPoet.reduce(
          (sum, poet) => sum + Number(poet.poemCount),
          0,
        ),
        2020,
      );

      const featured = await app.inject({
        method: "GET",
        url: "/api/poets?featured=true&limit=4",
      });
      assert.deepEqual(
        featured.json().items.map((poet: { name: string }) => poet.name),
        ["王维", "李白", "杜甫", "苏轼"],
      );
      assert.equal(featured.json().items.length, 4);
      assert.equal(featured.json().total, 6);
      assert.equal(featured.json().all, 277);

      const poetSearch = await app.inject({
        method: "GET",
        url: `/api/poets?q=${encodeURIComponent("李白")}`,
      });
      assert.equal(poetSearch.statusCode, 200);
      assert.equal(poetSearch.json().items[0].name, "李白");
      assert.ok(poetSearch.json().items[0].poemCount >= 40);
      const dynastySearch = await app.inject({
        method: "GET",
        url: `/api/poets?q=${encodeURIComponent("宋")}&limit=50`,
      });
      assert.ok(dynastySearch.json().total > 20);
      assert.ok(dynastySearch.json().items.some((poet: { name: string }) => poet.name === "苏轼"));

      const detail = await app.inject({ method: "GET", url: "/api/poets/li-bai" });
      assert.equal(detail.statusCode, 200);
      assert.equal(detail.json().poet.name, "李白");
      assert.equal(detail.json().poet.poemCount, 42);
      assert.equal(detail.json().poems.length, 42);
      assert.deepEqual(
        detail.json().poems.slice(0, 4).map((poem: { id: string }) => poem.id),
        ["li-bai-xing-lu-nan", "li-bai-jing-ye-si", "li-bai-wang-lu-shan-pu-bu", "li-bai-huang-he-lou"],
      );
      assert.ok(detail.json().poems.every((poem: { lines?: unknown }) => poem.lines === undefined));

      const wangWei = await app.inject({ method: "GET", url: "/api/poets/wang-wei" });
      assert.equal(wangWei.json().poet.poemCount, 32);
      assert.ok(wangWei.json().poems.some((poem: { title: string }) => poem.title === "鹿柴"));

      const missing = await app.inject({ method: "GET", url: "/api/poets/nobody" });
      assert.equal(missing.statusCode, 404);
      assert.equal(missing.json().error.code, "POET_NOT_FOUND");
    } finally {
      await app.close();
    }
  });

  it("每日一诗按日期稳定、可按 offset 轮换并校验日期", async () => {
    const app = await makeApp();
    try {
      const first = await app.inject({
        method: "GET",
        url: "/api/daily?date=2026-12-22",
      });
      assert.equal(first.statusCode, 200);
      const daily = first.json();
      assert.equal(daily.date, "2026-12-22");
      assert.equal(daily.total, 26);
      assert.ok(daily.index >= 0 && daily.index < 26);
      assert.ok(daily.poem.id);
      assert.ok(daily.poem.heroVerse);
      assert.ok(daily.poem.scene);

      const again = await app.inject({
        method: "GET",
        url: "/api/daily?date=2026-12-22",
      });
      assert.equal(again.json().poem.id, daily.poem.id);

      const next = await app.inject({
        method: "GET",
        url: "/api/daily?date=2026-12-22&offset=1",
      });
      assert.notEqual(next.json().poem.id, daily.poem.id);
      assert.equal(next.json().index, (daily.index + 1) % 26);

      const wrap = await app.inject({
        method: "GET",
        url: "/api/daily?date=2026-12-22&offset=26",
      });
      assert.equal(wrap.json().poem.id, daily.poem.id);

      const defaultDate = await app.inject({ method: "GET", url: "/api/daily" });
      assert.equal(defaultDate.statusCode, 200);
      assert.match(defaultDate.json().date, /^\d{4}-\d{2}-\d{2}$/);

      const invalid = await app.inject({
        method: "GET",
        url: "/api/daily?date=2026-02-30",
      });
      assert.equal(invalid.statusCode, 400);
      assert.equal(invalid.json().error.code, "INVALID_DATE");

      const badFormat = await app.inject({
        method: "GET",
        url: "/api/daily?date=22-12-2026",
      });
      assert.equal(badFormat.statusCode, 400);
      assert.equal(badFormat.json().error.code, "INVALID_DATE");

      const leapDay = await app.inject({
        method: "GET",
        url: "/api/daily?date=2024-02-29",
      });
      assert.equal(leapDay.statusCode, 200);
    } finally {
      await app.close();
    }
  });

  it("搜索联想同时返回诗篇与诗人", async () => {
    const app = await makeApp();
    try {
      const response = await app.inject({
        method: "GET",
        url: `/api/search/suggestions?q=${encodeURIComponent("明月")}`,
      });
      assert.equal(response.statusCode, 200);
      const body = response.json();
      assert.equal(body.query, "明月");
      assert.ok(body.poems.length > 0);
      assert.ok(body.poems.length <= 6);
      assert.ok(body.poems.some((poem: { title: string }) => poem.title.includes("明月")));
      assert.ok(
        body.poems.every(
          (poem: { id: string; title: string; author: string; famousLine: string }) =>
            Boolean(poem.id && poem.title && poem.author && poem.famousLine),
        ),
      );

      const poetResponse = await app.inject({
        method: "GET",
        url: `/api/search/suggestions?q=${encodeURIComponent("王维")}&limit=8`,
      });
      const poetBody = poetResponse.json();
      assert.equal(poetBody.poets[0].name, "王维");
      assert.ok(poetBody.poems.length <= 8);
      assert.ok(poetBody.poems.some((poem: { author: string }) => poem.author === "王维"));

      const empty = await app.inject({
        method: "GET",
        url: "/api/search/suggestions?q=",
      });
      assert.equal(empty.statusCode, 400);
      assert.equal(empty.json().error.code, "VALIDATION_ERROR");
    } finally {
      await app.close();
    }
  });

  it("收藏需要设备标识，支持幂等添加、列表、跨实例持久化与删除", async () => {
    let app = await makeApp();
    try {
      const missingHeader = await app.inject({ method: "GET", url: "/api/favorites" });
      assert.equal(missingHeader.statusCode, 400);
      assert.equal(missingHeader.json().error.code, "INVALID_DEVICE_ID");

      const badHeader = await app.inject({
        method: "GET",
        url: "/api/favorites",
        headers: { "x-device-id": "bad id!" },
      });
      assert.equal(badHeader.statusCode, 400);

      const empty = await app.inject({
        method: "GET",
        url: "/api/favorites",
        headers: { "x-device-id": deviceA },
      });
      assert.equal(empty.statusCode, 200);
      assert.deepEqual(empty.json(), { items: [], total: 0 });

      const firstPut = await app.inject({
        method: "PUT",
        url: "/api/favorites/wang-wei-shan-ju-qiu-ming",
        headers: { "x-device-id": deviceA },
      });
      assert.equal(firstPut.statusCode, 201);
      assert.equal(firstPut.json().favorite, true);
      assert.equal(firstPut.json().poemId, "wang-wei-shan-ju-qiu-ming");
      assert.ok(firstPut.json().savedAt);

      const repeatPut = await app.inject({
        method: "PUT",
        url: "/api/favorites/wang-wei-shan-ju-qiu-ming",
        headers: { "x-device-id": deviceA },
      });
      assert.equal(repeatPut.statusCode, 200);
      assert.equal(repeatPut.json().savedAt, firstPut.json().savedAt);

      await new Promise((resolve) => setTimeout(resolve, 12));
      const secondPut = await app.inject({
        method: "PUT",
        url: "/api/favorites/su-shi-ding-feng-bo",
        headers: { "x-device-id": deviceA },
      });
      assert.equal(secondPut.statusCode, 201);

      const list = await app.inject({
        method: "GET",
        url: "/api/favorites",
        headers: { "x-device-id": deviceA },
      });
      assert.equal(list.statusCode, 200);
      const listBody = list.json();
      assert.equal(listBody.total, 2);
      assert.equal(listBody.items[0].id, "su-shi-ding-feng-bo");
      assert.equal(listBody.items[1].id, "wang-wei-shan-ju-qiu-ming");
      assert.ok(listBody.items[0].savedAt);
      assert.equal(listBody.items[0].excerpt.length, 4);
      assert.equal(listBody.items[0].translation, undefined);

      const otherDevice = await app.inject({
        method: "GET",
        url: "/api/favorites",
        headers: { "x-device-id": deviceB },
      });
      assert.equal(otherDevice.json().total, 0);

      const unknown = await app.inject({
        method: "PUT",
        url: "/api/favorites/no-such-poem",
        headers: { "x-device-id": deviceA },
      });
      assert.equal(unknown.statusCode, 404);
      assert.equal(unknown.json().error.code, "POEM_NOT_FOUND");

      // 关闭并重建应用，确认数据确实落盘。
      await app.close();
      app = await makeApp();
      const afterRestart = await app.inject({
        method: "GET",
        url: "/api/favorites",
        headers: { "x-device-id": deviceA },
      });
      assert.equal(afterRestart.json().total, 2);

      const removed = await app.inject({
        method: "DELETE",
        url: "/api/favorites/su-shi-ding-feng-bo",
        headers: { "x-device-id": deviceA },
      });
      assert.equal(removed.statusCode, 200);
      assert.deepEqual(removed.json(), {
        poemId: "su-shi-ding-feng-bo",
        favorite: false,
      });

      const afterRemove = await app.inject({
        method: "GET",
        url: "/api/favorites",
        headers: { "x-device-id": deviceA },
      });
      assert.equal(afterRemove.json().total, 1);
      assert.equal(afterRemove.json().items[0].id, "wang-wei-shan-ju-qiu-ming");

      const repeatedDelete = await app.inject({
        method: "DELETE",
        url: "/api/favorites/su-shi-ding-feng-bo",
        headers: { "x-device-id": deviceA },
      });
      assert.equal(repeatedDelete.statusCode, 200);
    } finally {
      await app.close();
    }
  });

  it("生产模式下托管前端静态文件并回退到 index.html，同时保持 API 404 为 JSON", async () => {
    const webRoot = join(tempDir, "web");
    await mkdir(join(webRoot, "assets"), { recursive: true });
    await writeFile(
      join(webRoot, "index.html"),
      "<!doctype html><html><body><div id=\"app\">shijian</div></body></html>",
      "utf8",
    );
    await writeFile(join(webRoot, "assets", "app.js"), "console.log('shijian');", "utf8");
    const app = await makeApp({ webDistPath: webRoot });
    try {
      const root = await app.inject({ method: "GET", url: "/" });
      assert.equal(root.statusCode, 200);
      assert.match(root.headers["content-type"] ?? "", /text\/html/);
      assert.match(root.body, /shijian/);

      const deepLink = await app.inject({
        method: "GET",
        url: "/poets?from=share",
        headers: { accept: "text/html" },
      });
      assert.equal(deepLink.statusCode, 200);
      assert.match(deepLink.body, /id="app"/);

      const asset = await app.inject({
        method: "GET",
        url: "/assets/app.js",
      });
      assert.equal(asset.statusCode, 200);
      assert.match(asset.headers["content-type"] ?? "", /javascript/);

      const missingApi = await app.inject({
        method: "GET",
        url: "/api/not-here",
        headers: { accept: "text/html" },
      });
      assert.equal(missingApi.statusCode, 404);
      assert.equal(missingApi.json().error.code, "API_NOT_FOUND");

      const missingAsset = await app.inject({
        method: "GET",
        url: "/assets/missing.js",
        headers: { accept: "*/*" },
      });
      assert.equal(missingAsset.statusCode, 404);
      assert.equal(missingAsset.json().error.code, "NOT_FOUND");

      assert.equal(root.headers["x-content-type-options"], "nosniff");
    } finally {
      await app.close();
    }
  });
});

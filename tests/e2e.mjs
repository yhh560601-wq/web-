import assert from "node:assert/strict";
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright-core";

const baseUrl = process.env.APP_URL ?? "http://127.0.0.1:3001";
const origin = new URL(baseUrl).origin;
const browserCandidates = [
  process.env.BROWSER_PATH,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean);
const executablePath = browserCandidates.find((candidate) =>
  existsSync(candidate),
);

async function api(path, init = {}) {
  const response = await fetch(`${baseUrl}/api${path}`, init);
  const body = await response.json();
  if (!response.ok) {
    throw new Error(`API ${path} failed: ${response.status} ${JSON.stringify(body)}`);
  }
  return body;
}

async function waitUntil(check, message, timeout = 10000) {
  const started = Date.now();
  let lastError;
  while (Date.now() - started < timeout) {
    try {
      const result = await check();
      if (result) return result;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 100));
  }
  throw new Error(
    `等待超时：${message}${lastError ? `（${lastError.message}）` : ""}`,
  );
}

function step(label) {
  console.log(`\n▶ ${label}`);
}

const browser = await chromium.launch({
  ...(executablePath ? { executablePath } : {}),
  headless: true,
  args: ["--disable-gpu"],
});

const desktop = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
  locale: "zh-CN",
  colorScheme: "light",
});
await desktop.grantPermissions(["clipboard-read", "clipboard-write"], {
  origin,
});
const page = await desktop.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(`console: ${message.text()}`);
});

let mobileContext;
let mobilePage;
let runError = null;

async function cleanupFavorites(targetPage) {
  if (!targetPage || targetPage.isClosed()) return;
  const deviceId = await targetPage
    .evaluate(() => {
      try {
        return window.localStorage.getItem("shijian:device:v1");
      } catch {
        return null;
      }
    })
    .catch(() => null);
  if (!deviceId) return;
  const headers = { "X-Device-Id": deviceId };
  const response = await fetch(`${baseUrl}/api/favorites`, { headers });
  if (!response.ok) return;
  const body = await response.json();
  for (const item of body.items ?? []) {
    await fetch(`${baseUrl}/api/favorites/${encodeURIComponent(item.id)}`, {
      method: "DELETE",
      headers,
    });
  }
}

try {
  step("首页：每日一诗、八种心境与六首精选");
  const daily0 = await api("/daily");
  const meta = await api("/meta");
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.locator(".hero-title").waitFor();
  assert.equal(await page.locator(".hero-title").innerText(), daily0.poem.title);
  assert.equal(await page.locator(".home-page .theme-tile:not(.theme-tile--skeleton)").count(), 8);
  assert.equal(await page.locator(".home-page .poem-card:not(.poem-card--skeleton)").count(), 6);
  assert.equal(await page.locator(".home-poet:not(.home-poet--skeleton)").count(), 4);
  const [, dailyMonth, dailyDay] = daily0.date.split("-");
  assert.match(
    await page.locator(".hero-date").innerText(),
    new RegExp(`${Number(dailyMonth)}月${Number(dailyDay)}日`),
  );

  step("换一首：按服务端每日轮换顺序切换");
  const firstTitle = await page.locator(".hero-title").innerText();
  await page.getByRole("button", { name: "换一首" }).click();
  const daily1 = await api("/daily?offset=1");
  await waitUntil(
    async () =>
      (await page.locator(".hero-title").innerText()) === daily1.poem.title &&
      (await page.locator(".hero-panel").getAttribute("aria-busy")) === "false",
    "换一首后标题更新",
  );
  assert.notEqual(await page.locator(".hero-title").innerText(), firstTitle);

  step("诗篇细读弹窗：译文 / 注释 / 赏析、复制与收藏");
  const currentTitle = await page.locator(".hero-title").innerText();
  const currentId = daily1.poem.id;
  const detail = await api(`/poems/${currentId}`);
  await page.getByRole("button", { name: "细读全诗" }).click();
  let dialog = page.getByRole("dialog");
  await dialog.locator(".poem-reading-title").waitFor();
  assert.equal(new URL(page.url()).searchParams.get("poem"), currentId);
  assert.equal(await dialog.locator(".poem-reading-title").innerText(), currentTitle);
  assert.equal(await dialog.locator(".poem-line").count(), detail.poem.lines.length);
  await waitUntil(
    async () => (await page.evaluate(() => document.activeElement?.classList.contains("modal-panel"))) === true,
    "弹窗打开后焦点进入面板",
  );

  assert.equal(await dialog.getByRole("tab", { name: "译文" }).getAttribute("aria-selected"), "true");
  await dialog.getByRole("tab", { name: "注释" }).click();
  assert.equal(await dialog.locator(".note-item").count(), detail.poem.notes.length);
  await dialog.getByRole("tab", { name: "赏析" }).click();
  assert.equal(await dialog.locator(".prose-block p").count(), detail.poem.appreciation.length);
  await dialog.getByRole("tab", { name: "注释" }).press("ArrowRight");
  assert.equal(await dialog.getByRole("tab", { name: "赏析" }).getAttribute("aria-selected"), "true");
  await dialog.getByRole("tab", { name: "译文" }).click();

  // 焦点陷阱：连续 Tab 不会逃出弹窗。
  for (let index = 0; index < 18; index += 1) {
    await page.keyboard.press("Tab");
    const inside = await page.evaluate(
      () => Boolean(document.activeElement?.closest('[role="dialog"]')),
    );
    assert.equal(inside, true, "Tab 应停留在弹窗内");
  }

  await dialog.getByRole("button", { name: "复制全诗" }).click();
  await page.locator(".toast", { hasText: "已复制到剪贴板" }).waitFor();
  const clipboardText = await page.evaluate(() => navigator.clipboard.readText());
  assert.match(clipboardText, new RegExp(`《${currentTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}》`));
  assert.ok(clipboardText.includes(detail.poem.lines[0]));

  await dialog.getByRole("button", { name: "收入我的诗笺" }).click();
  await waitUntil(
    async () =>
      (await dialog.getByRole("button", { name: "已收入诗笺" }).getAttribute("aria-pressed")) === "true",
    "收藏按钮状态更新",
  );
  await page.locator(".toast", { hasText: "已收入我的诗笺" }).waitFor();
  await waitUntil(
    async () => (await page.locator(".side-rail .rail-badge").innerText()) === "1",
    "侧栏收藏数量角标",
  );

  await page.keyboard.press("Escape");
  await waitUntil(async () => (await page.getByRole("dialog").count()) === 0, "Esc 关闭弹窗");
  assert.equal(new URL(page.url()).searchParams.get("poem"), null);
  await waitUntil(
    async () => (await page.evaluate(() => document.activeElement?.textContent ?? "")).includes("细读全诗"),
    "关闭弹窗后焦点回到触发按钮",
  );

  step("全局搜索：联想诗篇、诗人并支持键盘与空态");
  const globalSearch = page.getByRole("combobox", { name: "搜索诗题、诗句或诗人" });
  await page.keyboard.press("Control+K");
  assert.equal(await globalSearch.evaluate((node) => node === document.activeElement), true);
  await globalSearch.fill("王维");
  await page.locator(".search-option").filter({ hasText: "山居秋暝" }).first().waitFor();
  const suggestionTitles = await page.locator(".search-option .search-option-title").allInnerTexts();
  assert.ok(suggestionTitles.includes("王维"));
  assert.ok(suggestionTitles.includes("山居秋暝"));
  await page
    .locator(".search-option")
    .filter({ hasText: "山居秋暝" })
    .first()
    .click();
  dialog = page.getByRole("dialog");
  await dialog.locator(".poem-reading-title").waitFor();
  assert.equal(await dialog.locator(".poem-reading-title").innerText(), "山居秋暝");
  await page.keyboard.press("Escape");
  await waitUntil(async () => (await page.getByRole("dialog").count()) === 0, "关闭联想打开的弹窗");

  await globalSearch.fill("李白");
  const poetSuggestion = page
    .locator(".search-option:has(.search-poet-mark)")
    .filter({ hasText: "李白" })
    .first();
  await poetSuggestion.waitFor();
  await page.locator(".search-option").first().waitFor();
  await globalSearch.press("ArrowDown");
  await globalSearch.press("Enter");
  await waitUntil(
    async () =>
      (await page.getByRole("dialog").count()) === 1 &&
      new URL(page.url()).searchParams.get("poem") !== null,
    "键盘选择第一条联想结果",
  );
  const keyboardOpenedTitle = await page.getByRole("dialog").locator(".poem-reading-title").innerText();
  assert.ok(keyboardOpenedTitle.length > 0);
  await page.keyboard.press("Escape");
  await waitUntil(async () => (await page.getByRole("dialog").count()) === 0, "关闭键盘打开的弹窗");

  await globalSearch.fill("绝对不存在的诗句zzz");
  await page.locator(".search-empty strong").filter({ hasText: "没有找到" }).waitFor();
  await page.getByRole("button", { name: "清空搜索内容" }).click();
  await page.locator(".search-hot-chip").first().waitFor();
  await page.keyboard.press("Escape");

  step("诗库：心境与朝代组合筛选、加载更多、清除筛选");
  await page.locator('.side-rail a[href="/library"]').click();
  await page.locator(".library-page h1").waitFor();
  const libraryTotal = meta.stats.poems;
  const libraryPageSize = 24;
  const landscapeTotal = meta.themes.find((theme) => theme.id === "山水").count;
  await waitUntil(
    async () =>
      (await page.locator(".poem-card:not(.poem-card--skeleton)").count()) === libraryPageSize &&
      (await page.locator(".library-result").innerText()).includes(String(libraryTotal)),
    `诗库首屏加载 ${libraryTotal} 首中的前 ${libraryPageSize} 首`,
  );
  const themeRow = page.locator(".filter-row").nth(1);
  await themeRow.getByRole("button", { name: /^山水/ }).click();
  await waitUntil(
    async () =>
      new URL(page.url()).searchParams.get("theme") === "山水" &&
      (await page.locator(".library-result").innerText()).includes(String(landscapeTotal)) &&
      (await page.locator(".poem-card:not(.poem-card--skeleton)").count()) === libraryPageSize,
    `心境筛选：山水 ${landscapeTotal} 首`,
  );
  await page.getByRole("button", { name: "再读一些" }).click();
  const expectedLandscape48 = await api(
    `/poems?theme=${encodeURIComponent("山水")}&limit=48`,
  );
  await waitUntil(
    async () =>
      (await page.locator(".poem-card:not(.poem-card--skeleton)").count()) === 48,
    "加载更多后展示 48 首山水诗",
  );
  assert.equal(expectedLandscape48.total, landscapeTotal);
  assert.deepEqual(
    await page.locator(".poem-card:not(.poem-card--skeleton) .poem-card-title").allInnerTexts(),
    expectedLandscape48.items.map((item) => item.title),
  );

  const dynastyRow = page.locator(".filter-row").nth(0);
  await dynastyRow.getByRole("button", { name: /^唐/ }).click();
  const expectedTangLandscape = await api(
    `/poems?dynasty=${encodeURIComponent("唐")}&theme=${encodeURIComponent("山水")}&limit=1`,
  );
  const tangLandscapeTotal = expectedTangLandscape.total;
  await waitUntil(
    async () =>
      new URL(page.url()).searchParams.get("dynasty") === "唐" &&
      (await page.locator(".library-result").innerText()).includes(String(tangLandscapeTotal)) &&
      (await page.locator(".poem-card:not(.poem-card--skeleton)").count()) === Math.min(libraryPageSize, tangLandscapeTotal),
    `组合筛选：唐代山水 ${tangLandscapeTotal} 首`,
  );
  assert.ok((await page.locator(".library-result").innerText()).includes("关键词") === false);
  await page.getByRole("button", { name: "移除朝代筛选：唐" }).click();
  await waitUntil(
    async () =>
      new URL(page.url()).searchParams.get("dynasty") === null &&
      (await page.locator(".library-result").innerText()).includes(String(landscapeTotal)) &&
      (await page.locator(".poem-card:not(.poem-card--skeleton)").count()) === libraryPageSize,
    `移除朝代筛选后恢复 ${landscapeTotal} 首`,
  );
  await page.locator(".clear-all").click();
  await waitUntil(
    async () =>
      new URL(page.url()).search === "" &&
      (await page.locator(".library-result").innerText()).includes(String(libraryTotal)) &&
      (await page.locator(".poem-card:not(.poem-card--skeleton)").count()) === libraryPageSize,
    "清除全部筛选",
  );

  step("诗库搜索：关键词结果、清空与无结果空态");
  const libraryInput = page.locator(".library-search input");
  await libraryInput.fill("明月");
  await libraryInput.press("Enter");
  const expectedSearch = await api(`/poems?q=${encodeURIComponent("明月")}&limit=1`);
  await waitUntil(
    async () =>
      new URL(page.url()).searchParams.get("q") === "明月" &&
      (await page.locator(".library-result").innerText()).includes(String(expectedSearch.total)) &&
      (await page.locator(".poem-card:not(.poem-card--skeleton)").count()) === Math.min(libraryPageSize, expectedSearch.total),
    "诗库关键词搜索",
  );
  assert.ok((await page.locator(".library-result").innerText()).includes("关键词「明月」"));
  await page.getByRole("button", { name: "清空诗库搜索" }).click();
  await waitUntil(
    async () =>
      new URL(page.url()).searchParams.get("q") === null &&
      (await page.locator(".library-result").innerText()).includes(String(libraryTotal)),
    "清空诗库搜索",
  );
  await libraryInput.fill("绝对不存在的诗句zzz");
  await libraryInput.press("Enter");
  await page.locator(".state-panel .state-title").filter({ hasText: "没有找到相符的诗篇" }).waitFor();
  assert.equal(await page.locator(".poem-card:not(.poem-card--skeleton)").count(), 0);
  await page.locator(".state-panel").getByRole("button", { name: "清空筛选" }).click();
  await waitUntil(
    async () =>
      new URL(page.url()).search === "" &&
      (await page.locator(".poem-card:not(.poem-card--skeleton)").count()) === libraryPageSize,
    "从空态清空筛选返回全部",
  );

  step("扩展诗库：有注释篇目与仅原文篇目均可正常细读");
  const huajianSearch = await api(
    `/poems?q=${encodeURIComponent("小山重叠金明灭")}&limit=1`,
  );
  const huajianId = huajianSearch.items[0].id;
  await page.goto(`${baseUrl}/library?poem=${encodeURIComponent(huajianId)}`, {
    waitUntil: "networkidle",
  });
  dialog = page.getByRole("dialog");
  await dialog.locator(".poem-reading-title").waitFor();
  assert.equal(await dialog.locator(".poem-reading-title").innerText(), "菩萨蛮·其一");
  assert.equal(await dialog.getByRole("tab").count(), 1);
  assert.equal(
    await dialog.getByRole("tab", { name: "注释" }).getAttribute("aria-selected"),
    "true",
  );
  assert.ok((await dialog.locator(".note-item").count()) > 0);
  await page.keyboard.press("Escape");
  await waitUntil(
    async () => (await page.getByRole("dialog").count()) === 0,
    "关闭花间集注释篇目",
  );

  const rawSearch = await api(
    `/poems?q=${encodeURIComponent("四块玉·别情")}&limit=1`,
  );
  const rawDetail = await api(`/poems/${rawSearch.items[0].id}`);
  await page.goto(`${baseUrl}/library?poem=${encodeURIComponent(rawDetail.poem.id)}`, {
    waitUntil: "networkidle",
  });
  dialog = page.getByRole("dialog");
  await dialog.locator(".poem-reading-title").waitFor();
  assert.equal(await dialog.locator(".poem-reading-title").innerText(), rawDetail.poem.title);
  assert.equal(await dialog.locator(".poem-line").count(), rawDetail.poem.lines.length);
  assert.equal(await dialog.getByRole("tab").count(), 0);
  assert.match(await dialog.locator(".poem-meta-raw").innerText(), /仅原文/);
  assert.match(await dialog.locator(".notes-raw-note").innerText(), /仅收录原文/);
  await dialog.getByRole("button", { name: "复制全诗" }).click();
  await page.locator(".toast", { hasText: "已复制到剪贴板" }).waitFor();
  const rawClipboard = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(rawClipboard.includes(rawDetail.poem.lines[0]));
  await page.keyboard.press("Escape");
  await waitUntil(
    async () => (await page.getByRole("dialog").count()) === 0,
    "关闭仅原文篇目",
  );

  step("诗人：搜索进入诗人小传，再从诗人进入诗篇");
  await globalSearch.fill("李白");
  await poetSuggestion.waitFor();
  await poetSuggestion.click();
  dialog = page.getByRole("dialog");
  await dialog.locator(".poet-profile-name").waitFor();
  assert.equal(await dialog.locator(".poet-profile-name").innerText(), "李白");
  const liBaiDetail = await api("/poets/li-bai");
  assert.equal(await dialog.locator(".poet-poem-item").count(), liBaiDetail.poems.length);
  assert.ok(liBaiDetail.poems.length > 4);
  assert.match(await dialog.locator(".poet-bio-text").innerText(), /浪漫主义诗人/);
  await dialog.locator(".poet-poem-item").filter({ hasText: "静夜思" }).click();
  await waitUntil(
    async () =>
      new URL(page.url()).searchParams.get("poem") === "li-bai-jing-ye-si" &&
      new URL(page.url()).searchParams.get("author") === null,
    "从诗人弹窗切换为诗篇弹窗",
  );
  assert.equal(await page.getByRole("dialog").locator(".poem-reading-title").innerText(), "静夜思");
  await page.getByRole("button", { name: "关闭细读面板" }).click();
  await waitUntil(async () => (await page.getByRole("dialog").count()) === 0, "关闭诗篇弹窗");

  step("诗人页：分页名录、搜索诗人、诗人弹窗与按诗人筛选");
  await page.locator('.side-rail a[href="/poets"]').click();
  await page.locator(".poets-page h1").waitFor();
  const poetsTotal = meta.stats.poets;
  const poetsPageSize = 24;
  await waitUntil(
    async () =>
      (await page.locator(".poet-card:not(.poet-card--skeleton)").count()) === poetsPageSize &&
      (await page.locator(".poets-toolbar-count").innerText()).includes(String(poetsTotal)),
    `诗人页首屏加载 ${poetsTotal} 位诗人中的前 ${poetsPageSize} 位`,
  );
  await page.getByRole("button", { name: "结识更多诗人" }).click();
  await waitUntil(
    async () => (await page.locator(".poet-card:not(.poet-card--skeleton)").count()) === 48,
    "诗人名录加载更多",
  );
  const poetSearchInput = page.locator(".poets-search input");
  await poetSearchInput.fill("绝对不存在的诗人zzz");
  await poetSearchInput.press("Enter");
  await page.locator(".state-panel .state-title").filter({ hasText: "没有找到这位诗人" }).waitFor();
  await page.locator(".state-panel").getByRole("button", { name: "清空搜索" }).click();
  await waitUntil(
    async () =>
      (await page.locator(".poet-card:not(.poet-card--skeleton)").count()) === poetsPageSize &&
      (await page.getByRole("button", { name: "结识更多诗人" }).count()) === 1,
    "清空诗人搜索",
  );

  await poetSearchInput.fill("苏轼");
  await poetSearchInput.press("Enter");
  const expectedPoetSearch = await api(`/poets?q=${encodeURIComponent("苏轼")}&limit=50`);
  await waitUntil(
    async () =>
      (await page.locator(".poet-card:not(.poet-card--skeleton)").count()) === Math.min(poetsPageSize, expectedPoetSearch.total) &&
      (await page.locator(".poets-toolbar-count").innerText()).includes(`找到 ${expectedPoetSearch.total} 位`),
    "诗人名录搜索苏轼",
  );
  const suShiCard = page
    .locator(".poet-card")
    .filter({ has: page.locator(".poet-name", { hasText: "苏轼" }) })
    .first();
  await suShiCard.locator(".poet-card-open").click();
  dialog = page.getByRole("dialog");
  await dialog.locator(".poet-profile-name").waitFor();
  assert.equal(await dialog.locator(".poet-profile-name").innerText(), "苏轼");
  const suShiDetail = await api("/poets/su-shi");
  assert.equal(await dialog.locator(".poet-poem-item").count(), suShiDetail.poems.length);
  assert.ok(suShiDetail.poems.length > 4);
  await dialog.getByRole("button", { name: "在诗库中查看全部" }).click();
  await waitUntil(
    async () =>
      new URL(page.url()).pathname === "/library" &&
      new URL(page.url()).searchParams.get("poet") === "su-shi" &&
      (await page.getByRole("dialog").count()) === 0,
    "从诗人弹窗进入诗库诗人筛选",
  );
  const suShiPoemsTotal = suShiDetail.poems.length;
  const expectedSuShiPage = await api("/poems?poet=su-shi&limit=24");
  await waitUntil(
    async () =>
      (await page.locator(".poem-card:not(.poem-card--skeleton)").count()) === Math.min(24, suShiPoemsTotal) &&
      (await page.locator(".library-result").innerText()).includes(String(suShiPoemsTotal)) &&
      (await page.locator(".active-filter").innerText()).includes("苏轼"),
    `诗库展示苏轼的 ${suShiPoemsTotal} 首诗`,
  );
  assert.deepEqual(
    await page.locator(".poem-card:not(.poem-card--skeleton) .poem-card-title").allInnerTexts(),
    expectedSuShiPage.items.map((item) => item.title),
  );
  await page.locator(".clear-all").click();
  await waitUntil(
    async () =>
      new URL(page.url()).search === "" &&
      (await page.locator(".poem-card:not(.poem-card--skeleton)").count()) === 24,
    "清除诗人筛选",
  );

  step("我的诗笺：跨刷新持久化、移出与再次收藏");
  await page.locator('.side-rail a[href="/favorites"]').click();
  await page.locator(".favorites-page h1").waitFor();
  await waitUntil(
    async () =>
      (await page.locator(".poem-card:not(.poem-card--skeleton)").count()) === 1 &&
      (await page.locator(".poem-card-title").innerText()) === currentTitle,
    "收藏页显示此前收藏的诗",
  );
  const favButtonActive = page.locator(".poem-card-fav");
  assert.equal(await favButtonActive.getAttribute("aria-pressed"), "true");
  await page.reload({ waitUntil: "networkidle" });
  await waitUntil(
    async () => (await page.locator(".poem-card:not(.poem-card--skeleton)").count()) === 1,
    "刷新后收藏仍在",
  );
  await page.locator(".poem-card-fav").click();
  await page.locator(".empty-favorites").waitFor();
  assert.equal(await page.locator(".empty-favorites h2").innerText(), "还没有拾起一片诗意");
  assert.equal(await page.locator(".rail-badge").count(), 0);
  await page.reload({ waitUntil: "networkidle" });
  await page.locator(".empty-favorites").waitFor();

  await page.locator('.side-rail a[href="/library"]').click();
  await waitUntil(
    async () =>
      (await page.locator(".poem-card:not(.poem-card--skeleton)").count()) === 24,
    "返回诗库",
  );
  const firstCardFavorite = page
    .locator(".poem-card")
    .filter({ hasText: "山居秋暝" })
    .first()
    .locator(".poem-card-fav");
  await firstCardFavorite.click();
  await waitUntil(
    async () => (await firstCardFavorite.getAttribute("aria-pressed")) === "true",
    "诗卡上收藏成功",
  );
  await page.locator('.side-rail a[href="/favorites"]').click();
  await waitUntil(
    async () =>
      (await page.locator(".poem-card:not(.poem-card--skeleton)").count()) === 1 &&
      (await page.locator(".poem-card-title").innerText()) === "山居秋暝",
    "再次收藏并持久化",
  );

  step("主题切换：夜读模式、持久化与还原");
  await page.locator('.side-rail .rail-nav a[href="/"]').click();
  await page.locator(".home-page .hero-title").waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "light");
  await page.locator(".topbar .theme-toggle").click();
  await waitUntil(
    async () =>
      (await page.evaluate(() => document.documentElement.dataset.theme)) === "dark" &&
      (await page.evaluate(() => window.localStorage.getItem("shijian:theme:v1"))) === "dark",
    "切换到夜读模式",
  );
  await page.reload({ waitUntil: "networkidle" });
  await page.locator(".hero-title").waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
  await page.locator(".topbar .theme-toggle").click();
  await waitUntil(
    async () => (await page.evaluate(() => document.documentElement.dataset.theme)) === "light",
    "切回日间纸色",
  );

  step("404 与前端路由回退");
  await page.goto(`${baseUrl}/this-page-does-not-exist`, { waitUntil: "networkidle" });
  await page.locator(".not-found-inner h1").waitFor();
  assert.equal(await page.locator(".not-found-inner h1").innerText(), "这条小径，没有通向一首诗");
  await page.getByRole("link", { name: "回到诗库" }).click();
  await waitUntil(async () => new URL(page.url()).pathname === "/library", "从 404 回到诗库");
  await page.locator(".library-page h1").waitFor();

  step("移动端：390px 首页、诗库、全屏弹窗、私人诗笺与无横向溢出");
  mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    locale: "zh-CN",
  });
  mobilePage = await mobileContext.newPage();
  mobilePage.on("pageerror", (error) => errors.push(`mobile pageerror: ${error.message}`));
  mobilePage.on("console", (message) => {
    if (message.type() === "error") errors.push(`mobile console: ${message.text()}`);
  });
  const noOverflow = async (targetPage) => {
    const widths = await targetPage.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
      inner: window.innerWidth,
    }));
    assert.ok(
      widths.scroll <= widths.inner && widths.client <= widths.inner,
      `页面出现横向溢出：${JSON.stringify(widths)}`,
    );
  };

  await mobilePage.goto(baseUrl, { waitUntil: "networkidle" });
  await mobilePage.locator(".hero-title").waitFor();
  assert.equal(await mobilePage.locator(".side-rail").isVisible(), false);
  assert.equal(await mobilePage.locator(".mobile-nav").isVisible(), true);
  await noOverflow(mobilePage);
  const mobileArt = await mobilePage.locator(".hero-art").boundingBox();
  assert.ok(mobileArt && mobileArt.width <= 390);

  await mobilePage.locator('.mobile-nav a[href="/library"]').click();
  await mobilePage.locator(".library-page h1").waitFor();
  await waitUntil(
    async () =>
      (await mobilePage.locator(".poem-card:not(.poem-card--skeleton)").count()) === 24,
    "移动端诗库加载",
  );
  await noOverflow(mobilePage);
  const mobileThemeRow = mobilePage.locator(".filter-row").nth(1);
  await mobileThemeRow.getByRole("button", { name: /^山水/ }).click();
  await waitUntil(
    async () =>
      (await mobilePage.locator(".library-result").innerText()).includes(String(landscapeTotal)) &&
      (await mobilePage.locator(".poem-card:not(.poem-card--skeleton)").count()) === 24,
    "移动端筛选山水",
  );
  await noOverflow(mobilePage);

  await mobilePage.locator(".poem-card-open").first().click();
  await mobilePage.getByRole("dialog").locator(".poem-reading-title").waitFor();
  await waitUntil(async () => {
    const box = await mobilePage.locator(".modal-panel").boundingBox();
    return Boolean(
      box &&
        Math.abs(box.x) <= 1 &&
        Math.abs(box.width - 390) <= 1 &&
        Math.abs(box.height - 844) <= 2,
    );
  }, "移动端全屏弹窗完成入场动画");
  const mobileModalBox = await mobilePage.locator(".modal-panel").boundingBox();
  assert.ok(mobileModalBox, "全屏弹窗应存在");
  assert.ok(Math.abs(mobileModalBox.x) <= 1 && Math.abs(mobileModalBox.width - 390) <= 1);
  assert.ok(Math.abs(mobileModalBox.height - 844) <= 2);
  await noOverflow(mobilePage);
  await mobilePage.getByRole("button", { name: "关闭细读面板" }).click();
  await waitUntil(
    async () => (await mobilePage.getByRole("dialog").count()) === 0,
    "关闭移动端弹窗",
  );

  await mobilePage.locator('.mobile-nav a[href="/favorites"]').click();
  await mobilePage.locator(".favorites-page h1").waitFor();
  await mobilePage.locator(".empty-favorites").waitFor();
  assert.equal(await mobilePage.locator(".empty-favorites h2").innerText(), "还没有拾起一片诗意");
  await noOverflow(mobilePage);
  await mobilePage.locator(".empty-favorites").getByRole("link", { name: "去诗海拾句" }).click();
  await waitUntil(async () => new URL(mobilePage.url()).pathname === "/library", "移动端空态按钮跳转");
  await mobilePage.locator(".library-page h1").waitFor();

  step("控制台与页面异常检查");
  assert.deepEqual(errors, [], `浏览器出现错误：\n${errors.join("\n")}`);
  console.log("\n✅ 端到端检查全部通过");
} catch (error) {
  runError = error;
  console.error("\n❌ 端到端检查失败：", error);
  const outputDir = resolve("test-results");
  mkdirSync(outputDir, { recursive: true });
  if (!page.isClosed()) {
    await page.screenshot({ path: resolve(outputDir, "e2e-failure-desktop.png"), fullPage: false }).catch(() => {});
  }
  if (mobilePage && !mobilePage.isClosed()) {
    await mobilePage.screenshot({ path: resolve(outputDir, "e2e-failure-mobile.png"), fullPage: false }).catch(() => {});
  }
} finally {
  await cleanupFavorites(page).catch(() => {});
  await cleanupFavorites(mobilePage).catch(() => {});
  await desktop.close().catch(() => {});
  if (mobileContext) await mobileContext.close().catch(() => {});
  await browser.close().catch(() => {});
}

if (runError) process.exit(1);

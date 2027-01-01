# 诗笺 · 古诗词阅读 Web 应用

> 以诗为笺，寄意千年。

诗笺是一座可以慢慢读的古诗词小馆：每日一诗、**2,020 首诗词**的开放诗库、**277 位诗人**的名录与小传、带译文 / 注释 / 赏析的细读弹窗，以及随浏览器保存的私人诗笺。

**技术栈：Fastify 5 + TypeScript 后端，React 19 + Vite 7 前端。全项目不使用 Python。**

> 想直接运行？Windows 下双击根目录的 **启动诗笺.cmd**：首次会自动安装依赖、构建并打开网页；之后再次打开即可直接启动。

![诗笺首页](docs/preview-home.png)

## 功能一览

- **每日一诗**：根据上海时区的当天日期从 26 首候选诗中确定性地选出一首，可在首页「换一首」轮换。主视觉使用三套原创 SVG 水墨画（山居、江月、边塞），颜色随日间 / 夜读主题切换。
- **开放诗库**：2,020 首诗词、277 位诗人、12 种心境、9 个时代，覆盖先秦至清；首页「诗海拾贝」仍是 6 首编辑精选。
- **精编与原文并存**：首页与每日一诗来自 44 首精编诗篇，每首都有正文、推荐语、白话译文、字词注释与赏析；另有 1,976 首扩展诗篇，其中 508 首带原书注释，合计 552 首带阅读辅助。仅收原文的扩展篇目会在细读弹窗中明确标注「仅原文」，不会伪造译文。
- **诗库**：支持关键词、朝代、心境、诗人任意组合筛选；列表分页加载；所有筛选条件同步到 URL，可直接分享。
- **全局搜索**：`Ctrl + K` 聚焦；输入时联想诗篇与诗人，支持方向键、Enter、Esc；点击诗篇直接打开细读，点击诗人打开小传。
- **细读弹窗**：按篇目实际内容显示译文 / 注释 / 赏析标签页（支持左右方向键切换），仅有注释时只显示「注释」，仅有原文时给出优雅说明；所有篇目均可收藏、复制全诗、跳转诗人或按主题继续浏览。
- **诗人小传**：277 位诗人的分页名录，可搜索姓名 / 朝代 / 称号；26 位精编小传 + 251 位扩展作者小传，可从诗人直接进入其诗篇或诗库筛选。
- **我的诗笺**：收藏写入服务端 JSON 文件，刷新与重启后仍在；按浏览器设备 ID 隔离，无需登录。
- **日读 / 夜读**：完整设计的浅色纸本与深色夜读两套主题，选择保存在本地。
- **响应式与无障碍**：桌面侧栏、移动底部导航、全屏移动弹窗；焦点陷阱、Esc 关闭、ARIA 标注、跳至正文链接、减少动态效果偏好支持。
- **零外部资源依赖**：不加载远程字体、图片或 CDN，所有插画与图标均随项目构建。

### 界面预览

| 细读弹窗 | 夜读主题 |
| --- | --- |
| ![细读弹窗](docs/preview-poem.png) | ![夜读主题](docs/preview-night.png) |

| 诗库 | 移动端 |
| --- | --- |
| ![诗库](docs/preview-library.png) | ![移动端首页](docs/preview-mobile.png) |

更多预览：[诗人名录](docs/preview-poets.png) · [诗人小传](docs/preview-poet.png)

## 技术栈

| 层次 | 选型 |
| --- | --- |
| 后端 | Fastify 5、TypeScript、Node.js 原生 `http` / `fs`、`@fastify/static` |
| 前端 | React 19、React Router 7、Vite 7、TypeScript、原生 CSS、`lucide-react` 图标 |
| 数据 | TypeScript 数据模块（44 首诗、26 位诗人、12 个主题） |
| 持久化 | `data/favorites.json`（原子写入 + 写入队列） |
| 测试 | Node.js Test Runner + `tsx`（后端集成测试）；`playwright-core`（真实浏览器 E2E） |
| 字体 | 系统字体栈：`STKaiti / KaiTi` 标题、`Noto Serif SC / Songti SC / SimSun` 正文，无远程字体请求 |

## 快速开始

环境要求：**Node.js ≥ 20.19.0**（开发时使用 Node 24.22 与 pnpm 11.28 验证）。建议使用 pnpm。

### 一键启动（Windows）

双击根目录的 [启动诗笺.cmd](启动诗笺.cmd)：

1. 如果本机已经有诗笺在运行，会直接在浏览器里打开它；
2. 如果是首次运行，启动器会检测并自动安装依赖（需要网络）、构建前后端；
3. 启动服务并等到健康检查通过后，自动打开默认浏览器；默认地址为 <http://127.0.0.1:3001>，端口被占用时会自动寻找下一个空闲端口。

关闭终端窗口或按 `Ctrl + C` 即可停止服务。Linux / macOS 可在项目目录执行 `pnpm launch`，效果相同。启动器会优先使用 `pnpm`，找不到时依次尝试本机可用的 pnpm / corepack / npm。

也可以手动启动：

```bash
pnpm install
pnpm dev
```

- 前端开发服务：<http://127.0.0.1:5173>
- Fastify API：<http://127.0.0.1:3001>
- Vite 开发服务器将 `/api` 代理到 `http://127.0.0.1:3001`。可用 `VITE_API_TARGET` 覆盖代理目标。

生产模式：

```bash
pnpm build
pnpm start
```

启动后访问 <http://127.0.0.1:3001>，同一个 Fastify 实例同时提供 API 与前端静态文件，并支持刷新深层路由（如 `/library?theme=山水`）。

### 常用脚本

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` | 并行启动 Fastify 开发进程（`tsx watch`）与 Vite 前端开发服务 |
| `pnpm build` | 清理 `dist/`，编译后端到 `dist/server/`，构建前端到 `dist/web/` |
| `pnpm start` | 启动生产服务，托管 `dist/web/` 与 `/api` |
| `pnpm typecheck` | 分别检查服务端与前端 TypeScript 类型 |
| `pnpm test` | 运行 `tests/api.test.ts` 的 9 组后端 / 目录数据测试，不依赖外部服务 |
| `pnpm e2e` | 针对已经运行的应用执行真实浏览器端到端检查（默认 `http://127.0.0.1:3001`） |
| `pnpm build:corpus` | 可选：从 `.corpus-work/source/` 下的上游 JSON 重新生成扩展诗库（见 `NOTICE.md`） |
| `pnpm launch` | 检查依赖与构建状态，按需安装 / 构建并启动，然后打开浏览器（即一键启动器的跨平台入口） |

运行 E2E 前请确保服务已启动，例如：

```bash
pnpm start
# 在另一个终端
pnpm e2e
```

E2E 默认自动寻找 Windows 上的 Edge / Chrome 或 macOS / Linux 常见浏览器路径；找不到时可用 `BROWSER_PATH` 指定浏览器可执行文件，或用 `APP_URL` 指定被测试地址。例如 PowerShell：

```powershell
$env:BROWSER_PATH = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$env:APP_URL = "http://127.0.0.1:3001"
pnpm e2e
```

当前 E2E 覆盖：首页与轮换、细读弹窗三个标签页与焦点陷阱、复制到剪贴板、收藏 / 取消、全局搜索（键盘与空态）、诗库组合筛选与加载更多、空结果、扩展诗库「只有注释」与「仅原文」两种细读状态、诗人名录分页与搜索、诗人小传与诗人筛选、收藏跨刷新持久化、主题持久化、404 路由回退、390px 移动端布局及页面无横向溢出。

> 在受限终端里，如果 pnpm 无法自动完成 esbuild 安装脚本，请运行 `pnpm approve-builds esbuild`（pnpm 11 会写入 `pnpm-workspace.yaml` 的 `allowBuilds`）。本仓库已包含该配置与 `.npmrc`（`node-linker=hoisted`，兼容 Windows 文件联接）。

## 配置

复制 `.env.example` 为 `.env` 即可；服务入口会通过 Node 自带的 `process.loadEnvFile()` 读取它。

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Fastify 监听地址；需要局域网访问时设为 `0.0.0.0` |
| `PORT` | `3001` | 生产服务端口 |
| `FAVORITES_FILE` | `./data/favorites.json` | 收藏 JSON 文件位置（相对路径按启动目录解析） |
| `WEB_DIST` | `./dist/web` | 前端构建产物目录 |
| `LOG_LEVEL` | `info` | Fastify / Pino 日志级别 |
| `VITE_API_TARGET` | `http://127.0.0.1:3001` | 仅开发模式：Vite 的 API 代理目标 |

## 项目结构

```text
shiyan/
├─ server/
│  └─ src/
│     ├─ index.ts                 # 生产入口：读取环境变量并监听端口
│     ├─ app.ts                   # buildApp：插件、静态托管、统一错误处理
│     ├─ routes.ts                # /api 路由、参数校验、设备 ID 校验
│     ├─ data/
│     │  ├─ poems/{tang,song,other,index}.ts  # 44 首诗词数据与编辑排序
│     │  ├─ poets.ts              # 26 位诗人小传
│     │  ├─ themes.ts             # 12 种心境与时代顺序
│     │  └─ extra/               # 扩展诗库：自动生成的 1976 首诗 + 251 位新诗人，及来源与 MIT 许可
│     └─ lib/
│        ├─ poetry-repository.ts  # 检索、筛选、每日一诗、联想、元数据
│        ├─ favorites-store.ts    # 收藏 JSON 持久化仓库
│        └─ http-error.ts
├─ shared/types.ts                # 前后端共享类型
├─ web/
│  ├─ index.html
│  ├─ public/favicon.svg
│  ├─ vite.config.ts
│  └─ src/
│     ├─ main.tsx / App.tsx
│     ├─ pages/                  # 首页、诗库、诗人、我的诗笺、404
│     ├─ components/             # 搜索、诗卡、弹窗、SVG 水墨画、骨架屏等
│     ├─ state/                  # 主题、提示、元数据、收藏、弹窗 URL 状态
│     ├─ hooks/useAsyncData.ts
│     ├─ lib/                    # API 客户端、格式化、设备 ID
│     └─ styles/                 # 设计变量、布局、组件、页面、弹窗、响应式
├─ tests/
│  ├─ api.test.ts                # 9 组后端集成与数据自洽测试
│  └─ e2e.mjs                    # Playwright 真实浏览器端到端测试
├─ docs/                         # README 使用的界面预览
├─ data/
│  └─ favorites.json             # 收藏初始文件（{}）；运行时写回此文件
├─ scripts/
│  ├─ clean.mjs
│  └─ build-extra-corpus.ts       # 扩展诗库生成器（opencc-js 繁转简、pinyin-pro、去重、初分主题）
├─ package.json
├─ pnpm-workspace.yaml
├─ .npmrc
└─ .env.example
```

## API 速览

所有接口位于 `/api` 下，响应为 JSON。发生错误时统一返回：

```json
{ "error": { "code": "POEM_NOT_FOUND", "message": "诗库中没有找到这首诗。" } }
```

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/health` | 服务健康检查 |
| `GET` | `/api/meta` | 统计、朝代及数量、12 种心境及数量、热门搜索词 |
| `GET` | `/api/poems` | 诗篇列表。查询参数：`q`（关键词，匹配诗题 / 作者 / 正文 / 译文 / 注释等）、`dynasty`、`theme`、`poet`（诗人 id）、`featured`、`page`、`limit`（1–50，默认 12） |
| `GET` | `/api/poems/:id` | 单篇详情：正文、译文、注释、赏析、名句、主视觉题诗等 |
| `GET` | `/api/poets` | 诗人列表（分页）。可选：`featured=true`、`q`（姓名 / 朝代 / 称号 / 小传关键词）、`page`、`limit`（1–100，默认 24）；返回 `items,total,all,page,limit,totalPages,hasMore` |
| `GET` | `/api/poets/:id` | 诗人小传 + 其全部诗篇摘要 |
| `GET` | `/api/daily` | 每日一诗。可选：`date=YYYY-MM-DD`（默认上海时区今天）、`offset`（在候选池中轮换，可为负数） |
| `GET` | `/api/search/suggestions` | 搜索联想：`q` 必填、`limit`（1–8）；返回诗篇与诗人两组建议 |
| `GET` | `/api/favorites` | 当前设备的收藏列表，需要请求头 `X-Device-Id` |
| `PUT` | `/api/favorites/:poemId` | 收藏一首诗，幂等；首次新增返回 `201`，已收藏返回 `200` |
| `DELETE` | `/api/favorites/:poemId` | 从收藏移除一首诗，幂等 |

示例：

```bash
curl "http://127.0.0.1:3001/api/poems?theme=山水&dynasty=唐"
curl "http://127.0.0.1:3001/api/daily?offset=1"
curl -X PUT -H "X-Device-Id: browser-demo-0001" \
  "http://127.0.0.1:3001/api/favorites/wang-wei-shan-ju-qiu-ming"
```

前端可分享的 URL 查询参数：

- 诗篇细读：`?poem=<poemId>`
- 诗人小传：`?author=<poetId>`
- 诗库筛选：`?q=<关键词>&dynasty=<朝代>&theme=<心境>&poet=<诗人 id>`

> 诗人小传的弹窗参数特意使用 `author`，以区别于诗库筛选的 `poet`，因此从诗人小传点击「在诗库中查看全部」会直接得到筛选后的诗库。

## 诗词数据

- **规模**：2,020 首诗词（先秦 333、汉 64、魏晋 1、唐 639、五代 338、宋 370、元 16、明 2、清 257），277 位诗人，9 个时代，12 种心境，26 首每日一诗候选；其中 552 首带阅读辅助（44 首精编有完整译文 / 注释 / 赏析，508 首带原书注释），1,468 首仅收录原文。
- **两层内容**：
  - **精编 44 首**（`server/src/data/poems/` + `poets.ts`）：首页推荐、每日一诗与诗人精选使用这一层。编辑推荐语、白话译文、注释与赏析为本项目编辑撰写；原文取常见教材 / 选本通行本。
  - **扩展 1,976 首**（`server/src/data/extra/corpus.generated.ts`）：整理自开源项目 [chinese-poetry/chinese-poetry](https://github.com/chinese-poetry/chinese-poetry)（MIT）中的《唐诗三百首》《千家诗》《宋词三百首》《花间集》《南唐二主词》《诗经》《楚辞》《曹操集》《纳兰词》以及精选的 14 段元散曲。扩展篇目默认没有译文与赏析；《花间集》《南唐二主词》保留原书简要注释，其余多为原文。自动整理的详细说明、篇数、改动与许可见 [扩展诗库 NOTICE](server/src/data/extra/NOTICE.md) 与 [上游 MIT 许可](server/src/data/extra/UPSTREAM_LICENSE.txt)。
- **关于心境标签**：44 首精编诗篇的主题为人工标注；扩展诗篇的 12 种心境标签由关键词规则自动初分，只用于浏览与检索，不代表文学定评，也不保证每首都完全准确。
- **关于作者小传**：26 位精编诗人小传为编辑撰写；251 位扩展作者的小传多数节选 / 整理自上游作者资料，少数资料较少的作者使用统一说明文字。
- 古籍异文、异体字与标点差异较多，扩展诗库来自自动整理，可能仍有讹字、误标或作者归属问题；如用于教学、出版或商业产品，请以权威校注本重新校订。
- 诗词原文属于公有领域；SVG 水墨画、版式、细读交互与代码为本项目原创实现。
- 如需增补精编篇目，可编辑 `server/src/data/poems/` 中的诗篇，并同步检查 `poems/index.ts` 的 `poemOrder` 与 `poets.ts`。`PoetryRepository` 会在启动时校验作者、主题、每日一诗场景等引用是否一致。
- 如需重新生成扩展诗库：把上游 JSON 按 `scripts/build-extra-corpus.ts` 顶部说明放入 `.corpus-work/source/`，再运行 `pnpm build:corpus`。

## 数据持久化与部署提示

- 收藏按浏览器设备 ID 隔离：首次访问时由前端在 `localStorage` 生成 UUID，并放在 `X-Device-Id` 请求头发送。它不是账号或强身份认证，请把它当作「本浏览器专属的私人诗笺」，不要用于多用户敏感数据。
- 服务端把收藏写入 `FAVORITES_FILE`（默认 `data/favorites.json`）。仓库随附内容为 `{}` 的初始文件；写操作先写临时文件再原子重命名，并用 Promise 队列串行化。
- 单进程 + 单 JSON 文件适合个人 / 小范围使用。若要公开部署或水平扩展，建议替换为数据库与正式的用户认证，并加上限流、HTTPS 与备份。
- 设置 `HOST=0.0.0.0` 可让局域网访问；请只在可信网络中这样做。
- `data/favorites.json.tmp`、`dist/`、`node_modules/`、测试产物均已加入 `.gitignore`；`data/favorites.json` 作为空初始文件保留在仓库中。

## 设计说明

- 色彩：宣纸米色底、松烟墨绿主色、朱砂印色点缀、淡金与玉色辅助；夜读主题使用墨绿夜空与暖金月轮。
- 字体：标题使用楷体（`STKaiti / KaiTi`），正文使用宋体（`Noto Serif SC / SimSun`），在装有对应字体的 Windows 上呈现最佳；其他平台自动回退到系统衬线字体。
- 主视觉：`web/src/components/LandscapeArt.tsx` 中的山居、江月、边塞三套纯 SVG 场景，由渐变、路径、松针 `<use>` 与高斯模糊构成，不依赖位图资源。
- 细节：朱砂印章、竖排题诗、纸面细颗粒、首字水印、按标点智能折行、诗词卡片与诗人字印。
- 无障碍与交互：弹窗打开时焦点进入面板并锁定在面板内、Esc 关闭、关闭后焦点归还触发元素；标签页支持方向键；搜索联想支持键盘选择；颜色与焦点状态均有 `:focus-visible` 提示。

## 验证记录

在最终交付构建上实际运行：

- `pnpm typecheck`：服务端与前端均通过。
- `pnpm test`：9 组测试全部通过（2,020 首 / 277 位诗人的规模与目录自洽、检索筛选、每日一诗上海时区、收藏持久化、静态托管与 SPA 回退）。
- `pnpm build`：服务端 `tsc` 与前端 Vite 生产构建成功。
- `pnpm e2e`（针对 `pnpm start` 启动的 `http://127.0.0.1:3001`）：全部场景通过，浏览器控制台无错误。
- 额外检查了 320、360、390、430、640、768、820、900、1024、1280、1440、1920 宽度下首页、诗库、诗人、我的诗笺均无横向溢出。
- 一键启动器：在全新目录副本中通过 `启动诗笺.cmd` 自动安装依赖、构建并启动，健康检查与页面均返回 200；也验证了已有实例运行时直接打开现有页面。

## 后续可扩展

- 诗词原文的全文检索评分与拼音 / 作者索引
- 个人笔记、读诗计划与分享卡片导出
- SQLite / PostgreSQL 持久化、账号体系与收藏跨设备同步
- 管理端录入与稿件审核

## 许可

- 本项目的原创代码、界面与文档采用 MIT License，见 [LICENSE](LICENSE)。
- 扩展诗库来源与上游许可（MIT）另见 [server/src/data/extra/NOTICE.md](server/src/data/extra/NOTICE.md) 与 [server/src/data/extra/UPSTREAM_LICENSE.txt](server/src/data/extra/UPSTREAM_LICENSE.txt)。古典诗词原文属于公有领域。
- `.github/workflows/ci.yml` 在 GitHub Actions 上执行类型检查、API 测试与生产构建。

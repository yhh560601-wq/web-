/**
 * 把公开领域的古典诗词总集整理为诗笺的扩展诗库。
 *
 * 数据来源（MIT 许可）：https://github.com/chinese-poetry/chinese-poetry
 * 使用前请把所需 JSON 文件放到 .corpus-work/source/ 下（可用 CORPUS_SOURCE_DIR 覆盖）。
 * 运行：pnpm tsx scripts/build-extra-corpus.ts
 *
 * 整理规则：统一转为简体、去重（与 44 首精编诗篇及彼此之间）、整理标题与行、
 * 继承原书注释、按关键词自动初分 12 种心境、为作者生成唯一 id 并补全小传。
 * 自动初分的主题只用于浏览检索，不代表文学定评。
 */
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import * as OpenCC from "opencc-js";
import { pinyin } from "pinyin-pro";
import type { Poem, PoemNote, Poet } from "../shared/types.ts";
import { poets as curatedPoets } from "../server/src/data/poets.ts";
import { poems as curatedPoems } from "../server/src/data/poems/index.ts";
import { themeCatalog } from "../server/src/data/themes.ts";

const SOURCE_ROOT = process.env.CORPUS_SOURCE_DIR
  ? resolve(process.env.CORPUS_SOURCE_DIR)
  : resolve(".corpus-work/source");
const OUTPUT_PATH = resolve("server/src/data/extra/corpus.generated.ts");
const STATS_PATH = resolve(".corpus-work/stats.json");
const t2s = OpenCC.Converter({ from: "t", to: "cn" });

type ExtraPoem = Poem & { translation?: string[]; notes?: PoemNote[]; appreciation?: string[]; blurb?: string };

async function readJson<T = unknown>(relativePath: string): Promise<T> {
  return JSON.parse(await readFile(join(SOURCE_ROOT, relativePath), "utf8")) as T;
}

// ── 基础文本工具 ────────────────────────────────────────────────

const PUNCT = /[\s，。！？；：、,.!?;:“”‘’"'（）()《》〈〉—\-…·•・～~]/g;

function stripPunct(value: string): string {
  return value.replace(PUNCT, "");
}

function hash4(value: string): string {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).padStart(6, "0").slice(-5);
}

function normalizeLine(raw: string): string {
  let value = t2s(String(raw ?? ""))
    .replace(/[\u3000\u00a0]/g, " ")
    .replace(/\r/g, "")
    .replace(/\s+/g, "")
    .replace(/,/g, "，")
    .replace(/\?/g, "？")
    .replace(/!/g, "！")
    .replace(/;/g, "；")
    .replace(/:/g, "：")
    .trim();
  // 去掉总集中夹带的“（……一作……）”校勘小注。
  value = value.replace(/[（(][^（）()]{0,60}一作[^（）()]{0,40}[）)]/g, "");
  value = value.replace(/[（(][^（）()]{0,20}(?:一本|集作|一作)[^（）()]{0,30}[）)]/g, "");
  value = value.replace(/！。/g, "！").replace(/？。/g, "？").replace(/([，。！？；：])\1+/g, "$1");
  return value.trim();
}

function toLines(rawLines: unknown, ensureEnd = false): string[] {
  const list = Array.isArray(rawLines) ? rawLines : [];
  const result: string[] = [];
  for (const entry of list) {
    for (const piece of String(entry ?? "").split(/\r?\n/)) {
      let line = normalizeLine(piece);
      if (!line) continue;
      if (ensureEnd && !/[，。！？；：、,.!?;:…—]$/.test(line)) line += "。";
      result.push(line);
    }
  }
  return result;
}

function collapseSpaces(value: string): string {
  return value.replace(/[\u3000\u00a0]/g, " ").replace(/\s+/g, " ").trim();
}

function normalizeCiTitle(raw: string): string {
  return collapseSpaces(t2s(raw))
    .replace(/[・•]/g, "·")
    .replace(/\s*·\s*/g, "·")
    .replace(/\s+其([一二三四五六七八九十百]+)/g, "·其$1")
    .replace(/\s+/g, "·");
}

function normalizePlainTitle(raw: string): string {
  return collapseSpaces(t2s(raw))
    .replace(/[・•]/g, "·")
    .replace(/\s*·\s*/g, "·")
    .replace(/\s+/g, "·");
}

function normalizeCaoCaoTitle(raw: string): string {
  return collapseSpaces(t2s(raw))
    .replace(/\s+其([一二三四五六七八九十百]+)/g, "（其$1）")
    .replace(/\s+/g, "·");
}

function pinyinSlug(value: string): string {
  const cleaned = value.replace(/[^\u3400-\u9fffA-Za-z0-9]+/g, " ");
  const parts = pinyin(cleaned, { toneType: "none", type: "array" }) as string[];
  return (
    parts
      .join("-")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "poem"
  );
}

// ── 作者整理 ────────────────────────────────────────────────────

const anonymousNames = new Set(["无名氏", "無名氏", "佚名", "不详", "不詳", "亡名氏", "阙名"]);

function canonicalAuthorName(raw: string, context: "normal" | "huajianji" = "normal"): string {
  let name = collapseSpaces(t2s(String(raw ?? "")))
    .replace(/^[（(][^）)]{1,12}[）)]\s*/, "")
    .replace(/[（(][^）)]{0,20}[）)]\s*$/, "")
    .trim();
  if (context === "huajianji") {
    name = name.replace(/\s*[一二三四五六七八九十百]+首$/, "").trim();
  }
  if (!name || anonymousNames.has(name)) return "佚名";
  return name;
}

function cleanBio(raw: unknown, name: string): string {
  let value = t2s(String(raw ?? ""))
    .replace(/\r/g, "\n")
    .replace(/[ \t\u3000\u00a0]+/g, " ")
    .replace(/\s*\n+\s*/g, " ")
    .replace(/\s{2,}/g, " ")
    .replace(new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[：:]\\s*`), "")
    .replace(/^\d{3,4}\s*[—\-－~～至]\s*\d{3,4}[年]?\s*[，,：:]?\s*/, "")
    .replace(/^[-—–\s:：]+/, "")
    .trim();
  if (!value || /^[\s\-—–—.。]+$/.test(value)) return "";
  if (value.length > 170) {
    const candidate = value.slice(0, 170);
    const lastStop = Math.max(
      candidate.lastIndexOf("。"),
      candidate.lastIndexOf("！"),
      candidate.lastIndexOf("？"),
    );
    value = lastStop >= 80 ? candidate.slice(0, lastStop + 1) : `${candidate.slice(0, 165)}…`;
  }
  return value;
}

const CUSTOM_BIOS: Record<string, string> = {
  屈原:
    "约公元前340—前278年，名平，字原，战国时期楚国诗人、政治家。曾任左徒、三闾大夫，后遭谗流放。楚辞的代表作家，作品想象瑰丽、辞采绚烂，开创了中国浪漫主义文学传统。",
  宋玉:
    "战国后期楚国辞赋家，相传为屈原弟子，曾事楚顷襄王。代表作有《九辩》《高唐赋》《神女赋》等，与屈原并称“屈宋”。",
  景差: "战国后期楚国辞赋家，与宋玉、唐勒齐名，作品多已散佚，《楚辞》中《大招》一篇相传为其所作。",
  贾谊: "公元前200—前168年，西汉文学家、政论家，世称“贾生”“贾太傅”。代表作有《过秦论》《吊屈原赋》《鵩鸟赋》等。",
  淮南小山: "西汉淮南王刘安门下文士的合称，其《招隐士》收入《楚辞》，寄寓招贤归隐之意。",
  东方朔: "约公元前161—前93年，字曼倩，西汉文学家、辞赋家，性格诙谐，善辞赋，代表作有《答客难》《七谏》等。",
  庄忌: "西汉辞赋家，会稽吴人，曾在梁孝王门下，其《哀时命》收入《楚辞》。",
  王褒: "西汉辞赋家，字子渊，蜀郡资中人。工诗善赋，代表作有《洞箫赋》等，《楚辞》中收其《九怀》。",
  刘向: "约公元前77—前6年，本名更生，字子政，西汉经学家、目录学家、文学家。曾校阅群书，编订《楚辞》，著有《新序》《说苑》《列女传》等。",
  王逸: "字叔师，南郡宜城人，东汉文学家。所著《楚辞章句》是现存最早的《楚辞》完整注本，并有《九思》收入《楚辞》。",
  李璟:
    "916—961，字伯玉，徐州彭城人，南唐第二位君主，世称南唐中主。与子李煜并称“南唐二主”。词风清丽婉约，今存词数首，以“小楼吹彻玉笙寒”最为人称道。",
  关汉卿:
    "号已斋叟，大都（今北京）人，元代戏曲作家，“元曲四大家”之首。一生创作杂剧六十余种，代表作有《窦娥冤》《救风尘》《单刀会》等；散曲本色当行，豪放泼辣。",
  白朴:
    "1226—约1306，字仁甫，号兰谷，隩州（今山西河曲）人。元代戏曲作家，“元曲四大家”之一。代表作有《梧桐雨》《墙头马上》，散曲清丽俊逸。",
  张可久:
    "约1270—约1350，字小山，庆元（今浙江宁波）人。元代散曲家，专攻散曲，作品清丽典雅，是元代散曲创作数量最多的作家之一。",
  乔吉:
    "约1280—1345，字梦符，号笙鹤翁，太原人，流寓杭州。元代戏曲作家、散曲家，散曲与张可久齐名，风格清丽奇巧。",
  徐再思:
    "字德可，号甜斋，嘉兴（今属浙江）人。元代散曲家，与贯云石（号酸斋）并称“酸甜乐府”，作品清丽婉约，善于写情。",
  周德清:
    "字日湛，号挺斋，高安（今属江西）人。元代音韵学家、散曲家。著《中原音韵》，为北曲创作定下音韵规范，散曲清丽流畅。",
  王和卿:
    "大名（今属河北）人。元代散曲家，与关汉卿交好，作品诙谐幽默、想象奇特，《醉中天·咏大蝴蝶》等流传甚广。",
  睢景臣:
    "字景贤，扬州人，元代散曲家。代表作套数《般涉调·哨遍·高祖还乡》以乡民口吻讽刺帝王，辛辣诙谐，是元代散曲名篇。",
  虞集:
    "1272—1348，字伯生，号道园，祖籍仁寿（今属四川），侨居临川崇仁。元代文学家，“元诗四大家”之一，诗文典雅，亦工散曲。",
  张鸣善:
    "名择，字鸣善，以字行，号顽老子，平阳（今山西临汾）人，家居湖南。元代散曲家，作品多讥讽世态，风格泼辣生动。",
};

const hanChuciAuthors = new Set(["贾谊", "淮南小山", "东方朔", "庄忌", "王褒", "刘向", "王逸"]);
const xianqinChuciAuthors = new Set(["屈原", "宋玉", "景差"]);
const huajianTangAuthors = new Set(["温庭筠", "皇甫松", "韦庄", "薛昭蕴", "牛峤", "张泌"]);

const usedPoetIds = new Set(curatedPoets.map((poet) => poet.id));
const poetByName = new Map<string, Poet>(curatedPoets.map((poet) => [poet.name, poet]));
const extraPoets: Poet[] = [];
const newPoetMeta = new Map<
  string,
  { sources: Set<string>; dynasties: Set<string>; count: number; order: number }
>();
let discoveryCounter = 0;

interface AuthorOptions {
  dynasty: string;
  sourceLabel: string;
  bio?: string;
  quote?: string;
}

function resolveAuthor(rawName: string, options: AuthorOptions): Poet {
  const name = rawName;
  const existing = poetByName.get(name);
  if (existing) return existing;

  let id = pinyinSlug(name);
  if (!id || usedPoetIds.has(id)) {
    let suffix = 2;
    const base = id || "poet";
    while (usedPoetIds.has(`${base}-${suffix}`)) suffix += 1;
    id = `${base}-${suffix}`;
  }
  usedPoetIds.add(id);

  const poet: Poet = {
    id,
    name,
    dynasty: options.dynasty,
    bio: options.bio?.trim() ? options.bio.trim() : "",
    quote: options.quote?.trim() ? options.quote.trim() : "",
    featured: false,
  };
  poetByName.set(name, poet);
  extraPoets.push(poet);
  newPoetMeta.set(poet.id, {
    sources: new Set([options.sourceLabel]),
    dynasties: new Set([options.dynasty]),
    count: 0,
    order: (discoveryCounter += 1),
  });
  return poet;
}

// ── 原书作者小传索引 ────────────────────────────────────────────

interface NamedDesc {
  name: string;
  desc?: string;
  description?: string;
  short_description?: string;
}

const rawTangAuthors = await readJson<NamedDesc[]>("全唐诗/authors.tang.json");
const rawSongPoetAuthors = await readJson<NamedDesc[]>("全唐诗/authors.song.json");
const rawSongCiAuthors = await readJson<NamedDesc[]>("宋词/author.song.json");

const tangBioByName = new Map<string, string>();
for (const item of rawTangAuthors) {
  const name = canonicalAuthorName(item.name);
  const bio = cleanBio(item.desc, name);
  if (bio && !tangBioByName.has(name)) tangBioByName.set(name, bio);
}

const songCiBioByName = new Map<string, string>();
for (const item of rawSongCiAuthors) {
  const name = canonicalAuthorName(item.name);
  const bio = cleanBio(item.short_description || item.description, name);
  if (bio) songCiBioByName.set(name, bio);
}
const songPoemBioByName = new Map<string, string>();
for (const item of rawSongPoetAuthors) {
  const name = canonicalAuthorName(item.name);
  const bio = cleanBio(item.desc, name);
  if (bio && !songPoemBioByName.has(name)) songPoemBioByName.set(name, bio);
}

function getBio(name: string, dynasty: string): string | undefined {
  if (CUSTOM_BIOS[name]) return CUSTOM_BIOS[name];
  if (dynasty === "唐" || dynasty === "五代") {
    return tangBioByName.get(name) ?? songCiBioByName.get(name);
  }
  if (dynasty === "宋") return songCiBioByName.get(name) ?? songPoemBioByName.get(name);
  return undefined;
}

// ── 去重与作品登记 ──────────────────────────────────────────────

const contentKeys = new Set<string>();
const firstLineKeys = new Set<string>();
const titleKeys = new Set<string>();
for (const poem of curatedPoems) {
  const author = canonicalAuthorName(poem.author);
  contentKeys.add(`${author}|${stripPunct(poem.lines.join(""))}`);
  firstLineKeys.add(`${author}|${stripPunct(poem.lines[0] ?? "")}`);
  titleKeys.add(`${author}|${stripPunct(poem.title)}`);
}

const extraPoems: ExtraPoem[] = [];
const importedIds = new Set<string>(curatedPoems.map((poem) => poem.id));
const sourceAdded = new Map<string, number>();
const sourceSkipped = new Map<string, number>();
const allPoems: Poem[] = [...curatedPoems];

interface CandidatePoem {
  title: string;
  authorName: string;
  dynasty: string;
  genre: string;
  lines: string[];
  source: string;
  sourceKey: string;
  notes?: PoemNote[];
  themes?: string[];
  skipDedupe?: boolean;
}

const allThemeIds = new Set(themeCatalog.map((theme) => theme.id));

function acceptPoem(candidate: CandidatePoem): boolean {
  const authorName = candidate.authorName;
  const title = candidate.title.trim();
  const lines = candidate.lines;
  if (!title || lines.length === 0 || authorName === "—") return false;

  const contentKey = `${authorName}|${stripPunct(lines.join(""))}`;
  const firstLineKey = `${authorName}|${stripPunct(lines[0] ?? "")}`;
  const titleKey = `${authorName}|${stripPunct(title)}`;
  if (!candidate.skipDedupe) {
    if (contentKeys.has(contentKey) || firstLineKeys.has(firstLineKey) || titleKeys.has(titleKey)) {
      sourceSkipped.set(candidate.sourceKey, (sourceSkipped.get(candidate.sourceKey) ?? 0) + 1);
      return false;
    }
  }
  contentKeys.add(contentKey);
  firstLineKeys.add(firstLineKey);
  titleKeys.add(titleKey);

  const bio = getBio(authorName, candidate.dynasty);
  const poet = resolveAuthor(authorName, {
    dynasty: candidate.dynasty,
    sourceLabel: candidate.source,
    bio,
    quote: lines[0],
  });
  const meta = newPoetMeta.get(poet.id);
  if (meta) {
    meta.count += 1;
    meta.sources.add(candidate.source);
    meta.dynasties.add(candidate.dynasty);
  }

  const themes = (candidate.themes ?? classifyThemes(title, lines)).filter((theme) =>
    allThemeIds.has(theme),
  );
  const safeThemes = themes.length > 0 ? themes.slice(0, 2) : ["抒怀"];

  let id = `${poet.id}-${pinyinSlug(title).slice(0, 34).replace(/-+$/g, "")}-${hash4(
    `${poet.id}|${title}|${lines[0]}`,
  )}`;
  let unique = 2;
  while (importedIds.has(id)) {
    id = `${poet.id}-${pinyinSlug(title).slice(0, 28).replace(/-+$/g, "")}-${hash4(
      `${poet.id}|${title}|${lines[0]}|${unique}`,
    )}`;
    unique += 1;
  }
  importedIds.add(id);

  const poem: ExtraPoem = {
    id,
    title,
    author: poet.name,
    authorId: poet.id,
    dynasty: candidate.dynasty,
    genre: candidate.genre,
    themes: safeThemes,
    lines,
    source: candidate.source,
    ...(candidate.notes && candidate.notes.length > 0 ? { notes: candidate.notes } : {}),
    famousLine: lines[0]!,
    featured: false,
    daily: false,
  };
  extraPoems.push(poem);
  allPoems.push(poem);
  sourceAdded.set(candidate.sourceKey, (sourceAdded.get(candidate.sourceKey) ?? 0) + 1);
  return true;
}

// ── 自动心境初分 ────────────────────────────────────────────────

interface ThemeRuleV2 {
  id: string;
  title: RegExp[];
  /** 强烈指向该心境的专有词 / 意象词，命中一个就加较多分 */
  strong: string[];
  /** 常见但单独出现不足以定性的陪衬词 */
  weak: string[];
  titleWeight: number;
  strongWeight: number;
  weakWeight: number;
  threshold: number;
}

const themeRulesV2: ThemeRuleV2[] = [
  {
    id: "送别",
    title: [/送/, /^别/, /留别/, /赠别/, /饯别/, /灞上/, /渭城/, /阳关/, /祖席/, /折柳/, /送别/, /别情/, /离别/, /^赠/],
    strong: ["送君", "送客", "送别", "相送", "长亭", "折柳", "离觞", "别酒", "阳关", "渭城", "灞桥", "南浦", "祖席", "征帆", "孤帆", "行客", "别君", "离人", "别恨", "离愁", "离情", "送行", "别离", "饯别", "别筵", "离筵", "征鞍", "行色", "去棹", "别泪", "分手", "赠别", "留别"],
    weak: ["故人", "柳色", "去路", "一杯酒", "劝君", "酒", "柳", "帆", "舟", "亭", "马", "泪"],
    titleWeight: 4.2,
    strongWeight: 2.2,
    weakWeight: 0.3,
    threshold: 2.4,
  },
  {
    id: "边塞",
    title: [/塞/, /从军/, /出关/, /入关/, /关山月/, /燕歌行/, /凉州/, /陇西/, /征人/, /蓟门/, /楼兰/, /少年行/, /老将行/, /陇头/, /军行/, /出塞/, /入塞/],
    strong: ["单于", "匈奴", "楼兰", "胡马", "羌笛", "玉门", "阴山", "大漠", "烽火", "轮台", "雪海", "沙场", "受降城", "燕然", "龙城", "飞将", "胡尘", "胡沙", "羽书", "胡天", "玉关", "沙碛", "边塞", "塞上", "塞下", "边城", "胡虏", "羌管", "边关", "边庭", "牙璋", "凤阙", "蓟城", "狼山", "居延", "属国"],
    weak: ["铁衣", "铁骑", "金甲", "征战", "将军", "吹角", "连营", "关山", "旌旗", "鼓角", "辕门", "戈矛", "征人", "从军", "边月", "凉州", "蓟北", "辽西", "陇头", "青海", "长云", "雪山", "孤城", "边声", "角声"],
    titleWeight: 3.8,
    strongWeight: 2.1,
    weakWeight: 0.35,
    threshold: 2.0,
  },
  {
    id: "节日",
    title: [/元日/, /上元/, /元宵/, /寒食/, /清明/, /端午/, /七夕/, /中秋/, /重阳/, /九日/, /除夕/, /除夜/, /社日/, /人日/, /立春/, /冬至/, /元夕/, /灯夕/, /重午/, /重九/],
    strong: ["屠苏", "桃符", "花灯", "元宵", "元夕", "寒食", "端午", "角黍", "七夕", "乞巧", "牛女", "中秋", "婵娟", "重阳", "茱萸", "除夕", "守岁", "社日", "春社", "人日", "椒盘", "上元", "新桃", "爆竹", "重午", "重九", "彩线", "五色丝", "菖蒲", "艾虎", "香囊", "月饼", "登高", "清明", "菊花酒", "桑落酒"],
    weak: ["灯火", "佳节", "灯", "月", "酒", "菊", "花", "鼓", "笛", "歌", "游", "归", "风", "雨"],
    titleWeight: 4.5,
    strongWeight: 2.2,
    weakWeight: 0.25,
    threshold: 2.4,
  },
  {
    id: "咏史",
    title: [/怀古/, /咏史/, /古意/, /金陵/, /赤壁/, /姑苏/, /隋宫/, /马嵬/, /武侯/, /蜀相/, /贾生/, /西塞山/, /乌衣巷/, /台城/, /华清/, /骊山/, /北固亭/, /京口/, /读史/, /读秦纪/, /题.*祠/, /题.*墓/, /故都/, /故宫/],
    strong: ["兴亡", "王谢", "铜雀", "二乔", "赤壁", "黍离", "霸业", "故宫", "宫阙", "六朝", "前朝", "南朝", "陈宫", "隋宫", "马嵬", "乌衣巷", "华清", "骊山", "北固亭", "京口", "金陵", "秦皇", "汉武", "故国", "玉树后庭", "后庭花", "金谷园", "姑苏台", "馆娃宫", "阿房", "未央", "长乐", "建章", "铜驼", "石马", "陵阙", "遗庙", "故垒", "旧垒"],
    weak: ["千古", "英雄", "成败", "社稷", "山河", "遗事", "旧时", "旧事", "前代", "旧朝", "兴废", "盛衰", "繁华", "寂寞", "冷落", "荒草", "斜阳", "夕阳", "流水", "明月"],
    titleWeight: 4,
    strongWeight: 2,
    weakWeight: 0.35,
    threshold: 1.9,
  },
  {
    id: "田园",
    title: [/田/, /村/, /农/, /牧/, /渔/, /樵/, /桑/, /麻/, /园/, /庄/, /野/, /畦/, /蚕/, /社/, /归田/, /田家/, /农家/, /山居/, /幽居/, /村居/, /村行/, /畲田/, /田舍/],
    strong: ["桑麻", "田园", "田家", "农家", "牧童", "荷锄", "柴门", "荆扉", "稻花", "稻香", "麦苗", "麦花", "豆苗", "锄头", "耕作", "耕田", "织布", "蚕娘", "桑树", "菜畦", "瓜田", "豆棚", "黍稷", "鸡豚", "牛羊", "牧笛", "渔樵", "樵歌", "桑柘", "畦丁", "春耕", "秋收", "稻粱", "蚕桑"],
    weak: ["稻", "麦", "豆", "苗", "锄", "耕", "织", "牛", "羊", "鸡", "犬", "豚", "篱", "菊", "菜", "瓜", "桑", "蚕", "樵", "渔", "畦", "韭", "黍", "稷", "村", "社"],
    titleWeight: 4,
    strongWeight: 1.5,
    weakWeight: 0.3,
    threshold: 3,
  },
  {
    id: "山水",
    title: [/山/, /水/, /湖/, /江/, /河/, /海/, /溪/, /涧/, /潭/, /泉/, /瀑布/, /洞/, /峡/, /洲/, /舟中/, /登/, /望/, /题.*(山|水|湖|寺|亭|楼|壁|石|泉|溪|江)/],
    strong: ["青山", "白云", "流水", "清泉", "明月", "孤云", "瀑布", "峰峦", "江天", "山色", "水光", "溪亭", "山寺", "幽谷", "深林", "空山", "远岫", "孤峰", "烟波", "青峰", "碧水", "飞泉", "寒山", "秋山", "春山", "江流", "湖光", "山光", "水色", "溪流", "清溪", "石径", "松间", "竹径", "云起", "云归", "落日", "斜阳", "烟雨", "飞瀑", "绝顶", "危峰", "翠微", "苍翠", "澄江", "远山", "近水", "江山如画"],
    weak: ["山", "水", "江", "湖", "溪", "峰", "岩", "石", "林", "泉", "潭", "涧", "舟", "帆", "渔", "鹤", "雁", "烟", "雨", "雪", "松", "寺", "楼", "台", "亭", "桥", "沙", "海", "浪", "潮", "岸", "洲", "翠", "碧", "洞", "峡"],
    titleWeight: 2.4,
    strongWeight: 1.5,
    weakWeight: 0.28,
    threshold: 3,
  },
  {
    id: "思乡",
    title: [/乡/, /客/, /旅/, /羁/, /夜/, /秋/, /月/, /除夜/, /除夕/, /寒食/, /清明/, /登高/, /九日/, /中秋/, /望月/, /对月/, /静夜/, /旅夜/, /江上/, /舟中/, /馆/, /宿/, /怀归/, /思归/],
    strong: ["故乡", "故园", "乡心", "乡愁", "家书", "思乡", "望乡", "乡关", "乡梦", "怀归", "思归", "梦归", "异乡", "他乡", "客愁", "羁旅", "飘零", "漂泊", "天涯", "归期", "归路", "故里", "归计", "还家", "离家", "客心", "独夜", "孤舟", "兄弟", "乡音", "乡情", "客舍", "旅舍", "秋思"],
    weak: ["客", "旅", "雁", "月", "夜", "家", "乡", "孤", "梦", "泪", "酒", "霜", "舟"],
    titleWeight: 1.4,
    strongWeight: 2.2,
    weakWeight: 0.25,
    threshold: 2.15,
  },
  {
    id: "咏物",
    title: [/^咏/, /^题.*(梅|兰|竹|菊|莲|石|松|柳|蝉|马|鹰|鹤|月|雪|雨|花|画|扇|琴|剑|茶|酒|云|风|水|山)/, /^(梅|兰|竹|菊|莲|石|松|柳|蝉|鹤|雪|月|牡丹|海棠|芍药|桃花|杏花|梨花|杨花|柳枝|梅花|画眉|鹦鹉|白鹭|孤雁|新雁|早梅|落花|孤松|双燕|画鹰|病马|瘦马|咏.*)$/],
    strong: ["梅花", "牡丹", "海棠", "芍药", "桃花", "杏花", "梨花", "杨花", "垂柳", "杨柳", "黄莺", "杜鹃", "子规", "鹧鸪", "白鹭", "鸿雁", "孤雁", "鹦鹉", "骏马", "老马", "画鹰", "秋蝉", "寒蝉", "鸣蝉", "青松", "孤松", "翠竹", "幽兰", "秋菊", "黄菊", "白莲", "红莲", "芙蓉", "荷花", "白露", "秋霜", "飞雪", "瑞雪", "素月", "玉盘", "冰轮", "瀑布", "长剑", "古剑", "团扇", "纨扇", "素琴", "古琴", "梅", "兰", "竹", "松", "菊", "莲", "蝉", "雪", "柳", "石", "泉", "琴", "剑", "扇", "鹰", "鹤", "雁"],
    weak: ["花", "月", "草", "玉", "冰", "霜", "香", "色", "影", "枝", "叶", "芳", "艳", "清", "幽", "高", "洁", "孤", "独", "声", "形", "红", "白", "素", "寒"],
    titleWeight: 4,
    strongWeight: 0.95,
    weakWeight: 0.25,
    threshold: 3,
  },
  {
    id: "爱情",
    title: [/闺/, /怨/, /思/, /忆/, /无题/, /相思/, /佳人/, /美人/, /春闺/, /秋闺/, /寄内/, /赠内/, /采莲/, /竹枝/, /子夜/, /女冠子/, /怀人/, /有所思/, /情人/, /赠.*妓/, /赠.*歌/, /艳情/, /春情/, /闺情/, /闺怨/],
    strong: ["相思", "鸳鸯", "红豆", "同心", "结发", "巫山", "云雨", "檀郎", "萧郎", "刘郎", "春闺", "香闺", "玉郎", "情郎", "合欢", "双鸳", "双燕", "红颜", "佳人", "美人", "香腮", "鬓云", "罗襦", "罗裙", "画眉", "锦衾", "罗帐", "绣被", "秦楼", "阳台", "红袖", "翠袖", "罗袜", "金钗", "凤钗", "鸾镜", "妆镜", "并蒂", "连理", "比翼", "画扇", "团扇", "秋扇", "玉颜", "泪痕", "断肠", "柔肠", "芳心", "春心", "娇羞", "慵懒"],
    weak: ["妾", "郎", "妆", "泪", "眉黛", "娇", "罗袖", "红烛", "情", "爱", "恨", "愁", "梦", "双", "对", "春", "花", "月", "酒", "香", "玉", "金", "红", "翠"],
    titleWeight: 2.2,
    strongWeight: 1.6,
    weakWeight: 0.28,
    threshold: 2.2,
  },
  {
    id: "家国",
    title: [/国/, /军/, /战/, /从军/, /北征/, /南征/, /出师/, /勤王/, /书愤/, /示儿/, /过零丁洋/, /读.*书/, /有感/, /伤时/, /忧国/, /悯/, /边事/, /闻.*(警|捷|变)/, /时事/, /感事/],
    strong: ["中原", "社稷", "报国", "胡尘", "遗民", "王师", "黎民", "百姓", "苍生", "丹心", "汗青", "神州", "九州", "故国", "故宫", "山河", "兴亡", "干戈", "忧国", "伤时", "胡虏", "烽火", "朝廷", "君王", "天子", "宗庙", "玉关", "王事", "国破", "国难", "国耻", "恢复", "北伐", "抗金", "抗元", "勤王", "忠臣", "烈士", "殉国", "九鼎", "版图", "疆土", "庙堂"],
    weak: ["泪", "战", "兵", "戈", "天下", "万民", "功名", "报君", "太平", "壮心", "壮志", "英雄", "忠", "愤", "悲", "恨", "望", "南望", "北望", "关河", "塞", "军", "国", "君", "王"],
    titleWeight: 2.2,
    strongWeight: 2,
    weakWeight: 0.28,
    threshold: 2.3,
  },
  {
    id: "哲理",
    title: [/有感/, /偶成/, /即事/, /杂诗/, /偶题/, /漫兴/, /遣兴/, /观书/, /题.*(壁|西林|画|石)/, /悟/, /禅/, /寄.*(僧|禅|上人)/, /寓/, /偶作/, /漫书/, /杂兴/, /遣怀/],
    strong: ["人生", "世间", "浮生", "万事", "无常", "此中", "真意", "悠然", "无心", "随缘", "看破", "如梦", "何似", "只缘", "身在", "最高层", "柳暗花明", "禅心", "空门", "忘机", "逍遥", "真趣", "本来", "何处", "谁知", "何须", "何妨", "一任", "安得", "未必", "须知", "莫道", "谁道", "方知", "始知", "不如", "归去", "古今", "天地", "百年", "一身", "万法", "因缘", "因果", "轮回", "菩提", "明镜", "尘埃"],
    weak: ["空", "无", "心", "道", "禅", "悟", "梦", "幻", "真", "假", "清", "闲", "静", "淡", "自然", "烟云", "风雨", "日月", "今古", "来往"],
    titleWeight: 0.8,
    strongWeight: 1.55,
    weakWeight: 0.3,
    threshold: 2.6,
  },
];

function countUniqueMatches(text: string, keywords: string[]): number {
  let hits = 0;
  for (const keyword of keywords) {
    if (text.includes(keyword)) hits += 1;
  }
  return hits;
}

function classifyThemes(title: string, lines: string[]): string[] {
  const body = lines.join("");
  const scored: Array<{ id: string; score: number; threshold: number }> = [];
  for (const rule of themeRulesV2) {
    const titleHit = rule.title.some((pattern) => pattern.test(title)) ? 1 : 0;
    const strongHits = Math.min(3, countUniqueMatches(body, rule.strong));
    const weakHits = Math.min(6, countUniqueMatches(body, rule.weak));
    const score =
      titleHit * rule.titleWeight +
      strongHits * rule.strongWeight +
      weakHits * rule.weakWeight;
    if (score >= rule.threshold) scored.push({ id: rule.id, score, threshold: rule.threshold });
  }
  scored.sort((left, right) => right.score - left.score);
  if (scored.length === 0) return ["抒怀"];
  const result = [scored[0]!.id];
  const second = scored[1];
  if (second && second.score >= second.threshold + 0.12) {
    result.push(second.id);
  }
  return result;
}

// ── 各总集导入 ──────────────────────────────────────────────────

function makeNotes(raw: unknown): PoemNote[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const notes: PoemNote[] = [];
  for (const entry of raw) {
    let text = t2s(String(entry ?? ""))
      .replace(/\s+/g, " ")
      .replace(/^\d+[.、．]\s*/, "")
      .trim();
    if (!text) continue;
    let term = "";
    let meaning = "";
    const dash = text.split(/\s*(?:--|——)\s*/);
    if (dash.length >= 2) {
      term = dash[0]!.replace(/[：:]\s*$/, "").trim();
      meaning = dash.slice(1).join("——").trim();
    } else {
      const colon = /^([^：:]{1,14})[：:](.+)$/.exec(text);
      if (!colon) continue;
      term = colon[1]!.trim();
      meaning = colon[2]!.trim();
    }
    if (!term || !meaning) continue;
    notes.push({ term: term.slice(0, 16), meaning });
    if (notes.length >= 10) break;
  }
  return notes.length > 0 ? notes : undefined;
}

function recordSource(key: string) {
  if (!sourceAdded.has(key)) sourceAdded.set(key, 0);
  if (!sourceSkipped.has(key)) sourceSkipped.set(key, 0);
}

// 1. 唐诗三百首
{
  const sourceKey = "《唐诗三百首》";
  recordSource(sourceKey);
  type BookGroup = { type: string; content: Array<{ chapter: string; subchapter?: string | null; author: string; paragraphs: string[] }> };
  const book = await readJson<{ title: string; content: BookGroup[] }>("蒙学/tangshisanbaishou.json");
  for (const group of book.content) {
    const genre = t2s(group.type).trim();
    for (const entry of group.content) {
      acceptPoem({
        title: normalizePlainTitle(entry.chapter),
        authorName: canonicalAuthorName(entry.author),
        dynasty: "唐",
        genre,
        lines: toLines(entry.paragraphs),
        source: sourceKey,
        sourceKey,
      });
    }
  }
}

// 2. 千家诗
{
  const sourceKey = "《千家诗》";
  recordSource(sourceKey);
  type NestedPoem = { subchapter?: string; paragraphs: string[] };
  type BookGroup = {
    type: string;
    content: Array<{
      chapter: string;
      author: string;
      paragraphs: Array<string | NestedPoem>;
    }>;
  };
  const book = await readJson<{ title: string; content: BookGroup[] }>("蒙学/qianjiashi.json");
  for (const group of book.content) {
    const genre = t2s(group.type).trim();
    for (const entry of group.content) {
      const rawAuthor = collapseSpaces(String(entry.author ?? ""));
      const prefix = /^[（(]([^）)]+)[）)]/.exec(rawAuthor)?.[1] ?? "";
      const dynasty = prefix.includes("唐")
        ? "唐"
        : prefix.includes("明")
          ? "明"
          : "宋";
      const authorName = canonicalAuthorName(rawAuthor);
      const baseTitle = normalizePlainTitle(entry.chapter);
      const hasNestedPoems = entry.paragraphs.some(
        (paragraph) => typeof paragraph !== "string",
      );
      if (hasNestedPoems) {
        // 《千家诗》里组诗（如《秋兴八首》《雪梅二首》）的 paragraphs 是嵌套对象。
        for (const sub of entry.paragraphs) {
          if (typeof sub === "string" || !Array.isArray(sub.paragraphs)) continue;
          const subLabel = normalizePlainTitle(sub.subchapter ?? "");
          const title =
            subLabel && !baseTitle.endsWith(subLabel)
              ? `${baseTitle}·${subLabel}`
              : baseTitle;
          acceptPoem({
            title,
            authorName,
            dynasty,
            genre,
            lines: toLines(sub.paragraphs),
            source: sourceKey,
            sourceKey,
          });
        }
      } else {
        acceptPoem({
          title: baseTitle,
          authorName,
          dynasty,
          genre,
          lines: toLines(entry.paragraphs),
          source: sourceKey,
          sourceKey,
        });
      }
    }
  }
}

// 3. 宋词三百首
{
  const sourceKey = "《宋词三百首》";
  recordSource(sourceKey);
  const book = await readJson<Array<{ author: string; paragraphs: string[]; rhythmic: string }>>(
    "宋词/宋词三百首.json",
  );
  for (const entry of book) {
    const lines = toLines(entry.paragraphs);
    if (lines.length === 0) continue;
    const rhythmic = collapseSpaces(t2s(entry.rhythmic)).replace(/[・•]/g, "·");
    const tune = rhythmic.split("·").filter(Boolean).pop() ?? rhythmic;
    const opening = lines[0]!.split(/[，。！？；]/)[0]?.replace(/[、，。！？；：\s]/g, "").trim() ?? "";
    const title = opening ? `${tune}·${opening}` : tune;
    acceptPoem({
      title,
      authorName: canonicalAuthorName(entry.author),
      dynasty: "宋",
      genre: "词",
      lines,
      source: sourceKey,
      sourceKey,
    });
  }
}

// 4. 花间集（九卷 + 补遗一卷，共十卷）
{
  const sourceKey = "《花间集》";
  recordSource(sourceKey);
  const dir = join(SOURCE_ROOT, "五代诗词/huajianji");
  const files = (await readdir(dir))
    .filter((name) => /^huajianji-.*-juan\.json$/.test(name))
    .sort((left, right) => left.localeCompare(right, "en", { numeric: true }));
  for (const file of files) {
    const entries = JSON.parse(await readFile(join(dir, file), "utf8")) as Array<{
      title: string;
      paragraphs: string[];
      author: string;
      notes?: string[];
    }>;
    for (const entry of entries) {
      const authorName = canonicalAuthorName(entry.author, "huajianji");
      acceptPoem({
        title: normalizeCiTitle(entry.title),
        authorName,
        dynasty: huajianTangAuthors.has(authorName) ? "唐" : "五代",
        genre: "词",
        lines: toLines(entry.paragraphs),
        source: sourceKey,
        sourceKey,
        notes: makeNotes(entry.notes),
      });
    }
  }
}

// 5. 南唐二主词
{
  const sourceKey = "《南唐二主词》";
  recordSource(sourceKey);
  const entries = await readJson<
    Array<{ title: string; paragraphs: string[]; author: string; notes?: string[] }>
  >("五代诗词/nantang/poetrys.json");
  for (const entry of entries) {
    acceptPoem({
      title: normalizeCiTitle(entry.title),
      authorName: canonicalAuthorName(entry.author),
      dynasty: "五代",
      genre: "词",
      lines: toLines(entry.paragraphs),
      source: sourceKey,
      sourceKey,
      notes: makeNotes(entry.notes),
    });
  }
}

// 6. 诗经
{
  const sourceKey = "《诗经》";
  recordSource(sourceKey);
  const entries = await readJson<
    Array<{ title: string; chapter: string; section: string; content: string[] }>
  >("诗经/shijing.json");
  const titleCount = new Map<string, number>();
  for (const entry of entries) {
    const title = t2s(entry.title).trim();
    titleCount.set(title, (titleCount.get(title) ?? 0) + 1);
  }
  for (const entry of entries) {
    const rawTitle = t2s(entry.title).trim();
    const chapter = t2s(entry.chapter).trim();
    const section = t2s(entry.section).trim();
    const title = (titleCount.get(rawTitle) ?? 0) > 1 ? `${rawTitle}（${section}）` : rawTitle;
    const source =
      chapter === "国风" ? `《诗经·${section}》` : `《诗经·${chapter}${section ? `·${section}` : ""}》`;
    acceptPoem({
      title,
      authorName: "佚名",
      dynasty: "先秦",
      genre: "诗经",
      lines: toLines(entry.content),
      source,
      sourceKey,
    });
  }
}

// 7. 楚辞
{
  const sourceKey = "《楚辞》";
  recordSource(sourceKey);
  const entries = await readJson<
    Array<{ title: string; section: string; author: string; content: string[] }>
  >("楚辞/chuci.json");
  for (const entry of entries) {
    const authorName = canonicalAuthorName(entry.author);
    const section = t2s(entry.section).trim();
    const rawTitle = t2s(entry.title).trim();
    const title = section && rawTitle !== section && !rawTitle.startsWith(section)
      ? `${section}·${rawTitle}`
      : rawTitle;
    const dynasty = xianqinChuciAuthors.has(authorName)
      ? "先秦"
      : hanChuciAuthors.has(authorName)
        ? "汉"
        : "先秦";
    acceptPoem({
      title,
      authorName,
      dynasty,
      genre: "楚辞",
      lines: toLines(entry.content),
      source: `《楚辞·${section}》`,
      sourceKey,
    });
  }
}

// 8. 曹操诗集
{
  const sourceKey = "《曹操集》";
  recordSource(sourceKey);
  const entries = await readJson<Array<{ title: string; paragraphs: string[] }>>(
    "曹操诗集/caocao.json",
  );
  for (const entry of entries) {
    const lines = toLines(entry.paragraphs);
    const clauses = lines.flatMap((line) =>
      line.split(/[，。！？；：、]/).map((part) => stripPunct(part)).filter(Boolean),
    );
    const fourCount = clauses.filter((part) => part.length === 4).length;
    const genre = clauses.length > 0 && fourCount / clauses.length >= 0.6 ? "四言古诗" : "乐府";
    acceptPoem({
      title: normalizeCaoCaoTitle(entry.title),
      authorName: "曹操",
      dynasty: "汉",
      genre,
      lines,
      source: sourceKey,
      sourceKey,
    });
  }
}

// 9. 纳兰词
{
  const sourceKey = "《纳兰词》";
  recordSource(sourceKey);
  const entries = await readJson<Array<{ title: string; para: string[]; author: string }>>(
    "纳兰性德/纳兰性德诗集.json",
  );
  for (const entry of entries) {
    acceptPoem({
      title: normalizeCiTitle(entry.title),
      authorName: "纳兰性德",
      dynasty: "清",
      genre: "词",
      lines: toLines(entry.para, true),
      source: sourceKey,
      sourceKey,
    });
  }
}

// 10. 元散曲精选（从公开领域的元曲总集中挑出完整、干净的散曲名篇）
{
  const sourceKey = "《全元散曲》";
  recordSource(sourceKey);
  const yuanRecords = await readJson<
    Array<{ title: string; paragraphs: string[]; author: string }>
  >("元曲/yuanqu.json");
  const selections: Array<{
    author: string;
    match: string;
    title: string;
    take: number;
  }> = [
    { author: "关汉卿", match: "南吕・四块玉别情", title: "四块玉·别情", take: 2 },
    { author: "关汉卿", match: "商调・梧叶儿别情", title: "梧叶儿·别情", take: 2 },
    { author: "白朴", match: "仙吕・寄生草饮", title: "寄生草·饮", take: 5 },
    { author: "张养浩", match: "双调・得胜令四月一日喜雨", title: "得胜令·四月一日喜雨", take: 4 },
    { author: "张养浩", match: "双调・雁儿落兼清江引", title: "雁儿落兼清江引", take: 4 },
    { author: "马致远", match: "南吕・四块玉恬退", title: "四块玉·恬退", take: 8 },
    { author: "张可久", match: "黄钟・人月圆春日次韵", title: "人月圆·春日次韵", take: 4 },
    { author: "乔吉", match: "双调・卖花声悟世", title: "卖花声·悟世", take: 2 },
    { author: "王和卿", match: "越调・天净沙咏秃", title: "天净沙·咏秃", take: 2 },
    { author: "张鸣善", match: "双调・落梅风咏雪", title: "落梅风·咏雪", take: 2 },
    { author: "周德清", match: "正宫・塞鸿秋浔阳即景", title: "塞鸿秋·浔阳即景", take: 3 },
    { author: "虞集", match: "双调・折桂令席上偶谈蜀汉事，因赋短柱体", title: "折桂令·席上偶谈蜀汉事", take: 5 },
    { author: "徐再思", match: "双调・水仙子夜雨", title: "水仙子·夜雨", take: 3 },
    { author: "睢景臣", match: "般涉调・哨遍高祖还乡", title: "哨遍·高祖还乡", take: 5 },
  ];
  for (const selection of selections) {
    const record = yuanRecords.find(
      (entry) => entry.author === selection.author && entry.title === selection.match,
    );
    if (!record) {
      console.warn(`未在元曲语料中找到：${selection.author} ${selection.match}`);
      continue;
    }
    const rawParagraphs = record.paragraphs
      .slice(0, selection.take)
      .map((line) => line.replace(/套数[。.]?$/g, "").trim())
      .filter(Boolean);
    acceptPoem({
      title: selection.title,
      authorName: canonicalAuthorName(selection.author),
      dynasty: "元",
      genre: "曲",
      lines: toLines(rawParagraphs),
      source: sourceKey,
      sourceKey,
    });
  }
}

// ── 补全新诗人的小传与代表句 ────────────────────────────────────

for (const poet of extraPoets) {
  const meta = newPoetMeta.get(poet.id)!;
  const firstPoem = extraPoems.find((poem) => poem.authorId === poet.id);
  if (!poet.quote) poet.quote = firstPoem?.lines[0] ?? "诗以言志，歌以咏言。";
  if (!poet.bio) {
    const sourceNames = [...meta.sources].join("、");
    poet.bio = `生平资料流传较少，${sourceNames}等总集收录其作品 ${meta.count} 首。诗句是走近其人最好的线索。`;
  }
}

// 新作者统计与校验
const finalPoets: Poet[] = [...curatedPoets, ...extraPoets];
const poetIds = new Set(finalPoets.map((poet) => poet.id));
const poetNames = new Set(finalPoets.map((poet) => poet.name));
const poemIds = new Set<string>();
for (const poem of allPoems) {
  if (poemIds.has(poem.id)) throw new Error(`重复的诗篇 id：${poem.id}`);
  poemIds.add(poem.id);
  if (!poetIds.has(poem.authorId)) throw new Error(`找不到作者：${poem.authorId}`);
  if (!poem.themes.every((theme) => allThemeIds.has(theme))) throw new Error(`主题不存在：${poem.title}`);
  if (poem.lines.length === 0) throw new Error(`空正文：${poem.title}`);
}
if (poetIds.size !== finalPoets.length) throw new Error("作者 id 重复");
if (poetNames.size !== finalPoets.length) throw new Error("作者姓名重复");

// 统计概览
const dynasties = new Map<string, number>();
const themes = new Map<string, number>();
const importedByDynasty = new Map<string, number>();
for (const poem of allPoems) {
  dynasties.set(poem.dynasty, (dynasties.get(poem.dynasty) ?? 0) + 1);
  for (const theme of poem.themes) themes.set(theme, (themes.get(theme) ?? 0) + 1);
}
for (const poem of extraPoems) {
  importedByDynasty.set(poem.dynasty, (importedByDynasty.get(poem.dynasty) ?? 0) + 1);
}

const stats = {
  curatedPoems: curatedPoems.length,
  curatedPoets: curatedPoets.length,
  importedPoems: extraPoems.length,
  totalPoems: allPoems.length,
  newPoets: extraPoets.length,
  totalPoets: finalPoets.length,
  sourceAdded: Object.fromEntries(sourceAdded),
  sourceSkipped: Object.fromEntries(sourceSkipped),
  dynasties: Object.fromEntries(dynasties),
  importedByDynasty: Object.fromEntries(importedByDynasty),
  themes: Object.fromEntries(themes),
  longestTitles: [...extraPoems].sort((a, b) => b.title.length - a.title.length).slice(0, 12).map((p) => `${p.author}《${p.title}》(${p.title.length})`),
  sampleTitles: extraPoems.slice(0, 12).map((p) => `${p.author}《${p.title}》[${p.themes.join("/")}]`),
  newPoetSamples: extraPoets.slice(0, 12).map((p) => `${p.name}(${p.dynasty}) ${p.bio.slice(0, 30)}`),
};
await mkdir(resolve(".corpus-work"), { recursive: true });
await writeFile(STATS_PATH, JSON.stringify(stats, null, 2), "utf8");

// 写入生成的 TypeScript 模块
await mkdir(resolve("server/src/data/extra"), { recursive: true });
const output = [
  "// 此文件由 scripts/build-extra-corpus.ts 根据公开领域总集自动整理生成，请勿手动编辑。",
  "// 上游语料：chinese-poetry/chinese-poetry（MIT），详见同目录 NOTICE.md。",
  'import type { Poem, Poet } from "../../../../shared/types.js";',
  "",
  "export const extraPoems: Poem[] = [",
  extraPoems.map((poem) => `  ${JSON.stringify(poem)}`).join(",\n"),
  "];",
  "",
  "export const extraPoets: Poet[] = [",
  extraPoets.map((poet) => `  ${JSON.stringify(poet)}`).join(",\n"),
  "];",
  "",
].join("\n");
await writeFile(OUTPUT_PATH, output, "utf8");

console.log(JSON.stringify(stats, null, 2));
console.log(`\n已写入 ${extraPoems.length} 首扩展诗篇、${extraPoets.length} 位新诗人 → ${OUTPUT_PATH}`);

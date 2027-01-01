import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export interface FavoriteRecord {
  poemId: string;
  savedAt: string;
}

type FavoriteData = Record<string, FavoriteRecord[]>;

function isFavoriteRecord(value: unknown): value is FavoriteRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.poemId === "string" && typeof record.savedAt === "string";
}

function parseFavoriteData(raw: string): FavoriteData {
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("收藏数据的顶层必须是对象。");
  }
  const result: FavoriteData = Object.create(null) as FavoriteData;
  for (const [deviceId, value] of Object.entries(parsed)) {
    if (!Array.isArray(value)) continue;
    result[deviceId] = value.filter(isFavoriteRecord).map((record) => ({
      poemId: record.poemId,
      savedAt: record.savedAt,
    }));
  }
  return result;
}

/**
 * 按浏览器设备 ID 保存收藏，数据落在单个 JSON 文件里。
 * 写入时先写临时文件再原子重命名；并发写入按 Promise 队列串行执行。
 */
export class FavoritesStore {
  private data: FavoriteData = Object.create(null) as FavoriteData;
  private writeChain: Promise<void> = Promise.resolve();
  private initialized = false;

  constructor(private readonly filePath: string) {}

  async init(): Promise<void> {
    if (this.initialized) return;
    await mkdir(dirname(this.filePath), { recursive: true });
    try {
      const raw = await readFile(this.filePath, "utf8");
      this.data = parseFavoriteData(raw);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        this.data = Object.create(null) as FavoriteData;
      } else if (error instanceof SyntaxError) {
        throw new Error(
          `收藏数据文件 ${this.filePath} 不是有效的 JSON，请修复或移除该文件后重试。`,
        );
      } else {
        throw error;
      }
    }
    this.initialized = true;
  }

  private ensureInitialized(): void {
    if (!this.initialized) throw new Error("FavoritesStore 尚未初始化。");
  }

  private persist(): Promise<void> {
    const snapshot = JSON.stringify(this.data, null, 2);
    const temporaryPath = `${this.filePath}.tmp`;
    const write = this.writeChain
      .catch(() => undefined)
      .then(async () => {
        await writeFile(temporaryPath, snapshot, "utf8");
        await rename(temporaryPath, this.filePath);
      });
    this.writeChain = write.catch(() => undefined);
    return write;
  }

  async list(deviceId: string): Promise<FavoriteRecord[]> {
    this.ensureInitialized();
    return [...(this.data[deviceId] ?? [])].sort((left, right) =>
      right.savedAt.localeCompare(left.savedAt),
    );
  }

  async add(
    deviceId: string,
    poemId: string,
  ): Promise<{ savedAt: string; created: boolean }> {
    this.ensureInitialized();
    const list = (this.data[deviceId] ??= []);
    const existing = list.find((record) => record.poemId === poemId);
    if (existing) return { savedAt: existing.savedAt, created: false };
    const savedAt = new Date().toISOString();
    list.unshift({ poemId, savedAt });
    await this.persist();
    return { savedAt, created: true };
  }

  async remove(deviceId: string, poemId: string): Promise<boolean> {
    this.ensureInitialized();
    const list = this.data[deviceId];
    if (!list) return false;
    const next = list.filter((record) => record.poemId !== poemId);
    if (next.length === list.length) return false;
    if (next.length === 0) delete this.data[deviceId];
    else this.data[deviceId] = next;
    await this.persist();
    return true;
  }
}

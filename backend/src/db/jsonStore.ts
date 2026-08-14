import fs from "node:fs";
import path from "node:path";

/**
 * Minimal file-backed collection store.
 *
 * The scaffold intentionally avoids native DB drivers (e.g. better-sqlite3)
 * so `npm install` works reliably in any environment without a C++ toolchain.
 * Swap this out for Postgres/SQLite once the schema stabilizes.
 */
export class JsonStore<T extends { id: string }> {
  private filePath: string;
  private cache: Map<string, T> | null = null;

  constructor(fileName: string, dataDir = path.join(process.cwd(), "data")) {
    fs.mkdirSync(dataDir, { recursive: true });
    this.filePath = path.join(dataDir, fileName);
    if (!fs.existsSync(this.filePath)) {
      fs.writeFileSync(this.filePath, "[]", "utf-8");
    }
  }

  private load(): Map<string, T> {
    if (this.cache) return this.cache;
    const raw = fs.readFileSync(this.filePath, "utf-8");
    const items: T[] = raw.trim() ? JSON.parse(raw) : [];
    this.cache = new Map(items.map((item) => [item.id, item]));
    return this.cache;
  }

  private persist(): void {
    const items = Array.from(this.load().values());
    fs.writeFileSync(this.filePath, JSON.stringify(items, null, 2), "utf-8");
  }

  all(): T[] {
    return Array.from(this.load().values());
  }

  get(id: string): T | undefined {
    return this.load().get(id);
  }

  upsert(item: T): T {
    this.load().set(item.id, item);
    this.persist();
    return item;
  }

  find(predicate: (item: T) => boolean): T[] {
    return this.all().filter(predicate);
  }

  delete(id: string): void {
    this.load().delete(id);
    this.persist();
  }
}

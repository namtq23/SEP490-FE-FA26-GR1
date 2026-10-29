import { migrateQuotation, type LegacyQuotation } from '@/features/quotes/utils/option-migration';
import type { MockDb, MockTable } from './db.types';
import { buildSeed, SEED_VERSION } from './seed';
import { IS_QUOTATION_DEMO } from '@/lib/quotation-demo';

/**
 * Kho mock DUY NHẤT, lưu localStorage (khoá có phiên bản), có sự kiện để mọi feature thấy
 * thay đổi của nhau (gửi duyệt → hàng đợi → duyệt → kho giá → báo giá → báo cáo).
 */
// MOCK_QUOTATION_DEMO: kho mẫu trong trình duyệt, không phải database backend.
// Khi gỡ preview, giữ STORAGE_PREFIX = 'bbk-travel:db'; không xoá store dùng chung của các module khác.
const STORAGE_PREFIX = IS_QUOTATION_DEMO ? 'bbk-travel:quotation-demo:db' : 'bbk-travel:db';
export const STORAGE_KEY = `${STORAGE_PREFIX}:v${SEED_VERSION}`;
const storageKeyOf = (version: number) => `${STORAGE_PREFIX}:v${version}`;

/**
 * Nâng kho của phiên bản cũ thay vì dựng lại (giữ báo giá người dùng đã tạo):
 * v1 → v2: phương án khách sạn (`hotelOptions`, `hotelOption`) → phương án tour (`options`, `option`).
 */
export function migrateDb(db: MockDb, fromVersion: number): MockDb | null {
  if (fromVersion !== 1) return null;
  const legacy = db.quotations as unknown as LegacyQuotation[];
  return { ...db, quotations: legacy.map(migrateQuotation) };
}

export type StoreChangeSource = 'local' | 'reset' | 'external';

export interface StoreChange {
  tables: MockTable[] | 'all';
  source: StoreChangeSource;
}

type Listener = (change: StoreChange) => void;

interface Persisted {
  version: number;
  savedAt: string;
  db: MockDb;
}

export const STORAGE_FULL_MESSAGE = 'Bộ nhớ trình duyệt đã đầy — khôi phục dữ liệu mẫu hoặc xoá nháp cũ';

function getStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

class MockStore {
  private db: MockDb | null = null;
  private listeners = new Set<Listener>();
  private persistError: string | null = null;

  private load(): MockDb {
    if (this.db) return this.db;
    const storage = getStorage();
    try {
      const raw = storage?.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as Persisted) : null;
      if (parsed && parsed.version === SEED_VERSION && parsed.db) {
        this.db = parsed.db;
        return this.db;
      }
      const migrated = this.loadPrevious(storage);
      if (migrated) {
        this.db = migrated;
        this.persist();
        return this.db;
      }
    } catch {
      /* dữ liệu hỏng → dựng lại từ seed */
    }
    this.db = buildSeed();
    this.persist();
    return this.db;
  }

  private loadPrevious(storage: Storage | null): MockDb | null {
    for (let version = SEED_VERSION - 1; version >= 1; version--) {
      const raw = storage?.getItem(storageKeyOf(version));
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Persisted;
      const migrated = parsed.db ? migrateDb(parsed.db, parsed.version) : null;
      storage?.removeItem(storageKeyOf(version));
      return migrated;
    }
    return null;
  }

  private persist(): void {
    const storage = getStorage();
    if (!storage || !this.db) return;
    try {
      const payload: Persisted = { version: SEED_VERSION, savedAt: new Date().toISOString(), db: this.db };
      storage.setItem(STORAGE_KEY, JSON.stringify(payload));
      this.persistError = null;
    } catch {
      this.persistError = STORAGE_FULL_MESSAGE;
    }
  }

  private emit(change: StoreChange): void {
    this.listeners.forEach((l) => l(change));
  }

  /** Đọc (không clone — service phải clone trước khi trả ra ngoài). */
  read<T>(selector: (db: Readonly<MockDb>) => T): T {
    return selector(this.load());
  }

  /** Ghi: chạy `mutate` trên kho, lưu localStorage rồi phát sự kiện. */
  write<T>(tables: MockTable[], mutate: (db: MockDb) => T): T {
    const result = mutate(this.load());
    this.persist();
    this.emit({ tables, source: 'local' });
    return result;
  }

  /** Bộ đếm mã tăng dần (BG-2026-xxxx…). */
  nextCounter(db: MockDb, key: string): number {
    db.counters[key] = (db.counters[key] ?? 0) + 1;
    return db.counters[key];
  }

  /** Khôi phục dữ liệu mẫu. */
  reset(): void {
    this.db = buildSeed();
    this.persist();
    this.emit({ tables: 'all', source: 'reset' });
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Lỗi lưu gần nhất (bộ nhớ đầy) — hiện banner-danger toàn cục. */
  getPersistError(): string | null {
    return this.persistError;
  }

  /** Đồng bộ giữa các tab: tab khác ghi kho → nạp lại và phát sự kiện. */
  listenToOtherTabs(): () => void {
    if (typeof window === 'undefined') return () => undefined;
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      this.db = null;
      this.emit({ tables: 'all', source: 'external' });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }
}

export const mockStore = new MockStore();

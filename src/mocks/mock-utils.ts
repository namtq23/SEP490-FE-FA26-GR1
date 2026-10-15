import { getSessionUserId } from '@/lib/session';
import type { Id } from '@/types/common';
import type { MockDb } from './db.types';

/** Độ trễ giả lập mạng (ms); 0 khi chạy unit test. */
export const MOCK_DELAY_MS = import.meta.env.MODE === 'test' ? 0 : 120;

/** Lỗi nghiệp vụ trả từ mock (câu chữ hiển thị được ngay). */
export class MockError extends Error {
  readonly code: string;
  constructor(message: string, code = 'invalid') {
    super(message);
    this.name = 'MockError';
    this.code = code;
  }
}

/** Chạy `fn` sau độ trễ nhỏ, trả bản sao sâu để UI không sửa trực tiếp vào kho. */
export function respond<T>(fn: () => T, delay = MOCK_DELAY_MS): Promise<T> {
  const ms = MOCK_DELAY_MS === 0 ? 0 : delay;
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        const value = fn();
        resolve(value === undefined ? value : structuredClone(value));
      } catch (error) {
        reject(error);
      }
    }, ms);
  });
}

let seq = 0;
/** Id mới, duy nhất trong phiên. */
export function newId(prefix: string): Id {
  seq += 1;
  return `${prefix}-${Date.now().toString(36)}${seq.toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}

export function notFound(what: string): never {
  throw new MockError(`Không tìm thấy ${what}`, 'not_found');
}

/** Người đang thao tác (từ phiên demo). */
export function requireActor(db: MockDb): MockDb['users'][number] {
  const id = getSessionUserId();
  const user = db.users.find((u) => u.id === id);
  if (!user) throw new MockError('Phiên đăng nhập đã hết — đăng nhập lại', 'unauthorized');
  return user;
}

export function byId<T extends { id: Id }>(rows: T[], id: Id, what: string): T {
  return rows.find((r) => r.id === id) ?? notFound(what);
}

import type { Id } from '@/types/common';

/** Phiên đăng nhập demo: chỉ lưu id người dùng (không mật khẩu). */
const SESSION_KEY = 'bbk-erp-travel:session';

/** Dự phòng khi không có localStorage (unit test, chế độ riêng tư chặn bộ nhớ). */
let memorySession: Id | null = null;

function storage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function getSessionUserId(): Id | null {
  try {
    const store = storage();
    return store ? store.getItem(SESSION_KEY) : memorySession;
  } catch {
    return memorySession;
  }
}

export function setSessionUserId(userId: Id): void {
  memorySession = userId;
  try {
    storage()?.setItem(SESSION_KEY, userId);
  } catch {
    /* bộ nhớ bị chặn: phiên chỉ sống trong tab */
  }
}

export function clearSession(): void {
  memorySession = null;
  try {
    storage()?.removeItem(SESSION_KEY);
  } catch {
    /* bỏ qua */
  }
}

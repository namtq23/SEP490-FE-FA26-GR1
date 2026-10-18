import type { Id } from '@/types/common';

/** Phiên demo (mock): chỉ lưu id người dùng. Phiên API thật: lưu JWT `accessToken`. */
const SESSION_KEY = 'bbk-erp-travel:session';
const TOKEN_KEY = 'bbk-erp-travel:token';

/** Dự phòng khi không có localStorage (unit test, chế độ riêng tư chặn bộ nhớ). */
const memory = new Map<string, string>();

function storage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function read(key: string): string | null {
  try {
    const store = storage();
    return store ? store.getItem(key) : (memory.get(key) ?? null);
  } catch {
    return memory.get(key) ?? null;
  }
}

function write(key: string, value: string): void {
  memory.set(key, value);
  try {
    storage()?.setItem(key, value);
  } catch {
    /* bộ nhớ bị chặn: phiên chỉ sống trong tab */
  }
}

function remove(key: string): void {
  memory.delete(key);
  try {
    storage()?.removeItem(key);
  } catch {
    /* bỏ qua */
  }
}

export function getSessionUserId(): Id | null {
  return read(SESSION_KEY);
}

export function setSessionUserId(userId: Id): void {
  write(SESSION_KEY, userId);
}

export function getAccessToken(): string | null {
  return read(TOKEN_KEY);
}

export function setAccessToken(token: string): void {
  write(TOKEN_KEY, token);
}

export function clearSession(): void {
  remove(SESSION_KEY);
  remove(TOKEN_KEY);
}

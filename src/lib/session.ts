import type { Id } from '@/types/common';

/** Phiên đăng nhập demo: chỉ lưu id người dùng (không mật khẩu). */
const SESSION_KEY = 'bbk-erp-travel:session';
const TOKEN_KEY = 'bbk-erp-travel:token';

/** Dự phòng khi không có localStorage (unit test, chế độ riêng tư chặn bộ nhớ). */
let memorySession: Id | null = null;
let memoryToken: string | null = null;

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

export function getAuthToken(): string | null {
  try {
    const store = storage();
    return store ? store.getItem(TOKEN_KEY) : memoryToken;
  } catch {
    return memoryToken;
  }
}

export function setAuthToken(token: string): void {
  memoryToken = token;
  try {
    storage()?.setItem(TOKEN_KEY, token);
  } catch {
    /* bộ nhớ bị chặn: phiên chỉ sống trong tab */
  }
}

export function clearSession(): void {
  memorySession = null;
  memoryToken = null;
  try {
    storage()?.removeItem(SESSION_KEY);
    storage()?.removeItem(TOKEN_KEY);
  } catch {
    /* bỏ qua */
  }
}

type SessionExpiryListener = () => void;
const expiryListeners = new Set<SessionExpiryListener>();

export function onSessionExpired(listener: SessionExpiryListener): () => void {
  expiryListeners.add(listener);
  return () => {
    expiryListeners.delete(listener);
  };
}

export function notifySessionExpired(): void {
  clearSession();
  expiryListeners.forEach((fn) => {
    try {
      fn();
    } catch {
      /* bỏ qua lỗi listener */
    }
  });
}

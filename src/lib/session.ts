import type { Id } from '@/types/common';
import { IS_QUOTATION_DEMO } from './quotation-demo';

/** Phiên đăng nhập demo: chỉ lưu id người dùng (không mật khẩu). */
const SESSION_KEY = 'bbk-travel:session';
const TOKEN_KEY = 'bbk-travel:token';

/** Dự phòng khi không có localStorage (unit test, chế độ riêng tư chặn bộ nhớ). */
// MOCK_QUOTATION_DEMO: tài khoản seller mẫu. Khi gỡ preview, khởi tạo memorySession = null.
let memorySession: Id | null = IS_QUOTATION_DEMO ? 'u-thuha' : null;
let memoryToken: string | null = null;

function storage(): Storage | null {
  // MOCK_QUOTATION_DEMO: sessionStorage tách phiên mẫu khỏi token thật trong localStorage.
  // Khi gỡ preview, trả window.localStorage như luồng đăng nhập thật bình thường.
  try {
    return typeof window !== 'undefined'
      ? IS_QUOTATION_DEMO
        ? window.sessionStorage
        : window.localStorage
      : null;
  } catch {
    return null;
  }
}

export function getSessionUserId(): Id | null {
  try {
    const store = storage();
    return store ? (store.getItem(SESSION_KEY) ?? memorySession) : memorySession;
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

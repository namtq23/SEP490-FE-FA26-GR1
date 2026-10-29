import { afterEach, describe, expect, it, vi } from 'vitest';
import { quotationDemoEnabled } from './quotation-demo';

// MOCK_QUOTATION_DEMO: test riêng của preview, xoá cùng quotation-demo.ts khi gỡ chế độ mẫu.

class MemoryStorage implements Storage {
  private values = new Map<string, string>();
  get length() {
    return this.values.size;
  }
  clear() {
    this.values.clear();
  }
  getItem(key: string) {
    return this.values.get(key) ?? null;
  }
  key(index: number) {
    return [...this.values.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.values.delete(key);
  }
  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
}

function browser(hostname = 'localhost', search = '?demo=quotation') {
  return {
    location: { hostname, search },
    sessionStorage: new MemoryStorage(),
    localStorage: new MemoryStorage(),
  } as unknown as Window;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('local quotation preview', () => {
  it('requires explicit opt-in and persists only in this tab', () => {
    const tab = browser('localhost', '');
    expect(quotationDemoEnabled(tab, true)).toBe(false);
    tab.location.search = '?demo=quotation';
    expect(quotationDemoEnabled(tab, true)).toBe(true);
    tab.location.search = '';
    expect(quotationDemoEnabled(tab, true)).toBe(true);
    expect(quotationDemoEnabled(browser('localhost', ''), true)).toBe(false);
  });

  it('cannot be enabled on production or remote hosts', () => {
    expect(quotationDemoEnabled(browser(), false)).toBe(false);
    expect(quotationDemoEnabled(browser('example.com'), true)).toBe(false);
    expect(quotationDemoEnabled(undefined, true)).toBe(false);
  });

  it('isolates authentication and clearing demo session from the real login', async () => {
    const tab = browser();
    tab.localStorage.setItem('bbk-travel:session', '7');
    tab.localStorage.setItem('bbk-travel:token', 'real-token');
    vi.stubGlobal('window', tab);
    const session = await import('./session');
    const config = await import('./config');
    expect(config.USE_MOCK).toBe(true);
    expect(config.isMock('catalog')).toBe(true);
    expect(session.getSessionUserId()).toBe('u-thuha');
    expect(session.getAuthToken()).toBeNull();
    session.setSessionUserId('u-minh');
    session.clearSession();
    expect(tab.localStorage.getItem('bbk-travel:session')).toBe('7');
    expect(tab.localStorage.getItem('bbk-travel:token')).toBe('real-token');
  });
});

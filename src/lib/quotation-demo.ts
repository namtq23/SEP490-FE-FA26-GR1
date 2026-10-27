/**
 * MOCK_QUOTATION_DEMO — CHỈ DÙNG DỮ LIỆU MẪU, KHÔNG ĐỌC/GHI DB BACKEND.
 * File này bật preview bằng ?demo=quotation và giữ chế độ trong tab hiện tại.
 * Khi API báo giá hoàn thiện: gỡ theo MOCK_QUOTATION_DEMO.md ở gốc dự án.
 * Tìm toàn bộ phần cần gỡ bằng: rg -n 'MOCK_QUOTATION_DEMO|quotation-demo|QuotationDemoBanner' src
 */
const MODE_KEY = 'bbk-travel:quotation-demo';
export const QUOTATION_DEMO_URL = '/quotes/q-0142?demo=quotation';

/** A local, opt-in preview. Reload when entering/leaving so every service uses one data source. */
export function quotationDemoEnabled(browser: Window | undefined, development: boolean): boolean {
  if (!development || !browser || !['localhost', '127.0.0.1', '[::1]'].includes(browser.location.hostname))
    return false;
  try {
    if (new URLSearchParams(browser.location.search).get('demo') === 'quotation') {
      browser.sessionStorage.setItem(MODE_KEY, 'true');
      return true;
    }
    return browser.sessionStorage.getItem(MODE_KEY) === 'true';
  } catch {
    return new URLSearchParams(browser.location.search).get('demo') === 'quotation';
  }
}

export const IS_QUOTATION_DEMO = quotationDemoEnabled(
  typeof window === 'undefined' ? undefined : window,
  import.meta.env.DEV,
);

export function exitQuotationDemo(): void {
  try {
    window.sessionStorage.removeItem(MODE_KEY);
  } finally {
    window.location.assign('/quotes');
  }
}

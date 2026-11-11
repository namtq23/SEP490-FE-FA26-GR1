import { useSyncExternalStore } from 'react';

export type UiLang = 'vi' | 'en';

const read = (): UiLang => (document.documentElement.lang.toLowerCase().startsWith('en') ? 'en' : 'vi');

const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  return () => observer.disconnect();
};

/**
 * Ngôn ngữ giao diện theo `<html lang>`. Bộ chuyển ngôn ngữ (khi có) chỉ cần đặt
 * `document.documentElement.lang = 'en' | 'vi'`; mọi nơi dùng hook này tự đổi theo.
 */
export function useDocumentLang(): UiLang {
  return useSyncExternalStore(subscribe, read, () => 'vi');
}

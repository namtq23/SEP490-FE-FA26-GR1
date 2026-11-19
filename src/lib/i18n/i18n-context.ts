import { createContext, useContext } from 'react';
import type { Messages } from './messages';

export type Lang = 'vi' | 'zh';
export const LANGS: Lang[] = ['vi', 'zh'];
export const LANG_STORAGE_KEY = 'bbk_ui_lang';
/** Giá trị gán cho <html lang> (đúng mã BCP 47 cho trình đọc màn hình và font CJK). */
export const HTML_LANG: Record<Lang, string> = { vi: 'vi', zh: 'zh-CN' };

export interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  /** Từ điển của ngôn ngữ đang chọn. */
  t: Messages;
}

export const LanguageContext = createContext<LanguageContextValue | null>(null);

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage phải dùng bên trong LanguageProvider');
  return ctx;
}

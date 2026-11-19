import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { HTML_LANG, LANGS, LANG_STORAGE_KEY, LanguageContext, MESSAGES, type Lang } from '@/lib/i18n';

function readLang(): Lang {
  try {
    const v = window.localStorage.getItem(LANG_STORAGE_KEY);
    return LANGS.includes(v as Lang) ? (v as Lang) : 'vi';
  } catch {
    return 'vi';
  }
}

/** Ngôn ngữ giao diện (vi/zh): lưu localStorage, gắn <html lang>, cấp từ điển qua useLanguage(). */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readLang);

  useEffect(() => {
    document.documentElement.lang = HTML_LANG[lang];
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      /* bộ nhớ bị chặn: ngôn ngữ chỉ giữ trong phiên */
    }
  }, []);

  const value = useMemo(() => ({ lang, setLang, t: MESSAGES[lang] }), [lang, setLang]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

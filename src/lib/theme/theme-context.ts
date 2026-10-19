import { createContext, useContext } from 'react';

export type ThemeSetting = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

/** Khoá localStorage — index.html đọc cùng khoá để gắn lớp trước khi vẽ (không nháy). */
export const THEME_STORAGE_KEY = 'bbk-erp-travel:theme';

export interface ThemeContextValue {
  theme: ThemeSetting;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemeSetting) => void;
}

export const ThemeContext = createContext<ThemeContextValue>({
  theme: 'system',
  resolvedTheme: 'light',
  setTheme: () => undefined,
});

/** Theme sáng/tối: lớp `.dark`/`.light` trên <html>; "system" theo prefers-color-scheme. */
export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

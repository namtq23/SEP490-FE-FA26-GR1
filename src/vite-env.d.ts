/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USE_MOCK?: string;
  readonly VITE_API_BASE_URL?: string;
  /** Feature dùng API thật dù VITE_USE_MOCK=true, vd "auth,suppliers". */
  readonly VITE_REAL_API_FEATURES?: string;
  readonly VITE_DEMO_TODAY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

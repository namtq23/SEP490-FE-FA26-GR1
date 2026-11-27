import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
  test: {
    // Mặc định node cho test logic thuần (.test.ts, nhanh hơn). Test component/hook (.test.tsx) cần DOM
    // thật (render, renderHook) → tự khai `// @vitest-environment jsdom` ở đầu file đó (Vitest đọc docblock
    // này per-file; vitest 4 không còn hỗ trợ environmentMatchGlobs).
    environment: 'node',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    // Test dùng kho mock dùng chung → luôn chạy chế độ mock, không phụ thuộc `.env` của từng máy (issue #39).
    env: { VITE_USE_MOCK: 'true' },
    // `npm run test:coverage` → bảng tóm tắt trên console + báo cáo HTML tại coverage/index.html.
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      // src/test/setup.ts: chỉ import matcher jest-dom, không có logic.
      exclude: ['src/**/*.test.{ts,tsx}', 'src/**/*.d.ts', 'src/main.tsx', 'src/test/setup.ts'],
      reporter: ['text-summary', 'html', 'lcov'],
      reportsDirectory: 'coverage',
    },
  },
});

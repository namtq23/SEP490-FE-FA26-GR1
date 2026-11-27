import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    // Test dùng kho mock dùng chung → luôn chạy chế độ mock, không phụ thuộc `.env` của từng máy (issue #39).
    env: { VITE_USE_MOCK: 'true' },
    // `npm run test:coverage` → bảng tóm tắt trên console + báo cáo HTML tại coverage/index.html.
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/**/*.d.ts', 'src/main.tsx'],
      reporter: ['text-summary', 'html', 'lcov'],
      reportsDirectory: 'coverage',
    },
  },
});

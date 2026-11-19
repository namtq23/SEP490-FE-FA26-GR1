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
  },
});

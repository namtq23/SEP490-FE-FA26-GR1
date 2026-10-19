import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
  // Nhiều dev server chạy song song phải dùng cacheDir riêng (dùng chung làm hỏng bundle → "Invalid hook call").
  cacheDir: process.env.VITE_CACHE_DIR || 'node_modules/.vite',
  // Mặc định 5174; công cụ preview có thể cấp cổng khác qua biến PORT khi 5174 đang bận.
  // `/api` → BE (docker compose ở :3000) để gọi API thật không vướng CORS. Đổi đích bằng VITE_API_PROXY_TARGET.
  server: {
    port: Number(process.env.PORT) || 5174,
    proxy: {
      '/api': { target: process.env.VITE_API_PROXY_TARGET || 'http://localhost:3000', changeOrigin: true },
    },
  },
  preview: { port: Number(process.env.PORT) || 5174 },
  build: {
    // Không tách vendor thủ công: chia react/vendor/radix thành nhiều chunk tạo import vòng giữa các chunk
    // → lỗi "Cannot access 'x' before initialization" ở bản build. Để Rollup tự chia theo route.
    chunkSizeWarningLimit: 1500,
  },
});

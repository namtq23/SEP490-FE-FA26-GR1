import fs from 'node:fs';
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/**
 * Tệp OCR đọc MRZ hộ chiếu (tesseract.js) phục vụ tại `/tesseract/*` từ node_modules — không tải từ CDN,
 * ảnh hộ chiếu không rời trình duyệt. Chỉ tải khi người dùng bấm "Đọc từ ảnh hộ chiếu" (~7 MB, trình duyệt cache).
 */
const OCR_FILES: Record<string, string> = {
  'worker.min.js': 'tesseract.js/dist/worker.min.js',
  'tesseract-core-lstm.wasm.js': 'tesseract.js-core/tesseract-core-lstm.wasm.js',
  'tesseract-core-simd-lstm.wasm.js': 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js',
  'tesseract-core-relaxedsimd-lstm.wasm.js': 'tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js',
  'eng.traineddata.gz': '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
};
const ocrFile = (name: string) => path.resolve(import.meta.dirname, 'node_modules', OCR_FILES[name]);
function ocrAssets(): Plugin {
  return {
    name: 'bbk-ocr-assets',
    configureServer(server) {
      server.middlewares.use('/tesseract', (req, res, next) => {
        const name = (req.url ?? '').replace(/^\//, '').split('?')[0];
        if (!OCR_FILES[name]) return next();
        res.setHeader('Content-Type', name.endsWith('.js') ? 'text/javascript' : 'application/gzip');
        fs.createReadStream(ocrFile(name)).pipe(res);
      });
    },
    generateBundle() {
      for (const name of Object.keys(OCR_FILES))
        this.emitFile({
          type: 'asset',
          fileName: `tesseract/${name}`,
          source: fs.readFileSync(ocrFile(name)),
        });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), ocrAssets()],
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

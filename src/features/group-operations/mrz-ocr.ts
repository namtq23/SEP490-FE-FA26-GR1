import { parseMrz, type MrzResult } from './mrz';

/*
 * OCR dòng MRZ ngay trên trình duyệt (tesseract.js, tải lười). Tệp worker / lõi wasm / dữ liệu chữ phục vụ
 * tại `/tesseract/*` (vite.config.ts) — ảnh hộ chiếu không gửi ra ngoài.
 */
export type OcrStage = 'loading' | 'reading';

/** Cắt phần dưới ảnh (vùng MRZ), phóng to, xám + tăng tương phản cho OCR dễ đọc. */
async function mrzCanvas(blob: Blob, bottomShare: number) {
  const bitmap = await createImageBitmap(blob);
  const sy = Math.round(bitmap.height * (1 - bottomShare));
  const sh = bitmap.height - sy;
  const scale = Math.min(3, Math.max(1, 1800 / bitmap.width));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(sh * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.filter = 'grayscale(1) contrast(1.6)';
  ctx.drawImage(bitmap, 0, sy, bitmap.width, sh, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

export async function readMrz(blob: Blob, onStage?: (stage: OcrStage) => void): Promise<MrzResult | null> {
  onStage?.('loading');
  const { createWorker, OEM, PSM } = await import('tesseract.js');
  const base = new URL('/tesseract', window.location.origin).href;
  const worker = await createWorker('eng', OEM.LSTM_ONLY, {
    workerPath: `${base}/worker.min.js`,
    corePath: base,
    langPath: base,
    gzip: true,
  });
  try {
    await worker.setParameters({
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<',
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
    });
    onStage?.('reading');
    // MRZ nằm ở đáy trang thông tin; ảnh chụp lệch / có viền thì thử vùng rộng hơn rồi cả ảnh.
    for (const share of [0.3, 0.5, 1]) {
      const { data } = await worker.recognize(await mrzCanvas(blob, share));
      const result = parseMrz(data.text);
      if (result) return result;
    }
    return null;
  } finally {
    await worker.terminate();
  }
}

/** base64 (tài liệu đoàn) → Blob để OCR. */
export function base64Blob(contentBase64: string, mimeType: string) {
  const bytes = Uint8Array.from(atob(contentBase64), (c) => c.charCodeAt(0));
  return new Blob([bytes], { type: mimeType });
}

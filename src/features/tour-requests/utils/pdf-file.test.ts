import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '@/lib/http-client';
import { tourRequestAiService } from '../services/tour-request-ai.api';
import { fileToBase64, MAX_PDF_BYTES, pageList, pdfFileProblem, pdfSummary } from './pdf-file';

afterEach(() => vi.restoreAllMocks());

describe('file PDF đối tác', () => {
  it('chỉ nhận PDF, không rỗng, tối đa 10 MB', () => {
    expect(pdfFileProblem({ name: 'yc.pdf', type: 'application/pdf', size: 1000 })).toBeNull();
    expect(pdfFileProblem({ name: 'YC.PDF', type: '', size: 1000 })).toBeNull();
    expect(pdfFileProblem({ name: 'yc.docx', type: 'application/msword', size: 1000 })).toMatch(/Chỉ nhận/);
    expect(pdfFileProblem({ name: 'yc.pdf', type: 'application/pdf', size: 0 })).toMatch(/rỗng/);
    expect(pdfFileProblem({ name: 'yc.pdf', type: 'application/pdf', size: MAX_PDF_BYTES + 1 })).toMatch(
      /10 MB/,
    );
  });

  it('mã hoá base64 đúng cả file lớn hơn một khối', async () => {
    const bytes = new Uint8Array(70_000).map((_, i) => i % 256);
    const b64 = await fileToBase64(new Blob([bytes]));
    const decoded = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    expect(decoded).toEqual(bytes);
  });

  it('gửi file tới endpoint đọc PDF thành Markdown', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue({});
    await tourRequestAiService.pdfToMarkdown({ fileName: 'yc.pdf', contentBase64: 'JVBERi0=' });
    expect(post).toHaveBeenCalledWith('/ai/documents/pdf-to-markdown', {
      fileName: 'yc.pdf',
      contentBase64: 'JVBERi0=',
    });
  });

  it('tóm tắt trang chữ / trang đọc từ ảnh', () => {
    expect(pageList([1, 2, 3, 5, 7, 8])).toBe('1–3, 5, 7–8');
    expect(pdfSummary({ pages: 18, textPages: [11, 12, 13], ocrPages: [1, 2, 4], emptyPages: [3] })).toBe(
      '18 trang · chữ trang 11–13 · đọc từ ảnh trang 1–2, 4 · ảnh không có chữ trang 3.',
    );
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '@/lib/http-client';
import { tourRequestAiService } from '../services/tour-request-ai.api';
import {
  documentFileProblem,
  documentSummary,
  fileToBase64,
  MAX_DOCUMENT_BYTES,
  pageList,
} from './document-file';

afterEach(() => vi.restoreAllMocks());

describe('file đối tác (PDF/Word)', () => {
  it('nhận PDF, .doc, .docx; không rỗng, tối đa 30 MB', () => {
    const ok = (name: string) => documentFileProblem({ name, type: '', size: 1000 });
    expect([ok('yc.pdf'), ok('YC.PDF'), ok('chuong-trinh.doc'), ok('ct.DOCX')]).toEqual([
      null,
      null,
      null,
      null,
    ]);
    expect(ok('anh.jpg')).toMatch(/Chỉ nhận file PDF hoặc Word/);
    expect(documentFileProblem({ name: 'yc.doc', type: '', size: 0 })).toMatch(/rỗng/);
    expect(documentFileProblem({ name: 'yc.pdf', type: '', size: MAX_DOCUMENT_BYTES + 1 })).toMatch(/30 MB/);
  });

  it('mã hoá base64 đúng cả file lớn hơn một khối', async () => {
    const bytes = new Uint8Array(70_000).map((_, i) => i % 256);
    const b64 = await fileToBase64(new Blob([bytes]));
    const decoded = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    expect(decoded).toEqual(bytes);
  });

  it('gửi file tới endpoint đọc tài liệu thành Markdown', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue({});
    await tourRequestAiService.documentToMarkdown({ fileName: 'ct.doc', contentBase64: '0M8R4A==' });
    expect(post).toHaveBeenCalledWith('/ai/documents/to-markdown', {
      fileName: 'ct.doc',
      contentBase64: '0M8R4A==',
    });
  });

  it('tóm tắt đã đọc từ đâu (PDF theo trang, Word lấy chữ + bảng)', () => {
    expect(pageList([1, 2, 3, 5, 7, 8])).toBe('1–3, 5, 7–8');
    const pages = { textPages: [11, 12, 13], ocrPages: [1, 2, 4], emptyPages: [3] };
    expect(documentSummary({ kind: 'PDF', pages: 18, ...pages })).toBe(
      '18 trang · chữ trang 11–13 · đọc từ ảnh trang 1–2, 4 · ảnh không có chữ trang 3.',
    );
    expect(documentSummary({ kind: 'DOC', pages: 0, textPages: [], ocrPages: [], emptyPages: [] })).toBe(
      'File Word · lấy chữ và bảng (ảnh trong file chưa đọc).',
    );
  });
});

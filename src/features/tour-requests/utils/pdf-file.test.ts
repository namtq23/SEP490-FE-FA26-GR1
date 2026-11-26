import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '@/lib/http-client';
import { tourRequestAiService } from '../services/tour-request-ai.api';
import { fileToBase64, MAX_PDF_BYTES, pdfFileProblem } from './pdf-file';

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

  it('gửi file tới endpoint parse-file', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue({});
    await tourRequestAiService.parseFile({ fileName: 'yc.pdf', contentBase64: 'JVBERi0=' });
    expect(post).toHaveBeenCalledWith('/ai/tour-requests/parse-file', {
      fileName: 'yc.pdf',
      contentBase64: 'JVBERi0=',
    });
  });
});

import { describe, expect, it } from 'vitest';
import { toSheetFile } from './price-sheet.mapper';

describe('toSheetFile (file bảng giá NCC gửi về)', () => {
  it('không có URL thì không có file', () => {
    expect(toSheetFile(null)).toBeUndefined();
  });

  it('lấy tên file từ cuối đường dẫn Cloudinary, bỏ query', () => {
    const file = toSheetFile('https://res.cloudinary.com/x/price-sheets/BangGia_FUR-2026-07.pdf?v=2');
    expect(file).toMatchObject({ name: 'BangGia_FUR-2026-07.pdf', mimeType: 'application/pdf' });
  });

  it('giải mã tên file có dấu và nhận ra ảnh', () => {
    expect(toSheetFile('https://res.cloudinary.com/x/B%E1%BA%A3ng%20gi%C3%A1.png')).toMatchObject({
      name: 'Bảng giá.png',
      mimeType: 'image/png',
    });
    expect(toSheetFile('https://res.cloudinary.com/x/scan.JPG')?.mimeType).toBe('image/jpeg');
  });
});

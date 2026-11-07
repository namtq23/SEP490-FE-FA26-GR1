import { describe, expect, it } from 'vitest';
import { toPriceCell, toPriceCellPatchBody, toSaveCellsMetaBody, toSheetFile } from './price-sheet.mapper';
import { ALL_MARKETS_SEGMENT_ID } from '../utils/all-markets';

const apiCell = {
  id: 7,
  priceSheetId: 3,
  marketSegmentId: null as number | null,
  serviceItemId: 11,
  commonPrice: null,
  offerPrice: 15,
  singleSupplement: null,
  focPaidQuantity: null,
  focFreeQuantity: null,
  extraKmPrice: null,
  note: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('ô không chia phân khúc (bảng giá nhà hàng)', () => {
  it('segment NULL của BE thành cột giả "áp mọi thị trường"', () => {
    expect(toPriceCell(apiCell, 'USD').segmentId).toBe(ALL_MARKETS_SEGMENT_ID);
  });

  it('phân khúc thật vẫn giữ id', () => {
    expect(toPriceCell({ ...apiCell, marketSegmentId: 2 }, 'USD').segmentId).toBe('2');
  });

  it('gửi lên: cột giả thành NULL, phân khúc thật thành số', () => {
    expect(
      toPriceCellPatchBody({ serviceItemId: '11', segmentId: ALL_MARKETS_SEGMENT_ID, offerPrice: 15 }),
    ).toMatchObject({ marketSegmentId: null, serviceItemId: 11, offerPrice: 15 });
    expect(toPriceCellPatchBody({ serviceItemId: '11', segmentId: '2', offerPrice: 15 })).toMatchObject({
      marketSegmentId: 2,
    });
  });
});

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

describe('toSaveCellsMetaBody (meta khi sao chép mùa / nhập Excel)', () => {
  it('không có meta thì không gửi gì', () => {
    expect(toSaveCellsMetaBody(undefined)).toBeUndefined();
  });

  it('đổi id chuỗi của FE sang số — BE từ chối id dạng chuỗi', () => {
    expect(
      toSaveCellsMetaBody({ action: 'copied', sourceSheetId: '12', sourceSeasonId: '3', percent: 0 }),
    ).toEqual({
      action: 'copied',
      sourceSheetId: 12,
      sourceSeasonId: 3,
      percent: 0,
    });
  });

  it('bỏ qua id không được truyền', () => {
    expect(toSaveCellsMetaBody({ action: 'imported' })).toEqual({
      action: 'imported',
      sourceSheetId: undefined,
      sourceSeasonId: undefined,
      percent: undefined,
    });
  });
});

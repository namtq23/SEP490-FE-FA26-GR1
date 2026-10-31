import { describe, expect, it } from 'vitest';
import { joinPriceSource, splitPriceSource } from './attraction-price-source';
describe('Nguồn đối chiếu của giá vé trực tiếp', () => {
  it('giữ nguyên ghi chú nhiều dòng và link nguồn khi mở lại', () => {
    const note = 'Giá mua tại quầy\nTrẻ em dưới 1m được miễn phí';
    expect(splitPriceSource(joinPriceSource(note, 'https://example.com/price.pdf'))).toEqual({
      note,
      url: 'https://example.com/price.pdf',
    });
  });
  it('bỏ file không xoá ghi chú; không coi URL bất kỳ trong ghi chú là file nguồn', () => {
    const note = 'Liên hệ https://example.com trước khi đi';
    expect(splitPriceSource(joinPriceSource(note))).toEqual({ note, url: undefined });
  });
  it('không mở script/blob từ một dòng ghi chú giả dạng nguồn', () => {
    for (const url of ['javascript:alert(1)', 'blob:https://example.com/id']) {
      const raw = `Tài liệu tham khảo: ${url}`;
      expect(splitPriceSource(raw)).toEqual({ note: raw, url: undefined });
    }
  });
});

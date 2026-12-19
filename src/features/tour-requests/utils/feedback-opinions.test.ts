import { describe, expect, it } from 'vitest';
import { aspectLabel, countByTone, groupOpinions, targetLabel, type Opinion } from './feedback-opinions';

const op = (id: number, polarity: number, extra: Partial<Opinion> = {}): Opinion => ({
  id,
  aspect: 'FOOD_QUALITY',
  polarity,
  target: { type: 'RESTAURANT', id: 1, name: 'Nhà hàng A' },
  quote: null,
  quoteVi: null,
  reviewStatus: 'AUTO',
  ...extra,
});
const bus = { type: 'VEHICLE_ROUTE', id: 9, name: 'Hạ Long – Ninh Bình' };

describe('groupOpinions', () => {
  it('gộp ý trùng của nhiều khách thành một dòng, giữ các cách nói khác nhau', () => {
    const groups = groupOpinions({
      pending: false,
      responses: [
        {
          feedbackId: 62,
          opinions: [op(1, -1, { aspect: 'TRANSPORT', target: bus, quoteVi: 'Ngồi xe lâu' })],
        },
        {
          feedbackId: 63,
          opinions: [op(2, -1, { aspect: 'TRANSPORT', target: bus, quoteVi: 'Ngồi xe lâu' })],
        },
        {
          feedbackId: 69,
          opinions: [op(3, -1, { aspect: 'TRANSPORT', target: bus, quoteVi: 'Xe đi lâu quá' })],
        },
      ],
    });
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({
      ids: [1, 2, 3],
      autoIds: [1, 2, 3],
      feedbackIds: [62, 63, 69],
      quotes: ['Ngồi xe lâu', 'Xe đi lâu quá'],
      status: 'AUTO',
    });
  });

  it('xếp chê trước, ý nhiều khách hơn lên trước, nhóm đã loại xuống cuối; trạng thái lẫn → MIXED', () => {
    const groups = groupOpinions({
      pending: false,
      responses: [
        {
          feedbackId: 1,
          opinions: [op(1, 1), op(2, -1, { aspect: 'VALUE' }), op(3, -1), op(5, 0, { aspect: 'PACE' })],
        },
        {
          feedbackId: 2,
          opinions: [
            op(4, -1, { reviewStatus: 'CONFIRMED' }),
            op(6, -1, { aspect: 'GUIDE', reviewStatus: 'REJECTED' }),
          ],
        },
      ],
    });
    expect(groups.map((g) => g.aspect + ':' + g.tone)).toEqual([
      'FOOD_QUALITY:neg',
      'VALUE:neg',
      'FOOD_QUALITY:pos',
      'PACE:neutral',
      'GUIDE:neg',
    ]);
    expect(groups[0]!.status).toBe('MIXED');
    expect(groups[0]!.autoIds).toEqual([3]);
    expect(countByTone(groups)).toEqual({ all: 5, neg: 3, pos: 1, neutral: 1 });
  });
});

describe('nhãn tiếng Việt', () => {
  it('dịch khía cạnh và gọi ý về tour là "Cả tour"', () => {
    expect(aspectLabel('FOOD_DIETARY')).toBe('Món chay / ăn kiêng');
    expect(aspectLabel('UNKNOWN')).toBe('UNKNOWN');
    expect(targetLabel({ type: 'TOUR', id: 3, name: 'Hà Nội – Hạ Long 5N4Đ' })).toBe('Cả tour');
    expect(targetLabel({ type: 'HOTEL', id: 3, name: null })).toBe('Chưa rõ dịch vụ');
    expect(targetLabel(null)).toBe('Cả tour');
  });
});

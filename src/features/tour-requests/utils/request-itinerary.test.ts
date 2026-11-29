import { describe, expect, it } from 'vitest';
import { emptyRow, fromRows, itineraryOf, mealsText, toRows } from './request-itinerary';
import { initialValues, toInput } from './tour-request-form';
import type { TourRequest } from '../services/tour-requests.types';

const day1 = {
  dayNumber: 1,
  title: 'Hà Nội',
  places: ['Lăng Bác', 'Phố cổ'],
  province: 'Hà Nội',
  hotel: 'InterContinental Westlake',
  hotelStars: 5,
  meals: ['L', 'D'],
};

describe('lịch trình khách gửi', () => {
  it('đọc an toàn extraction đã lưu: thiếu/sai dạng thì rỗng, bỏ bữa lạ, sắp theo ngày', () => {
    expect(itineraryOf(null)).toEqual([]);
    expect(itineraryOf({ itinerary: 'x' })).toEqual([]);
    const days = itineraryOf({
      itinerary: [{ dayNumber: 2, title: 'Hạ Long', meals: ['B', 'X'], hotelStars: 9 }, day1],
    });
    expect(days.map((d) => [d.dayNumber, d.title, d.meals, d.hotelStars])).toEqual([
      [1, 'Hà Nội', ['L', 'D'], 5],
      [2, 'Hạ Long', ['B'], null],
    ]);
  });

  it('hàng form ↔ lịch trình: ngày thiếu ở giữa thành hàng trống, bỏ hàng trống ở cuối', () => {
    const rows = toRows(itineraryOf({ itinerary: [day1, { ...day1, dayNumber: 3, title: 'Ninh Bình' }] }));
    expect(rows.map((r) => r.title)).toEqual(['Hà Nội', '', 'Ninh Bình']);
    expect(rows[0].places).toBe('Lăng Bác, Phố cổ');
    const back = fromRows([...rows, emptyRow()]);
    expect(back.map((d) => [d.dayNumber, d.title])).toEqual([
      [1, 'Hà Nội'],
      [2, ''],
      [3, 'Ninh Bình'],
    ]);
    expect(back[0].places).toEqual(['Lăng Bác', 'Phố cổ']);
    expect(mealsText(back[0].meals)).toBe('Trưa · Tối');
  });

  const request = {
    adultCount: 20,
    childCount: 0,
    areaIds: [],
    extraction: { language: 'zh', otherRequests: ['x'], itinerary: [day1] },
  } as unknown as TourRequest;

  it('sửa yêu cầu: giữ các trường khác của extraction, thay lịch trình', () => {
    const values = initialValues(request);
    values.itinerary[0] = { ...values.itinerary[0], hotel: 'Sofitel Metropole' };
    const input = toInput(values, 7, undefined, request.extraction);
    expect(input.extraction).toMatchObject({ language: 'zh', otherRequests: ['x'] });
    expect((input.extraction?.itinerary as { hotel: string }[])[0].hotel).toBe('Sofitel Metropole');
  });

  it('yêu cầu nhập tay không có lịch trình thì không gửi extraction', () => {
    const input = toInput({ ...initialValues(), adultCount: '10' }, 3);
    expect('extraction' in input).toBe(false);
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpError, httpClient } from '@/lib/http-client';
import { tourRequestAiService } from '../services/tour-request-ai.api';
import type { ParseResult, TourRequestExtraction } from '../services/tour-request-ai.types';
import type { TourRequest } from '../services/tour-requests.types';
import { aiErrorMessage, fieldHint, focFor, quoteHref, requestMarkup, splitGroup } from './tour-request-ai';
import { initialValues, toInput } from './tour-request-form';

afterEach(() => vi.restoreAllMocks());

const extraction: TourRequestExtraction = {
  language: 'zh-TW',
  partner: { nameMention: null, confidence: 0 },
  dates: { startDate: '2027-01-20', endDate: '2027-01-23', flexibleDays: 0, evidence: '1月20–23日' },
  durationDays: 4,
  nights: 3,
  guests: { adults: 30, children: 0, guides: 2, evidence: '30位台灣旅客 + 2位領隊' },
  destinations: [
    { mention: '河內', province: 'Hà Nội', evidence: '河內–下龍灣' },
    { mention: '下龍灣', province: 'Quảng Ninh', evidence: '河內–下龍灣' },
  ],
  hotelStars: 4,
  budget: { amountPerPerson: 180, currency: 'USD', evidence: '預算每人約180美元' },
  market: 'TW',
  dietary: [],
  noShopping: true,
  visaNeeded: null,
  otherRequests: [],
  missing: ['Giờ bay'],
  fieldConfidence: { dates: 0.92, guests: 0.97, budget: 0.55, destinations: 0.9 },
};

const parsed: ParseResult = {
  extraction,
  mapped: { partnerCandidates: [], areas: [], marketSegmentId: 2, starTierId: 2 },
  draft: {
    partnerAgentId: null,
    startDate: '2027-01-20',
    endDate: '2027-01-23',
    nights: 3,
    adultCount: 30,
    childCount: 0,
    guideCount: 2,
    areaIds: [1, 17],
    starTierId: 2,
    marketSegmentId: 2,
    budgetPerPerson: 180,
    budgetCurrency: 'USD',
    requirements: 'Không shopping.',
  },
  warnings: ['Chưa xác định đối tác: chọn trong danh sách.'],
};

describe('trợ lý tạo chuyến — gợi ý trên form', () => {
  it('tô vàng trường có độ tin cậy dưới 0,7 và kèm đoạn trích nguồn', () => {
    expect(fieldHint(extraction, 'budget')).toEqual({ low: true, evidence: '預算每人約180美元' });
    expect(fieldHint(extraction, 'guests')).toEqual({ low: false, evidence: '30位台灣旅客 + 2位領隊' });
    expect(fieldHint(extraction, 'destinations').evidence).toBe('河內–下龍灣');
    expect(fieldHint(null, 'dates')).toEqual({ low: false, evidence: null });
  });

  it('báo lỗi AI bằng câu cho saler, luôn còn đường nhập tay', () => {
    expect(aiErrorMessage(new HttpError(503, 'Chức năng AI chưa bật'))).toMatch(/chưa bật.*nhập tay/);
    expect(aiErrorMessage(new HttpError(429, 'x'))).toMatch(/hạn mức/);
    expect(aiErrorMessage(new HttpError(502, 'x'))).toBe('Không đọc được yêu cầu, hãy nhập tay.');
    expect(aiErrorMessage(new HttpError(422, 'Văn bản yêu cầu cần 20–8000 ký tự'))).toBe(
      'Văn bản yêu cầu cần 20–8000 ký tự',
    );
  });

  it('điền form từ bản nháp và gửi kèm văn bản gốc + kết quả tách', () => {
    const values = initialValues(undefined, parsed);
    expect(values).toMatchObject({
      startDate: '2027-01-20',
      adultCount: '30',
      areaIds: [1, 17],
      starTierId: '2',
    });
    const input = toInput(values, 7, { text: 'nguyên văn', parsed });
    expect(input).toMatchObject({
      partnerAgentId: 7,
      nights: 3,
      guideCount: 2,
      areaIds: [1, 17],
      marketSegmentId: 2,
      budgetPerPerson: 180,
      budgetCurrency: 'USD',
      sourceText: 'nguyên văn',
    });
    expect(input.extraction).toBe(extraction);
  });

  it('nhập tay không gửi văn bản gốc và bỏ tiền tệ khi không có ngân sách', () => {
    const input = toInput({ ...initialValues(), adultCount: '10', budgetPerPerson: '' }, 3);
    expect(input).not.toHaveProperty('requestCode');
    expect(input).not.toHaveProperty('sourceText');
    expect(input).toMatchObject({ budgetPerPerson: null, budgetCurrency: null, areaIds: [], nights: null });
  });
});

describe('trợ lý tạo chuyến — tạo báo giá từ gợi ý', () => {
  const request = {
    id: 12,
    partnerAgentId: 7,
    startDate: '2027-01-20',
    adultCount: 28,
    childCount: 2,
    marketSegmentId: 2,
  } as TourRequest;

  it('FOC 1 khách mỗi 15 khách trả tiền, như BE khi ước tính', () => {
    expect([focFor(14), focFor(15), focFor(30), focFor(-1)]).toEqual([0, 1, 2, 0]);
  });

  it('markup điền sẵn = markup tối thiểu; thị trường chưa đặt thì null để form giữ mặc định', () => {
    const segs = [
      { id: '1', markupMinPct: 12 },
      { id: '2', markupMinPct: 0, markupMinUnset: true as const },
      { id: '3', markupMinPct: 0 },
    ];
    expect([1, 2, 3, 9, null].map((id) => requestMarkup(segs, id))).toEqual([12, null, 0, null, null]);
    expect(requestMarkup(undefined, 1)).toBeNull();
  });

  it('tổng số người của yêu cầu đã gồm FOC', () => {
    expect([20, 15, 16, 31, 32, 0, -3].map(splitGroup)).toEqual([
      { paying: 19, foc: 1 },
      { paying: 15, foc: 0 },
      { paying: 15, foc: 1 },
      { paying: 30, foc: 1 },
      { paying: 30, foc: 2 },
      { paying: 0, foc: 0 },
      { paying: 0, foc: 0 },
    ]);
  });

  it('mở form báo giá của tour: 28 người lớn đã gồm FOC → 27 + 1, trẻ em gửi riêng', () => {
    const url = new URL(quoteHref(request, 18, 12.5), 'http://x');
    expect(url.pathname).toBe('/tours/18/quotation/new');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      tourRequestId: '12',
      partnerId: '7',
      startDate: '2027-01-20',
      paying: '27',
      foc: '1',
      segmentId: '2',
      markup: '12.5',
      children: '2',
    });
  });

  it('gọi đúng endpoint BE-AIR', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue(undefined);
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue({ candidates: [] });
    await tourRequestAiService.parse({ text: 'abc' });
    await tourRequestAiService.suggest(12, { refresh: true, limit: 3 });
    await tourRequestAiService.saved(12);
    await tourRequestAiService.accept(12, 18);
    expect(post.mock.calls).toEqual([
      ['/ai/tour-requests/parse', { text: 'abc' }],
      ['/tour-requests/12/ai/suggestions', { refresh: true, limit: 3 }],
      ['/tour-requests/12/ai/suggestions/18/accept', {}],
    ]);
    expect(get).toHaveBeenCalledWith('/tour-requests/12/ai/suggestions');
  });
});

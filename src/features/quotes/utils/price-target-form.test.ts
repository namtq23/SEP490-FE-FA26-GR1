import { describe, expect, it } from 'vitest';
import type { BackendQuotationDetail } from '../services/quotation-detail.api';
import { headerPatchOf } from './header-patch';
import { parseTargetInput } from './price-target-form';

describe('parseTargetInput (UC-Q08)', () => {
  it('giá mục tiêu: nhận số, chấp nhận dấu phẩy kiểu Việt, kèm mức làm tròn', () => {
    expect(parseTargetInput('price', '175', null)).toEqual({ targetPricePerPerson: 175 });
    expect(parseTargetInput('price', ' 175,5 ', 5)).toEqual({ targetPricePerPerson: 175.5, roundTo: 5 });
  });

  it('% lãi gộp: trong [0; 100)', () => {
    expect(parseTargetInput('margin', '18,5', null)).toEqual({ targetMarginPct: 18.5 });
    expect(parseTargetInput('margin', '0', null)).toEqual({ targetMarginPct: 0 });
    expect(parseTargetInput('margin', '100', null)).toBeNull();
    expect(parseTargetInput('margin', '-1', null)).toBeNull();
  });

  it('chỉ làm tròn: bắt buộc chọn bội số, bỏ qua ô giá', () => {
    expect(parseTargetInput('round', '', 10)).toEqual({ roundTo: 10 });
    expect(parseTargetInput('round', 'abc', 1)).toEqual({ roundTo: 1 });
    expect(parseTargetInput('round', '', null)).toBeNull();
  });

  it.each(['', '  ', 'abc', '0', '-5', '1e999'])('từ chối giá không hợp lệ: "%s"', (value) => {
    expect(parseTargetInput('price', value, null)).toBeNull();
  });

  it('bỏ qua mức làm tròn lạ (chỉ 1, 5, 10)', () => {
    expect(parseTargetInput('price', '100', 7)).toEqual({ targetPricePerPerson: 100 });
    expect(parseTargetInput('round', '', 7)).toBeNull();
  });
});

describe('headerPatchOf (áp dụng gợi ý qua PATCH đầy đủ)', () => {
  const detail = {
    startDate: '2027-01-22',
    endDate: '2027-01-24',
    payingGuestCount: 20,
    focGuestCount: 1,
    exchangeRate: 25000,
    markupPercent: 12,
    singleRoomSupplement: null,
    validUntil: '2026-12-23',
    isNoShopping: true,
  } as BackendQuotationDetail;

  it('giữ nguyên thông tin đoàn, chỉ ghi đè phần thay đổi', () => {
    expect(headerPatchOf(detail, { payingGuestCount: 22 })).toEqual({
      startDate: '2027-01-22',
      endDate: '2027-01-24',
      payingGuestCount: 22,
      focGuestCount: 1,
      // Tỷ giá chốt lúc lập báo giá (Cấu hình › Tỷ giá) — không gửi lại khi sửa đầu báo giá.
      markupPercent: 12,
      singleRoomSupplement: null,
      validUntil: '2026-12-23',
      isNoShopping: true,
      // BE cũ chưa trả trường này → gửi false (giữ hành vi mặc định).
      supplierFocToCustomer: false,
    });
  });

  it('dời ngày đi mang theo ngày về mới; đổi markup không đụng ngày', () => {
    const shifted = headerPatchOf(detail, { startDate: '2027-01-21', endDate: '2027-01-23' });
    expect(shifted).toMatchObject({ startDate: '2027-01-21', endDate: '2027-01-23', markupPercent: 12 });
    expect(headerPatchOf(detail, { markupPercent: 14.6 })).toMatchObject({
      markupPercent: 14.6,
      startDate: '2027-01-22',
    });
  });

  it('markup chưa đặt coi như 0', () => {
    expect(headerPatchOf({ ...detail, markupPercent: null }, {}).markupPercent).toBe(0);
  });
});

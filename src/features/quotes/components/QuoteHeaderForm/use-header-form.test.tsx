// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SEED_SEGMENTS } from '@/mocks/seed/catalog';
import { headerToFormValues } from '../../utils/quote-form-schema';
import { useHeaderForm } from './use-header-form';

const EAST_ASIA = SEED_SEGMENTS.find((s) => s.id === 'seg-east-asia')!; // markup 12–18 → mặc định 15
const EU_US = SEED_SEGMENTS.find((s) => s.id === 'seg-eu-us')!; // markup 15–25 → mặc định 20

function baseValues(overrides: Partial<ReturnType<typeof headerToFormValues>> = {}) {
  return {
    ...headerToFormValues({
      partnerName: 'Formosa Travel',
      partnerCountry: 'TW',
      tourName: 'Tour mẫu',
      segmentId: 'seg-east-asia',
      departureDate: '2026-12-10',
      days: 5,
      nights: 4,
      pax: 20,
      groupFoc: 1,
      exchangeRate: 26000,
      noShopping: true,
      markupPct: 15,
    }),
    ...overrides,
  };
}

describe('useHeaderForm', () => {
  it('mode create: requestSegment áp ngay (không hỏi), không gọi onLiveChange', () => {
    const onLiveChange = vi.fn();
    const { result } = renderHook(() =>
      useHeaderForm({ mode: 'create', initial: baseValues(), segments: SEED_SEGMENTS, onLiveChange }),
    );
    act(() => result.current.requestSegment('seg-eu-us'));
    expect(result.current.form.getValues('segmentId')).toBe('seg-eu-us');
    expect(result.current.form.getValues('markupPct')).toBe('20');
    expect(onLiveChange).not.toHaveBeenCalled();
    expect(result.current.pending).toBeNull();
  });

  it('mode edit, chưa có dòng nào: đổi phân khúc áp ngay + gọi onLiveChange với markup mặc định', () => {
    const onLiveChange = vi.fn();
    const { result } = renderHook(() =>
      useHeaderForm({
        mode: 'edit',
        initial: baseValues(),
        segments: SEED_SEGMENTS,
        itemDays: [],
        onLiveChange,
      }),
    );
    act(() => result.current.requestSegment('seg-eu-us'));
    expect(result.current.form.getValues('segmentId')).toBe('seg-eu-us');
    expect(onLiveChange).toHaveBeenCalledWith({ segmentId: 'seg-eu-us', markupPct: 20 });
    expect(result.current.pending).toBeNull();
  });

  it('mode edit, đã có dòng: đổi phân khúc phải hỏi xác nhận trước khi áp', () => {
    const onLiveChange = vi.fn();
    const { result } = renderHook(() =>
      useHeaderForm({
        mode: 'edit',
        initial: baseValues(),
        segments: SEED_SEGMENTS,
        itemDays: [1, 2, 3],
        onLiveChange,
      }),
    );
    act(() => result.current.requestSegment('seg-eu-us'));
    expect(result.current.pending).toEqual({
      field: 'segmentId',
      value: 'seg-eu-us',
      previous: 'seg-east-asia',
    });
    expect(result.current.form.getValues('segmentId')).toBe('seg-east-asia');
    expect(onLiveChange).not.toHaveBeenCalled();

    act(() => result.current.confirmPending());
    expect(result.current.form.getValues('segmentId')).toBe('seg-eu-us');
    expect(onLiveChange).toHaveBeenCalledWith({ segmentId: 'seg-eu-us', markupPct: 20 });
    expect(result.current.pending).toBeNull();
  });

  it('requestSegment không làm gì khi chọn lại phân khúc hiện tại', () => {
    const onLiveChange = vi.fn();
    const { result } = renderHook(() =>
      useHeaderForm({
        mode: 'edit',
        initial: baseValues(),
        segments: SEED_SEGMENTS,
        itemDays: [1],
        onLiveChange,
      }),
    );
    act(() => result.current.requestSegment('seg-east-asia'));
    expect(result.current.pending).toBeNull();
    expect(onLiveChange).not.toHaveBeenCalled();
  });

  it('cancelPending huỷ yêu cầu đổi phân khúc đang chờ, không đụng giá trị form', () => {
    const { result } = renderHook(() =>
      useHeaderForm({
        mode: 'edit',
        initial: baseValues(),
        segments: SEED_SEGMENTS,
        itemDays: [1],
        onLiveChange: vi.fn(),
      }),
    );
    act(() => result.current.requestSegment('seg-eu-us'));
    expect(result.current.pending).not.toBeNull();
    act(() => result.current.cancelPending());
    expect(result.current.pending).toBeNull();
    expect(result.current.form.getValues('segmentId')).toBe('seg-east-asia');
  });

  it('commitDate ở mode create không làm gì', () => {
    const onLiveChange = vi.fn();
    const { result } = renderHook(() =>
      useHeaderForm({ mode: 'create', initial: baseValues(), segments: SEED_SEGMENTS, onLiveChange }),
    );
    act(() => result.current.form.setValue('departureDate', '2026-12-25'));
    act(() => result.current.commitDate());
    expect(onLiveChange).not.toHaveBeenCalled();
    expect(result.current.pending).toBeNull();
  });

  it('commitDate ở mode edit, chưa có dòng: áp ngay ngày mới', () => {
    const onLiveChange = vi.fn();
    const { result } = renderHook(() =>
      useHeaderForm({
        mode: 'edit',
        initial: baseValues(),
        segments: SEED_SEGMENTS,
        itemDays: [],
        onLiveChange,
      }),
    );
    act(() => result.current.form.setValue('departureDate', '2026-12-25'));
    act(() => result.current.commitDate());
    expect(onLiveChange).toHaveBeenCalledWith({ departureDate: '2026-12-25' });
    expect(result.current.pending).toBeNull();
  });

  it('commitDate ở mode edit, đã có dòng: hỏi xác nhận trước khi áp ngày mới', () => {
    const onLiveChange = vi.fn();
    const { result } = renderHook(() =>
      useHeaderForm({
        mode: 'edit',
        initial: baseValues(),
        segments: SEED_SEGMENTS,
        itemDays: [1, 2],
        onLiveChange,
      }),
    );
    act(() => result.current.form.setValue('departureDate', '2026-12-25'));
    act(() => result.current.commitDate());
    expect(result.current.pending).toEqual({
      field: 'departureDate',
      value: '2026-12-25',
      previous: '2026-12-10',
    });
    expect(onLiveChange).not.toHaveBeenCalled();

    act(() => result.current.confirmPending());
    expect(onLiveChange).toHaveBeenCalledWith({ departureDate: '2026-12-25' });
  });

  it('cancelPending ở departureDate: trả ô ngày về giá trị cũ', () => {
    const { result } = renderHook(() =>
      useHeaderForm({
        mode: 'edit',
        initial: baseValues(),
        segments: SEED_SEGMENTS,
        itemDays: [1, 2],
        onLiveChange: vi.fn(),
      }),
    );
    act(() => result.current.form.setValue('departureDate', '2026-12-25'));
    act(() => result.current.commitDate());
    act(() => result.current.cancelPending());
    expect(result.current.form.getValues('departureDate')).toBe('2026-12-10');
    expect(result.current.pending).toBeNull();
  });

  it('commitDate không làm gì khi giá trị không hợp lệ hoặc không đổi', () => {
    const onLiveChange = vi.fn();
    const { result } = renderHook(() =>
      useHeaderForm({
        mode: 'edit',
        initial: baseValues(),
        segments: SEED_SEGMENTS,
        itemDays: [],
        onLiveChange,
      }),
    );
    act(() => result.current.commitDate()); // chưa đổi gì
    expect(onLiveChange).not.toHaveBeenCalled();

    act(() => result.current.form.setValue('departureDate', 'ngay-sai'));
    act(() => result.current.commitDate());
    expect(onLiveChange).not.toHaveBeenCalled();
  });

  it('changeDays: còn dòng ở ngày vượt số ngày mới → báo lỗi, không áp', () => {
    const onLiveChange = vi.fn();
    const { result } = renderHook(() =>
      useHeaderForm({
        mode: 'edit',
        initial: baseValues({ days: '5', nights: '4' }),
        segments: SEED_SEGMENTS,
        itemDays: [1, 2, 5],
        onLiveChange,
      }),
    );
    // Đọc trước formState.errors để RHF subscribe và cập nhật khi setError được gọi.
    void result.current.form.formState.errors;
    act(() => result.current.changeDays('3'));
    expect(result.current.form.formState.errors.days?.message).toMatch(/Ngày 5/);
    expect(onLiveChange).not.toHaveBeenCalled();
  });

  it('changeDays: số đêm không hợp lệ so với số ngày mới → tự đặt đêm = ngày-1', () => {
    const onLiveChange = vi.fn();
    const { result } = renderHook(() =>
      useHeaderForm({
        mode: 'edit',
        initial: baseValues({ days: '5', nights: '4' }),
        segments: SEED_SEGMENTS,
        itemDays: [],
        onLiveChange,
      }),
    );
    act(() => result.current.changeDays('3'));
    expect(result.current.form.getValues('nights')).toBe('2');
    expect(onLiveChange).toHaveBeenCalledWith({ days: 3, nights: 2 });
  });

  it('changeDays: số đêm hợp lệ, khác biệt → chỉ áp ngày (live), không đổi đêm', () => {
    const onLiveChange = vi.fn();
    const { result } = renderHook(() =>
      useHeaderForm({
        mode: 'edit',
        initial: baseValues({ days: '10', nights: '3' }),
        segments: SEED_SEGMENTS,
        itemDays: [],
        onLiveChange,
      }),
    );
    act(() => result.current.changeDays('10'));
    expect(result.current.form.getValues('nights')).toBe('3');
    expect(onLiveChange).toHaveBeenCalledWith({ days: 10 });
  });

  it('changeDays: giá trị không hợp lệ (vượt tối đa) thì bỏ qua, không đổi gì', () => {
    const onLiveChange = vi.fn();
    const { result } = renderHook(() =>
      useHeaderForm({
        mode: 'edit',
        initial: baseValues(),
        segments: SEED_SEGMENTS,
        itemDays: [],
        onLiveChange,
      }),
    );
    act(() => result.current.changeDays('abc'));
    expect(onLiveChange).not.toHaveBeenCalled();
  });
});

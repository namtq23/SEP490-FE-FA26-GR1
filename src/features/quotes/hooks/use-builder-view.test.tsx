// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { setSessionUserId } from '@/lib/session';
import { mockStore } from '@/mocks/store';
import { quotationService } from '../services/quotation.service';
import type { Quotation } from '../services/quotation.types';
import { useBuilderView } from './use-builder-view';

async function bg0142(): Promise<Quotation> {
  const rows = await quotationService.list({});
  return rows.find((r) => r.quote.code === 'BG-2026-0142')!.quote;
}

function wrapperWith(initialPath = '/') {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <MemoryRouter initialEntries={[initialPath]}>{children}</MemoryRouter>;
  };
}

describe('useBuilderView', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-thuha');
  });

  it('thu gọn mặc định các ngày sau ngày 3', async () => {
    const quote = await bg0142();
    const { result } = renderHook(() => useBuilderView(quote), { wrapper: wrapperWith() });
    expect(result.current.collapsed.has(4)).toBe(true);
    expect(result.current.collapsed.has(5)).toBe(true);
    expect(result.current.collapsed.has(1)).toBe(false);
    expect(result.current.selectedDay).toBe(1);
  });

  it('toggleDay bật/tắt thu gọn một ngày', async () => {
    const quote = await bg0142();
    const { result } = renderHook(() => useBuilderView(quote), { wrapper: wrapperWith() });

    act(() => result.current.toggleDay(1));
    expect(result.current.collapsed.has(1)).toBe(true);
    act(() => result.current.toggleDay(1));
    expect(result.current.collapsed.has(1)).toBe(false);
  });

  it('toggleAll: thu hết khi chưa thu hết, mở hết khi đã thu hết', async () => {
    const quote = await bg0142();
    const { result } = renderHook(() => useBuilderView(quote), { wrapper: wrapperWith() });

    act(() => result.current.toggleAll());
    expect(quote.itinerary.every((d) => result.current.collapsed.has(d.dayNo))).toBe(true);

    act(() => result.current.toggleAll());
    expect(result.current.collapsed.size).toBe(0);
  });

  it('expand mở một ngày đang thu gọn, không đụng ngày khác', async () => {
    const quote = await bg0142();
    const { result } = renderHook(() => useBuilderView(quote), { wrapper: wrapperWith() });

    expect(result.current.collapsed.has(4)).toBe(true);
    act(() => result.current.expand(4));
    expect(result.current.collapsed.has(4)).toBe(false);
    expect(result.current.collapsed.has(5)).toBe(true);
  });

  it('showItem mở ngày chứa dòng, chọn ngày đó rồi tô dòng (highlightId) sau đó tự tắt', async () => {
    const quote = await bg0142();
    const item = quote.items.find((i) => i.dayNo === 4)!;
    const { result } = renderHook(() => useBuilderView(quote), { wrapper: wrapperWith() });

    act(() => result.current.showItem(item.id));
    expect(result.current.selectedDay).toBe(4);
    expect(result.current.collapsed.has(4)).toBe(false);

    await waitFor(() => expect(result.current.highlightId).toBe(item.id));
    await waitFor(() => expect(result.current.highlightId).toBeNull(), { timeout: 4000 });
  });

  it('jump tới cảnh báo có itemId gọi showItem', async () => {
    const quote = await bg0142();
    const item = quote.items.find((i) => i.dayNo === 2)!;
    const { result } = renderHook(() => useBuilderView(quote), { wrapper: wrapperWith() });

    act(() => result.current.jump({ code: 'margin_below_floor', severity: 'error', message: 'x', itemId: item.id }));
    expect(result.current.selectedDay).toBe(2);
    await waitFor(() => expect(result.current.highlightId).toBe(item.id));
  });

  it('jump tới cảnh báo night_without_hotel chọn ngày đó', async () => {
    const quote = await bg0142();
    const { result } = renderHook(() => useBuilderView(quote), { wrapper: wrapperWith() });

    act(() => result.current.jump({ code: 'night_without_hotel', severity: 'warning', message: 'x', dayNo: 5 }));
    expect(result.current.selectedDay).toBe(5);
  });

  it('stepDay di chuyển ngày đang chọn trong giới hạn [1, số ngày]', async () => {
    const quote = await bg0142();
    const { result } = renderHook(() => useBuilderView(quote), { wrapper: wrapperWith() });

    act(() => result.current.stepDay(2));
    expect(result.current.selectedDay).toBe(3);

    act(() => result.current.stepDay(-10));
    expect(result.current.selectedDay).toBe(1);

    act(() => result.current.stepDay(100));
    expect(result.current.selectedDay).toBe(quote.itinerary.length);
  });

  it('query param ?item=<số> không khớp dòng nào thì bỏ qua, không đổi ngày đang chọn', async () => {
    const quote = await bg0142();
    const { result } = renderHook(() => useBuilderView(quote), {
      wrapper: wrapperWith('/?item=999999'),
    });

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(result.current.selectedDay).toBe(1);
    expect(result.current.highlightId).toBeNull();
  });
});

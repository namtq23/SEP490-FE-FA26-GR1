// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { setSessionUserId } from '@/lib/session';
import { mockStore } from '@/mocks/store';
import { quotationService } from '../services/quotation.service';
import type { Quotation } from '../services/quotation.types';
import { useQuoteDraft } from './use-quote-draft';
import { quoteKeys } from './use-quotes';

async function bg0142(): Promise<Quotation> {
  const rows = await quotationService.list({});
  return rows.find((r) => r.quote.code === 'BG-2026-0142')!.quote;
}
async function bg0138(): Promise<Quotation> {
  const rows = await quotationService.list({});
  return rows.find((r) => r.quote.code === 'BG-2026-0138')!.quote;
}

function makeWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

function newClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
}

describe('useQuoteDraft', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-thuha');
  });

  it('không có quote → draft undefined', () => {
    const client = newClient();
    const { result } = renderHook(() => useQuoteDraft(undefined), { wrapper: makeWrapper(client) });
    expect(result.current.draft).toBeUndefined();
    expect(result.current.saveState).toBe('idle');
  });

  it('editHeader áp ngay lên draft (tính lại tức thì) trước khi lưu xong', async () => {
    const quote = await bg0142();
    const client = newClient();
    const { result } = renderHook(() => useQuoteDraft(quote), { wrapper: makeWrapper(client) });

    act(() => result.current.editHeader({ markupPct: 25 }));
    expect(result.current.draft?.markupPct).toBe(25);
    expect(result.current.saveState).toBe('saving');

    await act(async () => {
      await result.current.flush();
    });
    expect(result.current.saveState).toBe('saved');

    // Sau khi lưu xong, service đã ghi giá trị mới vào kho truy vấn dùng chung — component gọi
    // useQuotation(id) sẽ nhận bản mới này ở lần render kế (ở đây kiểm trực tiếp cache).
    const stored = client.getQueryData<Quotation>(quoteKeys.detail(quote.id));
    expect(stored?.markupPct).toBe(25);
  });

  it('editItem áp bản vá lên dòng tương ứng rồi tự lưu khi flush', async () => {
    const quote = await bg0142();
    const item = quote.items[0];
    const client = newClient();
    const { result } = renderHook(() => useQuoteDraft(quote), { wrapper: makeWrapper(client) });

    act(() => result.current.editItem(item.id, { note: 'ghi chú mới' }));
    expect(result.current.draft?.items.find((i) => i.id === item.id)?.note).toBe('ghi chú mới');

    await act(async () => {
      await result.current.flush();
    });
    expect(result.current.saveState).toBe('saved');
    const stored = client.getQueryData<Quotation>(quoteKeys.detail(quote.id));
    expect(stored?.items.find((i) => i.id === item.id)?.note).toBe('ghi chú mới');
  });

  it('flush khi không có thay đổi chờ → không gọi service, trả true ngay', async () => {
    const quote = await bg0142();
    const client = newClient();
    const { result } = renderHook(() => useQuoteDraft(quote), { wrapper: makeWrapper(client) });

    let resolved: boolean | undefined;
    await act(async () => {
      resolved = await result.current.flush();
    });
    expect(resolved).toBe(true);
  });

  it('lưu lỗi khi báo giá chỉ đọc (đã gửi) → saveState=error, giữ lại thay đổi chờ', async () => {
    const quote = await bg0138();
    const client = newClient();
    const { result } = renderHook(() => useQuoteDraft(quote), { wrapper: makeWrapper(client) });

    act(() => result.current.editHeader({ markupPct: 30 }));
    await act(async () => {
      await result.current.flush();
    });

    expect(result.current.saveState).toBe('error');
    // Thay đổi vẫn hiển thị trên draft (dữ liệu vẫn giữ dù lưu lỗi).
    expect(result.current.draft?.markupPct).toBe(30);
  });

  it('act(): lưu phần đang chờ trước, chạy thao tác, báo thành công và cập nhật thời điểm lưu', async () => {
    const quote = await bg0142();
    const client = newClient();
    const { result } = renderHook(() => useQuoteDraft(quote), { wrapper: makeWrapper(client) });

    let outcome: Quotation | undefined;
    await act(async () => {
      outcome = await result.current.act(() => quotationService.updateHeader(quote.id, { markupPct: 12 }), 'Đã lưu');
    });

    expect(outcome?.markupPct).toBe(12);
    expect(result.current.saveState).toBe('saved');
    expect(result.current.savedAt).toBeDefined();
  });

  it('act(): thao tác lỗi → saveState=idle, trả undefined, không văng ngoại lệ', async () => {
    const quote = await bg0138(); // chỉ đọc
    const client = newClient();
    const { result } = renderHook(() => useQuoteDraft(quote), { wrapper: makeWrapper(client) });

    let outcome: Quotation | undefined = quote;
    await act(async () => {
      outcome = await result.current.act(() => quotationService.updateHeader(quote.id, { markupPct: 12 }));
    });

    expect(outcome).toBeUndefined();
    expect(result.current.saveState).toBe('idle');
  });

  it('retry gọi lại flush', async () => {
    const quote = await bg0142();
    const client = newClient();
    const { result } = renderHook(() => useQuoteDraft(quote), { wrapper: makeWrapper(client) });

    act(() => result.current.editHeader({ markupPct: 18 }));
    act(() => result.current.retry());

    await waitFor(() => expect(result.current.saveState).toBe('saved'));
    const stored = client.getQueryData<Quotation>(quoteKeys.detail(quote.id));
    expect(stored?.markupPct).toBe(18);
  });

  it('savedAt mặc định là updatedAt của quote khi chưa lưu lần nào', async () => {
    const quote = await bg0142();
    const client = newClient();
    const { result } = renderHook(() => useQuoteDraft(quote), { wrapper: makeWrapper(client) });
    expect(result.current.savedAt).toBe(quote.updatedAt);
  });
});

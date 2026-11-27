// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { setSessionUserId } from '@/lib/session';
import { mockStore } from '@/mocks/store';
import { priceSheetMock } from '../services/price-sheet.mock';
import type { PriceSheetDetail } from '../services/price-sheet-view.types';
import { useSheetDraft } from './use-sheet-draft';

function makeWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

function newClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
}

async function getDetail(id: string): Promise<PriceSheetDetail> {
  return priceSheetMock.get(id);
}

describe('useSheetDraft', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-lan');
  });

  it('không có bảng giá → cellAt rỗng, cells=[], idle, không pending', () => {
    const client = newClient();
    const { result } = renderHook(() => useSheetDraft(undefined), { wrapper: makeWrapper(client) });
    expect(result.current.cellAt('x', 'y')).toBeUndefined();
    expect(result.current.cells).toEqual([]);
    expect(result.current.state).toBe('idle');
    expect(result.current.pending).toBe(false);
  });

  it('edit() cập nhật ô ngay (nháp đè lên ô đã lưu) và đánh dấu pending', async () => {
    const detail = await getDetail('sh-bamboo-td26');
    const item = detail.items[0];
    const segment = detail.segments[0];
    const client = newClient();
    const { result } = renderHook(() => useSheetDraft(detail), { wrapper: makeWrapper(client) });

    act(() => result.current.edit([{ serviceItemId: item.id, segmentId: segment.id, commonPrice: 777_000 }]));
    expect(result.current.cellAt(item.id, segment.id)?.commonPrice).toBe(777_000);
    expect(result.current.pending).toBe(true);
  });

  it('flush() lưu nháp, trả true, cập nhật trạng thái saved và thời điểm lưu', async () => {
    const detail = await getDetail('sh-bamboo-td26');
    const item = detail.items[0];
    const segment = detail.segments[0];
    const client = newClient();
    const { result } = renderHook(() => useSheetDraft(detail), { wrapper: makeWrapper(client) });

    act(() => result.current.edit([{ serviceItemId: item.id, segmentId: segment.id, commonPrice: 888_000 }]));
    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.flush();
    });
    expect(ok).toBe(true);
    expect(result.current.state).toBe('saved');
    expect(result.current.savedAt).toBeDefined();
    expect(result.current.pending).toBe(false);

    const saved = await priceSheetMock.getSourceCells('sh-bamboo-td26');
    expect(saved.find((c) => c.serviceItemId === item.id && c.segmentId === segment.id)?.commonPrice).toBe(
      888_000,
    );
  });

  it('flush() không có gì chờ lưu → trả true ngay, không đổi trạng thái', async () => {
    const detail = await getDetail('sh-bamboo-td26');
    const client = newClient();
    const { result } = renderHook(() => useSheetDraft(detail), { wrapper: makeWrapper(client) });

    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.flush();
    });
    expect(ok).toBe(true);
    expect(result.current.state).toBe('idle');
  });

  it('lưu lỗi khi bảng đang khoá → state=error, vẫn giữ nháp (pending)', async () => {
    const detail = await getDetail('sh-lasiesta-td26'); // pending → khoá, không sửa được
    const item = detail.items[0];
    const segment = detail.segments[0];
    const client = newClient();
    const { result } = renderHook(() => useSheetDraft(detail), { wrapper: makeWrapper(client) });

    act(() => result.current.edit([{ serviceItemId: item.id, segmentId: segment.id, commonPrice: 1_000 }]));
    await act(async () => {
      await result.current.flush();
    });
    expect(result.current.state).toBe('error');
    expect(result.current.pending).toBe(true);
    expect(result.current.cellAt(item.id, segment.id)?.commonPrice).toBe(1_000);
  });

  it('retry() gọi lại flush và lưu thành công', async () => {
    const detail = await getDetail('sh-bamboo-td26');
    const item = detail.items[1];
    const segment = detail.segments[0];
    const client = newClient();
    const { result } = renderHook(() => useSheetDraft(detail), { wrapper: makeWrapper(client) });

    act(() => result.current.edit([{ serviceItemId: item.id, segmentId: segment.id, commonPrice: 2_000 }]));
    act(() => result.current.retry());

    await waitFor(() => expect(result.current.state).toBe('saved'));
    const saved = await priceSheetMock.getSourceCells('sh-bamboo-td26');
    expect(saved.find((c) => c.serviceItemId === item.id && c.segmentId === segment.id)?.commonPrice).toBe(
      2_000,
    );
  });

  it('gộp nhiều lần edit liên tiếp lên cùng ô trước khi lưu', async () => {
    const detail = await getDetail('sh-bamboo-td26');
    const item = detail.items[0];
    const segment = detail.segments[1];
    const client = newClient();
    const { result } = renderHook(() => useSheetDraft(detail), { wrapper: makeWrapper(client) });

    act(() => result.current.edit([{ serviceItemId: item.id, segmentId: segment.id, commonPrice: 1_111 }]));
    act(() => result.current.edit([{ serviceItemId: item.id, segmentId: segment.id, offerPrice: 999 }]));
    const merged = result.current.cellAt(item.id, segment.id);
    expect(merged).toMatchObject({ commonPrice: 1_111, offerPrice: 999 });
  });

  it('rời Trình nhập khi còn nháp chưa lưu → tự lưu nốt (cleanup)', async () => {
    const detail = await getDetail('sh-bamboo-td26');
    const item = detail.items[1];
    const segment = detail.segments[1];
    const client = newClient();
    const { result, unmount } = renderHook(() => useSheetDraft(detail), { wrapper: makeWrapper(client) });

    act(() => result.current.edit([{ serviceItemId: item.id, segmentId: segment.id, commonPrice: 3_000 }]));
    unmount();

    await waitFor(async () => {
      const saved = await priceSheetMock.getSourceCells('sh-bamboo-td26');
      expect(
        saved.find((c) => c.serviceItemId === item.id && c.segmentId === segment.id)?.commonPrice,
      ).toBe(3_000);
    });
  });
});

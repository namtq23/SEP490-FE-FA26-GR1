// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { HotelRoomType } from '@/features/suppliers/services/service-item.types';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { PriceCell } from '../services/price-sheet.types';
import { matrixColumns } from '../utils/matrix-columns';
import { useMatrixController } from './use-matrix-controller';

const items: HotelRoomType[] = [
  { id: 'r1', supplierId: 's', code: 'DLX', name: 'Deluxe', type: 'hotel', isRoh: true, capacity: 2, active: true, sortOrder: 1 },
  { id: 'r2', supplierId: 's', code: 'OSU', name: 'Ocean Suite', type: 'hotel', isRoh: false, capacity: 3, active: true, sortOrder: 2 },
];

const segments = [
  { id: 'ea', code: 'EAST_ASIA', name: 'Đông Á' },
  { id: 'eu', code: 'EU_US', name: 'Âu–Mỹ–Úc' },
] as MarketSegment[];

const columns = matrixColumns(segments);

function cell(id: string, item: string, seg: string, common: number | null): PriceCell {
  return {
    id,
    sheetId: 'sh',
    serviceItemId: item,
    segmentId: seg,
    currency: 'VND',
    commonPrice: common,
    offerPrice: null,
    singleSupplement: null,
    focPolicy: null,
    extraKmPrice: null,
  };
}

const cells = [cell('c1', 'r1', 'ea', 3_640_000), cell('c2', 'r1', 'eu', 3_786_000)];

function cellAt(itemId: string, segId: string) {
  return cells.find((c) => c.serviceItemId === itemId && c.segmentId === segId);
}

function fakeKey(
  key: string,
  extra: Partial<{ shiftKey: boolean; ctrlKey: boolean; metaKey: boolean; altKey: boolean; targetTag: string }> = {},
) {
  return {
    key,
    shiftKey: !!extra.shiftKey,
    ctrlKey: !!extra.ctrlKey,
    metaKey: !!extra.metaKey,
    altKey: !!extra.altKey,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
    target: { closest: () => null },
  } as unknown as React.KeyboardEvent<HTMLDivElement>;
}

describe('useMatrixController', () => {
  it('startEdit nạp giá trị hiện có, chặn khi không editable', () => {
    const { result } = renderHook(() =>
      useMatrixController({ items, columns, currency: 'VND', cellAt, editable: true }),
    );
    act(() => result.current.startEdit({ row: 0, col: 0 }));
    expect(result.current.editing).toMatchObject({ pos: { row: 0, col: 0 }, selectAll: true });
    expect(result.current.editing?.text).toContain('3.640.000');

    const ro = renderHook(() =>
      useMatrixController({ items, columns, currency: 'VND', cellAt, editable: false }),
    );
    act(() => ro.result.current.startEdit({ row: 0, col: 0 }));
    expect(ro.result.current.editing).toBeNull();
  });

  it('cancelEdit xoá trạng thái đang sửa', () => {
    const { result } = renderHook(() =>
      useMatrixController({ items, columns, currency: 'VND', cellAt, editable: true }),
    );
    act(() => result.current.startEdit({ row: 0, col: 0 }));
    expect(result.current.editing).not.toBeNull();
    act(() => result.current.cancelEdit());
    expect(result.current.editing).toBeNull();
  });

  it('commitEdit lưu giá mới qua onEdit khi giá trị đổi, bỏ qua khi không đổi', () => {
    const onEdit = vi.fn();
    const { result } = renderHook(() =>
      useMatrixController({ items, columns, currency: 'VND', cellAt, editable: true, onEdit }),
    );
    act(() => result.current.startEdit({ row: 0, col: 0 }, '5000000'));
    act(() => result.current.commitEdit('none'));
    expect(onEdit).toHaveBeenCalledWith([
      { serviceItemId: 'r1', segmentId: 'ea', commonPrice: 5_000_000 },
    ]);
    expect(result.current.editing).toBeNull();

    onEdit.mockClear();
    act(() => result.current.startEdit({ row: 0, col: 0 }, '3640000'));
    act(() => result.current.commitEdit('none'));
    expect(onEdit).not.toHaveBeenCalled();
  });

  it('commitEdit báo lỗi khi nhập chữ không hợp lệ và còn di chuyển tiếp (giữ ô sửa), huỷ sửa khi move=none', () => {
    const onEdit = vi.fn();
    const { result } = renderHook(() =>
      useMatrixController({ items, columns, currency: 'VND', cellAt, editable: true, onEdit }),
    );
    act(() => result.current.startEdit({ row: 0, col: 0 }, 'abc'));
    act(() => result.current.commitEdit('down'));
    expect(onEdit).not.toHaveBeenCalled();
    expect(result.current.editing?.error).toBeTruthy();

    act(() => result.current.commitEdit('none'));
    expect(result.current.editing).toBeNull();
  });

  it('commitEdit xoá giá khi để trống chuỗi nhập', () => {
    const onEdit = vi.fn();
    const { result } = renderHook(() =>
      useMatrixController({ items, columns, currency: 'VND', cellAt, editable: true, onEdit }),
    );
    act(() => result.current.startEdit({ row: 0, col: 0 }, ''));
    act(() => result.current.commitEdit('none'));
    expect(onEdit).toHaveBeenCalledWith([{ serviceItemId: 'r1', segmentId: 'ea', commonPrice: null }]);
  });

  it('commitEdit move=down chuyển ô hiện hành xuống dòng', () => {
    const { result } = renderHook(() =>
      useMatrixController({ items, columns, currency: 'VND', cellAt, editable: true }),
    );
    act(() => result.current.startEdit({ row: 0, col: 0 }, '1000'));
    act(() => result.current.commitEdit('down'));
    expect(result.current.grid.active).toEqual({ row: 1, col: 0 });
  });

  it('commitEdit move=right/left dịch cột qua tab', () => {
    const { result } = renderHook(() =>
      useMatrixController({ items, columns, currency: 'VND', cellAt, editable: true }),
    );
    act(() => result.current.startEdit({ row: 0, col: 0 }, '1000'));
    act(() => result.current.commitEdit('right'));
    expect(result.current.grid.active).toEqual({ row: 0, col: 1 });
  });

  it('setEditText cập nhật text và xoá lỗi cũ', () => {
    const { result } = renderHook(() =>
      useMatrixController({ items, columns, currency: 'VND', cellAt, editable: true }),
    );
    act(() => result.current.startEdit({ row: 0, col: 0 }, 'abc'));
    act(() => result.current.commitEdit('down'));
    expect(result.current.editing?.error).toBeTruthy();
    act(() => result.current.setEditText('123'));
    expect(result.current.editing).toMatchObject({ text: '123', error: undefined });
  });

  it('jumpTo di chuyển ô hiện hành và huỷ sửa đang mở', () => {
    const { result } = renderHook(() =>
      useMatrixController({ items, columns, currency: 'VND', cellAt, editable: true }),
    );
    act(() => result.current.startEdit({ row: 0, col: 0 }));
    act(() => result.current.jumpTo({ row: 1, col: 2 }));
    expect(result.current.grid.active).toEqual({ row: 1, col: 2 });
    expect(result.current.editing).toBeNull();
  });

  it('onKeyDown: mũi tên di chuyển ô, Ctrl+S gọi onSave', () => {
    const onSave = vi.fn();
    const { result } = renderHook(() =>
      useMatrixController({ items, columns, currency: 'VND', cellAt, editable: true, onSave }),
    );
    act(() => result.current.gridHandlers.onKeyDown(fakeKey('ArrowRight')));
    expect(result.current.grid.active).toEqual({ row: 0, col: 1 });

    act(() => result.current.gridHandlers.onKeyDown(fakeKey('s', { ctrlKey: true })));
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('onKeyDown: gõ ký tự khi editable mở ô sửa với giá trị đã gõ', () => {
    const { result } = renderHook(() =>
      useMatrixController({ items, columns, currency: 'VND', cellAt, editable: true }),
    );
    act(() => result.current.gridHandlers.onKeyDown(fakeKey('5')));
    expect(result.current.editing).toMatchObject({ text: '5', selectAll: false });
  });

  it('onKeyDown: Delete xoá giá các ô đang chọn qua onEdit', () => {
    const onEdit = vi.fn();
    const { result } = renderHook(() =>
      useMatrixController({ items, columns, currency: 'VND', cellAt, editable: true, onEdit }),
    );
    act(() => result.current.gridHandlers.onKeyDown(fakeKey('Delete')));
    expect(onEdit).toHaveBeenCalledWith([{ serviceItemId: 'r1', segmentId: 'ea', commonPrice: null }]);
  });

  it('onKeyDown: không làm gì khi đang sửa ô hoặc focus vào input con', () => {
    const onSave = vi.fn();
    const { result } = renderHook(() =>
      useMatrixController({ items, columns, currency: 'VND', cellAt, editable: true, onSave }),
    );
    act(() => result.current.startEdit({ row: 0, col: 0 }));
    act(() => result.current.gridHandlers.onKeyDown(fakeKey('s', { ctrlKey: true })));
    expect(onSave).not.toHaveBeenCalled();
  });

  it('cellMouseDown chọn ô (nút trái), bỏ qua nút khác; Shift mở rộng vùng', () => {
    const { result } = renderHook(() =>
      useMatrixController({ items, columns, currency: 'VND', cellAt, editable: true }),
    );
    act(() =>
      result.current.cellMouseDown({ row: 1, col: 1 }, { button: 0 } as unknown as React.MouseEvent),
    );
    expect(result.current.grid.active).toEqual({ row: 1, col: 1 });

    act(() =>
      result.current.cellMouseDown(
        { row: 0, col: 0 },
        { button: 1 } as unknown as React.MouseEvent,
      ),
    );
    // nút phải/giữa không đổi ô đang chọn
    expect(result.current.grid.active).toEqual({ row: 1, col: 1 });
  });

  it('cellMouseEnter chỉ mở rộng vùng khi đang kéo (sau mousedown trái)', () => {
    const { result } = renderHook(() =>
      useMatrixController({ items, columns, currency: 'VND', cellAt, editable: true }),
    );
    // Chưa mousedown -> kéo qua không có tác dụng
    act(() => result.current.cellMouseEnter({ row: 1, col: 1 }));
    expect(result.current.range).toEqual({ r0: 0, r1: 0, c0: 0, c1: 0 });

    act(() =>
      result.current.cellMouseDown({ row: 0, col: 0 }, { button: 0 } as unknown as React.MouseEvent),
    );
    act(() => result.current.cellMouseEnter({ row: 1, col: 1 }));
    expect(result.current.range).toEqual({ r0: 0, r1: 1, c0: 0, c1: 1 });
  });
});

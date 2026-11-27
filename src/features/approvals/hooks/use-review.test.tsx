// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import type * as ReactRouter from 'react-router';
import { MemoryRouter } from 'react-router';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { setSessionUserId } from '@/lib/session';
import type { User } from '@/features/admin/services/user.types';
import { AuthContext, type AuthContextValue } from '@/features/auth/hooks/auth-context';
import { priceSheetService } from '@/features/price-sheets/services/price-sheet.service';
import type { PriceSheetDetail } from '@/features/price-sheets/services/price-sheet-view.types';
import { mockStore } from '@/mocks/store';
import { useReview } from './use-review';

const navigateMock = vi.fn();

vi.mock('react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof ReactRouter>();
  return { ...actual, useNavigate: () => navigateMock };
});

function authValue(user: User | null): AuthContextValue {
  return {
    user,
    permissionMatrix: null,
    permissionCodes: null,
    isLoading: false,
    signedOut: false,
    login: vi.fn(),
    loginAs: vi.fn(),
    logout: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
  };
}

function userById(id: string): User {
  const found = mockStore.read((db) => db.users.find((u) => u.id === id));
  if (!found) throw new Error(`seed user ${id} không tồn tại`);
  return found;
}

function makeWrapper(user: User | null) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider value={authValue(user)}>
          <MemoryRouter>{children}</MemoryRouter>
        </AuthContext.Provider>
      </QueryClientProvider>
    );
  };
}

// sh-lasiesta-td26: bảng giá khách sạn Chờ duyệt, NCC La Siesta — dùng cho mọi test dưới đây.
const PENDING_SHEET_ID = 'sh-lasiesta-td26';

async function getPendingDetail(): Promise<PriceSheetDetail> {
  return priceSheetService.get(PENDING_SHEET_ID);
}

describe('useReview', () => {
  beforeAll(() => {
    // jsdom không có matchMedia — usePdfPanel (qua useMediaQuery) cần nó để mount được.
    if (!window.matchMedia) {
      window.matchMedia = vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));
    }
  });

  beforeEach(() => {
    mockStore.reset();
    navigateMock.mockClear();
  });

  it('cho người có quyền trong phạm vi: canAct=true, không out-of-department, có bounds hiệu lực HĐ ∩ mùa', async () => {
    setSessionUserId('u-minh'); // Quản lý — Lưu trú (accommodation → hotel)
    const detail = await getPendingDetail();
    const { result } = renderHook(() => useReview(detail), { wrapper: makeWrapper(userById('u-minh')) });

    expect(result.current.canAct).toBe(true);
    expect(result.current.outOfDepartment).toBe(false);
    expect(result.current.detail.sheet.status).toBe('pending');
    expect(result.current.bounds).not.toBeNull();
    expect(result.current.mode).toBe('view');
    expect(result.current.approving).toBe(false);
    expect(result.current.returning).toBe(false);
  });

  it('cho quản lý bộ phận khác: không canAct nhưng outOfDepartment=true', async () => {
    setSessionUserId('u-hung'); // Quản lý — Xe & Visa, xem bảng giá khách sạn
    const detail = await getPendingDetail();
    const { result } = renderHook(() => useReview(detail), { wrapper: makeWrapper(userById('u-hung')) });

    expect(result.current.canAct).toBe(false);
    expect(result.current.outOfDepartment).toBe(true);
  });

  it('actions.startReturn chuyển mode sang return và đóng panel duyệt; cancelReturn trả về view và xoá cờ', async () => {
    setSessionUserId('u-minh');
    const detail = await getPendingDetail();
    const { result } = renderHook(() => useReview(detail), { wrapper: makeWrapper(userById('u-minh')) });

    act(() => result.current.setApproveOpen(true));
    expect(result.current.approveOpen).toBe(true);

    act(() => result.current.actions.startReturn());
    expect(result.current.mode).toBe('return');
    expect(result.current.approveOpen).toBe(false);

    // Gắn cờ một ô rồi huỷ trả về — cờ phải bị xoá.
    const key = result.current.ctrl.grid
      ? `${result.current.visibleItems[0]?.id}:${result.current.columns[0]?.segment.id}`
      : '';
    if (key) act(() => result.current.actions.toggleKey(key));

    act(() => result.current.actions.cancelReturn());
    expect(result.current.mode).toBe('view');
    expect(result.current.returnState.flagged.size).toBe(0);
  });

  it('actions.toggleKey gắn/bỏ cờ ô trong returnState.flaggedList', async () => {
    setSessionUserId('u-minh');
    const detail = await getPendingDetail();
    const { result } = renderHook(() => useReview(detail), { wrapper: makeWrapper(userById('u-minh')) });

    const item = result.current.visibleItems[0];
    const seg = result.current.columns[0]?.segment;
    expect(item).toBeTruthy();
    expect(seg).toBeTruthy();
    const key = `${item!.id}:${seg!.id}`;

    act(() => result.current.actions.toggleKey(key));
    expect(result.current.returnState.flagged.has(key)).toBe(true);
    expect(result.current.returnState.flaggedList).toHaveLength(1);

    act(() => result.current.actions.toggleKey(key));
    expect(result.current.returnState.flagged.has(key)).toBe(false);
    expect(result.current.returnState.flaggedList).toHaveLength(0);
  });

  it('submitReturn không gửi và báo lỗi hiển thị khi thiếu lý do hoặc ghi chú', async () => {
    setSessionUserId('u-minh');
    const detail = await getPendingDetail();
    const { result } = renderHook(() => useReview(detail), { wrapper: makeWrapper(userById('u-minh')) });

    expect(result.current.returnState.showErrors).toBe(false);
    act(() => result.current.actions.submitReturn());
    expect(result.current.returnState.showErrors).toBe(true);
    expect(result.current.returning).toBe(false);
  });

  it('submitReturn gửi trả về bảng giá thành công và điều hướng về /approvals', async () => {
    setSessionUserId('u-minh');
    const detail = await getPendingDetail();
    const { result } = renderHook(() => useReview(detail), { wrapper: makeWrapper(userById('u-minh')) });

    act(() => result.current.actions.startReturn());
    act(() => result.current.returnState.setReason('wrong_price'));
    act(() => result.current.returnState.setNote('Giá sai so với báo giá NCC'));

    act(() => result.current.actions.submitReturn());

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/approvals'));
    expect(result.current.returnState.showErrors).toBe(false);

    const updated = mockStore.read((db) => db.priceSheets.find((s) => s.id === PENDING_SHEET_ID));
    expect(updated?.status).toBe('returned');
    expect(updated?.returnInfo?.reason).toBe('wrong_price');
  });

  it('actions.confirmApprove duyệt thành công, toast kèm số ô và điều hướng về /approvals', async () => {
    setSessionUserId('u-minh');
    const detail = await getPendingDetail();
    const { result } = renderHook(() => useReview(detail), { wrapper: makeWrapper(userById('u-minh')) });

    const bounds = result.current.bounds!;
    expect(bounds).toBeTruthy();

    act(() => {
      result.current.actions.confirmApprove({
        effectiveFrom: bounds.from,
        effectiveTo: bounds.to,
        note: 'Duyệt đúng hạn',
      });
    });

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/approvals'));

    const updated = mockStore.read((db) => db.priceSheets.find((s) => s.id === PENDING_SHEET_ID));
    expect(updated?.status).toBe('approved');
    expect(updated?.effectiveFrom).toBe(bounds.from);
  });

  it('actions.confirmApprove thất bại khi hiệu lực ngoài HĐ ∩ mùa — không điều hướng, giữ trạng thái', async () => {
    setSessionUserId('u-minh');
    const detail = await getPendingDetail();
    const { result } = renderHook(() => useReview(detail), { wrapper: makeWrapper(userById('u-minh')) });

    act(() => {
      result.current.actions.confirmApprove({ effectiveFrom: '1999-01-01', effectiveTo: '1999-02-01' });
    });

    await waitFor(() => expect(result.current.approving).toBe(false));
    expect(navigateMock).not.toHaveBeenCalled();

    const updated = mockStore.read((db) => db.priceSheets.find((s) => s.id === PENDING_SHEET_ID));
    expect(updated?.status).toBe('pending');
  });

  it('hideColumn/hideSegment/hideRow/resetHidden đổi hiddenCount mà không đụng dữ liệu', async () => {
    setSessionUserId('u-minh');
    const detail = await getPendingDetail();
    const { result } = renderHook(() => useReview(detail), { wrapper: makeWrapper(userById('u-minh')) });

    expect(result.current.hiddenCount).toBe(0);
    const firstItemId = result.current.visibleItems[0]!.id;

    act(() => result.current.actions.hideRow(firstItemId));
    expect(result.current.hiddenCount).toBeGreaterThan(0);
    expect(result.current.visibleItems.some((i) => i.id === firstItemId)).toBe(false);

    act(() => result.current.actions.resetHidden());
    expect(result.current.hiddenCount).toBe(0);
    expect(result.current.visibleItems.some((i) => i.id === firstItemId)).toBe(true);
  });

  it('actions.nextConflict nhảy tới ô lệch tiếp theo nếu có xung đột', async () => {
    setSessionUserId('u-minh');
    const detail = await getPendingDetail();
    const { result } = renderHook(() => useReview(detail), { wrapper: makeWrapper(userById('u-minh')) });

    const before = result.current.ctrl.grid.active;
    act(() => result.current.actions.nextConflict());
    // Không lỗi dù có hoặc không có xung đột; nếu có thì vị trí active phải đổi/khớp theo conflicts[0].
    if (result.current.conflicts.length > 0) {
      const target = result.current.conflicts[0];
      expect(result.current.ctrl.grid.active).toEqual({ row: target.row, col: target.col });
    } else {
      expect(result.current.ctrl.grid.active).toEqual(before);
    }
  });

  it('setDetailOpen/setApproveOpen bật tắt panel chi tiết và panel duyệt độc lập', async () => {
    setSessionUserId('u-minh');
    const detail = await getPendingDetail();
    const { result } = renderHook(() => useReview(detail), { wrapper: makeWrapper(userById('u-minh')) });

    expect(result.current.detailOpen).toBe(false);
    act(() => result.current.setDetailOpen(true));
    expect(result.current.detailOpen).toBe(true);

    expect(result.current.approveOpen).toBe(false);
    act(() => result.current.setApproveOpen(true));
    expect(result.current.approveOpen).toBe(true);
  });
});

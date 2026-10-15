import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { USE_MOCK } from '@/lib/config';
import { mockStore } from '@/mocks/store';

/**
 * Kho mock đổi (ghi ở feature bất kỳ, khôi phục dữ liệu mẫu, tab khác) → làm mới query đang hiển thị
 * để mọi màn thấy cùng dữ liệu. Phiên đăng nhập chỉ nạp lại khi người dùng / ma trận quyền đổi.
 */
export function StoreQuerySync() {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!USE_MOCK) return undefined;
    const offTabs = mockStore.listenToOtherTabs();
    const off = mockStore.subscribe((change) => {
      const touchesAuth =
        change.tables === 'all' ||
        change.tables.includes('users') ||
        change.tables.includes('permissionMatrix');
      void queryClient.invalidateQueries({
        predicate: (q) => touchesAuth || q.queryKey[0] !== 'auth',
      });
    });
    return () => {
      off();
      offTabs();
    };
  }, [queryClient]);
  return null;
}

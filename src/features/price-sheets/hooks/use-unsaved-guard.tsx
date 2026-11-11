import { useEffect, useRef, type ReactNode } from 'react';
import { useBlocker } from 'react-router';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';

interface UnsavedGuardOptions {
  /** Có thay đổi chưa lưu. */
  dirty: boolean;
  /** Đang lưu hoặc tải tệp: chỉ cho ở lại chờ xong. */
  busy?: boolean;
  /** Tên màn dùng trong hộp thoại, vd "nhập giá visa". */
  what: string;
}

/**
 * Chặn rời trang khi còn thay đổi chưa lưu: điều hướng trong ứng dụng (hộp xác nhận) và đóng tab/tải lại
 * (hộp thoại trình duyệt). Chỉ tính là rời trang khi đường dẫn hoặc query đổi; chuyển tab trong trang
 * dùng state cục bộ nên không bị chặn. Trả về hộp thoại để đặt vào cây JSX.
 */
export function useUnsavedGuard({ dirty, busy = false, what }: UnsavedGuardOptions): { guardDialog: ReactNode } {
  const proceeding = useRef(false);
  const active = dirty || busy;
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      active &&
      (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search),
  );
  useEffect(() => {
    const protect = (event: BeforeUnloadEvent) => {
      if (active) event.preventDefault();
    };
    window.addEventListener('beforeunload', protect);
    return () => window.removeEventListener('beforeunload', protect);
  }, [active]);

  const guardDialog = (
    <ConfirmDialog
      open={blocker.state === 'blocked'}
      onOpenChange={(open) => !open && !proceeding.current && blocker.state === 'blocked' && blocker.reset()}
      title={`Rời màn ${what}?`}
      description={
        busy
          ? 'Đang lưu hoặc tải tài liệu. Hãy ở lại để chờ thao tác hoàn tất.'
          : 'Thay đổi chưa được lưu. Rời trang sẽ bỏ các thông tin vừa nhập.'
      }
      confirmLabel="Rời trang"
      cancelLabel="Ở lại"
      destructive
      onConfirm={() => {
        if (blocker.state !== 'blocked') return;
        proceeding.current = true;
        blocker.proceed();
      }}
    />
  );
  return { guardDialog };
}

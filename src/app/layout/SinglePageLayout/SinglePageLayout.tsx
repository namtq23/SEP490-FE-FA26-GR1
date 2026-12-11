import type { ReactNode } from 'react';
import { BrandMark } from '@/components/common/BrandMark';
import { cn } from '@/lib/utils';

interface SinglePageLayoutProps {
  children: ReactNode;
  /** Bên trong khung app thì không cần chiếm cả màn hình. */
  embedded?: boolean;
  /** Logo cỡ lớn (Đăng nhập). */
  largeBrand?: boolean;
  className?: string;
}

/** Khuôn "Trang đơn": giữa màn, tối đa page-narrow, nền paper, logo trên (Đăng nhập, Không có quyền, Không tìm thấy). */
export function SinglePageLayout({ children, embedded, largeBrand, className }: SinglePageLayoutProps) {
  return (
    <div
      className={cn(
        'flex justify-center bg-paper px-4',
        embedded ? 'py-12' : 'min-h-screen items-center py-10',
      )}
    >
      <div className={cn('w-full max-w-page-narrow', className)}>
        <BrandMark large={largeBrand} className="mb-8" />
        {children}
      </div>
    </div>
  );
}

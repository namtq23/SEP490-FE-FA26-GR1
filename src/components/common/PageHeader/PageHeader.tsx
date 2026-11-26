import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: ReactNode;
  /** Nút quay lại màn cha (vd danh sách báo giá), đặt trên cùng — dễ thấy hơn breadcrumb. */
  back?: { to: string; label: string };
  /** Mã chứng từ (mono), vd "BG-2026-0142 · Bản sửa 1". */
  code?: ReactNode;
  /** Con dấu trạng thái (StatusStamp) hoặc badge cạnh mã/tiêu đề. */
  status?: ReactNode;
  /** Đặt con dấu: cạnh mã (mặc định, dòng trên tiêu đề) hoặc cạnh tiêu đề (phiếu khảo sát S09). */
  statusPlacement?: 'code' | 'title';
  /** Dòng mô tả dưới tiêu đề (caption). */
  description?: ReactNode;
  /** Bên phải: tối đa 1 nút chính + 2 nút phụ; còn lại vào menu ⋯. */
  actions?: ReactNode;
  /** Giới hạn bố cục nhóm hành động cho các màn có nhiều công cụ, vd ma trận giá. */
  actionsClassName?: string;
  /** Khối nằm ngay dưới (StatusBanner, dải thông tin). */
  children?: ReactNode;
  className?: string;
}

/** Đầu trang dùng cho mọi màn: tiêu đề serif, mã mono + con dấu, hành động bên phải. */
export function PageHeader({
  title,
  back,
  code,
  status,
  statusPlacement = 'code',
  description,
  actions,
  actionsClassName,
  children,
  className,
}: PageHeaderProps) {
  const besideTitle = statusPlacement === 'title';
  return (
    <header className={cn('flex flex-col gap-3', className)}>
      {back && (
        <Button variant="outline" className="w-fit gap-2 font-medium shadow-xs" asChild>
          <Link to={back.to}>
            <ArrowLeft className="size-4" aria-hidden />
            {back.label}
          </Link>
        </Button>
      )}
      <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
        {/* Bề rộng tối thiểu: thiếu chỗ thì hàng nút xuống dòng thay vì ép tiêu đề thành cột hẹp. */}
        <div className="min-w-64 flex-1">
          {(code || (status && !besideTitle)) && (
            <div className="mb-1 flex flex-wrap items-center gap-2">
              {code && <span className="font-mono text-mono text-ink-3">{code}</span>}
              {!besideTitle && status}
            </div>
          )}
          {besideTitle && status ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="font-serif text-title text-ink">{title}</h1>
              {status}
            </div>
          ) : (
            <h1 className="font-serif text-title text-ink">{title}</h1>
          )}
          {description && <p className="mt-1 text-caption text-ink-3">{description}</p>}
        </div>
        {actions && (
          <div className={cn('flex shrink-0 flex-wrap items-center gap-2', actionsClassName)}>{actions}</div>
        )}
      </div>
      {children}
    </header>
  );
}

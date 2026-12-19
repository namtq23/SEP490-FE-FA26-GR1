import { useState } from 'react';
import { Link } from 'react-router';
import { CalendarRange, MapPinned, Search } from 'lucide-react';
import { Banner } from '@/components/common/Banner';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useBreadcrumbLabel } from '@/lib/breadcrumb-label';
import { useTours } from '@/features/tours/hooks/use-tours';
import { usePermissions } from '@/features/auth/hooks/use-permissions';

/**
 * Buoc 1 cua "Tao bao gia": chon tour mau. Bao gia luon gan vao mot tour (BE doi tourId),
 * nen khong the tao bao gia tu thong tin doan nhap tay. Chon xong thi sang
 * /tours/:id/quotation/new de nhap thong tin doan va so luong tung dong.
 */
export function PickTourView() {
  const { can } = usePermissions();
  const [search, setSearch] = useState('');
  const tours = useTours({ page: 1, pageSize: 50, search: search.trim() || undefined });
  useBreadcrumbLabel('Tạo báo giá');

  const rows = tours.data?.data ?? [];

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Tạo báo giá"
        description="Chọn chương trình mẫu để làm nền cho báo giá; bước sau nhập thông tin đoàn và số lượng từng dịch vụ."
      />
      <section className="flex flex-col gap-4" aria-label="Chọn chương trình mẫu">
        <div className="relative max-w-md">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên hoặc mã chương trình"
            aria-label="Tìm chương trình mẫu"
            className="pl-9"
          />
        </div>
        {tours.isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
        ) : tours.error ? (
          <Banner
            variant="danger"
            title="Chưa tải được danh sách chương trình mẫu"
            detail={tours.error.message}
            action={
              <Button variant="outline" size="sm" onClick={() => void tours.refetch()}>
                Thử lại
              </Button>
            }
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={MapPinned}
            title={search.trim() ? 'Không có chương trình mẫu nào khớp từ khoá.' : 'Chưa có chương trình mẫu nào để báo giá.'}
            description={
              search.trim()
                ? 'Thử từ khoá khác, hoặc xoá ô tìm kiếm để xem tất cả.'
                : 'Danh sách này chỉ hiện chương trình mẫu chưa gắn báo giá. Tạo một chương trình mới rồi quay lại đây.'
            }
            action={
              can('quotes.edit') && !search.trim() ? (
                <Button asChild>
                  <Link to="/tours/new">Tạo chương trình mẫu</Link>
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map((tour) => (
              <li key={tour.id}>
                <Link
                  to={`/tours/${tour.id}/quotation/new`}
                  className="flex h-full flex-col gap-2 rounded-xl border border-rule bg-sheet p-4 shadow-card transition hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="text-caption text-muted-foreground">{tour.code}</span>
                  <span className="text-body font-medium">{tour.name}</span>
                  <span className="mt-auto flex items-center gap-3 text-caption text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <CalendarRange aria-hidden className="size-3.5" />
                      {tour.durationDays} ngày · {tour.plannedDayCount} ngày đã soạn
                    </span>
                  </span>
                  <span className="text-caption text-muted-foreground">Người tạo: {tour.createdByName}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

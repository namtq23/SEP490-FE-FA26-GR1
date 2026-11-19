import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, MapPlus, Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useTours } from '@/features/tours/hooks/use-tours';
import { isTourOwner } from '@/features/tours/utils/ownership';

/**
 * Bước đầu của "Tạo báo giá": mọi báo giá gắn với một chương trình tour (BE bắt buộc tour + đối tác).
 * Chọn tour có sẵn → form "Tạo báo giá cho đoàn" (đối tác, ngày đi, số khách, số lượng dịch vụ).
 * Đoàn có lịch trình riêng (đối tác gửi chương trình) → tạo tour mới, soạn lịch trình rồi tạo báo giá.
 */
export function TourPicker({ onPicked }: { onPicked?: () => void }) {
  const { user } = usePermissions();
  const [search, setSearch] = useState('');
  const term = useDebouncedValue(search.trim());
  const tours = useTours({ page: 1, pageSize: 12, ...(term ? { search: term } : {}) });
  const rows = tours.data?.data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <Link
        to="/tours/new"
        onClick={onPicked}
        className="flex items-center gap-3 rounded-lg border border-dashed border-rule-strong bg-sheet px-4 py-3 hover:bg-sheet-2 focus-visible:outline-2 focus-visible:outline-ring"
      >
        <MapPlus aria-hidden className="size-5 shrink-0 text-primary" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-semibold text-ink">Tạo tour mới cho đoàn này</span>
          <span className="text-caption text-ink-3">
            Đối tác gửi chương trình riêng? Soạn lịch trình theo ngày trước, rồi bấm “Tạo báo giá” ở trang
            tour.
          </span>
        </span>
        <ArrowRight aria-hidden className="size-4 text-ink-3" />
      </Link>

      <div className="flex flex-col gap-2">
        <label htmlFor="tour-picker-search" className="text-label text-ink-2">
          Hoặc chọn tour có sẵn
        </label>
        <div className="relative">
          <Search aria-hidden className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" />
          <Input
            id="tour-picker-search"
            className="pl-9"
            placeholder="Tên tour hoặc mã (vd TM-0131)…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />
        </div>
      </div>

      {tours.isPending ? (
        <div className="flex flex-col gap-2" aria-busy="true" aria-label="Đang tải tour">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : tours.error ? (
        <p role="alert" className="text-body text-danger">
          Chưa tải được danh sách tour: {tours.error.message}
        </p>
      ) : rows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-rule-strong px-4 py-6 text-center text-body text-ink-3">
          {term ? `Không có tour nào khớp “${term}”.` : 'Chưa có tour nào — tạo tour mới cho đoàn ở trên.'}
        </p>
      ) : (
        <ul className="flex max-h-[360px] flex-col overflow-y-auto rounded-lg border border-rule bg-sheet">
          {rows.map((tour) => {
            const mine = isTourOwner(tour, user?.id);
            return (
              <li key={tour.id} className="border-b border-rule last:border-b-0">
                <Link
                  to={`/tours/${tour.id}/quotation/new`}
                  onClick={onPicked}
                  className="flex items-center gap-3 px-4 py-2.5 hover:bg-sheet-2 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <code className="w-20 shrink-0 font-mono text-mono text-ink-3">{tour.code}</code>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium text-ink">{tour.name}</span>
                    <span className="text-caption text-ink-3">
                      {tour.durationDays} ngày · {tour.plannedDayCount}/{tour.durationDays} ngày đã soạn ·{' '}
                      {mine
                        ? tour.status === 'DRAFT'
                          ? 'Tour riêng của bạn'
                          : 'Của bạn · dùng chung'
                        : `Dùng chung · ${tour.createdByName}`}
                    </span>
                  </span>
                  <span className="shrink-0 text-table font-medium text-primary">Chọn</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Nút "Tạo báo giá" mở hộp chọn tour (dùng ở danh sách báo giá). */
export function CreateQuoteButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus aria-hidden /> Tạo báo giá
      </Button>
      <CreateQuoteDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

/** Hộp chọn tour — bước đầu của mọi báo giá. */
export function CreateQuoteDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Tạo báo giá</DialogTitle>
          <DialogDescription>
            Báo giá được lập từ một chương trình tour. Chọn tour cho đoàn.
          </DialogDescription>
        </DialogHeader>
        <TourPicker onPicked={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

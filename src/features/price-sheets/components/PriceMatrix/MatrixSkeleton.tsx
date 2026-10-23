import { Skeleton } from '@/components/ui/skeleton';

/** Skeleton đúng hình lưới ô (EXPERIENCE › Đang tải); `cols` đếm cột con GC|Offer nên mặc định 8 = 4 phân khúc. */
export function MatrixSkeleton({ rows = 4, cols = 8 }: { rows?: number; cols?: number }) {
  return (
    <div
      className="flex flex-col gap-px border border-rule bg-rule"
      aria-busy="true"
      aria-label="Đang tải ma trận giá"
    >
      {Array.from({ length: rows + 1 }, (_, r) => (
        <div key={r} className="flex gap-px">
          <div className="flex h-matrix-cell w-40 shrink-0 items-center bg-sheet px-3">
            <Skeleton className="h-3.5 w-32" />
          </div>
          {Array.from({ length: cols }, (_c, c) => (
            <div
              key={c}
              className="flex h-matrix-cell min-w-24 flex-1 items-center justify-end bg-sheet px-3"
            >
              <Skeleton className="h-3.5 w-20" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

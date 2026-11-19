import { Skeleton } from '@/components/ui/skeleton';

/** Khung đang tải của phiếu khảo sát: tiêu đề, 8 dòng chấm điểm, thẻ tóm tắt. */
export function SurveySkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Đang tải phiếu khảo sát">
      <Skeleton className="h-8 w-[28rem] max-w-full" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <div className="grid gap-section-gap xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex flex-col gap-2 rounded-xl border border-rule bg-sheet p-5 shadow-card">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    </div>
  );
}

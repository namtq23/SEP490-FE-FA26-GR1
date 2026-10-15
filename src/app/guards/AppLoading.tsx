import { Skeleton } from '@/components/ui/skeleton';

/** Khung chờ khi nạp phiên — skeleton đúng hình khung app, không spinner toàn trang. */
export function AppLoading() {
  return (
    <div className="flex min-h-screen bg-paper" aria-busy="true" aria-label="Đang tải">
      <div className="hidden w-sidebar shrink-0 flex-col gap-3 border-r border-rule bg-sheet p-4 xl:flex">
        <Skeleton className="h-8 w-36" />
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} className="h-6 w-full" />
        ))}
      </div>
      <div className="flex flex-1 flex-col gap-4 p-6">
        <Skeleton className="h-6 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    </div>
  );
}

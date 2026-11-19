import { MascotLoader } from '@/components/common/MascotLoader';

/** Màn chờ khi nạp phiên / tải mã: mascot BBK Agent ở giữa màn hình. */
export function AppLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper" aria-busy="true">
      <MascotLoader delayMs={150} />
    </div>
  );
}

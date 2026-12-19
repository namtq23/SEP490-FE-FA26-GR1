import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useMatch } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { MascotLoader } from '@/components/common/MascotLoader';
import { useBackdrop } from '@/lib/backdrop';
import { useMediaQuery } from '@/lib/use-media-query';
import { useStorageHealth } from '../../providers/use-storage-health';
import { ShortcutsDialog } from '../shortcuts/ShortcutsDialog';
import { useGlobalShortcuts } from '../shortcuts/use-global-shortcuts';
import { Sidebar } from '../Sidebar';
import { Topbar } from '../Topbar';
import quotationStyles from '@/features/quotes/components/QuotationShell.module.css';
import { IS_QUOTATION_DEMO } from '@/lib/quotation-demo';
import { QuotationDemoBanner } from '../QuotationDemoBanner/QuotationDemoBanner';

/** Chờ tải trang: mascot chỉ hiện nếu quá 300ms, tránh nháy khi chuyển trang nhanh. */
function PageSkeleton() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center" aria-busy="true">
      <MascotLoader delayMs={300} size="sm" />
    </div>
  );
}

/**
 * Khung app trên nền ombre xanh navy: sidebar nằm thẳng trên nền (thu gọn ở < 1280px); phải là tấm nội dung trắng
 * gồm topbar + trang, tự cuộn bên trong (cửa sổ không cuộn). Tối đa 1 hộp thoại, 1 Sheet.
 */
export function AppShell() {
  const wide = useMediaQuery('(min-width: 1280px)');
  const [manual, setManual] = useState<boolean | null>(null);
  const quoteMatch = useMatch('/quotes/:quoteId');
  const quotationWorkspace = !!quoteMatch && quoteMatch.params.quoteId !== 'new';
  const collapsed = manual ?? (quotationWorkspace || !wide);
  const [helpOpen, setHelpOpen] = useState(false);
  const openHelp = useCallback(() => setHelpOpen(true), []);
  const storageError = useStorageHealth();
  useGlobalShortcuts(openHelp);
  // Trang cuộn trong tấm nội dung chứ không phải cửa sổ: đổi trang thì về đầu.
  const { pathname } = useLocation();
  const panelRef = useRef<HTMLDivElement>(null);
  const backdrop = useBackdrop();
  // Ảnh nền đặt qua biến CSS trên <html> (không dùng inline style); utility `app-backdrop` đọc biến này.
  useEffect(() => {
    const root = document.documentElement.style;
    if (backdrop.src) root.setProperty('--app-backdrop-image', `url(${backdrop.src})`);
    else root.removeProperty('--app-backdrop-image');
  }, [backdrop.src]);
  useEffect(() => {
    panelRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div
      className={`${backdrop.src ? 'app-backdrop' : 'app-dots'} flex h-dvh overflow-hidden ${quotationWorkspace ? quotationStyles.shell : ''}`}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-sheet focus:px-3 focus:py-2"
      >
        Bỏ qua tới nội dung
      </a>
      <Sidebar collapsed={collapsed} onToggle={() => setManual(!collapsed)} />
      <div
        ref={panelRef}
        className="relative m-2 flex min-w-0 flex-1 flex-col overflow-y-auto rounded-xl surface-panel"
      >
        <Topbar onShowShortcuts={openHelp} />
        {/* MOCK_QUOTATION_DEMO: gỡ dòng banner này và hai import liên quan khi bỏ preview. */}
        {IS_QUOTATION_DEMO && <QuotationDemoBanner />}
        {storageError && (
          <div className="px-page-x pt-4">
            <Banner variant="danger" title={storageError} />
          </div>
        )}
        {/* Tấm nội dung lùi 8px trên + 8px dưới và có viền 1px: pt-4 + pb-3.5 giữ tổng = topbar + 3rem
            như các màn tính chiều cao (100dvh - topbar - 3rem), không sinh thanh cuộn thừa. */}
        <main id="main" className="flex-1 px-page-x pt-4 pb-3.5" tabIndex={-1}>
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <ShortcutsDialog open={helpOpen} onOpenChange={setHelpOpen} />
    </div>
  );
}

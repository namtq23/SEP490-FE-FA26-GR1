import { Suspense, useCallback, useState } from 'react';
import { Outlet, useMatch } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { Skeleton } from '@/components/ui/skeleton';
import { useMediaQuery } from '@/lib/use-media-query';
import { useStorageHealth } from '../../providers/use-storage-health';
import { ShortcutsDialog } from '../shortcuts/ShortcutsDialog';
import { useGlobalShortcuts } from '../shortcuts/use-global-shortcuts';
import { Sidebar } from '../Sidebar';
import { Topbar } from '../Topbar';
import quotationStyles from '@/features/quotes/components/QuotationShell.module.css';
import { IS_QUOTATION_DEMO } from '@/lib/quotation-demo';
import { QuotationDemoBanner } from '../QuotationDemoBanner/QuotationDemoBanner';

function PageSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Đang tải">
      <Skeleton className="h-7 w-72" />
      <Skeleton className="h-8 w-full max-w-xl" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

/** Khung app: sidebar trái (thu gọn ở < 1280px) + topbar + nội dung. Tối đa 1 hộp thoại, 1 Sheet. */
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

  return (
    <div className={`flex min-h-screen bg-paper ${quotationWorkspace ? quotationStyles.shell : ''}`}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-sheet focus:px-3 focus:py-2"
      >
        Bỏ qua tới nội dung
      </a>
      <Sidebar collapsed={collapsed} onToggle={() => setManual(!collapsed)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onShowShortcuts={openHelp} compactQuotation={quotationWorkspace} />
        {/* MOCK_QUOTATION_DEMO: gỡ dòng banner này và hai import liên quan khi bỏ preview. */}
        {IS_QUOTATION_DEMO && <QuotationDemoBanner />}
        {storageError && (
          <div className="px-page-x pt-4">
            <Banner variant="danger" title={storageError} />
          </div>
        )}
        <main id="main" className="flex-1 px-page-x py-6" tabIndex={-1}>
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <ShortcutsDialog open={helpOpen} onOpenChange={setHelpOpen} />
    </div>
  );
}

import { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { Skeleton } from '@/components/ui/skeleton';
import { isNotFound } from '@/lib/query';
import { ForbiddenPage } from '@/app/pages/ForbiddenPage';
import { NotFoundPage } from '@/app/pages/NotFoundPage';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { CopyTextDialog } from '../components/export/CopyTextDialog';
import { ExportComposer } from '../components/print/ExportComposer';
import { MissingTranslationNote } from '../components/print/MissingTranslationNote';
import { PrintSheet } from '../components/print/PrintSheet';
import { PrintToolbar } from '../components/print/PrintToolbar';
import { exportableCodes, useExportOptions, usePrintLookups } from '../hooks/use-export';
import { usePaxTiers } from '../hooks/use-pax-tiers';
import { useChinesePrintFonts } from '../hooks/use-print-fonts';
import { useQuotation, useQuoteCalculation } from '../hooks/use-quotes';
import type { ExportOptions } from '../utils/export-options';
import { buildPrintModel } from '../utils/print-content';
import { isPrintLanguage } from '../utils/print-labels';
import { formatQuoteCode } from '../utils/revision';
import { ApiQuotePrintPage } from './ApiQuotePrintPage';
import { useQuotationAccess } from '../hooks/use-quotation-access';

export function QuotePrintPage() {
  const { quoteId = '' } = useParams();
  const { data: quote, error, isLoading } = useQuotation(quoteId);
  const access = useQuotationAccess(quote);
  if (isNotFound(error)) return <NotFoundPage message="Không tìm thấy báo giá để in." listTo="/quotes" />;
  if (error) return <Banner variant="danger" title="Chưa tải được báo giá" detail={error.message} />;
  if (isLoading || !quote || access.isLoading) return <Skeleton className="h-96 w-full" />;
  if (!access.canView) return <ForbiddenPage />;
  return quote.apiDetail ? (
    <ApiQuotePrintPage detail={quote.apiDetail} canManage={access.canManage} />
  ) : (
    <MockQuotePrintPage />
  );
}

/**
 * S20 — Trình xuất bản gửi khách (ngoài khung app): chọn phương án × bậc pax, mức chi tiết, VI/EN/中文;
 * tờ A4 không có giá vốn/lãi; sao chép text cho WeChat/Zalo. Luôn dùng token theme sáng (giấy trắng).
 */
function MockQuotePrintPage() {
  const { quoteId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const { can, user } = usePermissions();
  const { data: quote, error, isLoading } = useQuotation(quoteId);
  const { calculation, ctx } = useQuoteCalculation(quote);
  const tiers = usePaxTiers(quote, ctx);
  const lookups = usePrintLookups(quote);
  const [stored, update] = useExportOptions(quoteId, exportableCodes(calculation));
  const [copyOpen, setCopyOpen] = useState(false);
  // ?lang= từ "Xem bản in · EN" thắng tuỳ chọn đã nhớ; đổi ngôn ngữ trong Trình xuất ghi cả hai.
  const langParam = params.get('lang');
  const opts: ExportOptions = isPrintLanguage(langParam) ? { ...stored, lang: langParam } : stored;
  const change = (patch: Partial<ExportOptions>) => {
    update({ ...opts, ...patch });
    if (patch.lang) setParams({ lang: patch.lang }, { replace: true });
  };
  useChinesePrintFonts(opts.lang === 'zh');

  const model = useMemo(() => {
    if (!quote || !calculation || !lookups) return undefined;
    return buildPrintModel(quote, calculation, opts.lang, lookups, {
      options: opts.options,
      detail: opts.detail,
      tiers: opts.tiers ? tiers.rows : null,
      focPerPaying: tiers.focPerPaying,
      childRates: opts.children,
    });
  }, [
    opts.children,
    quote,
    calculation,
    lookups,
    opts.lang,
    opts.options,
    opts.detail,
    opts.tiers,
    tiers.rows,
    tiers.focPerPaying,
  ]);

  if (isNotFound(error)) return <NotFoundPage message="Không tìm thấy báo giá để in." listTo="/quotes" />;
  if (quote && !can('quotes.view_all') && quote.ownerId !== user?.id) return <ForbiddenPage />;
  const code = quote
    ? quote.apiDetail
      ? `${quote.code} · v${quote.apiDetail.versionNumber}`
      : formatQuoteCode(quote.code, quote.revision)
    : '';

  return (
    <div className="light flow-root min-h-screen bg-sheet-2 text-ink print:bg-print-paper">
      {quote && (
        <PrintToolbar quoteId={quote.id} code={code} onCopy={() => setCopyOpen(true)} copyDisabled={!model} />
      )}
      {error && !isNotFound(error) && (
        <div className="mx-auto mt-6 max-w-[210mm]">
          <Banner variant="danger" title="Chưa tải được báo giá" detail={error.message} />
        </div>
      )}
      <div className="xl:grid xl:grid-cols-[18rem_minmax(0,1fr)] print:block">
        {calculation && (
          <ExportComposer
            value={opts}
            onChange={change}
            options={calculation.options.filter((o) => o.complete)}
            tiersLoading={tiers.isLoading}
          />
        )}
        <div className="min-w-0 px-4 print:px-0">
          {isLoading || !model ? (
            !error && (
              <div
                className="mx-auto my-6 flex w-full max-w-[210mm] flex-col gap-4 bg-print-paper p-[16mm]"
                aria-busy="true"
              >
                <Skeleton className="h-12 w-48" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-96 w-full" />
              </div>
            )
          ) : (
            <>
              {model.missing.length > 0 && <MissingTranslationNote items={model.missing} lang={opts.lang} />}
              <PrintSheet model={model} code={code} lang={opts.lang} />
            </>
          )}
        </div>
      </div>
      {quote && calculation && (
        <CopyTextDialog
          open={copyOpen}
          onOpenChange={setCopyOpen}
          quote={quote}
          code={code}
          calculation={calculation}
          lookups={lookups}
          tierRows={tiers.rows}
          focPerPaying={tiers.focPerPaying}
          value={opts}
          onChange={change}
        />
      )}
    </div>
  );
}

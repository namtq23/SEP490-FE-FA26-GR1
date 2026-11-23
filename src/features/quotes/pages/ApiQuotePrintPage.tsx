import { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { CopyTextView } from '../components/export/CopyTextDialog';
import { ExportComposer } from '../components/print/ExportComposer';
import { MissingTranslationNote } from '../components/print/MissingTranslationNote';
import { PrintSheet } from '../components/print/PrintSheet';
import { PrintToolbar } from '../components/print/PrintToolbar';
import { SENT_TIERS_REASON, useApiPrintContext, useApiTierRows } from '../hooks/use-api-export';
import { useExportOptions } from '../hooks/use-export';
import { useChinesePrintFonts } from '../hooks/use-print-fonts';
import type { BackendQuotationDetail } from '../services/quotation-detail.api';
import { buildChatText } from '../utils/chat-text';
import type { ExportOptions } from '../utils/export-options';
import { apiOptionChoices, buildApiPrintModel, exportBlockReason } from '../utils/print-api';
import { isPrintLanguage } from '../utils/print-labels';

/**
 * Trình xuất bản gửi khách cho báo giá THẬT (UC-Q01): chọn phương án, mức chi tiết, ngôn ngữ VI/EN/中文,
 * xem trước A4 và sao chép text Zalo/WeChat. Chỉ có giá bán; lựa chọn nhớ theo từng báo giá.
 */
export function ApiQuotePrintPage({ detail }: { detail: BackendQuotationDetail }) {
  const { quoteId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const [copyOpen, setCopyOpen] = useState(false);
  const ctx = useApiPrintContext(detail);
  const blocked = exportBlockReason(detail);
  const choices = useMemo(() => apiOptionChoices(detail), [detail]);
  const [stored, update] = useExportOptions(
    quoteId,
    choices.map((c) => c.code),
  );
  const langParam = params.get('lang');
  const opts: ExportOptions = isPrintLanguage(langParam) ? { ...stored, lang: langParam } : stored;
  const change = (patch: Partial<ExportOptions>) => {
    update({ ...opts, ...patch });
    if (patch.lang) setParams({ lang: patch.lang }, { replace: true });
  };
  useChinesePrintFonts(opts.lang === 'zh');

  const sent = !!detail.sentAt;
  const tierReason = sent ? SENT_TIERS_REASON : undefined;
  const wantTiers = opts.tiers && !tierReason && !blocked;
  const tiers = useApiTierRows(quoteId, detail, wantTiers);

  const model = useMemo(
    () =>
      buildApiPrintModel(detail, opts.lang, ctx, {
        options: opts.options,
        detail: opts.detail,
        tiers: wantTiers ? tiers.rows : null,
        focPerPaying: tiers.focPerPaying,
      }),
    [detail, opts.lang, opts.options, opts.detail, ctx, wantTiers, tiers.rows, tiers.focPerPaying],
  );
  const code = `${detail.quotationNumber} · v${detail.versionNumber}`;
  const text = useMemo(
    () => buildChatText({ model, code, lang: opts.lang, departureDate: detail.startDate }),
    [model, code, opts.lang, detail.startDate],
  );

  return (
    <div className="light flow-root min-h-screen bg-sheet-2 text-ink print:bg-print-paper">
      <PrintToolbar quoteId={quoteId} code={code} onCopy={() => setCopyOpen(true)} copyDisabled={!!blocked} />
      <div className="xl:grid xl:grid-cols-[18rem_minmax(0,1fr)] print:block">
        <ExportComposer
          value={opts}
          onChange={change}
          options={choices}
          tiersLoading={tiers.isLoading}
          tiersDisabledReason={tierReason}
        />
        <div className="min-w-0 px-4 print:px-0">
          {blocked && (
            <div className="mx-auto mt-6 max-w-[210mm]">
              <Banner variant="danger" title="Chưa xuất được bản gửi khách" detail={blocked} />
            </div>
          )}
          {wantTiers && tiers.isError && (
            <div className="mx-auto mt-4 max-w-[210mm]">
              <Banner
                variant="warning"
                title="Chưa tính được giá theo bậc khách"
                detail="Bản in tạm dùng một cột giá."
              />
            </div>
          )}
          {model.missing.length > 0 && <MissingTranslationNote items={model.missing} lang={opts.lang} />}
          <PrintSheet model={model} code={code} lang={opts.lang} />
        </div>
      </div>
      <CopyTextView
        open={copyOpen}
        onOpenChange={setCopyOpen}
        text={text}
        ready
        options={choices}
        value={opts}
        onChange={change}
        tiersDisabledReason={tierReason}
      />
    </div>
  );
}

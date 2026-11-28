import { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { CopyTextView } from '../components/export/CopyTextDialog';
import { ExportComposer } from '../components/print/ExportComposer';
import { MissingTranslationNote } from '../components/print/MissingTranslationNote';
import { PrintSheet } from '../components/print/PrintSheet';
import { PrintToolbar } from '../components/print/PrintToolbar';
import { useApiPrintContext, useApiTierRows } from '../hooks/use-api-export';
import { useExportOptions } from '../hooks/use-export';
import { FilePenLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TermsEditor } from '../components/print/TermsEditor';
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
export function ApiQuotePrintPage({
  detail,
  canManage = false,
}: {
  detail: BackendQuotationDetail;
  /** Người tạo / được cấp quyền sửa báo giá → sửa được điều kiện gửi khách (#176). */
  canManage?: boolean;
}) {
  const { quoteId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const [copyOpen, setCopyOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  // Như màn báo giá: chỉ sửa khi chưa gửi, đang nháp/sẵn sàng và không chờ duyệt (BE cũng khoá).
  const termsEditable =
    canManage &&
    !detail.sentAt &&
    ['DRAFT', 'READY'].includes(detail.status) &&
    detail.approvalStatus !== 'PENDING';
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
  const wantTiers = opts.tiers && !blocked;
  const tiers = useApiTierRows(quoteId, detail, wantTiers, sent);

  const model = useMemo(
    () =>
      buildApiPrintModel(detail, opts.lang, ctx, {
        options: opts.options,
        detail: opts.detail,
        tiers: wantTiers ? tiers.rows : null,
        focPerPaying: tiers.focPerPaying,
        childRates: opts.children,
      }),
    [
      detail,
      opts.lang,
      opts.options,
      opts.detail,
      opts.children,
      ctx,
      wantTiers,
      tiers.rows,
      tiers.focPerPaying,
    ],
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
        <ExportComposer value={opts} onChange={change} options={choices} tiersLoading={tiers.isLoading} />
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
          {termsEditable && (
            <div className="mx-auto mt-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-3 rounded-md border border-rule bg-sheet px-4 py-3 print:hidden">
              <p className="min-w-0 flex-1 text-caption text-ink-2">
                Bao gồm, không bao gồm, thanh toán, huỷ tour, trẻ em, quà tặng… in ở cuối bản gửi khách.
              </p>
              <Button size="sm" variant="outline" onClick={() => setTermsOpen(true)}>
                <FilePenLine aria-hidden /> Sửa điều kiện & ghi chú
              </Button>
            </div>
          )}
          {model.missing.length > 0 && <MissingTranslationNote items={model.missing} lang={opts.lang} />}
          <PrintSheet model={model} code={code} lang={opts.lang} />
        </div>
      </div>
      {termsOpen && (
        <TermsEditor quoteId={quoteId} detail={detail} lang={opts.lang} close={() => setTermsOpen(false)} />
      )}
      <CopyTextView
        open={copyOpen}
        onOpenChange={setCopyOpen}
        text={text}
        ready
        options={choices}
        value={opts}
        onChange={change}
      />
    </div>
  );
}

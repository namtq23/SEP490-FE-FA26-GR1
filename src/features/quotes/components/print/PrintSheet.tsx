import logoUrl from '@/assets/bbk-logo.png';
import { cn } from '@/lib/utils';
import type { PrintLanguage } from '../../services/quotation.types';
import type { PrintModel } from '../../utils/print-content';
import { PRINT_LABELS } from '../../utils/print-labels';
import {
  PrintChildRates,
  PrintInclusions,
  PrintItinerary,
  PrintOptionDiff,
  PrintPricing,
  PrintTerms,
} from './PrintSections';
import './quote-print.css';

interface PrintSheetProps {
  model: PrintModel;
  code: string;
  lang: PrintLanguage;
}

function Info({ label, value, heading }: { label: string; value: string; heading: string }) {
  return (
    <div>
      <dt
        className={cn(
          'text-label text-ink-3 uppercase',
          heading === 'font-print-zh-serif' && 'tracking-normal',
        )}
      >
        {label}
      </dt>
      <dd className="mt-0.5 text-table font-semibold text-ink">{value}</dd>
    </div>
  );
}

/** Tờ A4 gửi đối tác: không có giá vốn, lãi hay phân khúc ở bất kỳ đâu (PM uỷ quyền: ghi "Prepared by"). */
export function PrintSheet({ model, code, lang }: PrintSheetProps) {
  const L = PRINT_LABELS[lang];
  const zh = lang === 'zh';
  const heading = zh ? 'font-print-zh-serif' : 'font-print-serif';

  return (
    <article
      lang={zh ? 'zh-CN' : lang}
      className={cn(
        'quote-print-sheet mx-auto my-6 min-h-[297mm] w-full max-w-[210mm] border border-rule bg-print-paper p-[16mm] text-ink',
        zh ? 'font-print-zh-sans' : 'font-sans',
      )}
      aria-label={`${L.quotation} ${code}`}
    >
      {model.draftNotice && (
        <p role="alert" className="mb-4 border border-danger px-3 py-2 text-table font-semibold text-danger">
          {model.draftNotice}
        </p>
      )}
      <header className="flex items-start justify-between gap-6 border-b border-rule-strong pb-5">
        <div className="flex items-center gap-3">
          <img src={logoUrl} alt="BBK Travel" className="size-16 shrink-0" />
          <div>
            <p className="font-print-serif text-title leading-tight text-ink">BBK Travel</p>
            <p className="mt-1 text-caption text-ink-3">{L.tagline}</p>
          </div>
        </div>
        <div className="text-right">
          <h1 className={cn('text-title tracking-wide text-ink', heading)}>{L.quotation}</h1>
          <p className="font-mono text-mono text-ink">{code}</p>
          <p className="mt-1 text-caption text-ink-3">
            {L.issued} {model.issued} · {L.validUntil} {model.validUntil}
          </p>
        </div>
      </header>

      <dl className="mt-6 grid grid-cols-3 gap-x-6 gap-y-4">
        <Info label={L.to} value={model.partner} heading={heading} />
        <Info label={L.tour} value={model.tour} heading={heading} />
        <Info label={L.travelDates} value={model.travelDates} heading={heading} />
        <Info label={L.group} value={model.group} heading={heading} />
        <Info label={L.preparedBy} value={model.preparedBy} heading={heading} />
        <Info label={L.conditions} value={model.conditions} heading={heading} />
      </dl>

      <PrintItinerary model={model} L={L} lang={lang} heading={heading} />
      <PrintOptionDiff model={model} L={L} lang={lang} heading={heading} />
      <PrintInclusions model={model} L={L} lang={lang} heading={heading} />
      <PrintPricing model={model} L={L} lang={lang} heading={heading} />
      <PrintChildRates model={model} L={L} lang={lang} heading={heading} />
      <PrintTerms model={model} L={L} lang={lang} heading={heading} />

      <footer className="mt-8 border-t border-rule pt-3 text-caption text-ink-3">
        BBK Travel · sales@bbktravel.vn · +84 24 3888 0142
      </footer>
    </article>
  );
}

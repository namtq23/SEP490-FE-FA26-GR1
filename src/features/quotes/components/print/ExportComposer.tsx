import { ShieldCheck } from 'lucide-react';
import type { ExportOptions } from '../../utils/export-options';
import { ExportFields, type ExportOptionChoice } from '../export/ExportFields';

interface ExportComposerProps {
  value: ExportOptions;
  onChange: (patch: Partial<ExportOptions>) => void;
  options: ExportOptionChoice[];
  tiersLoading: boolean;
  tiersDisabledReason?: string;
}

/** Trình xuất (CAP-24): chọn phương án, mức chi tiết, bảng bậc, ngôn ngữ — nhớ theo báo giá. Không in ra. */
export function ExportComposer({
  value,
  onChange,
  options,
  tiersLoading,
  tiersDisabledReason,
}: ExportComposerProps) {
  return (
    <aside
      aria-labelledby="composer-title"
      className="flex flex-col gap-4 border-rule bg-paper p-5 xl:sticky xl:top-14 xl:max-h-[calc(100vh-3.5rem)] xl:overflow-y-auto xl:border-r print:hidden"
    >
      <div>
        <h2 id="composer-title" className="font-print-serif text-section text-ink">
          Bản gửi khách
        </h2>
        <p className="text-caption text-ink-3">Tuỳ chọn được nhớ cho báo giá này.</p>
      </div>
      <ExportFields
        value={value}
        onChange={onChange}
        options={options}
        idPrefix="composer"
        tiersDisabledReason={tiersDisabledReason}
      />
      {value.tiers && tiersLoading && <p className="text-caption text-ink-3">Đang tính giá theo bậc…</p>}
      <p className="flex items-start gap-1.5 border-t border-rule pt-3 text-caption text-ink-3">
        <ShieldCheck aria-hidden className="mt-0.5 size-3.5 shrink-0" />
        Bản gửi khách chỉ có giá bán — không bao giờ có giá vốn, lãi hay phân khúc.
      </p>
    </aside>
  );
}

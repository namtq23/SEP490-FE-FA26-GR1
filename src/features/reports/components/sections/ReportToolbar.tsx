import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { ReportPeriod } from '../../services/report.types';

const ON = 'data-[state=on]:bg-primary data-[state=on]:text-on-primary';
const PERIOD_LABELS: Record<ReportPeriod, string> = { month: 'Tháng', quarter: 'Quý', year: 'Năm' };

interface ReportToolbarProps {
  period: ReportPeriod;
  periodLabel: string;
  onPeriod: (p: ReportPeriod) => void;
  onPrev: () => void;
  onNext: () => void;
  canNext: boolean;
  onExport: () => void;
  exportDisabled?: boolean;
}

/** Bộ chọn kỳ (Tháng · Quý · Năm + lùi/tiến) và "Xuất CSV" — góc phải PageHeader. */
export function ReportToolbar(p: ReportToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ToggleGroup
        type="single"
        variant="outline"
        value={p.period}
        onValueChange={(v) => v && p.onPeriod(v as ReportPeriod)}
        aria-label="Loại kỳ"
      >
        {(Object.keys(PERIOD_LABELS) as ReportPeriod[]).map((k) => (
          <ToggleGroupItem key={k} value={k} className={`h-8 px-3 ${ON}`}>
            {PERIOD_LABELS[k]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className="flex items-center rounded-xl border border-rule-strong bg-sheet shadow-card">
        <Button variant="ghost" size="icon-sm" onClick={p.onPrev} aria-label="Kỳ trước">
          <ChevronLeft aria-hidden />
        </Button>
        <span className="min-w-28 px-1 text-center text-table font-semibold text-ink" aria-live="polite">
          {p.periodLabel}
        </span>
        <Button variant="ghost" size="icon-sm" onClick={p.onNext} disabled={!p.canNext} aria-label="Kỳ sau">
          <ChevronRight aria-hidden />
        </Button>
      </div>
      <Button variant="outline" onClick={p.onExport} disabled={p.exportDisabled}>
        <Download aria-hidden /> Xuất CSV
      </Button>
    </div>
  );
}

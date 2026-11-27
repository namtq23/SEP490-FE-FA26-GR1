import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import type { Quotation } from '../../services/quotation.types';
import type { QuotationCalculation } from '../../utils/pricing.types';
import { storedOptionDiff } from '../../services/quotation-option-diff';
import { OptionDiffTable } from '../compare/OptionDiffTable';

export function ApiOptionComparison({
  quote,
  detail,
  calculation,
  editable,
  select,
  open,
}: {
  quote: Quotation;
  detail: BackendQuotationDetail;
  calculation: QuotationCalculation;
  editable: boolean;
  select: (code: string) => void;
  /** Mở tab của phương án để sửa (#176). */
  open: (code: string) => void;
}) {
  const [showSame, setShowSame] = useState(false);
  const diff = storedOptionDiff(quote, calculation, detail);
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-serif text-section">So sánh phương án · {diff.codes.length}</h2>
        <p className="text-caption text-ink-3">Chỉ hiện những dòng khác nhau giữa các phương án.</p>
      </div>
      <div className="flex items-center gap-2">
        <Switch id="show-same-api" checked={showSame} onCheckedChange={setShowSame} />
        <Label htmlFor="show-same-api">Hiện cả dòng giống nhau</Label>
      </div>
      <OptionDiffTable
        quote={quote}
        diff={diff}
        options={calculation.options}
        showSame={showSame}
        floorPct={null}
        header={(o) => (
          <div className="flex flex-col gap-2">
            <strong>
              {o.code} · {o.name}
            </strong>
            <div className="flex flex-wrap gap-1.5">
              <Button
                size="sm"
                variant={o.code === quote.selectedOption ? 'default' : 'outline'}
                disabled={!editable || o.code === quote.selectedOption}
                onClick={() => select(o.code)}
              >
                {o.code === quote.selectedOption ? 'Đang chọn vào tổng' : `Chọn ${o.code} vào tổng`}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => open(o.code)}>
                Mở {o.code}
              </Button>
            </div>
          </div>
        )}
      />
    </section>
  );
}

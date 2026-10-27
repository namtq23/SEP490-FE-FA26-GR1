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
  back,
}: {
  quote: Quotation;
  detail: BackendQuotationDetail;
  calculation: QuotationCalculation;
  editable: boolean;
  select: (code: string) => void;
  back: () => void;
}) {
  const [showSame, setShowSame] = useState(false);
  const diff = storedOptionDiff(quote, calculation, detail);
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-section">So sánh phương án · {diff.codes.length}</h2>
        <Button variant="outline" onClick={back}>
          Quay lại lịch trình
        </Button>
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
            <Button
              size="sm"
              variant="outline"
              disabled={!editable || o.code === quote.selectedOption}
              onClick={() => select(o.code)}
            >
              {o.code === quote.selectedOption ? 'Đang chọn' : `Chọn phương án ${o.code}`}
            </Button>
          </div>
        )}
      />
    </section>
  );
}

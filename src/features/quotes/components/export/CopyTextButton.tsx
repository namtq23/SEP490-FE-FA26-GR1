import { MessageSquareText } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { exportableCodes, useExportOptions, usePrintLookups } from '../../hooks/use-export';
import type { Quotation } from '../../services/quotation.types';
import type { TierRow } from '../../utils/pax-tiers';
import type { QuotationCalculation } from '../../utils/pricing.types';
import { CopyTextDialog } from './CopyTextDialog';

interface CopyTextButtonProps {
  quote: Quotation;
  code: string;
  calculation: QuotationCalculation | undefined;
  tierRows: TierRow[] | undefined;
  focPerPaying: number;
}

/** Nút "Sao chép cho WeChat/Zalo" ở Trình tạo báo giá — dùng chung tuỳ chọn đã nhớ với Trình xuất. */
export function CopyTextButton({ quote, code, calculation, tierRows, focPerPaying }: CopyTextButtonProps) {
  const [open, setOpen] = useState(false);
  const lookups = usePrintLookups(quote);
  const [value, update] = useExportOptions(quote.id, exportableCodes(calculation));

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)} disabled={!calculation}>
        <MessageSquareText aria-hidden /> Sao chép cho WeChat/Zalo
      </Button>
      {calculation && (
        <CopyTextDialog
          open={open}
          onOpenChange={setOpen}
          quote={quote}
          code={code}
          calculation={calculation}
          lookups={lookups}
          tierRows={tierRows}
          focPerPaying={focPerPaying}
          value={value}
          onChange={update}
        />
      )}
    </>
  );
}

import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import type { Quotation, OptionCode } from '../../services/quotation.types';
import type { QuotationCalculation } from '../../utils/pricing.types';
import { optionNames } from '../../utils/tour-options';
import { QuotationStatement } from './QuotationStatement';
import { OptionCompare } from './OptionCompare';
import styles from './BottomSummary.module.css';

interface Props {
  quote: Quotation;
  calculation: QuotationCalculation;
  floorPct: number | null;
  editable: boolean;
  onSelect: (code: OptionCode) => void;
  onCompare: () => void;
  compareLabel?: string;
  children?: ReactNode;
}

/** Khối chân trang thống nhất của quotation 2; dùng cùng bộ tính với bảng. */
export function BottomSummary({
  quote,
  calculation,
  floorPct,
  editable,
  onSelect,
  onCompare,
  children,
  compareLabel = 'So sánh chi tiết và bậc số khách',
}: Props) {
  return (
    <section id="summary-panel" className={styles.root} aria-labelledby="quote-summary-title">
      <h2 id="quote-summary-title" className={styles.heading}>
        Tổng hợp báo giá
      </h2>
      <div className={styles.grid}>
        <QuotationStatement quote={quote} calculation={calculation} floorPct={floorPct} />
        <div className={styles.comparison}>
          {calculation.options.length > 1 ? (
            <OptionCompare
              options={calculation.options}
              selected={quote.selectedOption}
              labels={optionNames(quote)}
              floorPct={floorPct}
              editable={editable}
              onSelect={onSelect}
            />
          ) : (
            <p className="text-caption text-ink-3">Chưa có phương án khác để so sánh.</p>
          )}
          <Button variant="link" size="xs" onClick={onCompare}>
            {compareLabel}
          </Button>
        </div>
      </div>
      {children}
    </section>
  );
}

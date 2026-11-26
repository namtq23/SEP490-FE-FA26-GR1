import { TriangleAlert } from 'lucide-react';
import { MoneyText } from '@/components/common/MoneyText';
import { formatMoney, formatPercent } from '@/lib/format';
import type { Quotation } from '../../services/quotation.types';
import type { QuotationCalculation } from '../../utils/pricing.types';
import { singleSupplementIncluded } from '../../utils/single-supplement';
import { supplierFocBenefit } from '../../utils/supplier-foc-benefit';
import styles from './QuotationStatement.module.css';

interface Props {
  quote: Quotation;
  calculation: QuotationCalculation;
  floorPct: number | null;
}

/** Figma quotation 2: giá/pax và bốn số tổng nằm trong cùng khối bên trái. */
export function QuotationStatement({ quote, calculation, floorPct }: Props) {
  const t = calculation.totals;
  const below = calculation.floorGapPerPaxUsd !== null && floorPct !== null;
  const focBenefit = quote.apiDetail ? supplierFocBenefit(quote.apiDetail) : 0;
  return (
    <section id="statement-card" tabIndex={-1} className={styles.root} aria-live="polite">
      <h3 className={styles.heading}>GIÁ BÁN / PAX · PHƯƠNG ÁN {quote.selectedOption}</h3>
      <p className={styles.price}>{formatMoney(t.pricePerPaxUsd, 'USD')} / pax</p>
      <p className={styles.subtitle}>
        ≈ {formatMoney(t.pricePerPaxUsd * quote.exchangeRate, 'VND')} · {quote.pax} khách trả tiền
        {quote.groupFoc ? `, ${quote.groupFoc} FOC` : ''}
      </p>
      <hr className={styles.divider} />
      <dl className={styles.totals}>
        <div>
          <dt>Tổng vốn</dt>
          <dd>
            <MoneyText value={t.totalCostUsd} currency="USD" />
          </dd>
        </div>
        <div>
          <dt>Doanh thu</dt>
          <dd>
            <MoneyText value={t.totalRevenueUsd} currency="USD" />
          </dd>
        </div>
        <div>
          <dt>Lãi gộp</dt>
          <dd className={below ? 'text-gold-ink' : undefined}>
            <MoneyText value={t.grossMarginUsd} currency="USD" /> · {formatPercent(t.marginPct)}
          </dd>
        </div>
        <div>
          <dt>
            {quote.apiDetail && singleSupplementIncluded(quote.apiDetail)
              ? 'Phụ thu phòng đơn (đã cộng vào tổng)'
              : 'Phụ thu phòng đơn / pax'}
          </dt>
          <dd>
            <MoneyText value={t.singleSupplementPerPaxUsd} currency="USD" />
          </dd>
        </div>
      </dl>
      {focBenefit > 0 && quote.apiDetail && (
        <p className="text-caption text-ink-3" role="note">
          Đã chuyển {formatMoney(focBenefit, quote.apiDetail.currencyCode === 'VND' ? 'VND' : 'USD')} lợi
          ích FOC NCC cho khách (giảm
          giá bán theo suất NCC tặng).
        </p>
      )}
      {below && (
        <p className={styles.warning} role="status">
          <TriangleAlert aria-hidden />
          Dưới sàn {formatPercent(floorPct, 0)} · cần +{formatMoney(calculation.floorGapPerPaxUsd!, 'USD')} /
          pax
        </p>
      )}
    </section>
  );
}

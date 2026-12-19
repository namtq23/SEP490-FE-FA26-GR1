import { TriangleAlert } from 'lucide-react';
import { MoneyText } from '@/components/common/MoneyText';
import { formatMoney, formatPercent } from '@/lib/format';
import type { Quotation } from '../../services/quotation.types';
import type { QuotationCalculation } from '../../utils/pricing.types';
import { profitOnCostPct } from '../../utils/pricing';
import { formatMarginPct } from '../../utils/margin-format';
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
          <dt title="Lãi gộp = Doanh thu − Tổng vốn">Lãi gộp</dt>
          <dd>
            <MoneyText value={t.grossMarginUsd} currency="USD" />
          </dd>
        </div>
        <div>
          <dt title="Biên lãi gộp = Lãi gộp ÷ Doanh thu × 100 (so với sàn lãi gộp)">Biên lãi gộp</dt>
          <dd className={below ? 'text-gold-ink' : undefined}>{formatMarginPct(t.marginPct, floorPct)}</dd>
        </div>
        <div>
          <dt title="% lãi trên vốn = Lãi gộp ÷ Tổng vốn × 100">% lãi trên vốn</dt>
          <dd>{formatPercent(profitOnCostPct(t))}</dd>
        </div>
        <div>
          <dt>
            {quote.apiDetail && singleSupplementIncluded(quote.apiDetail)
              ? 'Phụ thu phòng đơn'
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
          Biên lãi gộp dưới sàn {formatPercent(floorPct, 0)} · cần +
          {formatMoney(calculation.floorGapPerPaxUsd!, 'USD')} / pax
        </p>
      )}
    </section>
  );
}

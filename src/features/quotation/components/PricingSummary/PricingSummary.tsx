import { Badge } from '@/components';
import { quoteTotals, rateWarnings } from '../../services/pricing';
import type { QuotationDraft } from '../../services/quotation.types';
import styles from './PricingSummary.module.css';

export function PricingSummary({ quote, onSuggestPrice, disabled }: { quote: QuotationDraft; onSuggestPrice: () => void; disabled?: boolean }) {
  const totals = quoteTotals(quote);
  const warnings = rateWarnings(quote);
  const money = (value: number) => value.toLocaleString('vi-VN', { maximumFractionDigits: 0 });
  return (
    <section className={styles.card}>
      <div className={styles.heading}><h2>Tổng hợp giá</h2><Badge variant="info">VND đầu vào → USD báo khách</Badge></div>
      <div className={styles.rows}>
        <div><span>Khách sạn đã chọn</span><strong>{money(totals.hotelVnd)} ₫</strong></div>
        <div><span>Dịch vụ khác ({quote.pax} khách)</span><strong>{money(totals.otherVnd)} ₫</strong></div>
        <div><span>Tổng giá vốn ước tính</span><strong>{money(totals.costVnd)} ₫</strong></div>
        <div><span>Quy đổi theo tỷ giá đã nhập</span><strong>${money(totals.costUsd)}</strong></div>
        <div><span>Doanh thu báo giá</span><strong>${money(totals.revenueUsd)}</strong></div>
        <div className={styles.total}><span>Lãi dự kiến</span><strong className={totals.profitUsd < 0 ? styles.loss : ''}>${money(totals.profitUsd)} ({money(totals.profitUsdPerPax)} USD/khách)</strong></div>
      </div>
      <div className={styles.margin}>Biên lợi nhuận dự kiến: <strong>{totals.marginPercent.toFixed(1)}%</strong></div>
      {!disabled && <button type="button" className={styles.suggest} onClick={onSuggestPrice}>Gợi ý giá bán để lãi khoảng 12 USD/khách</button>}
      {warnings.length > 0 && <div className={styles.warnings}>{warnings.map((warning) => <p key={warning}>⚠ {warning}</p>)}</div>}
      <p className={styles.disclaimer}>Số liệu minh họa từ mock data. Giá mua, tỷ giá và chi phí khác phải được xác nhận trước khi gửi báo giá thật.</p>
    </section>
  );
}

import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';
import { usePaxTierPricing } from '../../hooks/use-quotation-pricing';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import { getQuotationSnapshot } from '../../services/quotation-snapshot.api';
import { fromPricing, fromSnapshot } from '../../utils/print-pax-tiers';
import styles from './ApiQuotationPrint.module.css';
import { ProgramTable } from '@/features/tours/components/ProgramTable';

/** Customer copy: only selling prices, never cost, margin or internal descriptions. */
export function ApiQuotationPrint({ detail: d }: { detail: BackendQuotationDetail }) {
  const incomplete = !!d.unpricedItemIds?.length || !!d.invalidPriceItemIds?.length;
  const selected = d.options.find((option) => option.isSelected);
  const ids = selected ? new Set(selected.itemIds) : null;
  const items = d.items
    .filter((item) => item.isApplied && (!ids || ids.has(item.id)))
    .sort((a, b) => a.itemOrder - b.itemOrder);
  const money = (value: number | null) =>
    value === null
      ? '—'
      : new Intl.NumberFormat('vi-VN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(value);
  // UC-Q02: bản đã gửi in bảng bậc đã chốt trong export_snapshot; bản nháp tính theo quy tắc hiện tại.
  const sent = !!d.sentAt;
  const snapshotQuery = useQuery({
    queryKey: ['quotation-snapshot', d.id],
    queryFn: () => getQuotationSnapshot(d.id),
    enabled: sent,
    staleTime: 30_000,
  });
  const draftTiers = usePaxTierPricing(String(d.id), !sent);
  const tierTable = sent
    ? fromSnapshot(snapshotQuery.data?.snapshot?.paxTierPrices)
    : fromPricing(draftTiers.data, d);
  return (
    <div className={styles.root}>
      <nav className={styles.toolbar}>
        <Button variant="outline" asChild>
          <Link to={`/quotes/${d.id}`}>← Quay lại báo giá</Link>
        </Button>
        <Button onClick={() => window.print()}>In / Lưu PDF</Button>
      </nav>
      <article className={styles.sheet}>
        {incomplete && (
          <p role="alert">BẢN NHÁP · Chưa đủ giá cho toàn bộ dịch vụ, chưa phải báo giá hoàn chỉnh.</p>
        )}
        <header>
          <strong>BBK Travel</strong>
          <p>
            BÁO GIÁ TOUR · {d.quotationNumber} · Phiên bản {d.versionNumber}
          </p>
        </header>
        <h1>{d.tourName}</h1>
        <p>Kính gửi: {d.partnerName}</p>
        <p>
          Khởi hành: {formatDate(d.startDate)} – {formatDate(d.endDate)}
        </p>
        <p>
          Số khách: {d.payingGuestCount} + {d.focGuestCount} FOC ·{' '}
          {d.isNoShopping ? 'No-shopping' : 'Theo chương trình'}
        </p>
        <p>
          Hiệu lực đến: {formatDate(d.validUntil)} · Đơn vị tiền: {d.currencyCode}
        </p>
        {selected && (
          <p>
            Phương án {selected.code}: {selected.name}
          </p>
        )}
        {!!d.itinerary?.length && (
          <>
            <h2>Chương trình tour & tiêu chuẩn dịch vụ</h2>
            <ProgramTable detail={d} customer />
          </>
        )}
        <h2>Chi tiết giá dịch vụ</h2>
        <table>
          <thead>
            <tr>
              <th>Dịch vụ</th>
              <th>SL tính bán</th>
              <th>Số lần</th>
              <th>Đơn giá</th>
              <th>Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>
                  {item.saleQuantity} {item.unit}
                </td>
                <td>{item.occurrenceCount}</td>
                <td>{money(item.unitPrice)}</td>
                <td>{money(item.totalAmount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {tierTable && tierTable.rows.length > 0 && (
          <>
            <h2>Giá/khách theo số khách · Price per person by group size</h2>
            <table>
              <thead>
                <tr>
                  <th>Số khách</th>
                  {tierTable.options.map((option) => (
                    <th key={option.code}>
                      Phương án {option.code}
                      {option.name ? ` · ${option.name}` : ''}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tierTable.rows.map((row) => (
                  <tr key={`${row.min}-${row.max}`}>
                    <td>
                      {row.min}–{row.max}
                      {row.foc > 0 ? ` (+${row.foc} FOC)` : ''}
                    </td>
                    {tierTable.options.map((option) => {
                      const cell = row.cells.find((item) => item.code === option.code);
                      return (
                        <td key={option.code}>
                          {cell ? `${money(cell.pricePerPerson)} ${tierTable.currency}` : '—'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        <div className={styles.totals}>
          <p>
            Tổng báo giá:{' '}
            <strong>{incomplete ? 'Cần hoàn thiện giá' : `${money(d.totalAmount)} ${d.currencyCode}`}</strong>
          </p>
          <p>
            Giá / khách trả tiền:{' '}
            <strong>
              {incomplete ? 'Cần hoàn thiện giá' : `${money(d.pricePerPerson)} ${d.currencyCode}`}
            </strong>
          </p>
          {d.singleRoomSupplement !== null && (
            <p>
              Phụ thu phòng đơn: {money(d.singleRoomSupplement)} {d.currencyCode}
            </p>
          )}
        </div>
        {d.terms
          .filter((term) => term.languageCode === 'vi')
          .map((term, index) => (
            <p key={index}>{term.content}</p>
          ))}
      </article>
    </div>
  );
}

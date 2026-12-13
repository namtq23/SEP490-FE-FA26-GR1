import { ClipboardCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { formatDate, formatPercent } from '@/lib/format';
import { usePendingQuoteApprovals } from '../../hooks/use-quotation-approval';
import type { BackendQuotationHeader } from '../../services/quotation-list.api';

const money = (n: number, currency: string) =>
  `${n.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} ${currency}`;

/** Lãi gộp % trên giá bán (như cột Lãi gộp ở danh sách báo giá); null khi chưa có giá bán. */
const marginPct = (total: number, cost: number) => (total > 0 ? ((total - cost) / total) * 100 : null);

/** Bảng báo giá chờ duyệt: tour + đối tác, khởi hành, khách, người tạo, tổng, lãi gộp, Mở duyệt. */
export function QuoteApprovalTable({
  rows,
  showHeader = true,
}: {
  rows: BackendQuotationHeader[];
  /** false: ẩn dòng tên cột (thẻ gọn ở màn Báo giá) — vẫn giữ cho trình đọc màn hình. */
  showHeader?: boolean;
}) {
  const navigate = useNavigate();
  return (
    <div className="overflow-x-auto">
      <table className="data-table w-full table-fixed border-collapse">
        <caption className="sr-only">Báo giá chờ duyệt</caption>
        {/* 5 cột số liệu cùng độ rộng và cùng căn giữa → khoảng cách giữa các cột đều nhau. */}
        <colgroup>
          <col className="w-[28%]" />
          <col className="w-[12%]" />
          <col className="w-[12%]" />
          <col className="w-[12%]" />
          <col className="w-[12%]" />
          <col className="w-[12%]" />
          <col className="w-[12%]" />
        </colgroup>
        <thead className={showHeader ? undefined : 'sr-only'}>
          <tr>
            <th scope="col" className="px-3 text-left">
              Báo giá / đối tác
            </th>
            <th scope="col" className="px-3 text-center">
              Khởi hành
            </th>
            <th scope="col" className="px-3 text-center">
              Khách
            </th>
            <th scope="col" className="px-3 text-center">
              Người tạo
            </th>
            <th scope="col" className="px-3 text-center">
              Tổng tiền
            </th>
            <th scope="col" className="px-3 text-center">
              Lãi gộp
            </th>
            <th scope="col" className="px-3">
              <span className="sr-only">Thao tác</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((q) => {
            const margin = marginPct(q.totalAmount, q.totalCostAmount);
            return (
              <tr
                key={q.id}
                className="cursor-pointer hover:bg-sheet-2"
                onClick={() => navigate(`/quotes/${q.id}`)}
              >
                <td className="px-3">
                  <span className="block truncate font-medium text-ink" title={q.tourName}>
                    {q.tourName}
                  </span>
                  <span className="block truncate text-caption text-ink-3" title={q.partnerName}>
                    {q.partnerName}
                  </span>
                </td>
                <td className="px-3 text-center whitespace-nowrap tabular-nums">{formatDate(q.startDate)}</td>
                <td className="px-3 text-center whitespace-nowrap tabular-nums">
                  {q.payingGuestCount}
                  {q.focGuestCount > 0 && ` + ${q.focGuestCount} FOC`}
                </td>
                <td className="truncate px-3 text-center whitespace-nowrap">
                  {q.createdByName ?? `Sale #${q.createdBy}`}
                </td>
                <td className="px-3 text-center whitespace-nowrap tabular-nums">
                  <span className="block font-semibold text-ink">{money(q.totalAmount, q.currencyCode)}</span>
                  <span className="block text-caption text-ink-3">
                    {money(q.pricePerPerson, q.currencyCode)}/khách
                  </span>
                </td>
                <td className="px-3 text-center whitespace-nowrap tabular-nums">
                  {margin === null ? '—' : formatPercent(margin)}
                </td>
                <td className="px-3 text-right">
                  <Button variant="outline" size="sm" asChild>
                    <Link to={`/quotes/${q.id}`} onClick={(e) => e.stopPropagation()}>
                      Mở duyệt
                    </Link>
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Thẻ "Báo giá chờ bạn duyệt" ở màn Báo giá của Trưởng BP Thị trường; chỉ hiện khi có báo giá đang chờ.
 * Ở màn Duyệt giá, báo giá chờ duyệt nằm ở tab riêng (ApprovalQueuePage).
 */
export function QuoteApprovalQueue() {
  const { enabled, rows, error } = usePendingQuoteApprovals();
  if (!enabled) return null;
  if (error)
    return <Banner variant="danger" title="Chưa tải được báo giá chờ duyệt" detail={error.message} />;
  if (rows.length === 0) return null;
  return (
    <section
      aria-labelledby="quote-approval-queue"
      className="overflow-hidden rounded-xl border border-gold/40 bg-sheet shadow-card"
    >
      <header className="border-b border-rule bg-gold-wash/60 px-4 py-2.5">
        <h2 id="quote-approval-queue" className="flex items-center gap-2 text-body font-semibold text-ink">
          <ClipboardCheck aria-hidden className="size-4 text-gold-ink" />
          Báo giá chờ bạn duyệt
          <span className="rounded-sm bg-gold-wash px-1.5 text-caption text-gold-ink tabular-nums">
            {rows.length}
          </span>
        </h2>
      </header>
      <QuoteApprovalTable rows={rows} showHeader={false} />
    </section>
  );
}

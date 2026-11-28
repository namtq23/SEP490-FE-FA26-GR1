import { ClipboardCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { formatDate, formatPercent } from '@/lib/format';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { canApproveQuotation } from '@/lib/permissions';
import { usePendingApprovalQuotations } from '../../hooks/use-quotation-approval';

const money = (n: number, currency: string) =>
  `${n.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} ${currency}`;

/** Lãi gộp % trên giá bán (như cột Lãi gộp ở danh sách báo giá); null khi chưa có giá bán. */
const marginPct = (total: number, cost: number) => (total > 0 ? ((total - cost) / total) * 100 : null);

/**
 * Báo giá chờ Tổng quản duyệt (duyệt báo giá tùy chọn). Chỉ hiện với người có quyền `quotation.approve`
 * và khi có báo giá đang chờ. Cùng kiểu bảng với hàng đợi duyệt giá bên dưới; bấm dòng hoặc "Mở duyệt"
 * để mở báo giá và Duyệt / Trả về.
 */
export function QuoteApprovalQueue() {
  const navigate = useNavigate();
  const { user, codes } = usePermissions();
  const enabled = canApproveQuotation(user, codes);
  const queue = usePendingApprovalQuotations(enabled);
  if (!enabled) return null;
  if (queue.isError)
    return <Banner variant="danger" title="Chưa tải được báo giá chờ duyệt" detail={queue.error.message} />;
  const rows = (queue.data ?? []).filter((q) => String(q.createdBy) !== String(user?.id));
  if (rows.length === 0) return null;
  return (
    <section
      aria-labelledby="quote-approval-queue"
      className="overflow-hidden rounded-xl border border-gold/40 bg-sheet shadow-card"
    >
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-rule bg-gold-wash/60 px-4 py-2.5">
        <h2 id="quote-approval-queue" className="flex items-center gap-2 text-body font-semibold text-ink">
          <ClipboardCheck aria-hidden className="size-4 text-gold-ink" />
          Báo giá chờ bạn duyệt
          <span className="text-white rounded-full bg-gold px-2 text-caption font-semibold tabular-nums">
            {rows.length}
          </span>
        </h2>
        <span className="text-caption text-ink-3">Mở báo giá để Duyệt hoặc Trả về cho sale</span>
      </header>
      <div className="overflow-x-auto">
        <table className="data-table w-full border-collapse">
          <thead>
            <tr>
              <th scope="col" className="px-3 text-left">
                Báo giá / đối tác
              </th>
              <th scope="col" className="px-3 text-left">
                Khởi hành
              </th>
              <th scope="col" className="px-3 text-right">
                Khách
              </th>
              <th scope="col" className="px-3 text-left">
                Người tạo
              </th>
              <th scope="col" className="px-3 text-right">
                Tổng tiền
              </th>
              <th scope="col" className="px-3 text-right">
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
                    <span className="block font-mono text-caption text-ink-3">
                      {q.quotationNumber} · v{q.versionNumber}
                    </span>
                    <span className="block max-w-md truncate font-medium text-ink" title={q.tourName}>
                      {q.tourName}
                    </span>
                    <span className="block max-w-md truncate text-caption text-ink-3" title={q.partnerName}>
                      {q.partnerName}
                    </span>
                  </td>
                  <td className="num px-3 whitespace-nowrap">{formatDate(q.startDate)}</td>
                  <td className="num px-3 text-right whitespace-nowrap">
                    {q.payingGuestCount}
                    {q.focGuestCount > 0 && ` + ${q.focGuestCount} FOC`}
                  </td>
                  <td className="px-3 whitespace-nowrap">{q.createdByName ?? `Sale #${q.createdBy}`}</td>
                  <td className="px-3 text-right whitespace-nowrap">
                    <span className="num block font-semibold text-ink">
                      {money(q.totalAmount, q.currencyCode)}
                    </span>
                    <span className="num block text-caption text-ink-3">
                      {money(q.pricePerPerson, q.currencyCode)}/khách
                    </span>
                  </td>
                  <td className="num px-3 text-right whitespace-nowrap">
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
    </section>
  );
}

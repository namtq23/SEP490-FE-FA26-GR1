import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { formatDate } from '@/lib/format';
import { partnerQuotations } from '../services/partner-quotations.api';
import { PartnerError } from './PartnerError';
import s from './PartnerUi.module.css';

const statusLabel: Record<string, string> = {
  DRAFT: 'Nháp',
  READY: 'Nháp',
  SENT: 'Đã gửi',
  UNDER_REVIEW: 'Đang xem xét',
  CONFIRMED: 'Đã xác nhận',
  CANCELLED: 'Đã huỷ',
  ARCHIVED: 'Đã lưu trữ',
};

export function PartnerQuotations({ partnerId }: { partnerId: number }) {
  const { user, can } = usePermissions();
  const viewAll = can('quotes.view_all');
  const allowed = can('quotes.view') || viewAll;
  const query = useQuery({
    queryKey: ['quotes', 'partner-linked', partnerId, user?.id, viewAll],
    queryFn: () => partnerQuotations(partnerId, viewAll ? undefined : user?.id),
    enabled: allowed && !!user,
  });
  if (!allowed) return null;
  const rows = query.data ?? [];
  return (
    <section className={s.panel} aria-labelledby="partner-quotes-heading">
      <h2 id="partner-quotes-heading">Báo giá liên kết{query.data ? ` (${rows.length})` : ''}</h2>
      <p className={s.subtle}>
        {viewAll
          ? 'Tất cả báo giá liên kết với đối tác này.'
          : 'Tất cả báo giá của bạn liên kết với đối tác này.'}{' '}
        Gồm mọi trạng thái; mỗi mã một dòng, ưu tiên bản đang áp dụng. Mở danh sách phiên bản để xem từng bản.
      </p>
      {query.isPending ? (
        <p role="status">Đang tải báo giá…</p>
      ) : query.error ? (
        <PartnerError error={query.error} retry={() => void query.refetch()} />
      ) : !rows.length ? (
        <p className={s.empty}>Chưa có báo giá{viewAll ? '' : ' của bạn'} liên kết với đối tác này.</p>
      ) : (
        <div className={`${s.table} ${s.confirmedTable}`}>
          <table>
            <caption className="sr-only">Báo giá liên kết với đối tác</caption>
            <thead>
              <tr>
                <th>Báo giá / tour</th>
                <th>Khởi hành</th>
                <th>Số khách</th>
                <th>Tổng bán</th>
                <th>Trạng thái / phiên bản</th>
                <th>
                  <span className="sr-only">Thao tác</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ quotation: q, versions, isApplied }) => (
                <tr key={q.quotationNumber}>
                  <td>
                    {q.status === 'ARCHIVED' ? (
                      <strong>{q.quotationNumber}</strong>
                    ) : (
                      <Link to={`/quotes/${q.id}`}>{q.quotationNumber}</Link>
                    )}
                    <p>{q.tourName}</p>
                    <p className={s.subtle}>
                      {q.status === 'CONFIRMED'
                        ? `Chốt ngày ${formatDate(q.confirmedAt)}`
                        : `Tạo ngày ${formatDate(q.createdAt)}`}
                    </p>
                  </td>
                  <td>{formatDate(q.startDate)}</td>
                  <td>
                    {q.payingGuestCount}
                    {q.focGuestCount > 0 && ` + ${q.focGuestCount} FOC`}
                  </td>
                  <td className={s.noWrap}>
                    {new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(q.totalAmount)}{' '}
                    {q.currencyCode}
                  </td>
                  <td>
                    <strong>{statusLabel[q.status] ?? q.status}</strong>
                    <p className={s.subtle}>
                      v{q.versionNumber}
                      {isApplied ? ' · Đang áp dụng' : ''}
                    </p>
                    <details className={s.versionDetails}>
                      <summary>{versions.length} phiên bản</summary>
                      <ul>
                        {versions.map((v) => (
                          <li key={v.id}>
                            {v.status === 'ARCHIVED' ? (
                              <span>v{v.versionNumber} · Đã lưu trữ</span>
                            ) : (
                              <Link to={`/quotes/${v.id}`}>
                                v{v.versionNumber} · {statusLabel[v.status] ?? v.status}
                                {isApplied && v.id === q.id ? ' · Đang áp dụng' : ''}
                              </Link>
                            )}
                          </li>
                        ))}
                      </ul>
                    </details>
                  </td>
                  <td>
                    {q.status !== 'ARCHIVED' && (
                      <Button size="sm" variant="outline" asChild>
                        <Link to={`/quotes/${q.id}`}>Mở báo giá</Link>
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

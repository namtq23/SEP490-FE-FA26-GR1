import { formatDateTime } from '@/lib/format';
import { useOwnerHistory } from '../hooks/use-partners';
import { PartnerError } from './PartnerError';
import s from './PartnerUi.module.css';

/** Lịch sử gán / chuyển sale phụ trách của mã khách (chỉ Trưởng BP Thị trường), mới nhất trước. */
export function PartnerOwnerHistory({ partnerId }: { partnerId: number }) {
  const history = useOwnerHistory(partnerId);
  return (
    <section className={s.panel} aria-label="Lịch sử phụ trách">
      <h2>Lịch sử phụ trách</h2>
      <PartnerError error={history.error} retry={() => void history.refetch()} />
      {history.isPending && <p role="status">Đang tải lịch sử…</p>}
      {history.isSuccess && !history.data.length && (
        <p className={s.subtle}>Chưa có lần gán hoặc chuyển giao nào.</p>
      )}
      {!!history.data?.length && (
        <div className={s.table}>
          <table>
            <thead>
              <tr>
                <th>Thời điểm</th>
                <th>Thay đổi</th>
                <th>Lý do</th>
                <th>Người thực hiện</th>
              </tr>
            </thead>
            <tbody>
              {history.data.map((e) => (
                <tr key={e.id}>
                  <td className={s.noWrap}>{formatDateTime(e.createdAt)}</td>
                  <td>
                    {e.fromUser ? `${e.fromUser.fullName} → ` : 'Gán lần đầu → '}
                    <strong>{e.toUser?.fullName ?? '—'}</strong>
                  </td>
                  <td>{e.reason || '—'}</td>
                  <td>{e.actor?.fullName ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

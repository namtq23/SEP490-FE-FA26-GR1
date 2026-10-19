import { Link } from 'react-router';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatDateRange } from '@/lib/format';
import type { SeasonSheetRow } from '../../utils/profile-views';
import { ProfileCard } from './ProfileCard';
import { SheetProgress } from './SheetProgress';

function rowNote(r: SeasonSheetRow): string {
  const s = r.sheet?.sheet;
  if (!s) return 'Chưa có bảng giá';
  if ((s.status === 'approved' || s.status === 'expired') && s.approvedAt)
    return `duyệt ${formatDate(s.approvedAt)}`;
  if (s.status === 'pending' && s.submittedAt) return `gửi duyệt ${formatDate(s.submittedAt)}`;
  return `sửa ${formatDate(s.updatedAt)}`;
}

function action(
  r: SeasonSheetRow,
  supplierId: string,
  canSheets: boolean,
): { label: string; to: string } | null {
  const s = r.sheet?.sheet;
  if (!s) {
    if (!canSheets || !r.contractId) return null;
    return {
      label: 'Tạo bảng giá',
      to: `/price-sheets/new?supplierId=${supplierId}&contractId=${r.contractId}&seasonId=${r.season.id}`,
    };
  }
  const editable = canSheets && (s.status === 'draft' || s.status === 'returned');
  return {
    label: editable ? (s.status === 'returned' ? 'Sửa và gửi lại' : 'Tiếp tục nhập') : 'Mở',
    to: `/price-sheets/${s.id}`,
  };
}

/** Bảng giá theo mùa (S07): trạng thái, tiến độ x/y, hiệu lực, lối vào trình nhập. */
export function SeasonSheetsCard({
  rows,
  supplierId,
  canSheets,
}: {
  rows: SeasonSheetRow[];
  supplierId: string;
  canSheets: boolean;
}) {
  return (
    <ProfileCard id="ov-sheets" title="Bảng giá theo mùa" flush>
      {rows.length ? (
        <table className="data-table w-full border-collapse">
          <caption className="sr-only">Bảng giá theo mùa</caption>
          <thead>
            <tr>
              <th scope="col" className="px-5 text-left">
                Mùa
              </th>
              <th scope="col" className="px-3 text-left">
                Trạng thái
              </th>
              <th scope="col" className="px-3 text-left">
                Tiến độ
              </th>
              <th scope="col" className="px-3 text-left">
                Hiệu lực
              </th>
              <th scope="col" className="px-5 text-right">
                <span className="sr-only">Thao tác</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const s = r.sheet?.sheet;
              const go = action(r, supplierId, canSheets);
              return (
                <tr key={r.season.id}>
                  <td className="px-5 py-1.5">
                    <span className="block text-table font-medium text-ink">
                      {r.season.name}
                      {s && s.version > 1 && (
                        <span className="ml-1 text-caption font-normal text-ink-3">· v{s.version}</span>
                      )}
                    </span>
                    <span className="text-caption text-ink-3">{rowNote(r)}</span>
                  </td>
                  <td className="px-3">
                    {s ? (
                      <StatusBadge entity="priceSheet" status={s.status} />
                    ) : (
                      <span className="rounded-sm border border-dashed border-rule-strong bg-hatch px-1.5 py-0.5 text-caption text-ink-2">
                        Chưa có giá
                      </span>
                    )}
                  </td>
                  <td className="px-3">
                    {r.sheet ? (
                      <SheetProgress {...r.sheet.progress} muted={s?.status === 'expired'} />
                    ) : (
                      <span className="text-ink-3">—</span>
                    )}
                  </td>
                  <td className="px-3 text-ink-2 tabular-nums">
                    {s?.effectiveFrom && s.effectiveTo
                      ? formatDateRange(s.effectiveFrom, s.effectiveTo)
                      : '—'}
                  </td>
                  <td className="px-5 text-right">
                    {go && (
                      <Link
                        to={go.to}
                        className="text-table font-medium whitespace-nowrap text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        {go.label}
                      </Link>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <p className="px-5 py-4 text-caption text-ink-3">
          Chưa có bảng giá. Cần ít nhất một HĐ còn hiệu lực.
        </p>
      )}
    </ProfileCard>
  );
}

import type { ReactNode } from 'react';
import { formatDateRange, formatNumber } from '@/lib/format';
import { PRICE_STATUS_LABELS, type PriceStatus } from '../../utils/price-status';

/** Một dòng giá đã chuẩn hóa để bảng dùng chung cho visa, cảnh điểm, hồ sơ NCC và khung xem nhanh. */
export interface PriceRowView {
  id: string | number;
  name: string;
  /** Dòng phụ dưới tên dịch vụ (sân bay, gói, điểm tham quan…). */
  sub?: string | null;
  net: number | null;
  currency: string;
  /** "theo người", "theo đoàn"… */
  unitLabel?: string | null;
  /** "Quanh năm" hoặc tên mùa. */
  seasonLabel: string;
  from: string;
  to: string;
  contractLabel?: string | null;
  status: PriceStatus;
  /** Điều kiện / nguồn giá, FOC… */
  note?: ReactNode;
  /** Nút thao tác của dòng (vd "Cập nhật giá"). */
  action?: ReactNode;
}

interface PriceListTableProps {
  rows: PriceRowView[];
  emptyText?: string;
  caption: string;
}

/** Bảng giá hiện hành hoặc lịch sử. Cột ghi chú và thao tác chỉ hiện khi có dòng dùng đến. */
export function PriceListTable({
  rows,
  emptyText = 'Chưa có giá trong nhóm này.',
  caption,
}: PriceListTableProps) {
  const hasNote = rows.some((r) => r.note);
  const hasAction = rows.some((r) => r.action);
  return (
    <div className="min-w-0 overflow-x-auto rounded-xl border border-rule bg-sheet shadow-card">
      <table className="w-full min-w-[640px] text-left text-table">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-sheet-2 text-caption text-ink-3">
          <tr>
            <th className="p-3">Dịch vụ</th>
            <th className="p-3">Giá</th>
            <th className="p-3">Mùa / hiệu lực</th>
            <th className="p-3">Trạng thái</th>
            {hasNote && <th className="p-3">Điều kiện / nguồn giá</th>}
            {hasAction && (
              <th className="p-3">
                <span className="sr-only">Thao tác</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-rule align-top">
              <td className="p-3">
                <p className="font-medium">{row.name}</p>
                {row.sub && <p className="text-caption text-ink-3">{row.sub}</p>}
              </td>
              <td className="p-3 font-semibold whitespace-nowrap">
                {row.net === null ? (
                  <span className="font-normal text-ink-3">—</span>
                ) : (
                  <>
                    {formatNumber(row.net, row.currency === 'VND' ? 0 : 2)} {row.currency}
                    {row.net === 0 && <p className="text-caption font-normal text-ink-3">Miễn phí</p>}
                    {row.unitLabel && <p className="text-caption font-normal text-ink-3">{row.unitLabel}</p>}
                  </>
                )}
              </td>
              <td className="p-3">
                <p className="font-medium">{row.seasonLabel}</p>
                {formatDateRange(row.from, row.to)}
                {row.contractLabel && <p className="text-caption text-ink-3">HĐ: {row.contractLabel}</p>}
              </td>
              <td className="p-3 text-caption">{PRICE_STATUS_LABELS[row.status]}</td>
              {hasNote && (
                <td className="max-w-96 p-3 text-caption break-words whitespace-pre-wrap">
                  {row.note ?? '—'}
                </td>
              )}
              {hasAction && <td className="p-3">{row.action}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="p-6 text-center text-ink-3">{emptyText}</p>}
    </div>
  );
}

import { useMemo } from 'react';
import { MoneyText } from '@/components/common/MoneyText';
import { formatDate } from '@/lib/format';
import type { RuleLookup } from '../../hooks/use-rule-lookup';
import type { SharedRule } from '../../services/rule.types';
import { exampleTable, SAMPLE_UNIT_NOUN } from '../../utils/rule-example';

/** "Ví dụ trước / sau" trên các dòng mẫu (S22): dòng không áp ghi lý do, vd "Không áp — 3★". */
export function SharedExampleTable({ rule, lookup }: { rule: SharedRule; lookup: RuleLookup }) {
  const rows = useMemo(
    () => (rule.kind === 'margin_floor' ? [] : exampleTable(rule, lookup.samples, lookup.lookup)),
    [rule, lookup.samples, lookup.lookup],
  );
  if (rule.kind === 'margin_floor') {
    return (
      <p className="rounded-md border border-rule bg-sheet-2 px-4 py-3 text-table text-ink-2">
        Báo giá có lãi gộp / doanh thu dưới {rule.value.amount}% sẽ hiện dải cảnh báo "dưới sàn" kèm số
        US$/pax cần thêm. Không chặn gửi báo giá.
      </p>
    );
  }
  if (!rows.length)
    return <p className="text-table text-ink-3">Chưa có dòng mẫu cùng loại dịch vụ để tính ví dụ.</p>;
  const unit = (r: (typeof rows)[number]) => `/${SAMPLE_UNIT_NOUN[r.sample.serviceType]}`;
  return (
    <div className="overflow-x-auto rounded-md border border-rule">
      <table className="data-table w-full border-collapse">
        <caption className="sr-only">Ví dụ trước và sau khi áp quy tắc</caption>
        <thead>
          <tr>
            <th scope="col" className="px-3 text-left">
              Nhà cung cấp
            </th>
            <th scope="col" className="px-3 text-left">
              Dịch vụ
            </th>
            <th scope="col" className="px-3 text-left">
              Ngày
            </th>
            <th scope="col" className="px-3 text-right">
              Trước (US$)
            </th>
            <th scope="col" className="px-3 text-right">
              Sau (US$)
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.sample.key} className="hover:bg-transparent">
              <td className="px-3 py-1.5 text-ink">{r.sample.supplierName}</td>
              <td className="px-3 py-1.5 text-ink-2">{r.sample.serviceName}</td>
              <td className="num px-3 py-1.5 text-ink-2">{r.date ? formatDate(r.date) : '—'}</td>
              <td className="px-3 py-1.5 text-right">
                <MoneyText
                  value={r.beforeUsd ?? r.sample.unitUsd}
                  currency="USD"
                  hideSymbol
                  unit={unit(r)}
                  className="text-ink-2"
                />
              </td>
              <td className="px-3 py-1.5 text-right">
                {r.applies && r.afterUsd !== undefined ? (
                  <MoneyText
                    value={r.afterUsd}
                    currency="USD"
                    hideSymbol
                    unit={unit(r)}
                    className="font-semibold text-ink"
                  />
                ) : (
                  <span className="text-caption text-ink-3">{r.applies ? r.note : r.reason}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

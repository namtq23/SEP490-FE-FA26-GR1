import { Link } from 'react-router';
import { MoneyText } from '@/components/common/MoneyText';
import { formatDate } from '@/lib/format';
import type { DepartureRow } from '../../services/dashboard.types';
import { paxText } from '../../utils/task-helpers';
import { Panel, PanelLink } from './Panel';

/** Sale: đoàn sắp khởi hành (Đã xác nhận, 30 ngày tới) — ngày · đối tác · khách · giá/pax. */
export function DeparturesPanel({ rows, link }: { rows: DepartureRow[]; link: string }) {
  return (
    <Panel
      id="departures"
      title="Đoàn sắp khởi hành"
      description="Đã xác nhận · 30 ngày tới"
      aside={<PanelLink to={link}>Xem tất cả</PanelLink>}
    >
      {rows.length ? (
        <table className="data-table -mx-5 w-[calc(100%+2.5rem)] border-collapse" data-density="dense">
          <caption className="sr-only">Đoàn sắp khởi hành</caption>
          <thead>
            <tr>
              <th scope="col" className="px-5 text-left">
                Hành trình / khách
              </th>
              <th scope="col" className="px-5 text-right">
                Giá / pax
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-5 py-1.5">
                  <Link
                    to={r.link}
                    className="block text-table text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {formatDate(r.departureDate)} · {r.partnerName}
                  </Link>
                  <span className="text-caption text-ink-3">
                    {paxText(r.pax, r.groupFoc)} · còn {r.daysLeft} ngày ·{' '}
                    <span className="font-mono">{r.code}</span>
                  </span>
                </td>
                <td className="px-5 text-right">
                  <MoneyText value={r.pricePerPaxUsd} currency="USD" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="text-caption text-ink-3">Không có đoàn nào khởi hành trong 30 ngày tới.</p>
      )}
    </Panel>
  );
}

import { Fragment } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDateTime, formatNumber } from '@/lib/format';
import type { CostEstimateDetail } from '../../services/cost-estimate.api';
import { groupBySupplier, money } from '../../utils/cost-estimate';

const qty = (n: number) => formatNumber(n, Number.isInteger(n) ? 0 : 2);

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="font-sans text-label tracking-[0.06em] text-ink-3">{label}</dt>
      <dd className="text-body text-ink">{value}</dd>
    </div>
  );
}

/** Tờ dự toán (UC-Q06): đầu dự toán, bảng chi phí theo NCC có tổng phụ, tổng thu/chi/chênh lệch. */
export function CostEstimateSheet({ estimate: d }: { estimate: CostEstimateDetail }) {
  const groups = groupBySupplier(d.lines);
  const cur = d.currencyCode;
  const marginPct = d.estimatedReceipts > 0 ? (d.estimatedDifference / d.estimatedReceipts) * 100 : null;
  return (
    <article id="cost-estimate-sheet" className="flex flex-col gap-4">
      <dl className="grid grid-cols-2 gap-4 rounded-md border border-rule bg-sheet p-4 sm:grid-cols-4">
        <Fact
          label="PHƯƠNG ÁN"
          value={d.optionCode ? `${d.optionCode} · ${d.optionName ?? ''}` : 'Không chia phương án'}
        />
        <Fact label="SỐ KHÁCH" value={`${d.payingGuestCount} pax + ${d.focGuestCount} FOC`} />
        <Fact
          label="TỶ GIÁ"
          value={`${formatNumber(d.exchangeRate, 0)} ${d.exchangeRateBaseCurrency}/${cur}`}
        />
        <Fact label="LẬP LÚC" value={formatDateTime(d.createdAt)} />
      </dl>

      <div className="overflow-x-auto rounded-md border border-rule">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Dịch vụ</TableHead>
              <TableHead className="w-16 text-right">Ngày</TableHead>
              <TableHead className="w-20 text-right">SL</TableHead>
              <TableHead className="w-16 text-right">Số lần</TableHead>
              <TableHead className="w-24">Đơn vị</TableHead>
              <TableHead className="w-28 text-right">Đơn giá</TableHead>
              <TableHead className="w-32 text-right">Thành tiền</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {groups.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-ink-3">
                  Dự toán không có dòng chi phí.
                </TableCell>
              </TableRow>
            )}
            {groups.map((g) => (
              <Fragment key={g.key}>
                <TableRow className="bg-sheet-2 hover:bg-sheet-2">
                  <TableCell colSpan={6} className="font-semibold text-ink">
                    {g.supplierName}
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {money(g.subtotal, cur)}
                  </TableCell>
                </TableRow>
                {g.lines.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell>
                      <span className="block">{l.description}</span>
                      <span className="block text-caption text-ink-3">{l.categoryName}</span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{l.dayNumber ?? '—'}</TableCell>
                    <TableCell className="text-right tabular-nums">{qty(l.quantity)}</TableCell>
                    <TableCell className="text-right tabular-nums">{qty(l.occurrenceCount)}</TableCell>
                    <TableCell>{l.unit}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(l.unitPrice, cur)}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(l.totalAmount, cur)}</TableCell>
                  </TableRow>
                ))}
              </Fragment>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={6} className="font-semibold">
                Tổng chi dự kiến · {d.estimateNumber}
              </TableCell>
              <TableCell className="text-right font-semibold tabular-nums">
                {money(d.estimatedCost, cur)}
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>

      <dl className="ml-auto grid w-full max-w-sm grid-cols-[1fr_auto] gap-x-6 gap-y-1.5 text-body">
        <dt className="text-ink-2">Doanh thu dự kiến</dt>
        <dd className="text-right tabular-nums">{money(d.estimatedReceipts, cur)}</dd>
        <dt className="text-ink-2">Tổng chi dự kiến</dt>
        <dd className="text-right tabular-nums">{money(d.estimatedCost, cur)}</dd>
        <dt className="border-t border-rule pt-1.5 font-semibold text-ink">Chênh lệch</dt>
        <dd
          className={`border-t border-rule pt-1.5 text-right font-semibold tabular-nums ${d.estimatedDifference < 0 ? 'text-danger' : 'text-ink'}`}
        >
          {money(d.estimatedDifference, cur)}
          {marginPct !== null && (
            <span className="block text-caption font-normal text-ink-3">
              {formatNumber(marginPct, 1)}% doanh thu
            </span>
          )}
        </dd>
      </dl>
    </article>
  );
}

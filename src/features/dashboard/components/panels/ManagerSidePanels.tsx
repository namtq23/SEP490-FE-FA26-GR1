import { Link } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { formatDate, formatNumber } from '@/lib/format';
import type { ExpiringContractRow, MarkupAlert, SharedRuleRow } from '../../services/dashboard.types';
import { Panel, PanelLink } from './Panel';

/** Quản lý: HĐ sắp hết hạn (≤ 30 ngày) của bộ phận — "Gia hạn HĐ" mở tab Hợp đồng. */
export function ExpiringContractsPanel({ rows }: { rows: ExpiringContractRow[] }) {
  return (
    <Panel id="expiring" title="HĐ sắp hết hạn">
      {rows.length ? (
        <ul className="flex flex-col divide-y divide-rule">
          {rows.map((c) => (
            <li key={c.id} className="flex flex-col gap-1 py-2.5 first:pt-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-body font-semibold text-ink">{c.supplierName}</span>
                <span className="font-mono text-mono text-ink-3">{c.code}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-caption text-ink-2">Hết hạn {formatDate(c.validTo)}</span>
                <StatusBadge entity="contract" status="expiring" suffix={`· còn ${c.daysLeft} ngày`} />
              </div>
              <PanelLink to={c.link}>Gia hạn HĐ</PanelLink>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-caption text-ink-3">Không có HĐ nào hết hạn trong 30 ngày tới.</p>
      )}
    </Panel>
  );
}

/** Quản lý: đề xuất quy tắc dùng chung của mình chưa được duyệt. */
export function SharedRulesPanel({ rows }: { rows: SharedRuleRow[] }) {
  return (
    <Panel id="shared-rules" title="Quy tắc dùng chung">
      {rows.length ? (
        <ul className="flex flex-col divide-y divide-rule">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-col gap-1.5 py-2.5 first:pt-0">
              <div className="flex items-start justify-between gap-2">
                <span className="text-body font-semibold text-ink">{r.name}</span>
                <StatusBadge entity="sharedRule" status={r.status} />
              </div>
              <p className="text-caption text-ink-2">{r.note}</p>
              <PanelLink to={r.link}>Xem đề xuất</PanelLink>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-caption text-ink-3">Không có đề xuất nào đang chờ.</p>
      )}
    </Panel>
  );
}

/** Quản lý: cảnh báo markup thực tế dưới khoảng gợi ý của phân khúc (90 ngày qua). */
export function MarkupAlertBanner({ alerts }: { alerts: MarkupAlert[] }) {
  if (!alerts.length) return null;
  const pct = (v: number) => `${formatNumber(Math.round(v * 10) / 10, 1)}%`;
  return (
    <Banner
      variant="warning"
      title="Cảnh báo markup"
      detail={
        <span className="flex flex-col gap-1">
          {alerts.map((a) => (
            <span key={a.segmentId}>
              {a.segmentName}: markup thực tế 90 ngày qua {pct(a.actualPct)} — dưới khoảng gợi ý{' '}
              {formatNumber(a.minPct)}–{formatNumber(a.maxPct)}% · {a.quotesCount} báo giá
            </span>
          ))}
          <Button asChild variant="outline" size="sm" className="mt-1 w-fit">
            <Link to="/rules/markup">Xem phân tích markup</Link>
          </Button>
        </span>
      }
    />
  );
}
